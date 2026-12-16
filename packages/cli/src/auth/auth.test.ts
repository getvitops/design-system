import { describe, expect, it } from 'vitest';
import { buildAuthorizeUrl, exchangeCode, parseCallback, pkcePair, redirectUri } from './oauth.ts';
import { siteWorkers } from './secrets.ts';
import {
  mintCiToken,
  openCloudflareSession,
  SESSION_ACTIVE,
  withCloudflareSession,
} from './session.ts';

const req = {
  authorizeUrl: 'https://accounts.zoho.com/oauth/v2/auth',
  tokenUrl: 'https://accounts.zoho.com/oauth/v2/token',
  clientId: 'cid',
  clientSecret: 'sec',
  scopes: ['A.read', 'B.write'],
  extraParams: { access_type: 'offline', prompt: 'consent' },
  scopeSeparator: ',',
};

describe('oauth loopback pieces', () => {
  it('builds the authorize URL on the loopback redirect', () => {
    const u = new URL(buildAuthorizeUrl(req, 'st', 8976));
    expect(u.searchParams.get('redirect_uri')).toBe('http://127.0.0.1:8976/callback');
    expect(u.searchParams.get('scope')).toBe('A.read,B.write');
    expect(u.searchParams.get('access_type')).toBe('offline');
    expect(u.searchParams.get('state')).toBe('st');
    expect(u.searchParams.has('code_challenge')).toBe(false);
  });

  it('adds an S256 challenge when asked', () => {
    const { verifier, challenge } = pkcePair(Buffer.alloc(32, 1));
    const u = new URL(buildAuthorizeUrl(req, 'st', 1, challenge));
    expect(u.searchParams.get('code_challenge_method')).toBe('S256');
    expect(verifier).not.toBe(challenge);
  });

  it('accepts a matching callback, rejects a wrong state, ignores strays', () => {
    expect(parseCallback('/callback?code=abc&state=st', 'st')).toEqual({ ok: true, code: 'abc' });
    expect(parseCallback('/callback?code=abc&state=other', 'st')).toMatchObject({ ok: false });
    expect(parseCallback('/favicon.ico', 'st')).toMatchObject({ ok: false, ignore: true });
    expect(parseCallback('/callback?error=access_denied&state=st', 'st')).toMatchObject({
      ok: false,
      message: expect.stringContaining('access_denied'),
    });
  });

  it('exchanges the code for tokens', async () => {
    let body = '';
    const t = await exchangeCode(req, 'abc', 8976, undefined, async (_u, init) => {
      body = String(init!.body);
      return new Response(
        JSON.stringify({
          access_token: 'a',
          refresh_token: 'r',
          expires_in: 3600,
          api_domain: 'x',
        }),
      );
    });
    expect(t).toMatchObject({ accessToken: 'a', refreshToken: 'r', expiresIn: 3600 });
    expect(body).toContain('grant_type=authorization_code');
    expect(body).toContain(encodeURIComponent(redirectUri(8976)));
  });

  it('surfaces a failed exchange', async () => {
    await expect(
      exchangeCode(
        req,
        'x',
        1,
        undefined,
        async () => new Response(JSON.stringify({ error: 'invalid_code' }), { status: 400 }),
      ),
    ).rejects.toThrow(/invalid_code/);
  });
});

describe('cloudflare session', () => {
  const groups = ['Workers Scripts Write', 'D1 Write', 'Zone Read'].map((name, i) => ({
    id: `g${i}`,
    name,
  }));
  const ok = (result: unknown) => new Response(JSON.stringify({ success: true, result }));

  it('is a no-op around an existing CLOUDFLARE_API_TOKEN', async () => {
    const env = { CLOUDFLARE_API_TOKEN: 'have' } as NodeJS.ProcessEnv;
    const s = await openCloudflareSession({
      env,
      fetchImpl: async () => {
        throw new Error('no network');
      },
    });
    expect(s).toMatchObject({ token: 'have', minted: false });
  });

  it('is undefined with no credential at all', async () => {
    expect(await openCloudflareSession({ env: {} as NodeJS.ProcessEnv })).toBeUndefined();
  });

  it('mints, publishes to env, then revokes and restores', async () => {
    const calls: string[] = [];
    const env = {
      VITOPS_CF_BOOTSTRAP_TOKEN: 'boot',
      CLOUDFLARE_ACCOUNT_ID: 'acc',
    } as NodeJS.ProcessEnv;
    const s = await openCloudflareSession({
      env,
      fetchImpl: async (url, init) => {
        const u = String(url);
        calls.push(
          `${init?.method ?? 'GET'} ${u.replace('https://api.cloudflare.com/client/v4', '')}`,
        );
        if (u.endsWith('/permission_groups')) return ok(groups);
        if (init?.method === 'POST') return ok({ id: 'tok1', value: 'session-secret' });
        return ok({});
      },
    });
    expect(s?.minted).toBe(true);
    expect(env['CLOUDFLARE_API_TOKEN']).toBe('session-secret');
    expect(s?.warnings.length).toBeGreaterThan(0); // groups list is partial
    await s!.close();
    expect(env['CLOUDFLARE_API_TOKEN']).toBeUndefined();
    expect(calls).toContain('DELETE /user/tokens/tok1');
    await s!.close();
    expect(calls.filter((c) => c.startsWith('DELETE'))).toHaveLength(1);
  });

  it('throws a clear error when the bootstrap token cannot mint', async () => {
    const env = {
      VITOPS_CF_BOOTSTRAP_TOKEN: 'boot',
      CLOUDFLARE_ACCOUNT_ID: 'acc',
    } as NodeJS.ProcessEnv;
    await expect(
      openCloudflareSession({
        env,
        fetchImpl: async (url, init) =>
          String(url).endsWith('/permission_groups')
            ? ok(groups)
            : init?.method === 'POST'
              ? new Response(
                  JSON.stringify({ success: false, errors: [{ code: 9109, message: 'nope' }] }),
                  { status: 403 },
                )
              : ok({}),
      }),
    ).rejects.toThrow(/API Tokens > Edit/);
  });
});

describe('session reuse and exit handling', () => {
  const groups = [
    'Workers Scripts Write',
    'D1 Write',
    'Zone Read',
    'Workers Routes Write',
    'Email Sending Read',
  ].map((name, i) => ({ id: `g${i}`, name }));
  const ok = (result: unknown) => new Response(JSON.stringify({ success: true, result }));

  it('does not mint again when a parent already holds a session', async () => {
    const env = {
      VITOPS_CF_BOOTSTRAP_TOKEN: 'boot',
      CLOUDFLARE_API_TOKEN: 'parent-session',
      [SESSION_ACTIVE]: '1',
    } as NodeJS.ProcessEnv;
    const s = await openCloudflareSession({
      env,
      fetchImpl: async () => {
        throw new Error('must not mint');
      },
    });
    expect(s).toMatchObject({ token: 'parent-session', minted: false });
  });

  it('revokes the token even when the body calls process.exit', async () => {
    const calls: string[] = [];
    const env = {
      VITOPS_CF_BOOTSTRAP_TOKEN: 'boot',
      CLOUDFLARE_ACCOUNT_ID: 'acc',
    } as NodeJS.ProcessEnv;
    const exits: number[] = [];
    const original = process.exit;
    process.exit = ((code?: number) => {
      exits.push(Number(code));
    }) as typeof process.exit;
    try {
      await withCloudflareSession(
        async () => {
          process.exit(3);
          throw new Error('unreachable: exit must interrupt the body');
        },
        {
          env,
          fetchImpl: async (url, init) => {
            const u = String(url);
            calls.push(
              `${init?.method ?? 'GET'} ${u.replace('https://api.cloudflare.com/client/v4', '')}`,
            );
            if (u.endsWith('/permission_groups')) return ok(groups);
            if (init?.method === 'POST') return ok({ id: 'tok9', value: 'v' });
            return ok({});
          },
        },
      );
    } finally {
      process.exit = original;
    }
    expect(calls).toContain('DELETE /user/tokens/tok9');
    expect(exits).toEqual([3]);
  });
});

describe('mintCiToken', () => {
  const groups = [
    'Workers Scripts Write',
    'D1 Write',
    'Zone Read',
    'Workers Routes Write',
    'Email Sending Read',
  ].map((name, i) => ({ id: `g${i}`, name }));
  const ok = (result: unknown) => new Response(JSON.stringify({ success: true, result }));
  const run = (zones: { id: string }[]) => {
    const bodies: Record<string, unknown>[] = [];
    process.env['VITOPS_CF_BOOTSTRAP_TOKEN'] = 'boot';
    return {
      bodies,
      p: mintCiToken({
        accountId: 'acc',
        readToken: 'session',
        hosts: ['acme.ca', 'acme.team.workers.dev'],
        fetchImpl: async (url, init) => {
          const u = String(url);
          if (u.includes('/permission_groups')) return ok(groups);
          if (u.includes('/zones?')) return ok(zones);
          if (init?.method === 'POST') {
            bodies.push(JSON.parse(String(init.body)));
            return ok({ id: 'ci1', value: 'ci-secret' });
          }
          return ok({});
        },
      }),
    };
  };

  it('pins zone scopes to the zone that exists and never sets an expiry', async () => {
    const { p, bodies } = run([{ id: 'z1' }]);
    const r = await p;
    expect(r).toMatchObject({ ok: true, value: 'ci-secret' });
    expect(r.plan?.deferredScopes).toEqual([]);
    expect(bodies[0]).not.toHaveProperty('expires_on');
    expect(JSON.stringify(bodies[0])).toContain('com.cloudflare.api.account.zone.z1');
  });

  it('defers zone scopes while the zone is not in the account', async () => {
    const { p } = run([]);
    const r = await p;
    expect(r.ok).toBe(true);
    expect(r.plan?.deferredScopes).toContain('Zone Read');
  });
});

describe('siteWorkers', () => {
  it('reads stage from the environments it is given, not from a default file', () => {
    expect(siteWorkers('acme', { production: {}, stage: {} }, 'prod-first')).toEqual([
      'acme',
      'acme-stage',
    ]);
    expect(siteWorkers('acme', { production: {} }, 'prod-first')).toEqual(['acme']);
    expect(siteWorkers('acme', undefined, 'prod-first')).toEqual(['acme']);
  });
  it("includes a dev-main site's -dev worker", () => {
    expect(siteWorkers('acme', { production: {} }, 'dev-main')).toEqual(['acme', 'acme-dev']);
  });
});
