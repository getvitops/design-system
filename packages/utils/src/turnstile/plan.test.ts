import { describe, expect, it } from 'vite-plus/test';
import {
  addWidgetDomains,
  createWidget,
  deriveDomains,
  hasDrift,
  listWidgets,
  patchSiteKey,
  plan,
  rotateWidgetSecret,
} from './index.ts';
import { resolveAccountId } from './cloudflare.ts';

const setup = { name: 'Example', domains: ['example.com'] };
const widget = {
  sitekey: '0xKEY12345',
  name: 'Example',
  domains: ['example.com'],
  mode: 'managed',
};

describe('plan', () => {
  it('creates a widget and writes the key when none exists', () => {
    const p = plan(setup, { accountId: 'a', widgets: [] });
    expect(p.widget.action).toBe('create');
    expect(p.config.action).toBe('create');
    expect(hasDrift(p)).toBe(true);
  });

  it('is a no-op once the widget exists and the key is in the config', () => {
    const p = plan({ ...setup, siteKey: '0xKEY12345' }, { accountId: 'a', widgets: [widget] });
    expect(p.widget.action).toBe('skip');
    expect(p.config.action).toBe('skip');
    expect(hasDrift(p)).toBe(false);
  });

  it('adopts an existing widget by domain instead of creating a second one', () => {
    const p = plan(setup, { accountId: 'a', widgets: [widget] });
    expect(p.widget.action).toBe('skip');
    expect(p.config).toMatchObject({ action: 'create' });
    expect(p.adopt?.sitekey).toBe('0xKEY12345');
  });

  it('treats a subdomain as covered by its parent widget', () => {
    const p = plan(
      { ...setup, domains: ['dev.example.com'] },
      { accountId: 'a', widgets: [widget] },
    );
    expect(p.widget.action).toBe('skip');
  });

  it('blocks on a configured key that no widget in the account owns', () => {
    const p = plan({ ...setup, siteKey: '0xOTHER000' }, { accountId: 'a', widgets: [widget] });
    expect(p.widget.action).toBe('blocked');
    expect(p.widget.detail).toContain('0xOTHER000');
  });

  it('blocks with no hostnames, too many hostnames, or no account', () => {
    expect(plan({ ...setup, domains: [] }, { accountId: 'a', widgets: [] }).widget.action).toBe(
      'blocked',
    );
    const many = Array.from({ length: 11 }, (_, i) => `d${i}.example.com`);
    expect(plan({ ...setup, domains: many }, { accountId: 'a', widgets: [] }).widget.action).toBe(
      'blocked',
    );
    expect(plan(setup, { widgets: [] }).widget.action).toBe('blocked');
  });

  it('says where the secret goes, and never claims to write it', () => {
    const p = plan(setup, { accountId: 'a', widgets: [] });
    expect(p.reminders.join(' ')).toContain('wrangler secret put VITOPS_TURNSTILE_SECRET');
    expect(p.reminders.join(' ')).toContain('never written to vitops.json');
    expect(p.secret.action).toBe('create');
  });

  it("leaves an existing widget's secret alone unless asked to rotate it", () => {
    const p = plan(setup, { accountId: 'a', widgets: [widget] });
    expect(p.secret.action).toBe('skip');
    expect(p.reminders.join(' ')).toContain('--rotate-secret');
    const r = plan(
      { ...setup, siteKey: '0xKEY12345', rotate: true },
      { accountId: 'a', widgets: [widget] },
    );
    expect(r.secret.action).toBe('update');
    expect(hasDrift(r)).toBe(false);
  });

  it('reports an unreadable account instead of proposing a widget', () => {
    const p = plan(setup, {
      accountId: 'a',
      widgets: [],
      unreadable: '10000 Authentication error',
    });
    expect(p.widget.action).toBe('blocked');
    expect(p.widget.detail).toContain('10000 Authentication error');
    expect(hasDrift(p)).toBe(true);
  });
});

describe('deriveDomains', () => {
  it('collapses subdomains under a parent and skips localhost', () => {
    expect(
      deriveDomains({
        domains: { canonical: 'https://Example.com/' },
        environments: {
          production: { url: 'https://example.com' },
          dev: { url: 'https://dev.example.com' },
          local: { url: 'http://localhost:4321' },
        },
      }),
    ).toEqual(['example.com']);
  });

  it('covers the domain, its workers.dev hostnames and the not-yet-created stage one', () => {
    expect(
      deriveDomains({
        domains: { canonical: 'https://acme.ca' },
        environments: {
          production: { url: 'https://acme.ca', defaultUrl: 'https://acme.team.workers.dev' },
        },
      }).sort(),
    ).toEqual(['acme-stage.team.workers.dev', 'acme.ca', 'acme.team.workers.dev']);
  });

  it('adds no stage hostname for a default URL that is not on workers.dev', () => {
    expect(
      deriveDomains({
        environments: { production: { url: 'https://acme.ca', defaultUrl: 'https://x.pages.dev' } },
      }).sort(),
    ).toEqual(['acme.ca', 'x.pages.dev']);
  });
});

describe('patchSiteKey', () => {
  it('merges only site.security.turnstile.siteKey', () => {
    const raw = { organization: { name: 'x' }, site: { security: { other: 1 }, seo: {} } };
    expect(patchSiteKey(raw, '0xK')).toEqual({
      organization: { name: 'x' },
      site: { security: { other: 1, turnstile: { siteKey: '0xK' } }, seo: {} },
    });
  });
});

describe('executor request shapes', () => {
  const ok = (result: unknown, info?: object) =>
    new Response(JSON.stringify({ success: true, result, ...(info ? { result_info: info } : {}) }));

  it('creates a managed widget and returns the one-time secret', async () => {
    let seen: { url: string; init: RequestInit } | undefined;
    const fetchImpl = (async (url: string, init: RequestInit) => {
      seen = { url, init };
      return ok({ sitekey: '0xNEW', secret: 'sek' });
    }) as unknown as typeof fetch;
    const r = await createWidget('tok', 'acct', { name: 'N', domains: ['example.com'] }, fetchImpl);
    expect(r).toEqual({ ok: true, sitekey: '0xNEW', secret: 'sek' });
    expect(seen!.url).toBe('https://api.cloudflare.com/client/v4/accounts/acct/challenges/widgets');
    expect(JSON.parse(seen!.init.body as string)).toEqual({
      name: 'N',
      domains: ['example.com'],
      mode: 'managed',
    });
  });

  it('rotates with the grace period, never invalidating immediately', async () => {
    let seen: { url: string; init: RequestInit } | undefined;
    const fetchImpl = (async (url: string, init: RequestInit) => {
      seen = { url, init };
      return ok({ sitekey: '0xKEY', secret: 'fresh' });
    }) as unknown as typeof fetch;
    const r = await rotateWidgetSecret('tok', 'acct', '0xKEY', fetchImpl);
    expect(r).toEqual({ ok: true, secret: 'fresh' });
    expect(seen!.url).toBe(
      'https://api.cloudflare.com/client/v4/accounts/acct/challenges/widgets/0xKEY/rotate_secret',
    );
    expect(JSON.parse(seen!.init.body as string)).toEqual({ invalidate_immediately: false });
  });

  it('names the missing permission on a 403', async () => {
    const fetchImpl = (async () =>
      new Response(JSON.stringify({ success: false, errors: [{ code: 10000, message: 'Auth' }] }), {
        status: 403,
      })) as unknown as typeof fetch;
    const r = await listWidgets('tok', 'acct', fetchImpl);
    expect(r.ok).toBe(false);
    expect(r.message).toContain('Account > Turnstile > Edit');
  });

  it('follows pagination', async () => {
    const pages: string[] = [];
    const fetchImpl = (async (url: string) => {
      pages.push(url);
      return url.includes('?page=1&')
        ? ok([widget], { page: 1, per_page: 1, total_count: 2 })
        : ok([{ ...widget, sitekey: '0xTWO' }], { page: 2, per_page: 1, total_count: 2 });
    }) as unknown as typeof fetch;
    const r = await listWidgets('tok', 'acct', fetchImpl);
    expect(r.widgets.map((w) => w.sitekey)).toEqual(['0xKEY12345', '0xTWO']);
  });

  it('prefers an explicit account id and refuses to guess among several', async () => {
    expect(await resolveAccountId('t', 'given')).toEqual({ ok: true, accountId: 'given' });
    const fetchImpl = (async () =>
      ok([
        { id: 'a', name: 'A' },
        { id: 'b', name: 'B' },
      ])) as unknown as typeof fetch;
    const r = await resolveAccountId('t', undefined, fetchImpl);
    expect(r.ok).toBe(false);
    expect(r.message).toContain('CLOUDFLARE_ACCOUNT_ID');
  });
});

describe('extending an existing widget', () => {
  const siteKey = '0xKEY12345';
  it('plans an update that keeps the existing hostnames and adds the new ones', () => {
    const p = plan(
      {
        name: 'Example',
        siteKey,
        domains: ['example.com', 'stage.example.com', 'acme.team.workers.dev'],
      },
      { accountId: 'a', widgets: [widget] },
    );
    // stage.example.com is covered as a subdomain; the workers.dev name is not.
    expect(p.widget.action).toBe('update');
    expect(p.widget.detail).toContain('acme.team.workers.dev');
    expect(p.domains).toEqual(['example.com', 'acme.team.workers.dev']);
    expect(hasDrift(p)).toBe(true);
  });

  it('blocks rather than exceed ten hostnames', () => {
    const many = { ...widget, domains: Array.from({ length: 10 }, (_, i) => `d${i}.example`) };
    const p = plan(
      { name: 'x', siteKey, domains: ['new.example'] },
      { accountId: 'a', widgets: [{ ...many, sitekey: siteKey }] },
    );
    expect(p.widget.action).toBe('blocked');
  });
});

describe('addWidgetDomains', () => {
  const j = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
  it('PUTs the union with name and mode carried over', async () => {
    const calls: { method: string; body?: unknown }[] = [];
    const r = await addWidgetDomains('t', 'a', '0xK', ['new.dev'], async (_u, init) => {
      calls.push({
        method: init?.method ?? 'GET',
        body: init?.body ? JSON.parse(String(init.body)) : undefined,
      });
      return init?.method === 'PUT'
        ? j({ success: true, result: {} })
        : j({ success: true, result: { name: 'W', mode: 'invisible', domains: ['kept.com'] } });
    });
    expect(r).toEqual({ ok: true, domains: ['kept.com', 'new.dev'] });
    expect(calls[1]).toEqual({
      method: 'PUT',
      body: { name: 'W', mode: 'invisible', domains: ['kept.com', 'new.dev'] },
    });
  });

  it('refuses past ten hostnames without calling PUT', async () => {
    const methods: string[] = [];
    const r = await addWidgetDomains('t', 'a', '0xK', ['x.dev'], async (_u, init) => {
      methods.push(init?.method ?? 'GET');
      return j({
        success: true,
        result: {
          name: 'W',
          mode: 'managed',
          domains: Array.from({ length: 10 }, (_, i) => `d${i}.com`),
        },
      });
    });
    expect(r.ok).toBe(false);
    expect(methods).toEqual(['GET']);
  });
});
