import { describe, expect, test } from 'vite-plus/test';
import { defaultConfig } from '../index.ts';
import type { Config } from '../config.ts';
import { derivePolicyVars, formatRetentionDays, list } from './derive.ts';
import { a, de, legalLocale, POLICY_PHRASES, term } from './phrases.ts';
import { longDate, updatedLine } from './templates/shared.ts';

function fixture(site: Partial<Config['site']> = {}): Config {
  return {
    designSystem: { themes: { default: defaultConfig() } },
    organization: {
      name: 'Acme',
      legalName: 'Acme Widgets Inc.',
      email: 'privacy@acme.example',
      address: {
        streetAddress: '1 King St W',
        addressLocality: 'Toronto',
        addressRegion: 'ON',
        postalCode: 'M5H 1A1',
        addressCountry: 'Canada',
      },
    },
    site: {
      defaultLocale: 'fr-CA',
      locales: { 'fr-CA': { name: 'Français' } },
      environments: { production: { url: 'https://acme.example' } },
      domains: { canonical: 'https://acme.example' },
      analytics: { googleAnalyticsId: 'G-X' },
      legal: { privacyPolicy: { enabled: true } },
      ...site,
    },
  } as Config;
}

/** Every leaf of a phrase table, as `path → value`, functions called with a sample. */
function leaves(obj: unknown, path = ''): [string, string][] {
  if (typeof obj === 'string') return [[path, obj]];
  if (typeof obj === 'function')
    return [[path, String((obj as (...x: unknown[]) => unknown)(2, 'X'))]];
  return Object.entries(obj as object).flatMap(([k, v]) => leaves(v, path ? `${path}.${k}` : k));
}

describe('French phrase table', () => {
  test('has exactly the English keys, none empty and none left in English', () => {
    const en = new Map(leaves(POLICY_PHRASES.en));
    const fr = new Map(leaves(POLICY_PHRASES.fr));
    expect([...fr.keys()].sort()).toEqual([...en.keys()].sort());
    for (const [key, text] of fr) {
      expect(text.trim(), key).not.toBe('');
      // Names that read the same in both languages are the only allowed matches.
      if (!/^(provinces\.(AB|NL)|day|year|jurisdiction\.ca)$/.test(key) && text === en.get(key))
        expect.fail(`${key} is untranslated: ${text}`);
    }
  });
});

describe('French helpers', () => {
  test('legalLocale maps any French tag to fr and everything else to en', () => {
    expect(legalLocale('fr-CA')).toBe('fr');
    expect(legalLocale('en-CA')).toBe('en');
    expect(legalLocale(undefined)).toBe('en');
  });
  test('list joins with et, without a serial comma', () => {
    expect(list(['a', 'b', 'c'], 'fr')).toBe('a, b et c');
    expect(list(['a', 'b', 'c'])).toBe('a, b and c');
  });
  test('de and a contract with le and les', () => {
    expect(de('le Canada')).toBe('du Canada');
    expect(de('les États-Unis')).toBe('des États-Unis');
    expect(de('l’Ontario')).toBe('de l’Ontario');
    expect(a('le Québec')).toBe('au Québec');
    expect(a('les États-Unis')).toBe('aux États-Unis');
  });
  test('dates and retention read as French', () => {
    expect(longDate('2026-11-12', 'fr')).toBe('12 novembre 2026');
    expect(longDate('2026-05-01', 'fr')).toBe('1er mai 2026');
    expect(updatedLine('2026-08-01', 'fr')).toBe('\nDernière mise à jour : 1er août 2026\n');
    expect(formatRetentionDays(730, 'fr')).toBe('2 ans');
    expect(formatRetentionDays(1, 'fr')).toBe('1 jour');
  });
  test('term translates provider facts and passes unknown text through', () => {
    expect(term('the United States', 'fr')).toBe('les États-Unis');
    expect(term('website analytics', 'fr')).toBe('l’analyse d’audience du site Web');
    expect(term('Our own words', 'fr')).toBe('Our own words');
    expect(term('the United States', 'en')).toBe('the United States');
  });
});

describe('derivePolicyVars in French', () => {
  const v = derivePolicyVars(fixture(), 'fr');

  test('derived lists are French', () => {
    expect(v.techInfo).toContain('votre adresse IP');
    expect(v.piiCollected).toContain(POLICY_PHRASES.fr.pii.other);
    expect(v.usePurposes[0]).toBe('répondre à vos demandes');
  });

  test('provider facts and countries are French, and the jurisdiction stays a bare name', () => {
    const ga = v.processors.find((p) => p.name === 'Google Analytics')!;
    expect(ga.purpose).toBe('l’analyse d’audience du site Web');
    expect(v.storageCountries).toBe('les États-Unis');
    expect(v.jurisdictionCountry).toBe('Canada');
    expect(
      derivePolicyVars(fixture({ legal: { jurisdiction: 'qc' } }), 'fr').jurisdictionCountry,
    ).toBe('Québec');
  });

  test('a province and the country read inside a French clause', () => {
    expect(v.governingProvince).toBe('l’Ontario');
    expect(v.governingCountry).toBe('le Canada');
  });

  test('a domestic provider is still not a transfer once its country is translated', () => {
    const cfg = fixture({
      legal: {
        privacyPolicy: {
          enabled: true,
          processors: [{ name: 'Local CRM', purpose: 'CRM', country: 'Canada' }],
        },
      },
      analytics: {},
    });
    expect(derivePolicyVars(cfg, 'fr').storageCountries).toBeUndefined();
  });

  test('English is the default and unchanged', () => {
    expect(derivePolicyVars(fixture()).techInfo).toContain('your numerical IP address');
  });
});

describe('rendering by locale', () => {
  test('a French-default site renders its documents in French; English is unchanged', async () => {
    const { renderMarkdown, generateLegal, legalLocales } = await import('./index.ts');
    expect(renderMarkdown(fixture(), 'privacy')).toMatch(/^# Politique de confidentialité/);
    expect(renderMarkdown(fixture(), 'privacy', undefined, 'en')).toMatch(/^# Privacy Policy/);
    const files = generateLegal(fixture({ legal: { privacyPolicy: { enabled: true } } }), {
      locale: 'en',
    });
    expect(files['privacy-policy.md']).toMatch(/^# Privacy Policy/);
    expect(
      legalLocales(fixture({ locales: { 'fr-CA': { name: 'Fr' }, 'en-CA': { name: 'En' } } })),
    ).toEqual(['fr', 'en']);
  });

  test('paths: the default language is bare, another is prefixed', async () => {
    const { legalPath, legalPaths } = await import('./index.ts');
    expect(legalPath('privacy', 'en', 'en')).toBe('/privacy');
    expect(legalPath('privacy', 'fr', 'en')).toBe('/fr/confidentialite');
    expect(legalPath('cookies', 'fr', 'fr')).toBe('/temoins');
    expect(legalPaths('cookies', 'fr', 'fr')).toEqual(['/temoins', '/cookies']);
  });
});
