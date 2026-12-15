/**
 * The French privacy templates are twins of the English ones: same sections, same
 * conditions, same facts. These tests pin that a French render resolves cleanly,
 * carries the French banners, raises the CASL section on the same condition, and
 * has the same shape (headings and bullets) as the English render of the same config.
 */
import { describe, expect, test } from 'vite-plus/test';
import { defaultConfig } from '../../index.ts';
import type { Config, OrganizationConfig } from '../../config.ts';
import { derivePolicyVars } from '../derive.ts';
import { parseMarkdown } from '../render.ts';
import { privacyCaFr } from './privacy.ca.fr.ts';
import { privacyCa } from './privacy.ca.ts';
import { privacyQcFr } from './privacy.qc.fr.ts';
import { privacyQc } from './privacy.qc.ts';
import { QC_REVIEW_NOTICE_FR, REVIEW_NOTICE_FR } from './shared.ts';

/** Same minimal config as `legal.test.ts`, with a `site` patch and an `organization` patch. */
function fixture(
  patch: Partial<Config['site']> = {},
  org: Partial<OrganizationConfig> = {},
): Config {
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
      ...org,
    },
    site: {
      defaultLocale: 'en',
      locales: { en: { name: 'English' } },
      environments: { production: { url: 'https://acme.example' } },
      domains: { canonical: 'https://acme.example' },
      legal: {
        privacyPolicy: { enabled: true, lastUpdated: '2026-08-01' },
        termsOfService: { enabled: true },
        cookieConsent: { enabled: true, type: 'opt-in', categories: ['Essential', 'Analytics'] },
      },
      ...patch,
    },
  } as Config;
}

const newsletterForm: Partial<Config['site']> = {
  templates: { signup: { type: 'form', fields: [{ name: 'newsletter', type: 'checkbox' }] } },
};

/** Everything optional switched on: processors abroad (scoped and not), replay, ads, lead log. */
const rich = (): Partial<Config['site']> => ({
  ...newsletterForm,
  analytics: { googleAnalyticsId: 'G-1', clarityId: 'abc123' },
  security: { turnstile: { siteKey: '0x4' } },
  tracking: { enabled: true },
  notifications: { email: { to: 'leads@acme.example' }, persist: { retentionDays: 730 } } as never,
  legal: {
    privacyPolicy: {
      enabled: true,
      lastUpdated: '2026-05-01',
      retention: '7 ans',
      impactAssessments: true,
      privacyOfficer: { name: 'Jean Tremblay', email: 'jean@acme.example' },
      privacyOfficerTitle: 'Président',
      processors: [
        { name: 'Mailer', purpose: 'email', storage: [{ country: 'the United States' }] },
        {
          name: 'Microsoft 365',
          purpose: 'email and productivity',
          storage: [
            { country: 'Canada', scope: 'mailbox contents' },
            { country: 'the European Union', scope: 'account and sign-in information' },
          ],
          operatorCountry: 'Ireland',
        },
        { name: 'Host', purpose: 'hosting', storage: [{ country: 'Canada' }] },
      ],
    },
    termsOfService: { enabled: true },
    cookieConsent: { enabled: true, type: 'opt-out', categories: ['Analytics'] },
  },
});

function withJurisdiction(cfg: Config, jurisdiction: 'ca' | 'qc'): Config {
  return {
    ...cfg,
    site: { ...cfg.site, legal: { ...cfg.site.legal, jurisdiction } },
  } as Config;
}

const configs: Record<string, Config> = {
  base: fixture(),
  newsletter: fixture(newsletterForm),
  rich: fixture(rich()),
  noName: fixture({}, { legalName: undefined, name: undefined as never }),
  campaignsOnly: fixture({
    campaigns: { provider: 'sendfox', listId: '1' } as never,
  }),
};

const TEMPLATES = {
  ca: { fr: privacyCaFr, en: privacyCa },
  qc: { fr: privacyQcFr, en: privacyQc },
} as const;

const count = (md: string, re: RegExp) => md.split('\n').filter((l) => re.test(l)).length;

describe.each(['ca', 'qc'] as const)('French privacy policy (%s)', (j) => {
  const { fr, en } = TEMPLATES[j];
  const render = (cfg: Config) => fr(derivePolicyVars(withJurisdiction(cfg, j), 'fr'));
  const renderEn = (cfg: Config) => en(derivePolicyVars(withJurisdiction(cfg, j)));

  test.each(Object.keys(configs))('%s resolves cleanly inside the markdown subset', (name) => {
    const md = render(configs[name]!);
    expect(md.startsWith('# Politique de confidentialité\n')).toBe(true);
    expect(md).not.toMatch(/\$\{/);
    expect(md).not.toMatch(/undefined|\bnull\b|\[object Object\]/);
    expect(md).toContain(REVIEW_NOTICE_FR);
    if (j === 'qc') expect(md).toContain(QC_REVIEW_NOTICE_FR);
    else expect(md).not.toContain(QC_REVIEW_NOTICE_FR);
    expect(() => parseMarkdown(md)).not.toThrow();
  });

  test.each(Object.keys(configs))('%s has the English render’s headings and bullets', (name) => {
    const md = render(configs[name]!);
    const ref = renderEn(configs[name]!);
    expect(count(md, /^#+ /)).toBe(count(ref, /^#+ /));
    expect(count(md, /^- /)).toBe(count(ref, /^- /));
    expect(count(md, /^> /)).toBe(count(ref, /^> /));
  });

  test('includes the CASL section exactly when the English does', () => {
    expect(render(configs.newsletter!)).toContain('Loi canadienne anti-pourriel (LCAP)');
    expect(render(configs.campaignsOnly!)).toContain('Loi canadienne anti-pourriel (LCAP)');
    expect(render(configs.base!)).not.toContain('Loi canadienne anti-pourriel');
    expect(render(configs.base!)).not.toContain('Messages électroniques commerciaux');
  });

  test('uses the French date and French derived phrases', () => {
    const md = render(configs.rich!);
    expect(md).toContain('Dernière mise à jour : 1er mai 2026');
    expect(md).toContain('2 ans, puis supprimés');
    expect(md).toContain('d’Acme Widgets Inc.');
    expect(md).not.toMatch(/Privacy Policy|Last updated/);
  });
});

describe('French transfer clauses', () => {
  test('ca frames transfers as leaving Canada and names the foreign places with articles', () => {
    const md = privacyCaFr(derivePolicyVars(configs.rich!, 'fr'));
    expect(md).toContain('à l’extérieur du Canada, notamment les États-Unis');
    expect(md).toContain('l’Union européenne, pour ce qui est de account and sign-in information');
    expect(md).toContain('notamment l’Irlande');
    expect(md).toContain('stockés au Canada');
  });

  test('qc frames transfers as leaving Quebec, and asserts the assessment only when attested', () => {
    const cfg = withJurisdiction(configs.rich!, 'qc');
    const md = privacyQcFr(derivePolicyVars(cfg, 'fr'));
    expect(md).toContain('à l’extérieur du Québec');
    expect(md).toContain('évaluation des facteurs relatifs à la vie privée qui tient compte');
    expect(md).toContain('est Jean Tremblay (Président)');
    const unattested = {
      ...cfg,
      site: {
        ...cfg.site,
        legal: {
          ...cfg.site.legal,
          privacyPolicy: { ...cfg.site.legal!.privacyPolicy!, impactAssessments: false },
        },
      },
    } as Config;
    expect(privacyQcFr(derivePolicyVars(unattested, 'fr'))).not.toContain(
      'nous procédons à une évaluation',
    );
  });

  test('qc rewrites Canada as the rest of Canada', () => {
    const cfg = withJurisdiction(
      fixture({
        legal: {
          jurisdiction: 'qc',
          privacyPolicy: {
            enabled: true,
            processors: [{ name: 'Host', purpose: 'hosting', storage: [{ country: 'Canada' }] }],
          },
        },
      }),
      'qc',
    );
    const md = privacyQcFr(derivePolicyVars(cfg, 'fr'));
    expect(md).toContain('notamment dans les endroits suivants : le reste du Canada.');
  });
});
