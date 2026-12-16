/**
 * Minting Cloudflare API tokens from one agency **bootstrap** token.
 *
 * The bootstrap token carries a single permission, "API Tokens: Edit". It may be **user-owned**
 * (User > API Tokens > Edit, minting through `/user/tokens`) or **account-owned** (Account >
 * Account API Tokens > Edit, minting through `/accounts/<id>/tokens`). An account-owned token
 * cannot call the user endpoints at all (9109 "Valid user-level authentication not found"), so
 * `listPermissionGroups` tries the user endpoint and, given an account id, falls back to the
 * account one; it returns the base it settled on, and minting and revoking reuse it. With it a run
 * mints:
 *
 * - a **session** token: every scope onboarding needs, expiring in an hour, held in memory and
 *   revoked when the run ends (the expiry is the backstop if the process dies first);
 * - a **CI** token: the few scopes a deploy needs, no expiry, stored once as a repo secret.
 *
 * Split like `plan.ts`: `planToken` decides which policies a token gets from the live permission
 * group list (pure); `mintToken`/`revokeToken`/`listPermissionGroups` execute. A permission
 * group Cloudflare no longer names that way is *reported*, not guessed at, so a rename shows up as
 * a clear "missing: X" instead of a token that quietly lacks a scope.
 *
 * Zone-scoped permissions need a zone id. A client whose domain is not in the account yet has
 * none, so those permissions are left off and reported as `deferredScopes`: the same run, repeated
 * after the zone exists, mints the full set.
 */

const API = 'https://api.cloudflare.com/client/v4';

export type TokenPurpose = 'session' | 'ci';

interface Requirement {
  /** Acceptable permission group names, preferred first (Cloudflare has renamed some). */
  names: string[];
  scope: 'account' | 'zone';
}

const SESSION: Requirement[] = [
  { names: ['Workers Scripts Write'], scope: 'account' },
  { names: ['D1 Write'], scope: 'account' },
  { names: ['Workers R2 Storage Write'], scope: 'account' },
  { names: ['Turnstile Sites Write', 'Account Settings Write'], scope: 'account' },
  { names: ['Account Settings Read'], scope: 'account' },
  { names: ['Zone Read'], scope: 'zone' },
  { names: ['DNS Write'], scope: 'zone' },
  { names: ['Workers Routes Write'], scope: 'zone' },
  { names: ['Email Sending Write'], scope: 'zone' },
  // The canonical-host Redirect Rule (`vitops domain setup`). Cloudflare's docs name it both ways.
  {
    names: ['Single Redirect Write', 'Single Redirect Edit', 'Dynamic URL Redirects Write'],
    scope: 'zone',
  },
];

const CI: Requirement[] = [
  { names: ['Workers Scripts Write'], scope: 'account' },
  { names: ['D1 Write'], scope: 'account' },
  { names: ['Workers R2 Storage Write'], scope: 'account' },
  { names: ['Account Settings Read'], scope: 'account' },
  { names: ['Zone Read'], scope: 'zone' },
  { names: ['Workers Routes Write'], scope: 'zone' },
  // So CI's `vitops email check` actually checks instead of reporting "not checked".
  { names: ['Email Sending Read'], scope: 'zone' },
];

export const TOKEN_REQUIREMENTS: Record<TokenPurpose, Requirement[]> = { session: SESSION, ci: CI };

/** Where a bootstrap token mints: `/user/tokens` or `/accounts/<id>/tokens`. */
export type TokenBase = string;
export const USER_TOKENS: TokenBase = '/user/tokens';
export const accountTokens = (accountId: string): TokenBase =>
  `/accounts/${encodeURIComponent(accountId)}/tokens`;

/** A bootstrap token and the endpoint family it mints through. A bare string is user-owned. */
export type Bootstrap = string | { token: string; base: TokenBase };
const creds = (b: Bootstrap): { token: string; base: TokenBase } =>
  typeof b === 'string' ? { token: b, base: USER_TOKENS } : b;

/** Cloudflare's code for "this endpoint needs a user, and the token is account-owned". */
const USER_AUTH_NOT_FOUND = 9109;

export const BOOTSTRAP_HINT =
  'the bootstrap token needs User > API Tokens > Edit (user-owned), or Account > Account API ' +
  'Tokens > Edit (account-owned, with CLOUDFLARE_ACCOUNT_ID set)';

export interface PermissionGroup {
  id: string;
  name: string;
}

export interface TokenPolicy {
  effect: 'allow';
  resources: Record<string, string | Record<string, string>>;
  permission_groups: { id: string }[];
}

export interface TokenPlan {
  /** The request body for `POST <base>`, minus the name and expiry. */
  policies: TokenPolicy[];
  /** Permissions requested, by the group name that matched. */
  granted: string[];
  /** Permissions whose group name Cloudflare does not list: a rename, or a plan without it. */
  missing: string[];
  /** Zone-scoped permissions left off because the site's zone is not in the account yet. */
  deferredScopes: string[];
}

export interface TokenFacts {
  accountId: string;
  /**
   * Zone ids the token may touch, or `'all'` for every zone in the account (the session token:
   * it must be able to read a zone it has not been told about yet). Empty means the client's zone
   * is not in the account yet.
   */
  zoneIds: string[] | 'all';
  groups: PermissionGroup[];
}

/** Decide a token's policies from the live permission group list. Pure. */
export function planToken(purpose: TokenPurpose, facts: TokenFacts): TokenPlan {
  const byName = new Map(facts.groups.map((g) => [g.name.toLowerCase(), g]));
  const account: PermissionGroup[] = [];
  const zone: PermissionGroup[] = [];
  const granted: string[] = [];
  const missing: string[] = [];
  const deferredScopes: string[] = [];

  for (const req of TOKEN_REQUIREMENTS[purpose]) {
    const group = req.names.map((n) => byName.get(n.toLowerCase())).find(Boolean);
    if (!group) {
      missing.push(req.names[0]!);
      continue;
    }
    if (req.scope === 'zone' && Array.isArray(facts.zoneIds) && facts.zoneIds.length === 0) {
      deferredScopes.push(group.name);
      continue;
    }
    (req.scope === 'zone' ? zone : account).push(group);
    granted.push(group.name);
  }

  const policies: TokenPolicy[] = [];
  if (account.length)
    policies.push({
      effect: 'allow',
      resources: { [`com.cloudflare.api.account.${facts.accountId}`]: '*' },
      permission_groups: account.map((g) => ({ id: g.id })),
    });
  if (zone.length)
    policies.push({
      effect: 'allow',
      resources:
        facts.zoneIds === 'all'
          ? {
              [`com.cloudflare.api.account.${facts.accountId}`]: {
                'com.cloudflare.api.account.zone.*': '*',
              },
            }
          : Object.fromEntries(
              facts.zoneIds.map((id) => [`com.cloudflare.api.account.zone.${id}`, '*']),
            ),
      permission_groups: zone.map((g) => ({ id: g.id })),
    });
  return { policies, granted, missing, deferredScopes };
}

interface Envelope<T> {
  success: boolean;
  errors?: { code: number; message: string }[];
  result?: T;
}

async function call<T>(
  fetchImpl: typeof fetch,
  token: string,
  path: string,
  init: RequestInit = {},
): Promise<{ ok: boolean; result?: T; message?: string; code?: number | undefined }> {
  try {
    const res = await fetchImpl(`${API}${path}`, {
      ...init,
      headers: {
        authorization: `Bearer ${token}`,
        ...(init.body ? { 'content-type': 'application/json' } : {}),
      },
    });
    const body = (await res.json().catch(() => ({ success: false }))) as Envelope<T>;
    if (!res.ok || !body.success) {
      const first = body.errors?.[0];
      return {
        ok: false,
        code: first?.code,
        message: first ? `${first.code} ${first.message}` : `HTTP ${res.status}`,
      };
    }
    return { ok: true, result: body.result as T };
  } catch (err) {
    return { ok: false, message: (err as Error).message };
  }
}

/**
 * The permission groups the bootstrap token can grant, and the endpoint family it mints through.
 * Tries the user endpoint first; an account-owned token is refused there with 9109, and with an
 * `accountId` the account endpoint is tried instead. Pass the returned `bootstrap` to `mintToken`
 * and `revokeToken`.
 */
export async function listPermissionGroups(
  bootstrap: Bootstrap,
  fetchImpl: typeof fetch = fetch,
  opts: { accountId?: string | undefined } = {},
): Promise<{
  ok: boolean;
  groups: PermissionGroup[];
  bootstrap?: { token: string; base: TokenBase } | undefined;
  message?: string | undefined;
}> {
  const { token, base } = creds(bootstrap);
  let r = await call<PermissionGroup[]>(fetchImpl, token, `${base}/permission_groups`);
  let used = base;
  if (!r.ok && r.code === USER_AUTH_NOT_FOUND && base === USER_TOKENS) {
    if (!opts.accountId)
      return {
        ok: false,
        groups: [],
        message: `${r.message} — this looks like an account-owned token: set CLOUDFLARE_ACCOUNT_ID so it mints through the account's endpoint`,
      };
    used = accountTokens(opts.accountId);
    r = await call<PermissionGroup[]>(fetchImpl, token, `${used}/permission_groups`);
  }
  return r.ok
    ? {
        ok: true,
        groups: (r.result ?? []).map((g) => ({ id: g.id, name: g.name })),
        bootstrap: { token, base: used },
      }
    : { ok: false, groups: [], message: `${r.message} (${BOOTSTRAP_HINT})` };
}

export interface MintedToken {
  id: string;
  /** The secret. Shown by Cloudflare once; never log it or write it to a file. */
  value: string;
  expiresOn?: string | undefined;
}

/** Create a token. `expiresInMs` omitted means no expiry (the CI token). */
export async function mintToken(
  bootstrap: Bootstrap,
  spec: { name: string; policies: TokenPolicy[]; expiresInMs?: number | undefined },
  fetchImpl: typeof fetch = fetch,
  now: () => number = Date.now,
): Promise<{ ok: boolean; token?: MintedToken; message?: string | undefined }> {
  const expiresOn =
    spec.expiresInMs === undefined
      ? undefined
      : new Date(now() + spec.expiresInMs).toISOString().replace(/\.\d{3}Z$/, 'Z');
  const { token, base } = creds(bootstrap);
  const r = await call<{ id: string; value: string; expires_on?: string }>(fetchImpl, token, base, {
    method: 'POST',
    body: JSON.stringify({
      name: spec.name,
      policies: spec.policies,
      ...(expiresOn ? { expires_on: expiresOn } : {}),
    }),
  });
  if (!r.ok || !r.result?.value)
    return {
      ok: false,
      message: `${r.message ?? 'no token returned'} (${BOOTSTRAP_HINT})`,
    };
  return {
    ok: true,
    token: { id: r.result.id, value: r.result.value, expiresOn: r.result.expires_on },
  };
}

/** Revoke a token the run minted. Never throws: a failure is reported, expiry is the backstop. */
export async function revokeToken(
  bootstrap: Bootstrap,
  id: string,
  fetchImpl: typeof fetch = fetch,
): Promise<{ ok: boolean; message?: string | undefined }> {
  const { token, base } = creds(bootstrap);
  const r = await call<unknown>(fetchImpl, token, `${base}/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  return r.ok ? { ok: true } : { ok: false, message: r.message };
}
