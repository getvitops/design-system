/**
 * The French terms and cookie notices are hand-kept twins of the English ones, so
 * the failure mode is drift: a section or a bullet added in English and not in
 * French, which would make the two documents assert different things for the
 * same config. These tests render both languages over a spread of configs and
 * pin the structure (heading and bullet counts) equal, on top of the usual
 * "no unfilled placeholder, renderer accepts it" checks.
 */
import { describe, expect, test } from 'vite-plus/test';
import type { Config, OrganizationConfig } from '../config.ts';
import { derivePolicyVars, type PolicyVars } from './derive.ts';
import { parseMarkdown } from './render.ts';
import { cookiesCa } from './templates/cookies.ca.ts';
import { cookiesCaFr } from './templates/cookies.ca.fr.ts';
import { cookiesQc } from './templates/cookies.qc.ts';
import { cookiesQcFr } from './templates/cookies.qc.fr.ts';
import {
  QC_REVIEW_NOTICE,
  QC_REVIEW_NOTICE_FR,
  REVIEW_NOTICE,
  REVIEW_NOTICE_FR,
} from './templates/shared.ts';
import { termsCa } from './templates/terms.ca.ts';
import { termsCaFr } from './templates/terms.ca.fr.ts';
import { termsQc } from './templates/terms.qc.ts';
import { termsQcFr } from './templates/terms.qc.fr.ts';

/**
 * Same shape as `fixture()` in `legal.test.ts`, minus `defaultConfig()`: the legal vars never read
 * the design system, and importing the generator root would pull in the template registry this file
 * tests around.
 */
function fixture(
  patch: Partial<Config['site']> = {},
  org: Partial<OrganizationConfig> = {},
): Config {
  return {
    designSystem: { themes: {} },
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
      ...org,
    },
    site: {
      defaultLocale: 'en',
      locales: { en: { name: 'English' } },
      environments: { production: { url: 'https://acme.example' } },
      domains: { canonical: 'https://acme.example' },
      legal: {
        privacyPolicy: { enabled: true, lastUpdated: '2026-08-01' },
        termsOfService: { enabled: true, lastUpdated: '2026-05-01' },
        cookieConsent: { enabled: true, type: 'opt-in', categories: ['Essential', 'Analytics'] },
      },
      ...patch,
    },
  } as Config;
}

const legal = (extra: object, jurisdiction?: 'ca' | 'qc') => ({
  legal: { ...fixture().site.legal, ...(jurisdiction ? { jurisdiction } : {}), ...extra },
});

const CONFIGS: Record<string, Config> = {
  'default (opt-in)': fixture(),
  'google analytics, tracking on': fixture({
    analytics: { googleAnalyticsId: 'G-123' },
    tracking: { enabled: true },
  }),
  'plausible + tracking, opt-out': fixture({
    analytics: { plausibleDomain: 'acme.example' },
    tracking: { enabled: true },
    ...legal({ cookieConsent: { enabled: true, type: 'opt-out', categories: ['Essentiels'] } }),
  }),
  'clarity, consent off': fixture({
    analytics: { clarityId: 'abc123' },
    ...legal({ cookieConsent: { enabled: false } }),
  }),
  'governing-law override': fixture(
    legal({
      termsOfService: { enabled: true, governingLaw: 'la province de Colombie-Britannique' },
    }),
  ),
  'no province, no org name': fixture({}, {
    name: undefined,
    legalName: undefined,
    address: { addressCountry: 'Canada' },
  } as Partial<OrganizationConfig>),
  'qc default': fixture(legal({}, 'qc')),
  'qc, GA + tracking, opt-out': fixture({
    analytics: { googleAnalyticsId: 'G-123' },
    tracking: { enabled: true },
    ...legal(
      { cookieConsent: { enabled: true, type: 'opt-out', categories: ['Essentiels'] } },
      'qc',
    ),
  }),
  'qc, clarity, consent off, Quebec address': fixture(
    {
      analytics: { clarityId: 'abc123' },
      ...legal({ cookieConsent: { enabled: false } }, 'qc'),
    },
    {
      address: {
        streetAddress: '1 rue Sainte-Catherine',
        addressLocality: 'Montréal',
        addressRegion: 'QC',
        postalCode: 'H2X 1Z4',
        addressCountry: 'Canada',
      },
    },
  ),
};

type Template = (v: PolicyVars) => string;
const PAIRS: { name: string; en: Template; fr: Template; title: string; qc: boolean }[] = [
  { name: 'terms ca', en: termsCa, fr: termsCaFr, title: '# Conditions d’utilisation', qc: false },
  { name: 'terms qc', en: termsQc, fr: termsQcFr, title: '# Conditions d’utilisation', qc: true },
  {
    name: 'cookies ca',
    en: cookiesCa,
    fr: cookiesCaFr,
    title: '# Avis sur les témoins',
    qc: false,
  },
  { name: 'cookies qc', en: cookiesQc, fr: cookiesQcFr, title: '# Avis sur les témoins', qc: true },
];

const count = (md: string, re: RegExp) => md.split('\n').filter((l) => re.test(l)).length;

describe('French terms and cookie notices', () => {
  for (const [label, cfg] of Object.entries(CONFIGS)) {
    for (const pair of PAIRS) {
      test(`${pair.name}: ${label}`, () => {
        const fr = pair.fr(derivePolicyVars(cfg, 'fr'));
        const en = pair.en(derivePolicyVars(cfg, 'en'));

        expect(fr).not.toContain('${');
        expect(fr).not.toMatch(/\bundefined\b|\bnull\b/);
        expect(fr.startsWith(`${pair.title}\n`)).toBe(true);
        expect(fr).toContain(REVIEW_NOTICE_FR);
        expect(fr).not.toContain(REVIEW_NOTICE);
        expect(fr.includes(QC_REVIEW_NOTICE_FR)).toBe(pair.qc);
        expect(fr).not.toContain(QC_REVIEW_NOTICE);
        // The renderer throws on anything outside its subset.
        expect(() => parseMarkdown(fr)).not.toThrow();

        // Parity with the English render of the same config.
        expect(count(fr, /^#{1,3} /)).toBe(count(en, /^#{1,3} /));
        expect(count(fr, /^- /)).toBe(count(en, /^- /));
      });
    }
  }

  test('dates and governing law read in French', () => {
    const v = derivePolicyVars(fixture(), 'fr');
    expect(termsCaFr(v)).toContain('Dernière mise à jour : 1er mai 2026');
    expect(termsCaFr(v)).toContain(
      'régies par les lois de l’Ontario et les lois fédérales du Canada qui s’y appliquent.',
    );
    expect(termsQcFr(derivePolicyVars(CONFIGS['qc default']!, 'fr'))).toContain(
      'régies par les lois de l’Ontario',
    );
    expect(
      termsQcFr(derivePolicyVars(CONFIGS['qc, clarity, consent off, Quebec address']!, 'fr')),
    ).toContain('régies par les lois du Québec et les lois fédérales du Canada');
    expect(termsCaFr(derivePolicyVars(CONFIGS['governing-law override']!, 'fr'))).toContain(
      'régies par les lois de la province de Colombie-Britannique.',
    );
  });

  test('the Quebec notice names the profiling consent model it was given', () => {
    const optOut = cookiesQcFr(derivePolicyVars(CONFIGS['qc, GA + tracking, opt-out']!, 'fr'));
    expect(optOut).toContain('Vous pouvez les désactiver en tout temps');
    const off = cookiesQcFr(
      derivePolicyVars(CONFIGS['qc, clarity, consent off, Quebec address']!, 'fr'),
    );
    expect(off).toContain('Vous pouvez les bloquer au moyen des paramètres de votre navigateur.');
    expect(off).not.toContain('## Catégories de témoins');
  });
});
