import { describe, expect, test } from 'vite-plus/test';
import { defaultConfig } from '../index.ts';
import { legalDescriptionWarnings, LEGAL_DESCRIPTION_MAX, type Config } from '../config.ts';
import { LEGAL_DESCRIPTIONS, legalDescription } from './descriptions.ts';
import { derivePolicyVars } from './derive.ts';
import { LEGAL_LOCALES } from './phrases.ts';
import { DOC_ORDER } from './templates/index.ts';
import { REVIEW_NOTICES } from './templates/shared.ts';
import { renderBody } from './index.ts';

function fixture(legal: Partial<NonNullable<Config['site']['legal']>> = {}): Config {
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
      defaultLocale: 'en',
      locales: { en: { name: 'English' }, fr: { name: 'Français' } },
      environments: { production: { url: 'https://acme.example' } },
      domains: { canonical: 'https://acme.example' },
      legal: {
        privacyPolicy: { enabled: true },
        termsOfService: { enabled: true },
        cookieConsent: { enabled: true },
        ...legal,
      },
    },
  } as Config;
}

describe('generated legal descriptions', () => {
  const cfg = fixture();

  test('every document has a distinct default in every language, short enough for a snippet', () => {
    const all = LEGAL_LOCALES.flatMap((locale) =>
      DOC_ORDER.map((doc) => LEGAL_DESCRIPTIONS[locale][doc](derivePolicyVars(cfg, locale))),
    );
    for (const text of all) {
      expect(text.trim()).not.toBe('');
      expect(text.length).toBeLessThanOrEqual(LEGAL_DESCRIPTION_MAX);
      expect(text).toContain('Acme Widgets Inc.');
    }
    expect(new Set(all).size).toBe(all.length);
  });

  test('defaults are used when the config sets none', () => {
    expect(legalDescription(cfg, 'privacy', 'en')).toBe(
      LEGAL_DESCRIPTIONS.en.privacy(derivePolicyVars(cfg, 'en')),
    );
    expect(legalDescription(cfg, 'cookies', 'fr')).toMatch(/^Les témoins/);
  });

  test('a plain string applies to every language', () => {
    const c = fixture({ termsOfService: { enabled: true, description: 'Our terms.' } });
    expect(legalDescription(c, 'terms', 'en')).toBe('Our terms.');
    expect(legalDescription(c, 'terms', 'fr')).toBe('Our terms.');
  });

  test('a map missing a language falls back to the default in that language, not to English', () => {
    const c = fixture({
      privacyPolicy: { enabled: true, description: { en: 'Privacy at Acme.' } },
    });
    expect(legalDescription(c, 'privacy', 'en')).toBe('Privacy at Acme.');
    expect(legalDescription(c, 'privacy', 'fr')).toMatch(/^Comment Acme Widgets Inc\./);
  });

  test('a blank value counts as unset', () => {
    const c = fixture({ cookieConsent: { enabled: true, description: '  ' } });
    expect(legalDescription(c, 'cookies', 'en')).toMatch(/^The cookies/);
  });

  test('the description is not part of the reviewed body', () => {
    const c = fixture({ privacyPolicy: { enabled: true, description: 'Changed.' } });
    expect(renderBody(c, 'privacy')).toBe(renderBody(cfg, 'privacy'));
    for (const notice of REVIEW_NOTICES)
      expect(legalDescription(cfg, 'privacy', 'en')).not.toContain(notice);
  });
});

describe('legalDescriptionWarnings', () => {
  test('warns about a description a search result would truncate, per language', () => {
    const long = 'x'.repeat(LEGAL_DESCRIPTION_MAX + 1);
    const c = fixture({
      privacyPolicy: { enabled: true, description: { en: 'Fine.', fr: long } },
      termsOfService: { enabled: true, description: long },
    });
    const warnings = legalDescriptionWarnings(c);
    expect(warnings).toHaveLength(2);
    expect(warnings[0]).toContain('legal.privacyPolicy.description.fr');
    expect(warnings[1]).toContain('legal.termsOfService.description is');
  });

  test('silent when nothing is set', () => {
    expect(legalDescriptionWarnings(fixture())).toEqual([]);
  });
});
