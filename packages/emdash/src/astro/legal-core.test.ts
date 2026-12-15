/**
 * The review state machine and the admin route. The invariant that matters: approval is bound to
 * the TEXT, so a document that reads differently afterwards is not "reviewed" any more, and a
 * click on a stale preview is refused rather than recorded.
 */
import { describe, expect, it, vi } from 'vite-plus/test';
import { defaultConfig } from '@getvitops/generator';
import type { Config } from '@getvitops/generator';
import {
  docForPath,
  legalConfig,
  legalDocument,
  legalForPath,
  legalStates,
  legalTranslations,
  needsReview,
  reviewKey,
  sha256,
  statusOf,
} from './legal-core.ts';
import { createLegalRoute } from '../legal-route.ts';
import { LEGAL_META_KEY, LEGAL_SETTINGS_KEY } from './legal-constants.ts';

function config(email = 'privacy@acme.example'): Config {
  return {
    designSystem: { themes: { default: defaultConfig() } },
    organization: { name: 'Acme', legalName: 'Acme Inc.', email },
    site: {
      defaultLocale: 'en',
      locales: { en: { name: 'English' } },
      environments: { production: { url: 'https://acme.example' } },
      domains: { canonical: 'https://acme.example' },
      legal: {
        privacyPolicy: { enabled: true, lastUpdated: '2026-08-01' },
        termsOfService: { enabled: true },
        accessibilityStatement: { enabled: true },
      },
    },
  } as unknown as Config;
}

describe('sha256', () => {
  it('matches the known vector', async () => {
    expect(await sha256('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
  });
});

describe('statusOf', () => {
  it('is unreviewed without a record, reviewed on a match, changed on a mismatch', () => {
    const rec = { hash: 'a', reviewedAt: '2026-11-01T00:00:00Z' };
    expect(statusOf('a', undefined)).toBe('unreviewed');
    expect(statusOf('a', rec)).toBe('reviewed');
    expect(statusOf('b', rec)).toBe('changed');
  });
});

describe('legalStates', () => {
  it('lists the enabled documents in the generator’s order, all unreviewed at first', async () => {
    const states = await legalStates(config(), {});
    expect(states.map((s) => s.doc)).toEqual(['privacy', 'terms', 'accessibility']);
    expect(states.every((s) => s.status === 'unreviewed')).toBe(true);
    expect(states[0]).toMatchObject({ path: '/privacy', title: 'Privacy Policy' });
    expect(needsReview(states)).toHaveLength(3);
  });

  it('keeps a review while the text is unchanged and drops it when the config changes the text', async () => {
    const [privacy] = await legalStates(config(), {});
    const records = {
      privacy: { hash: privacy!.hash, reviewedAt: '2026-11-01T00:00:00Z', reviewedBy: 'Alex' },
    };
    const same = await legalStates(config(), records);
    expect(same[0]).toMatchObject({ status: 'reviewed', reviewedBy: 'Alex' });
    expect(needsReview(same).map((s) => s.doc)).toEqual(['terms', 'accessibility']);

    const edited = await legalStates(config('someone-else@acme.example'), records);
    expect(edited[0]!.status).toBe('changed');
  });

  it('hashes the body, so the banner is not part of what was approved', async () => {
    const doc = await legalDocument(config(), 'privacy', {});
    const html = JSON.stringify(doc.nodes);
    expect(html).not.toContain('not legal advice');
  });
});

describe('docForPath', () => {
  it('matches an enabled document’s route, with or without slashes, and nothing else', () => {
    const cfg = legalConfig(config())!;
    expect(docForPath(cfg, 'privacy')).toBe('privacy');
    expect(docForPath(cfg, '/privacy/')).toBe('privacy');
    expect(docForPath(cfg, 'cookies')).toBeUndefined(); // not enabled
    expect(docForPath(cfg, 'about')).toBeUndefined();
  });

  it('returns no config for a bare design-system.json', () => {
    expect(legalConfig(defaultConfig())).toBeUndefined();
  });
});

function fakeCtx(method: string, input?: unknown, user?: { email: string; name: string | null }) {
  const store = new Map<string, unknown>();
  const get = vi.fn(async (k: string) => (store.has(k) ? store.get(k) : null));
  const set = vi.fn(async (k: string, v: unknown) => void store.set(k, v));
  const ctx = {
    request: new Request('https://acme.example/_emdash/api/plugins/vitops/legal', { method }),
    input,
    settings: { get, set },
    ...(user ? { user } : {}),
  } as never;
  return { ctx, store, set };
}

const parse = (res: unknown) => {
  const r = res as { status: number; body: { value: string } };
  return { status: r.status, body: JSON.parse(r.body.value) };
};

describe('createLegalRoute', () => {
  const route = createLegalRoute({ config: config() });
  const handler = route.handler as (ctx: never) => Promise<unknown>;

  it('is admin-only', () => {
    expect(route.permission).toBe('plugins:manage');
  });

  it('GET lists documents with a preview and how many need review', async () => {
    const { ctx } = fakeCtx('GET');
    const { status, body } = parse(await handler(ctx));
    expect(status).toBe(200);
    expect(body.needsReview).toBe(3);
    expect(body.documents[0].html).toContain('<h1');
  });

  it('POST records the review with who and when, and the page then reads reviewed', async () => {
    const { documents } = parse(await handler(fakeCtx('GET').ctx)).body;
    const privacy = documents.find((d: { doc: string }) => d.doc === 'privacy');
    const { ctx, store } = fakeCtx(
      'POST',
      { doc: 'privacy', hash: privacy.hash },
      { email: 'a@acme.example', name: 'Alex' },
    );
    expect(parse(await handler(ctx)).status).toBe(200);
    const saved = store.get(LEGAL_SETTINGS_KEY) as Record<string, { reviewedBy: string }>;
    expect(saved['privacy']!.reviewedBy).toBe('Alex');
  });

  it('refuses a review of text that changed after the reviewer opened it', async () => {
    const { ctx, set } = fakeCtx('POST', { doc: 'privacy', hash: 'stale' });
    const { status } = parse(await handler(ctx));
    expect(status).toBe(409);
    expect(set).not.toHaveBeenCalled();
  });

  it('rejects an unknown or disabled document', async () => {
    expect(parse(await handler(fakeCtx('POST', { doc: 'nope' }).ctx)).status).toBe(400);
    expect(parse(await handler(fakeCtx('POST', { doc: 'cookies', hash: 'x' }).ctx)).status).toBe(
      404,
    );
  });

  it('revoke removes only that document’s record', async () => {
    const { ctx, store } = fakeCtx('POST', { doc: 'privacy', revoke: true });
    store.set(LEGAL_SETTINGS_KEY, {
      privacy: { hash: 'a', reviewedAt: 'x' },
      terms: { hash: 'b', reviewedAt: 'y' },
    });
    expect(parse(await handler(ctx)).status).toBe(200);
    expect(Object.keys(store.get(LEGAL_SETTINGS_KEY) as object)).toEqual(['terms']);
  });
});

describe('bilingual legal pages', () => {
  function bilingual(defaultLocale = 'en'): Config {
    const cfg = config();
    return {
      ...cfg,
      site: {
        ...cfg.site,
        defaultLocale,
        locales: { en: { name: 'English' }, fr: { name: 'Français' } },
      },
    } as Config;
  }

  it('serves each document in each language at its own path', () => {
    const cfg = bilingual();
    expect(legalForPath(cfg, '/privacy')).toEqual({ doc: 'privacy', locale: 'en' });
    expect(legalForPath(cfg, 'fr/confidentialite/')).toEqual({ doc: 'privacy', locale: 'fr' });
    expect(legalForPath(cfg, '/confidentialite')).toBeUndefined();
  });

  it('gives a French-default site bare French paths and keeps the English route', () => {
    const cfg = bilingual('fr-CA');
    expect(legalForPath(cfg, '/confidentialite')).toEqual({ doc: 'privacy', locale: 'fr' });
    expect(legalForPath(cfg, '/privacy')).toEqual({ doc: 'privacy', locale: 'fr' });
    expect(legalForPath(cfg, '/en/privacy')).toEqual({ doc: 'privacy', locale: 'en' });
  });

  it('lists where each language of a document lives, default first', () => {
    expect(legalTranslations(bilingual(), 'privacy')).toEqual([
      { locale: 'en', href: '/privacy' },
      { locale: 'fr', href: '/fr/confidentialite' },
    ]);
    expect(legalTranslations(bilingual('fr'), 'terms')).toEqual([
      { locale: 'fr', href: '/conditions-utilisation' },
      { locale: 'en', href: '/en/terms' },
    ]);
  });

  it('renders the French copy in French and keys its review apart', async () => {
    const cfg = bilingual();
    const fr = await legalDocument(cfg, 'privacy', {}, 'fr');
    expect(fr.title).toBe('Politique de confidentialité');
    expect(fr.path).toBe('/fr/confidentialite');
    expect(fr.key).toBe('privacy:fr');
    expect(reviewKey(cfg, 'privacy', 'en')).toBe('privacy');
  });

  it('lists one state per document per language, and reviewing English leaves French pending', async () => {
    const cfg = bilingual();
    const en = await legalDocument(cfg, 'privacy', {}, 'en');
    const states = await legalStates(cfg, {
      privacy: { hash: en.hash, reviewedAt: '2026-12-01T00:00:00Z' },
    });
    expect(states.map((s) => s.key)).toEqual([
      'privacy',
      'privacy:fr',
      'terms',
      'terms:fr',
      'accessibility',
      'accessibility:fr',
    ]);
    expect(states.find((s) => s.key === 'privacy')!.status).toBe('reviewed');
    expect(states.find((s) => s.key === 'privacy:fr')!.status).toBe('unreviewed');
  });

  it('the route marks one language reviewed and rejects a language the site does not publish', async () => {
    const route = createLegalRoute({ config: bilingual() });
    const handler = route.handler as (ctx: never) => Promise<unknown>;
    const fr = await legalDocument(bilingual(), 'privacy', {}, 'fr');
    const { ctx, store } = fakeCtx('POST', { doc: 'privacy', locale: 'fr', hash: fr.hash });
    expect(parse(await handler(ctx)).status).toBe(200);
    expect(Object.keys(store.get(LEGAL_SETTINGS_KEY) as object)).toEqual(['privacy:fr']);
    const bad = fakeCtx('POST', { doc: 'privacy', locale: 'de', hash: fr.hash });
    expect(parse(await handler(bad.ctx)).status).toBe(400);
  });
});

describe('meta descriptions', () => {
  const cfg = legalConfig(config())!;

  it('each document gets its own generated description, never a shared one', async () => {
    const states = await legalStates(cfg, {});
    const descriptions = states.map((s) => s.description);
    expect(new Set(descriptions).size).toBe(states.length);
    for (const s of states) expect(s.description).toBe(s.defaultDescription);
  });

  it('an admin override wins and leaves the review state alone', async () => {
    const plain = await legalDocument(cfg, 'privacy', {});
    const tuned = await legalDocument(cfg, 'privacy', {}, 'en', {
      privacy: { description: 'Tuned by an editor.' },
    });
    expect(tuned.description).toBe('Tuned by an editor.');
    expect(tuned.defaultDescription).toBe(plain.description);
    expect(tuned.hash).toBe(plain.hash);
    expect(tuned.status).toBe(plain.status);
  });

  const route = createLegalRoute({ config: config() });
  const handler = route.handler as (ctx: never) => Promise<unknown>;

  it('POST { description } stores an override apart from the review records', async () => {
    const { ctx, store } = fakeCtx('POST', { doc: 'terms', description: '  Our terms.  ' });
    store.set(LEGAL_SETTINGS_KEY, { terms: { hash: 'h', reviewedAt: 'x' } });
    expect(parse(await handler(ctx)).status).toBe(200);
    expect(store.get(LEGAL_META_KEY)).toEqual({ terms: { description: 'Our terms.' } });
    expect(store.get(LEGAL_SETTINGS_KEY)).toEqual({ terms: { hash: 'h', reviewedAt: 'x' } });
  });

  it('an empty description clears the override', async () => {
    const { ctx, store } = fakeCtx('POST', { doc: 'terms', description: '' });
    store.set(LEGAL_META_KEY, {
      terms: { description: 'Old.' },
      privacy: { description: 'Keep.' },
    });
    expect(parse(await handler(ctx)).status).toBe(200);
    expect(store.get(LEGAL_META_KEY)).toEqual({ privacy: { description: 'Keep.' } });
  });

  it('GET reports the override and the default it replaces', async () => {
    const { ctx, store } = fakeCtx('GET');
    store.set(LEGAL_META_KEY, { privacy: { description: 'Tuned.' } });
    const privacy = parse(await handler(ctx)).body.documents.find(
      (d: { doc: string }) => d.doc === 'privacy',
    );
    expect(privacy.description).toBe('Tuned.');
    expect(privacy.defaultDescription).toMatch(/^How Acme Inc\. collects/);
  });

  it('rejects a description that is not a string', async () => {
    const { ctx, set } = fakeCtx('POST', { doc: 'terms', description: 42 });
    expect(parse(await handler(ctx)).status).toBe(400);
    expect(set).not.toHaveBeenCalled();
  });
});
