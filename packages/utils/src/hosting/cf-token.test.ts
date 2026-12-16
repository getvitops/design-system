import { describe, expect, it } from 'vitest';
import { listPermissionGroups, mintToken, planToken, revokeToken } from './cf-token.ts';
import { putWorkerSecret, putWorkerSecrets, workerNames } from './worker-secrets.ts';

const groups = [
  'Workers Scripts Write',
  'D1 Write',
  'Workers R2 Storage Write',
  'Turnstile Sites Write',
  'Account Settings Read',
  'Zone Read',
  'DNS Write',
  'Workers Routes Write',
  'Email Sending Write',
  'Email Sending Read',
  // Older accounts list the redirect-rules permission under its previous name.
  'Dynamic URL Redirects Write',
].map((name, i) => ({ id: `g${i}`, name }));

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

describe('planToken', () => {
  it('grants the redirect-rules permission under whichever name the account lists', () => {
    const p = planToken('session', { accountId: 'acc', zoneIds: 'all', groups });
    expect(p.granted).toContain('Dynamic URL Redirects Write');
  });

  it('session token: account policy plus an all-zones policy', () => {
    const p = planToken('session', { accountId: 'acc', zoneIds: 'all', groups });
    expect(p.missing).toEqual([]);
    expect(p.deferredScopes).toEqual([]);
    expect(p.policies).toHaveLength(2);
    expect(p.policies[0]!.resources).toEqual({ 'com.cloudflare.api.account.acc': '*' });
    expect(p.policies[1]!.resources).toEqual({
      'com.cloudflare.api.account.acc': { 'com.cloudflare.api.account.zone.*': '*' },
    });
  });

  it('ci token: pinned to the given zone ids, includes Email Sending Read', () => {
    const p = planToken('ci', { accountId: 'acc', zoneIds: ['z1'], groups });
    expect(p.granted).toContain('Email Sending Read');
    expect(p.granted).not.toContain('DNS Write');
    expect(p.policies[1]!.resources).toEqual({ 'com.cloudflare.api.account.zone.z1': '*' });
  });

  it('defers zone scopes while the zone is not in the account', () => {
    const p = planToken('ci', { accountId: 'acc', zoneIds: [], groups });
    expect(p.policies).toHaveLength(1);
    expect(p.deferredScopes).toEqual(['Zone Read', 'Workers Routes Write', 'Email Sending Read']);
  });

  it('reports a permission group Cloudflare does not list instead of guessing', () => {
    const p = planToken('session', {
      accountId: 'acc',
      zoneIds: 'all',
      groups: groups.filter((g) => g.name !== 'D1 Write'),
    });
    expect(p.missing).toEqual(['D1 Write']);
    expect(p.granted).not.toContain('D1 Write');
  });

  it('falls back to the alternate Turnstile group name', () => {
    const p = planToken('session', {
      accountId: 'acc',
      zoneIds: 'all',
      groups: [
        ...groups.filter((g) => g.name !== 'Turnstile Sites Write'),
        { id: 'alt', name: 'Account Settings Write' },
      ],
    });
    expect(p.granted).toContain('Account Settings Write');
  });
});

describe('token executor', () => {
  it('lists permission groups', async () => {
    const r = await listPermissionGroups('boot', async () =>
      json({ success: true, result: groups }),
    );
    expect(r.groups).toHaveLength(groups.length);
  });

  it('mints with a one-hour expiry and the bootstrap bearer', async () => {
    let seen: { url: string; init: RequestInit } | undefined;
    const now = Date.UTC(2026, 11, 5, 12, 0, 0);
    const r = await mintToken(
      'boot',
      { name: 'vitops session', policies: [], expiresInMs: 3_600_000 },
      async (url, init) => {
        seen = { url: String(url), init: init! };
        return json({ success: true, result: { id: 't1', value: 'secret', expires_on: 'x' } });
      },
      () => now,
    );
    expect(r.token?.value).toBe('secret');
    expect(seen!.url).toMatch(/\/user\/tokens$/);
    expect((seen!.init.headers as Record<string, string>).authorization).toBe('Bearer boot');
    expect(JSON.parse(String(seen!.init.body)).expires_on).toBe('2026-12-05T13:00:00Z');
  });

  it('a ci token carries no expires_on', async () => {
    let body: Record<string, unknown> = {};
    await mintToken('boot', { name: 'ci', policies: [] }, async (_u, init) => {
      body = JSON.parse(String(init!.body));
      return json({ success: true, result: { id: 't', value: 'v' } });
    });
    expect(body).not.toHaveProperty('expires_on');
  });

  it('names the missing bootstrap permission on a 403', async () => {
    const r = await mintToken('boot', { name: 'x', policies: [] }, async () =>
      json({ success: false, errors: [{ code: 9109, message: 'Unauthorized' }] }, 403),
    );
    expect(r.ok).toBe(false);
    expect(r.message).toContain('API Tokens > Edit');
  });

  it('falls back to the account endpoints for an account-owned bootstrap token', async () => {
    const urls: string[] = [];
    const fetchImpl = (async (url: string) => {
      urls.push(String(url));
      return String(url).includes('/user/')
        ? json(
            {
              success: false,
              errors: [{ code: 9109, message: 'Valid user-level authentication not found' }],
            },
            403,
          )
        : json({ success: true, result: groups });
    }) as unknown as typeof fetch;
    const r = await listPermissionGroups('boot', fetchImpl, { accountId: 'acc' });
    expect(r.ok).toBe(true);
    expect(r.bootstrap).toEqual({ token: 'boot', base: '/accounts/acc/tokens' });
    expect(urls.at(-1)).toMatch(/\/accounts\/acc\/tokens\/permission_groups$/);

    let minted = '';
    await mintToken(r.bootstrap!, { name: 'x', policies: [] }, async (url) => {
      minted = String(url);
      return json({ success: true, result: { id: 't', value: 'v' } });
    });
    expect(minted).toMatch(/\/accounts\/acc\/tokens$/);
    let revoked = '';
    await revokeToken(r.bootstrap!, 't', async (url) => {
      revoked = String(url);
      return json({ success: true, result: {} });
    });
    expect(revoked).toMatch(/\/accounts\/acc\/tokens\/t$/);
  });

  it('asks for CLOUDFLARE_ACCOUNT_ID when an account-owned token has no account to fall back to', async () => {
    const r = await listPermissionGroups('boot', async () =>
      json({ success: false, errors: [{ code: 9109, message: 'Valid user-level' }] }, 403),
    );
    expect(r.ok).toBe(false);
    expect(r.message).toContain('CLOUDFLARE_ACCOUNT_ID');
  });

  it('a user-owned token stays on the user endpoints', async () => {
    const r = await listPermissionGroups(
      'boot',
      async () => json({ success: true, result: groups }),
      {
        accountId: 'acc',
      },
    );
    expect(r.bootstrap?.base).toBe('/user/tokens');
  });

  it('revokes by id and never throws', async () => {
    const ok = await revokeToken('boot', 't1', async () => json({ success: true, result: {} }));
    expect(ok.ok).toBe(true);
    const bad = await revokeToken('boot', 't1', async () => {
      throw new Error('offline');
    });
    expect(bad).toEqual({ ok: false, message: 'offline' });
  });
});

describe('worker secrets', () => {
  it('PUTs the secret as secret_text', async () => {
    let seen: { url: string; body: unknown } | undefined;
    const r = await putWorkerSecret('t', 'acc', 'site', 'S', 'v', async (url, init) => {
      seen = { url: String(url), body: JSON.parse(String(init!.body)) };
      return json({ success: true });
    });
    expect(r.ok).toBe(true);
    expect(seen!.url).toContain('/accounts/acc/workers/scripts/site/secrets');
    expect(seen!.body).toEqual({ name: 'S', text: 'v', type: 'secret_text' });
  });

  it('reports a worker that was never deployed as notDeployed, not a failure', async () => {
    const r = await putWorkerSecret('t', 'acc', 'site', 'S', 'v', async () =>
      json({ success: false, errors: [{ code: 10007, message: 'script not found' }] }, 404),
    );
    expect(r).toEqual({ worker: 'site', ok: false, notDeployed: true });
  });

  it('writes to every worker', async () => {
    const urls: string[] = [];
    const rs = await putWorkerSecrets(
      't',
      'acc',
      workerNames('site', { stage: true }),
      'S',
      'v',
      async (u) => {
        urls.push(String(u));
        return json({ success: true });
      },
    );
    expect(rs.map((r) => r.worker)).toEqual(['site', 'site-stage']);
    expect(urls[1]).toContain('/scripts/site-stage/');
  });

  it("names a dev-main site's -dev worker alongside production", () => {
    expect(workerNames('site', { dev: true })).toEqual(['site', 'site-dev']);
    expect(workerNames('site', { stage: true, dev: true })).toEqual([
      'site',
      'site-stage',
      'site-dev',
    ]);
    expect(workerNames('site')).toEqual(['site']);
  });
});
