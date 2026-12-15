/**
 * The Cloudflare credential for a run: one agency bootstrap token in, a short-lived all-scopes
 * session token out.
 *
 * `VITOPS_CF_BOOTSTRAP_TOKEN` is a token whose only permission is "API Tokens: Edit", either
 * user-owned or account-owned (the latter needs `CLOUDFLARE_ACCOUNT_ID`; see `cf-token.ts`). Each run
 * mints from it a one-hour session token covering everything onboarding touches, publishes it to
 * `CLOUDFLARE_API_TOKEN` (so `wrangler` and every forwarded subcommand pick it up without a
 * `wrangler login`), and revokes it when the run ends. If the process dies first, the expiry is
 * the backstop. Without a bootstrap token this is a no-op and an existing `CLOUDFLARE_API_TOKEN`
 * is used as before.
 */
import {
  listPermissionGroups,
  mintToken,
  planToken,
  revokeToken,
  type MintedToken,
  type TokenPlan,
} from '@getvitops/utils/hosting';
import { findZoneForHost } from '@getvitops/utils/email';
import { resolveAccountId } from '@getvitops/utils/turnstile';

export const SESSION_TTL_MS = 60 * 60 * 1000;
/** Set by a process that holds a minted session, so the processes it starts reuse it. */
export const SESSION_ACTIVE = 'VITOPS_CF_SESSION_ACTIVE';

export interface CloudflareSession {
  token: string;
  accountId?: string | undefined;
  /** True when this run minted the token (and will revoke it). */
  minted: boolean;
  plan?: TokenPlan | undefined;
  /** Why a permission is not on the token (a Cloudflare rename), for the operator. */
  warnings: string[];
  close(): Promise<void>;
}

export const bootstrapToken = (): string | undefined =>
  process.env['VITOPS_CF_BOOTSTRAP_TOKEN'] || undefined;

export interface SessionDeps {
  fetchImpl?: typeof fetch;
  env?: NodeJS.ProcessEnv;
  now?: () => number;
}

/**
 * Open a session. Returns `undefined` when there is no credential at all. Throws on a bootstrap
 * token that cannot mint (its message names the missing permission).
 */
export async function openCloudflareSession(
  deps: SessionDeps = {},
): Promise<CloudflareSession | undefined> {
  const env = deps.env ?? process.env;
  const fetchImpl = deps.fetchImpl ?? fetch;
  const boot = env['VITOPS_CF_BOOTSTRAP_TOKEN'] || undefined;
  const existing = env['CLOUDFLARE_API_TOKEN'] || undefined;

  // `vitops setup` mints once and its child steps inherit that token: they must not mint again.
  if (!boot || env[SESSION_ACTIVE])
    return existing
      ? {
          token: existing,
          accountId: env['CLOUDFLARE_ACCOUNT_ID'] || undefined,
          minted: false,
          warnings: [],
          close: async () => {},
        }
      : undefined;

  const acct = await resolveAccountId(boot, env['CLOUDFLARE_ACCOUNT_ID'] || undefined, fetchImpl);
  if (!acct.ok) throw new Error(`Cloudflare account: ${acct.message}`);
  const accountId = acct.accountId!;

  const groups = await listPermissionGroups(boot, fetchImpl, { accountId });
  if (!groups.ok || !groups.bootstrap)
    throw new Error(`reading permission groups: ${groups.message}`);
  const minter = groups.bootstrap;
  const plan = planToken('session', { accountId, zoneIds: 'all', groups: groups.groups });
  if (plan.policies.length === 0)
    throw new Error('none of the permissions a session token needs are available to this account');

  const minted = await mintToken(
    minter,
    {
      name: `vitops session ${new Date((deps.now ?? Date.now)()).toISOString().slice(0, 16)}Z`,
      policies: plan.policies,
      expiresInMs: SESSION_TTL_MS,
    },
    fetchImpl,
    deps.now,
  );
  if (!minted.ok || !minted.token) throw new Error(`minting a session token: ${minted.message}`);
  const token: MintedToken = minted.token;

  const previous = { token: env['CLOUDFLARE_API_TOKEN'], account: env['CLOUDFLARE_ACCOUNT_ID'] };
  env['CLOUDFLARE_API_TOKEN'] = token.value;
  env['CLOUDFLARE_ACCOUNT_ID'] = accountId;
  env[SESSION_ACTIVE] = '1';

  let closed = false;
  return {
    token: token.value,
    accountId,
    minted: true,
    plan,
    warnings: plan.missing.map(
      (m) => `permission group "${m}" not found — that scope is not on the token`,
    ),
    async close() {
      if (closed) return;
      closed = true;
      delete env[SESSION_ACTIVE];
      if (previous.token === undefined) delete env['CLOUDFLARE_API_TOKEN'];
      else env['CLOUDFLARE_API_TOKEN'] = previous.token;
      if (previous.account === undefined) delete env['CLOUDFLARE_ACCOUNT_ID'];
      else env['CLOUDFLARE_ACCOUNT_ID'] = previous.account;
      const r = await revokeToken(minter, token.id, fetchImpl);
      if (!r.ok)
        console.error(`! could not revoke the session token (${r.message}); it expires in an hour`);
    },
  };
}

class ExitSignal extends Error {
  constructor(readonly code: number) {
    super(`exit ${code}`);
  }
}

/**
 * Run `fn` with a session, always revoking it, including on `process.exit`, SIGINT and thrown errors.
 *
 * Commands here end failures with `process.exit(1)`, which would skip a `finally` and leave the
 * session token live until its hour is up. While a *minted* session is open, `process.exit` is
 * therefore turned into a throw, caught here, and replayed after the revoke has been awaited.
 */
export async function withCloudflareSession<T>(
  fn: (session: CloudflareSession | undefined) => Promise<T>,
  deps: SessionDeps = {},
): Promise<T> {
  const session = await openCloudflareSession(deps);
  if (!session?.minted) return fn(session);

  const realExit = process.exit.bind(process);
  process.exit = ((code?: number | string | null) => {
    throw new ExitSignal(Number(code ?? process.exitCode ?? 0));
  }) as typeof process.exit;
  const onSignal = () => {
    void session.close().finally(() => realExit(130));
  };
  process.once('SIGINT', onSignal);
  process.once('SIGTERM', onSignal);
  let exitCode: number | undefined;
  try {
    return await fn(session);
  } catch (err) {
    if (err instanceof ExitSignal) exitCode = err.code;
    else throw err;
    return undefined as T;
  } finally {
    process.off('SIGINT', onSignal);
    process.off('SIGTERM', onSignal);
    process.exit = realExit as typeof process.exit;
    await session.close();
    if (exitCode !== undefined) realExit(exitCode);
  }
}

/**
 * Mint the long-lived CI token and return its value (for `gh secret set`, on stdin).
 *
 * Narrower than the session token and with no expiry, because CI keeps it. Its zone-scoped
 * permissions are pinned to the zones the site's hostnames resolve to *right now*: when the
 * client's zone is not in the account yet there is nothing to pin, those permissions are left off
 * and reported in `deferredScopes`, and `vitops hosting setup --refresh-token` mints the full set
 * once the zone exists. A deploy to `workers.dev` needs none of them.
 */
export async function mintCiToken(opts: {
  accountId: string;
  /** A token that can read zones (the session token). */
  readToken: string;
  /** Hostnames the site will serve; `workers.dev` names are ignored. */
  hosts: string[];
  fetchImpl?: typeof fetch;
  now?: () => number;
}): Promise<{ ok: boolean; value?: string; plan?: TokenPlan; message?: string | undefined }> {
  const boot = bootstrapToken();
  if (!boot) return { ok: false, message: 'VITOPS_CF_BOOTSTRAP_TOKEN is not set' };
  const fetchImpl = opts.fetchImpl ?? fetch;
  const groups = await listPermissionGroups(boot, fetchImpl, { accountId: opts.accountId });
  if (!groups.ok || !groups.bootstrap)
    return { ok: false, message: `reading permission groups: ${groups.message}` };

  const zoneIds = new Set<string>();
  for (const host of opts.hosts.filter((h) => !h.endsWith('.workers.dev'))) {
    const z = await findZoneForHost(opts.readToken, host, fetchImpl);
    if (z.zoneId) zoneIds.add(z.zoneId);
  }
  const plan = planToken('ci', {
    accountId: opts.accountId,
    zoneIds: [...zoneIds],
    groups: groups.groups,
  });
  const minted = await mintToken(
    groups.bootstrap,
    {
      name: `vitops ci ${new Date((opts.now ?? Date.now)()).toISOString().slice(0, 10)}`,
      policies: plan.policies,
    },
    fetchImpl,
    opts.now,
  );
  return minted.ok && minted.token
    ? { ok: true, value: minted.token.value, plan }
    : { ok: false, plan, message: minted.message };
}
