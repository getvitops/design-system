/**
 * These assertions exist because the failure mode is silent and the artifact is
 * a published legal document. A policy that names the wrong analytics provider,
 * claims to collect data a form never asks for, or ships a literal `${countries}`
 * still *reads* like a privacy policy — and is worse than having none, because
 * it is a public statement about data handling that is not true.
 *
 * So the invariants pinned here are mostly about **truthfulness under change**:
 * that the document describes the config it was given, and that a construct the
 * renderer cannot express fails loudly rather than degrading.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vite-plus/test';
import { defaultConfig } from '../index.ts';
import { DOC_ORDER, DOC_SLUGS, LEGAL_PATHS } from './templates/index.ts';
import {
  leadLogWarnings,
  resolveConfig,
  validateConfig,
  type Config,
  type OrganizationConfig,
} from '../config.ts';
import { derivePolicyVars, formatRetentionDays } from './derive.ts';
import { enabledDocs, generateLegal, renderBody, renderMarkdown } from './index.ts';
import { detectProcessorKeys, processorsMissingLocation } from './providers.ts';
import { parseMarkdown, toHtmlFragment, toPortableText } from './render.ts';
import { CASL_SECTION_ID } from './templates/casl.ts';

/**
 * A minimal config that enables all three documents.
 *
 * The patch is a **`site`-section** patch, because that is the section almost
 * every assertion here varies (which analytics provider, which forms, which
 * legal documents). `org` patches the other section; both replace their key
 * wholesale, matching how the tests read.
 */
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

/** The `site` section of the default fixture — for patches that extend it. */
const baseSite = () => fixture().site;

const privacyOf = (cfg: Config) => renderMarkdown(cfg, 'privacy');

describe('generated legal documents', () => {
  test('resolve every variable — no placeholder reaches the page', () => {
    // The pandoc prototype left unresolved keys as literal `${key}`. TypeScript
    // makes that impossible now; this guards the templates themselves.
    for (const [name, content] of Object.entries(generateLegal(fixture()))) {
      expect(content, name).not.toMatch(/\$\{/);
      expect(content, name).not.toMatch(/undefined|\[object Object\]/);
    }
  });

  test('emit only the documents the config enables', () => {
    expect(Object.keys(generateLegal(fixture()))).toEqual([
      'privacy-policy.md',
      'terms-of-service.md',
      'cookie-notice.md',
    ]);

    const privacyOnly = fixture({ legal: { privacyPolicy: { enabled: true } } });
    expect(enabledDocs(privacyOnly)).toEqual(['privacy']);
    expect(Object.keys(generateLegal(privacyOnly))).toEqual(['privacy-policy.md']);
  });

  test('every document opens with a review notice', () => {
    for (const [name, content] of Object.entries(generateLegal(fixture())))
      expect(content, name).toContain('not legal advice');
  });

  test('describe the config they were given, not a remembered one', () => {
    const before = privacyOf(fixture());
    const after = privacyOf(
      fixture({}, { legalName: 'Different Holdings Ltd.', email: 'p@d.example' }),
    );
    expect(before).toContain('Acme Widgets Inc.');
    expect(after).toContain('Different Holdings Ltd.');
    expect(after).not.toContain('Acme Widgets Inc.');
  });
});

describe('processor derivation', () => {
  test('names the analytics provider the config actually sets', () => {
    const ga = fixture({ analytics: { googleAnalyticsId: 'G-123' } });
    const plausible = fixture({ analytics: { plausibleDomain: 'acme.example' } });

    expect(detectProcessorKeys(ga)).toEqual(['googleAnalytics']);
    expect(detectProcessorKeys(plausible)).toEqual(['plausible']);

    expect(privacyOf(ga)).toContain('Google Analytics');
    expect(privacyOf(ga)).not.toContain('Plausible');
    expect(privacyOf(plausible)).toContain('Plausible Analytics');
    expect(privacyOf(plausible)).not.toContain('Google Analytics');
  });

  test('pick the Matomo entry that matches how Matomo is configured', () => {
    // The two entries differ only in their cookie list, which is the whole point:
    // whether Matomo sets cookies is a configuration choice, and the notice says
    // something materially different in each case.
    const cookieless = fixture({
      analytics: { matomo: { url: 'https://m.acme.example', siteId: '1' } },
    });
    const cookied = fixture({
      analytics: { matomo: { url: 'https://m.acme.example', siteId: '1', cookies: true } },
    });
    expect(detectProcessorKeys(cookieless)).toEqual(['matomoCookieless']);
    expect(detectProcessorKeys(cookied)).toEqual(['matomo']);
  });

  test('assert a cross-border transfer for Matomo Cloud but not a self-hosted instance', () => {
    // Self-hosted Matomo very often runs on the consumer's own infrastructure in
    // their own country. Naming a transfer that is not happening is the same
    // class of defect as omitting one that is.
    const cloud = privacyOf(
      fixture({ analytics: { matomo: { url: 'https://acme.matomo.cloud', siteId: '1' } } }),
    );
    expect(cloud).toContain('the European Union');

    const own = privacyOf(
      fixture({ analytics: { matomo: { url: 'https://stats.acme.example', siteId: '1' } } }),
    );
    expect(own).not.toContain('the European Union');
  });

  test('names HubSpot when site.crm.provider is hubspot', () => {
    const site = fixture({
      crm: { provider: 'hubspot', hubspot: { portalId: '1', formGuid: 'g' } },
    });
    expect(detectProcessorKeys(site)).toEqual(['hubspot']);
    expect(privacyOf(site)).toContain('HubSpot');
  });

  test('names Zoho Bigin when site.crm.provider is bigin', () => {
    const site = fixture({ crm: { provider: 'bigin', bigin: { dataCenter: 'ca' } } });
    expect(detectProcessorKeys(site)).toEqual(['zohoBigin']);
    expect(privacyOf(site)).toContain('Zoho Bigin');
  });

  test('a Canadian-hosted Bigin asserts no cross-border transfer', () => {
    // The real win for an Ontario client: the data centre is a config field,
    // and the policy must derive from it rather than assume a transfer.
    const md = privacyOf(fixture({ crm: { provider: 'bigin', bigin: { dataCenter: 'ca' } } }));
    expect(md).not.toContain('outside of Canada');
  });

  test('a US-hosted Bigin does assert a cross-border transfer', () => {
    const md = privacyOf(fixture({ crm: { provider: 'bigin', bigin: { dataCenter: 'com' } } }));
    expect(md).toContain('outside of Canada');
  });

  test('names Jobber when site.crm.provider is jobber', () => {
    const site = fixture({ crm: { provider: 'jobber', jobber: {} } });
    expect(detectProcessorKeys(site)).toEqual(['jobber']);
    expect(privacyOf(site)).toContain('Jobber');
  });

  test('a Canadian-operated Jobber still asserts a cross-border transfer', () => {
    // Jobber's operator is Canadian, but its own privacy policy names the
    // United States as a processing location too — a Canadian operator must
    // not be read as Canadian-only storage.
    const md = privacyOf(fixture({ crm: { provider: 'jobber', jobber: {} } }));
    expect(md).toContain('outside of Canada');
  });

  test('do not name Cloudflare twice when Turnstile already implies it', () => {
    const site = fixture({
      security: { turnstile: { siteKey: '0x4' } },
      deployment: { platform: 'cloudflare-workers' },
    });
    expect(detectProcessorKeys(site)).toEqual(['turnstile', 'cloudflare']);
  });

  test('carry consumer-declared processors the config cannot infer', () => {
    const site = fixture({
      legal: {
        privacyPolicy: {
          enabled: true,
          processors: [
            { name: 'Stripe', purpose: 'payment processing', country: 'the United States' },
          ],
        },
      },
    });
    const md = privacyOf(site);
    expect(md).toContain('Stripe, for payment processing');
    expect(md).toContain('including the United States');
    // `country` is shorthand for BOTH storage and operator jurisdiction, so the
    // operator clause must be suppressed rather than naming the same country twice.
    expect(md.match(/the United States/g)).toHaveLength(1);
  });

  test('say so plainly when there are no third parties at all', () => {
    const md = privacyOf(fixture());
    expect(md).toContain(
      'We do not transfer personal information to third party service providers',
    );
    // Claiming a cross-border transfer that does not happen is its own defect.
    expect(md).not.toContain('outside of Canada');
  });
});

/**
 * Where data rests and whose law reaches it are two facts. One string could not
 * hold both, and the failures were quiet: an incoherent sentence, a silently
 * dropped processor, or a residency claim the toolchain could not support.
 */
describe('cross-border transfer disclosure', () => {
  const TRANSFER_HEADING = 'We May Transfer Personal Information to Other Countries';
  const STORAGE_CLAUSE = 'stored or processed in jurisdictions outside of Canada';
  const OPERATOR_CLAUSE = 'established in, or controlled from';
  const declaring = (...processors: Record<string, unknown>[]) =>
    fixture({
      legal: { privacyPolicy: { enabled: true, processors: processors as never } },
    });

  test("a processor in the policy's own country is not a transfer", () => {
    // Previously rendered "outside of Canada, including Canada" — incoherent, and
    // untested. The comparison ignores case and a leading "the".
    for (const country of ['Canada', 'canada', 'the Canada']) {
      const md = privacyOf(declaring({ name: 'Acme', purpose: 'invoicing', country }));
      expect(md, country).not.toContain(TRANSFER_HEADING);
      expect(md, country).not.toContain('including Canada');
    }
  });

  test('name the legal reach without claiming the data moved', () => {
    // Azure: data-resident in Canada, US-controlled. The bytes never leave and US
    // law still reaches them, which is the fact the OPC cares about.
    const md = privacyOf(
      declaring({
        name: 'Microsoft Azure',
        purpose: 'application hosting',
        storage: [{ country: 'Canada' }],
        operatorCountry: 'the United States',
      }),
    );
    expect(md).toContain(OPERATOR_CLAUSE);
    expect(md).toContain('the United States');
    expect(md).not.toContain(STORAGE_CLAUSE);
  });

  test('a scoped location claims only the category it names', () => {
    // M365/Zoho: a Canadian tenant whose identity data sits in the US. Folding the
    // scoped country into the "including …" list would claim everything moved.
    const md = privacyOf(
      declaring({
        name: 'Microsoft 365',
        purpose: 'email and productivity',
        storage: [
          { country: 'Canada', scope: 'mailbox contents' },
          { country: 'the United States', scope: 'account and sign-in information' },
        ],
        operatorCountry: 'the United States',
      }),
    );
    expect(md).toContain('in the case of account and sign-in information');
    // In-jurisdiction storage is not a transfer, so it is never disclosed as one.
    expect(md).not.toContain('mailbox contents');
    // A scoped storage claim must not suppress the operator clause — both are true.
    expect(md).toContain(OPERATOR_CLAUSE);
  });

  test('do not restate legal reach for a country already named as storage', () => {
    const md = privacyOf(
      declaring({
        name: 'Stripe',
        purpose: 'payment processing',
        storage: [{ country: 'the United States' }],
        operatorCountry: 'the United States',
      }),
    );
    expect(md).toContain(STORAGE_CLAUSE);
    expect(md).not.toContain(OPERATOR_CLAUSE);
  });

  test('hosting alone no longer claims foreign storage', () => {
    // Cloudflare is anycast: a request from Toronto is answered from a Toronto PoP,
    // so the old `country: 'the United States'` asserted the wrong fact.
    const md = privacyOf(fixture({ deployment: { platform: 'cloudflare-workers' } }));
    expect(md).toContain(OPERATOR_CLAUSE);
    expect(md).toContain('the United States');
    expect(md).not.toContain(STORAGE_CLAUSE);
  });

  test('`countries` still names every country it ever named', () => {
    // Deprecated, but public — a consumer's own template must keep rendering.
    expect(derivePolicyVars(fixture({ deployment: { platform: 'vercel' } })).countries).toBe(
      'the United States',
    );
    expect(
      derivePolicyVars(declaring({ name: 'Acme', purpose: 'invoicing', country: 'Canada' }))
        .countries,
    ).toBe('Canada');
  });

  test('report a processor placed nowhere, which cannot be disclosed', () => {
    const cfg = declaring(
      { name: 'Stripe', purpose: 'payment processing' },
      { name: 'Located', purpose: 'hosting', operatorCountry: 'the United States' },
    );
    expect(processorsMissingLocation(cfg)).toEqual(['Stripe']);
    // It is still disclosed as a recipient — only the transfer sentence can't hold it.
    expect(privacyOf(cfg)).toContain('Stripe, for payment processing');
  });

  test('reject the shorthand alongside either explicit fact', () => {
    // Is `country` narrowing the explicit fact or adding to it? Both readings are
    // plausible and they make contradictory legal claims, so neither is guessed.
    for (const extra of [
      { storage: [{ country: 'Canada' }] },
      { operatorCountry: 'the United States' },
    ]) {
      const r = validateConfig(
        declaring({ name: 'Zoho', purpose: 'email', country: 'the United States', ...extra }),
      );
      expect(r.ok).toBe(false);
      expect(r.errors.some((e) => e.path.join('.').endsWith('processors.0.country'))).toBe(true);
    }
    // Each spelling alone is fine.
    expect(
      validateConfig(declaring({ name: 'Zoho', purpose: 'email', country: 'the United States' }))
        .ok,
    ).toBe(true);
    expect(
      validateConfig(
        declaring({
          name: 'Zoho',
          purpose: 'email',
          storage: [{ country: 'Canada' }],
          operatorCountry: 'India',
        }),
      ).ok,
    ).toBe(true);
  });
});

describe('collected-information derivation', () => {
  test('reads the PII inventory off the configured forms', () => {
    const site = fixture({
      templates: {
        contact: {
          type: 'form',
          fields: [
            { name: 'email', type: 'email' },
            { name: 'phone', type: 'tel' },
            { name: 'message', type: 'textarea' },
            { name: 'resume', type: 'file' },
          ],
        },
      },
    });
    const md = privacyOf(site);
    expect(md).toContain('your e-mail address');
    expect(md).toContain('your telephone number');
    expect(md).toContain('the content of the messages you send us');
    expect(md).toContain('any files or documents you upload');
  });

  test('do not describe hidden fields as collected from the visitor', () => {
    const vars = derivePolicyVars(
      fixture({
        templates: {
          contact: {
            type: 'form',
            fields: [
              { name: 'email', type: 'email' },
              { name: 'campaign_id', type: 'hidden' },
            ],
          },
        },
      }),
    );
    expect(vars.piiCollected).toContain('your e-mail address');
    expect(vars.piiCollected.join(' ')).not.toMatch(/campaign/i);
  });

  test('fall back to generic categories when no form is configured', () => {
    expect(derivePolicyVars(fixture()).piiCollected).toContain('your full name');
  });
});

describe('cookie notice', () => {
  test('states cookielessness positively rather than leaving a blank section', () => {
    const md = renderMarkdown(
      fixture({ analytics: { plausibleDomain: 'acme.example' } }),
      'cookies',
    );
    expect(md).toContain('do not set cookies');
    expect(md).toContain('Plausible Analytics');
  });

  test('lists real cookie names, in code spans so markdown cannot eat them', () => {
    const md = renderMarkdown(fixture({ analytics: { googleAnalyticsId: 'G-1' } }), 'cookies');
    expect(md).toContain('`_ga`');
    expect(md).toContain('`_gid`');
    expect(md).not.toMatch(/—\s*_ga/);
  });

  test('offers cookie choices only — an e-mail unsubscribe is not one', () => {
    const site = fixture({ analytics: { googleAnalyticsId: 'G-1' } });
    expect(renderMarkdown(site, 'cookies')).not.toContain('unsubscribe');
    // …but the privacy policy, which covers e-mail too, still does.
    expect(renderMarkdown(site, 'privacy')).toContain('unsubscribe');
  });

  test('names Microsoft Clarity and its cookies', () => {
    // The failure this guards is a site running Clarity whose own cookie notice
    // never mentions it — a compliance defect, not an omission of detail.
    const md = renderMarkdown(fixture({ analytics: { clarityId: 'abc123' } }), 'cookies');
    expect(md).toContain('Microsoft Clarity');
    expect(md).toContain('`_clck`');
  });

  test('states positively that a cookieless Matomo sets none', () => {
    const md = renderMarkdown(
      fixture({ analytics: { matomo: { url: 'https://m.acme.example', siteId: '1' } } }),
      'cookies',
    );
    expect(md).toContain('do not set cookies');
    expect(md).toContain('Matomo');
    expect(md).not.toContain('_pk_id');
  });

  test('lists Matomo cookies once the consumer opts into them', () => {
    const md = renderMarkdown(
      fixture({
        analytics: { matomo: { url: 'https://m.acme.example', siteId: '1', cookies: true } },
      }),
      'cookies',
    );
    expect(md).toContain('`_pk_id`');
  });

  test('discloses the first-party attribution cookie', () => {
    // No provider table would ever name `_ac` — it is the site's own. Without
    // this the notice lists every third party's cookies and omits the one the
    // site sets itself.
    const md = renderMarkdown(fixture({ tracking: { enabled: true } }), 'cookies');
    expect(md).toContain('`_ac`');
    expect(md).toContain('90 days');
  });

  test('stops claiming to set no cookies once attribution is on', () => {
    // The trap: a cookieless analytics provider plus attribution sets no
    // third-party cookie and one first-party cookie, and the old wording
    // declared that site cookie-free.
    const md = renderMarkdown(
      fixture({ analytics: { plausibleDomain: 'acme.example' }, tracking: { enabled: true } }),
      'cookies',
    );
    expect(md).not.toContain('we do not set cookies');
    expect(md).toContain('no third party sets cookies');
    expect(md).toContain('`_ac`');
  });

  test('says nothing about attribution when tracking is off', () => {
    const md = renderMarkdown(
      fixture({ analytics: { plausibleDomain: 'acme.example' } }),
      'cookies',
    );
    expect(md).not.toContain('`_ac`');
    expect(md).toContain('we do not set cookies');
  });
});

describe('session replay', () => {
  /**
   * Clarity records how a visitor moved through a page, which is a materially
   * different disclosure from "which pages you viewed". Folding it into the
   * generic analytics wording would under-describe what is actually collected.
   */
  test('is disclosed in the privacy policy when Clarity is configured', () => {
    const md = privacyOf(fixture({ analytics: { clarityId: 'abc123' } }));
    expect(md).toMatch(/recording of how you interacted/);
  });

  test('is not claimed for a site that only runs page-view analytics', () => {
    const md = privacyOf(fixture({ analytics: { plausibleDomain: 'acme.example' } }));
    expect(md).not.toMatch(/recording of how you interacted/);
  });
});

describe('terms of service', () => {
  test('spells the province out — "the laws of ON" is not a clause', () => {
    const md = renderMarkdown(fixture(), 'terms');
    expect(md).toContain('the laws of Ontario and the federal laws of Canada applicable therein');
    expect(md).not.toMatch(/laws of ON\b/);
  });

  test('names only the country when there is no province to name', () => {
    const site = fixture(
      {},
      {
        legalName: 'Acme Widgets Inc.',
        email: 'privacy@acme.example',
        address: {
          streetAddress: '1 Rue',
          addressLocality: 'Paris',
          addressCountry: 'France',
        },
      },
    );
    expect(renderMarkdown(site, 'terms')).toContain('governed by the laws of France.');
  });

  test('a business with no street address still validates and renders a postal line', () => {
    const site = fixture(
      {},
      { address: { addressLocality: 'Ottawa', addressRegion: 'ON', addressCountry: 'Canada' } },
    );
    expect(validateConfig(site).ok).toBe(true);
    const md = renderMarkdown(site, 'privacy');
    expect(md).toContain('Ottawa');
    expect(md).not.toContain('undefined');
    expect(md).not.toMatch(/, ,|^, /m);
  });

  test('accepts an organization description', () => {
    expect(validateConfig(fixture({}, { description: 'We build things.' })).ok).toBe(true);
  });

  test('lets a consumer state the clause outright', () => {
    const site = fixture({
      legal: {
        ...baseSite().legal,
        termsOfService: { enabled: true, governingLaw: 'the Province of British Columbia' },
      },
    });
    expect(renderMarkdown(site, 'terms')).toContain(
      'governed by the laws of the Province of British Columbia.',
    );
  });
});

describe('validation', () => {
  test('rejects a jurisdiction with no templates behind it', () => {
    const result = validateConfig(fixture({ legal: { jurisdiction: 'eu' } } as never));
    expect(result.ok).toBe(false);
  });

  test('rejects an enabled policy with nobody to contact', () => {
    const result = validateConfig({ ...fixture(), organization: { name: 'Acme' } });
    expect(result.ok).toBe(false);
    expect(result.errors.map((e) => e.message).join(' ')).toContain('contact for privacy requests');
  });

  test('rejects an enabled policy with no canonical domain', () => {
    const full = fixture();
    const result = validateConfig({ ...full, site: { ...full.site, domains: undefined } });
    expect(result.ok).toBe(false);
    expect(result.errors.map((e) => e.message).join(' ')).toContain('site.domains.canonical');
  });

  test('accepts the fixture', () => {
    expect(validateConfig(fixture()).ok).toBe(true);
  });
});

describe('the markdown subset', () => {
  test('holds for every shipped template', () => {
    // If a template grows a table or an ordered list, this fails here rather
    // than emitting a broken fragment into a consumer's site.
    const site = fixture({
      analytics: { googleAnalyticsId: 'G-1' },
      templates: { contact: { type: 'form', fields: [{ name: 'email', type: 'email' }] } },
    });
    for (const doc of ['privacy', 'terms', 'cookies'] as const)
      expect(() => parseMarkdown(renderMarkdown(site, doc)), doc).not.toThrow();
  });

  test('rejects constructs it cannot express', () => {
    expect(() => parseMarkdown('| a | b |')).toThrow(/tables/);
    expect(() => parseMarkdown('1. first')).toThrow(/ordered lists/);
    expect(() => parseMarkdown('#### too deep')).toThrow(/headings deeper/);
    expect(() => parseMarkdown('```js\n```')).toThrow(/code fences/);
    expect(() => parseMarkdown('* star bullet')).toThrow(/bullets other than/);
    expect(() => parseMarkdown('![alt](https://x.example/a.png)')).toThrow(/images/);
    // A link the parser cannot read is a template bug, not prose: it would publish the brackets.
    expect(() => parseMarkdown('see [a form](https://x.example/a b)')).toThrow(/malformed link/);
  });

  test('parses links, and makes the URL safe at the output rather than the input', () => {
    const [p] = parseMarkdown(
      'Use the [feedback form](https://x.example/f?a=1&b=2) or [email us](mailto:a@x.example).',
    );
    expect(p).toMatchObject({
      kind: 'paragraph',
      spans: [
        { text: 'Use the ' },
        { text: 'feedback form', href: 'https://x.example/f?a=1&b=2' },
        { text: ' or ' },
        { text: 'email us', href: 'mailto:a@x.example' },
        { text: '.' },
      ],
    });
    expect(toHtmlFragment([p!])).toBe(
      '<p>Use the <a href="https://x.example/f?a=1&amp;b=2">feedback form</a> or <a href="mailto:a@x.example">email us</a>.</p>',
    );
  });

  test('drops an unsafe URL but keeps its label, in HTML and in Portable Text', () => {
    const blocks = parseMarkdown('Go [now](javascript:alert(1)) or [safe](https://x.example/s).');
    // `javascript:alert(1)` contains a `)`, so the link is read up to it; what matters is that no
    // `javascript:` URL survives into any output.
    expect(toHtmlFragment(blocks)).not.toContain('javascript');
    expect(JSON.stringify(toPortableText(blocks, 'x'))).not.toContain('javascript');
    const safe = parseMarkdown('A [safe](https://x.example/s) link.');
    const pt = toPortableText(safe, 'doc')[0] as {
      markDefs: { _type: string; _key: string; href: string }[];
      children: { text: string; marks: string[] }[];
    };
    expect(pt.markDefs).toEqual([
      { _type: 'link', _key: 'doc-0-1-link', href: 'https://x.example/s' },
    ]);
    expect(pt.children[1]).toMatchObject({ text: 'safe', marks: ['doc-0-1-link'] });
  });

  test('a link in a quote becomes banner text without the URL', () => {
    const out = toPortableText(parseMarkdown('> See [the notice](https://x.example/n).'), 'x');
    expect(out[0]).toMatchObject({ _type: 'vitops_banner', message: 'See the notice.' });
  });

  test('parses what it does support', () => {
    const blocks = parseMarkdown('# T\n\n> note\n\n- one\n- two\n\nA **bold** word and `code`.');
    expect(blocks.map((b) => b.kind)).toEqual(['heading', 'quote', 'list', 'paragraph']);
    expect(blocks[2]).toMatchObject({
      kind: 'list',
      items: [[{ text: 'one' }], [{ text: 'two' }]],
    });
  });
});

describe('the Bricks shortcode allowlist', () => {
  // The PHP names the files it will read, and the generator names the files it
  // writes. Nothing links them at runtime, so a renamed document would leave the
  // shortcode rendering an empty string on a live page — silently.
  test('matches the filenames the generator emits', () => {
    const php = readFileSync(new URL('../../../../bricks/load.php', import.meta.url), 'utf8');
    const block = /'vitops_legal'[\s\S]*?\$allowed\s*=\s*array\(([\s\S]*?)\);/.exec(php);
    expect(block, 'the [vitops_legal] allowlist should exist in bricks/load.php').toBeTruthy();

    const allowed = Object.fromEntries(
      [...block![1]!.matchAll(/'([a-z]+)'\s*=>\s*'([a-z-]+)'/g)].map((m) => [m[1], m[2]]),
    );
    expect(allowed).toEqual(DOC_SLUGS);
  });
});

describe('output formats', () => {
  test('HTML escapes text and nests lists properly', () => {
    const html = toHtmlFragment(parseMarkdown('## H\n\n- a & b\n\n**x**'));
    expect(html).toBe('<h2>H</h2><ul><li>a &amp; b</li></ul><p><strong>x</strong></p>');
  });

  test('a trailing {#id} becomes the heading id and leaves the text', () => {
    expect(toHtmlFragment(parseMarkdown('### Section {#sec-1}'))).toBe(
      '<h3 id="sec-1">Section</h3>',
    );
    expect(toHtmlFragment(parseMarkdown('### Not {#Bad id}'))).toBe('<h3>Not {#Bad id}</h3>');
  });

  test('Portable Text matches the shape EmDash seeds', () => {
    const blocks = toPortableText(parseMarkdown('# Title\n\n> warn\n\n## H\n\n- item'), 'privacy');

    // The h1 is the page title field in EmDash, not a content block.
    expect(JSON.stringify(blocks)).not.toContain('Title');

    expect(blocks[0]).toEqual({
      _type: 'vitops_banner',
      _key: 'privacy-1',
      message: 'warn',
      tone: 'warning',
      dismissible: false,
    });
    expect(blocks[1]).toMatchObject({ _type: 'block', style: 'h2', markDefs: [] });
    expect(blocks[2]).toMatchObject({ _type: 'block', style: 'normal', listItem: 'bullet' });
  });

  test('are keyed by filename and stay stable across identical builds', () => {
    const site = fixture();
    expect(Object.keys(generateLegal(site, { output: 'html' }))).toEqual([
      'privacy-policy.html',
      'terms-of-service.html',
      'cookie-notice.html',
    ]);
    // No clock, no randomness — a rebuild of an unchanged config is byte-identical.
    expect(generateLegal(site)).toEqual(generateLegal(site));
    expect(generateLegal(site, { output: 'portable-text' })).toEqual(
      generateLegal(site, { output: 'portable-text' }),
    );
  });
});

/**
 * `designSystem` is an object — `{ themes, defaultTheme, defaultColorScheme }` —
 * rather than the bare theme map it used to be. It had to become one: every key
 * of the old map was a theme name, so there was nowhere to put a system-wide
 * field without it colliding with a theme of that name.
 *
 * Both older spellings still resolve, keyed off what cannot be a theme name in
 * the other reading (`colors` → a bare DesignSystem; `themes` → already
 * canonical; neither → the legacy map).
 */
describe('designSystem normalisation', () => {
  const base = (site: Record<string, unknown> = {}) => {
    const { designSystem: _drop, ...rest } = fixture();
    return { ...rest, site: { ...rest.site, ...site } } as Record<string, unknown>;
  };
  const themesOf = (designSystem: unknown) =>
    Object.keys(resolveConfig({ ...base(), designSystem }).designSystem.themes);

  test('accepts the canonical shape', () => {
    expect(themesOf({ themes: { default: defaultConfig() } })).toEqual(['default']);
  });

  test('accepts a legacy bare theme map', () => {
    expect(themesOf({ default: defaultConfig(), elegant: { extends: 'default' } })).toEqual([
      'default',
      'elegant',
    ]);
  });

  test('accepts a bare DesignSystem written inline', () => {
    expect(themesOf(defaultConfig())).toEqual(['default']);
  });

  test('rejects a themes map with no default and no defaultTheme', () => {
    expect(() => themesOf({ themes: { elegant: defaultConfig() } })).toThrow(
      /themes must include a "default"/,
    );
  });

  test('rejects a defaultTheme that names no entry', () => {
    expect(() => themesOf({ themes: { default: defaultConfig() }, defaultTheme: 'nope' })).toThrow(
      /defaultTheme "nope" is not in designSystem\.themes/,
    );
  });

  /**
   * Normalisation runs BEFORE the A/B merge. With the merge first, an override's
   * key path depended on which shorthand the base config happened to use — so the
   * same patch landed in a different place in two otherwise-equivalent configs.
   */
  test('applies an A/B override against the canonical shape, whatever the base used', () => {
    const withVariant = (designSystem: unknown) =>
      resolveConfig(
        {
          ...base({
            environments: { production: { url: 'https://acme.example', variant: 'b' } },
            abTesting: {
              enabled: true,
              variants: {
                b: {
                  environment: 'production',
                  overrides: { designSystem: { themes: { elegant: { extends: 'default' } } } },
                },
              },
            },
            plan: { key: 'test', addons: ['ab_testing'] },
          }),
          designSystem,
        },
        'production',
      ).designSystem.themes;

    // Base written canonically, and base written as a legacy bare map, must land
    // the same override in the same place.
    for (const ds of [{ themes: { default: defaultConfig() } }, { default: defaultConfig() }])
      expect(Object.keys(withVariant(ds)).sort()).toEqual(['default', 'elegant']);
  });

  test('normalises a shorthand inside the override too', () => {
    const themes = resolveConfig(
      {
        ...base({
          environments: { production: { url: 'https://acme.example', variant: 'b' } },
          abTesting: {
            enabled: true,
            variants: {
              b: {
                environment: 'production',
                // Legacy spelling in the patch — must not nest under `themes.themes`.
                overrides: { designSystem: { elegant: { extends: 'default' } } },
              },
            },
          },
          plan: { key: 'test', addons: ['ab_testing'] },
        }),
        designSystem: { themes: { default: defaultConfig() } },
      },
      'production',
    ).designSystem.themes;
    expect(Object.keys(themes).sort()).toEqual(['default', 'elegant']);
  });
});

describe('quebec (Law 25) templates', () => {
  const qc = (legal: object = {}, site: Partial<Config['site']> = {}, org = {}): Config => {
    const base = fixture({}, org);
    return {
      ...base,
      site: {
        ...base.site,
        legal: { ...base.site.legal, jurisdiction: 'qc', ...legal },
        ...site,
      },
    } as Config;
  };
  const qcPrivacy = (c: Config) => renderMarkdown(c, 'privacy');

  test('registers all three documents and validates', () => {
    expect(validateConfig(qc()).ok).toBe(true);
    expect(Object.keys(generateLegal(qc()))).toEqual([
      'privacy-policy.md',
      'terms-of-service.md',
      'cookie-notice.md',
    ]);
  });

  test('every document carries both review banners, and resolves cleanly', () => {
    for (const [name, content] of Object.entries(generateLegal(qc()))) {
      expect(content, name).toContain('not legal advice');
      expect(content, name).toContain('Quebec (Law 25)');
      expect(content, name).toContain('NOT been reviewed by counsel');
      expect(content, name).not.toMatch(/\$\{|undefined|\[object Object\]/);
    }
  });

  test('stays inside the closed markdown subset, in every output format', () => {
    for (const output of ['md', 'html', 'portable-text'] as const)
      expect(() => generateLegal(qc(), { output })).not.toThrow();
    const pt = JSON.parse(generateLegal(qc(), { output: 'portable-text' })['privacy-policy.json']!);
    expect(pt.filter((b: { _type: string }) => b._type === 'vitops_banner')).toHaveLength(2);
  });

  test('carries the Law 25 content PIPEDA prose lacks, and none of the ca framing', () => {
    const md = qcPrivacy(qc());
    for (const needle of [
      'person in charge of the protection of personal information',
      'portability',
      'rectification',
      'de-index',
      'automated processing',
      "Commission d'accès à l'information du Québec",
    ])
      expect(md).toContain(needle);
    expect(md).not.toContain('Office of the Privacy Commissioner of Canada');
    expect(md).not.toContain('outside of Canada');
  });

  test('names the person in charge only when the config does', () => {
    expect(qcPrivacy(qc())).not.toContain('Inc. is ');
    expect(qcPrivacy(qc())).not.toContain('..');
    const named = qc({
      privacyPolicy: {
        enabled: true,
        privacyOfficer: { name: 'Jean Tremblay', email: 'jean@acme.example' },
        privacyOfficerTitle: 'President',
      },
    });
    expect(qcPrivacy(named)).toContain('is Jean Tremblay (President)');
  });

  test('frames transfers as leaving Quebec, and asserts the assessment only when attested', () => {
    const withUs = (assess: boolean) =>
      qc({
        privacyPolicy: {
          enabled: true,
          impactAssessments: assess,
          processors: [
            { name: 'Mailer', purpose: 'email', storage: [{ country: 'the United States' }] },
            { name: 'Host', purpose: 'hosting', storage: [{ country: 'Canada' }] },
          ],
        },
      });
    const off = qcPrivacy(withUs(false));
    expect(off).toContain('outside Quebec');
    expect(off).toContain('elsewhere in Canada');
    expect(off).not.toContain('we carry out a privacy impact assessment');
    expect(qcPrivacy(withUs(true))).toContain('we carry out a privacy impact assessment');
  });

  test('says nothing about transfers when nothing is stored outside Quebec', () => {
    expect(qcPrivacy(qc())).not.toContain('Transfers Outside Quebec');
  });

  test('promises "off until you choose" only under an opt-in consent model', () => {
    const tracked = (type: 'opt-in' | 'opt-out') =>
      qc(
        { cookieConsent: { enabled: true, type, categories: ['Analytics'] } },
        { analytics: { googleAnalyticsId: 'G-1' } },
      );
    expect(qcPrivacy(tracked('opt-in'))).toContain('None of these is activated until you choose');
    const out = qcPrivacy(tracked('opt-out'));
    expect(out).not.toContain('None of these is activated until you choose');
    expect(out).toContain('deactivate');
    expect(renderMarkdown(tracked('opt-in'), 'cookies')).toContain(
      'not activated until you choose',
    );
  });

  test('omits the profiling section when nothing on the site profiles', () => {
    expect(qcPrivacy(qc())).not.toContain('Identify, Locate or Profile');
  });

  test('terms are Quebec civil-law terms, defaulting to Quebec law', () => {
    const noProvince = qc(
      {},
      {},
      { address: { addressLocality: 'Gatineau', addressCountry: 'Canada' } },
    );
    const terms = renderMarkdown(noProvince, 'terms');
    expect(terms).toContain('the laws of Quebec and the federal laws of Canada');
    expect(terms).toContain('gross fault');
    expect(terms).toContain('Consumer Protection Act');
    expect(terms).not.toContain('to the fullest extent permitted by law');
  });
});

describe('CASL paragraph', () => {
  const withNewsletter = (jurisdiction: 'ca' | 'qc') => {
    const base = fixture({
      templates: { signup: { type: 'form', fields: [{ name: 'newsletter', type: 'checkbox' }] } },
    });
    return {
      ...base,
      site: { ...base.site, legal: { ...base.site.legal, jurisdiction } },
    } as Config;
  };

  test('appears only when a form collects a newsletter sign-up', () => {
    for (const j of ['ca', 'qc'] as const) {
      expect(renderMarkdown(withNewsletter(j), 'privacy')).toContain('Anti-Spam Legislation');
      expect(renderMarkdown(fixture(), 'privacy')).not.toContain('Anti-Spam Legislation');
    }
  });
});

describe('email campaigns', () => {
  const campaigns = (enabled?: boolean): Partial<Config['site']> => ({
    campaigns: {
      provider: 'sendfox',
      ...(enabled === undefined ? {} : { enabled }),
      lists: { waitlist: { label: 'Waitlist', sendfox: { listId: 1 } } },
    },
  });

  test('a configured signup raises the CASL paragraph with no newsletter field on any form', () => {
    expect(privacyOf(fixture(campaigns()))).toContain('Anti-Spam Legislation');
  });

  test('a disabled block does not', () => {
    expect(privacyOf(fixture(campaigns(false)))).not.toContain('Anti-Spam Legislation');
  });

  test('the policy names the provider as a processor', () => {
    expect(privacyOf(fixture(campaigns()))).toContain('SendFox');
  });

  test('the CASL section names the requester and how to reach them (SOR/2012-36, s. 4)', () => {
    const text = privacyOf(fixture(campaigns()));
    expect(text).toContain('Acme Widgets Inc. asks for your consent');
    expect(text).toContain('https://acme.example');
    expect(text).toMatch(/withdraw your consent at any time/);
  });

  test('the CASL section carries a stable id a sign-up form can link to', () => {
    const cfg = fixture(campaigns());
    const html = generateLegal(cfg, { output: 'html', docs: ['privacy'] });
    expect(Object.values(html)[0]).toContain(`<h3 id="${CASL_SECTION_ID}">`);
    const md = generateLegal(cfg, { output: 'md', docs: ['privacy'] });
    expect(Object.values(md)[0]).toContain('### Commercial Electronic Messages\n');
    expect(Object.values(md)[0]).not.toContain('{#');
  });

  test('Zoho Campaigns is named too, and beside Bigin rather than instead of it', () => {
    const cfg = fixture({
      crm: { provider: 'bigin', bigin: { dataCenter: 'ca' } },
      campaigns: {
        provider: 'zoho-campaigns',
        zohoCampaigns: { dataCenter: 'eu' },
        lists: { blog: { label: 'Blog', zohoCampaigns: { listKey: 'k' } } },
      },
    });
    const text = privacyOf(cfg);
    expect(text).toContain('Zoho Campaigns');
    expect(text).toContain('Zoho Bigin');
  });
});

describe('LEGAL_PATHS', () => {
  test('names a short route for every document, distinct from its file stem', () => {
    expect(Object.keys(LEGAL_PATHS).sort()).toEqual([...DOC_ORDER].sort());
    // The file stem and the route are deliberately different things (`cookie-notice.*` is
    // served at `/cookies`); nothing may assume one is the other.
    expect(LEGAL_PATHS.cookies).toBe('/cookies');
    for (const doc of DOC_ORDER) expect(LEGAL_PATHS[doc]).toMatch(/^\/[a-z]+$/);
  });
});

describe('one structure across the four documents', () => {
  const withAll = () => {
    const site = baseSite();
    site.legal = {
      ...site.legal,
      privacyPolicy: { enabled: true, lastUpdated: '2026-08-01' },
      termsOfService: { enabled: true, lastUpdated: '2026-09-15' },
      cookieConsent: {
        enabled: true,
        type: 'opt-in',
        lastUpdated: '2026-10-20',
        categories: ['Essential'],
      },
      accessibilityStatement: { enabled: true, lastUpdated: '2026-11-12' },
    };
    return fixture(site);
  };

  test('each document prints its OWN date, in the same long format', () => {
    const cfg = withAll();
    expect(renderMarkdown(cfg, 'privacy')).toContain('Last updated: August 1, 2026');
    expect(renderMarkdown(cfg, 'terms')).toContain('Last updated: September 15, 2026');
    expect(renderMarkdown(cfg, 'cookies')).toContain('Last updated: October 20, 2026');
    expect(renderMarkdown(cfg, 'accessibility')).toContain('Last updated: November 12, 2026');
  });

  test('a document with no date of its own prints none, never another document’s', () => {
    const cfg = fixture(); // privacy dated, terms and cookies not
    expect(renderMarkdown(cfg, 'terms')).not.toContain('Last updated');
    expect(renderMarkdown(cfg, 'cookies')).not.toContain('Last updated');
    expect(renderMarkdown(cfg, 'privacy')).not.toMatch(/\d{4}-\d{2}-\d{2}/);
  });

  test('the contact email is a mailto link in every document', () => {
    const cfg = withAll();
    for (const doc of ['privacy', 'terms', 'cookies'] as const)
      expect(renderMarkdown(cfg, doc)).toContain(
        '[privacy@acme.example](mailto:privacy@acme.example)',
      );
  });
});

describe('renderBody (what a review binds to)', () => {
  test('drops both review banners and nothing else', () => {
    const cfg = fixture();
    for (const jurisdiction of ['ca', 'qc'] as const) {
      const site = { ...cfg.site, legal: { ...cfg.site.legal!, jurisdiction } };
      const c = { ...cfg, site } as Config;
      for (const doc of ['privacy', 'terms', 'cookies'] as const) {
        const full = renderMarkdown(c, doc);
        const body = renderBody(c, doc);
        expect(body).not.toContain('not legal advice');
        expect(body).not.toContain('Law 25): this document');
        expect(body.length).toBeLessThan(full.length);
        expect(body).toContain('## ');
      }
    }
  });

  test('is stable for an unchanged config and moves when the facts do', () => {
    const a = renderBody(fixture(), 'privacy');
    expect(renderBody(fixture(), 'privacy')).toBe(a);
    const changed = fixture({}, { email: 'someone-else@acme.example' });
    expect(renderBody(changed, 'privacy')).not.toBe(a);
  });
});

describe('lead log retention (site.notifications.persist)', () => {
  const withPersist = (persist: object | undefined, jurisdiction: 'ca' | 'qc' = 'ca') => {
    const cfg = fixture({ notifications: { persist } as never });
    return {
      ...cfg,
      site: { ...cfg.site, legal: { ...cfg.site.legal!, jurisdiction } },
    } as Config;
  };
  const SENTENCE = 'Details you send us through a form on this website are kept in our records for';

  test('formatRetentionDays: whole years only for exact multiples of 365, otherwise exact days', () => {
    expect(formatRetentionDays(730)).toBe('2 years');
    expect(formatRetentionDays(365)).toBe('1 year');
    // 180 days is not "6 months": the store does not round, so the policy must not.
    expect(formatRetentionDays(180)).toBe('180 days');
    expect(formatRetentionDays(90)).toBe('90 days');
    expect(formatRetentionDays(1)).toBe('1 day');
    expect(formatRetentionDays(400)).toBe('400 days');
  });

  test('says nothing about form retention when the lead log is off', () => {
    expect(derivePolicyVars(fixture()).leadRetention).toBeUndefined();
    expect(renderMarkdown(fixture(), 'privacy')).not.toContain(SENTENCE);
  });

  test('states the configured period, in both jurisdictions', () => {
    for (const jurisdiction of ['ca', 'qc'] as const) {
      const md = renderMarkdown(withPersist({ retentionDays: 90 }, jurisdiction), 'privacy');
      expect(md).toContain(`${SENTENCE} 90 days and then deleted.`);
    }
  });

  test('states the default period for an empty persist block, from the one shared default', async () => {
    const { DEFAULT_LEAD_RETENTION_DAYS } = await import('@getvitops/config/providers');
    const md = renderMarkdown(withPersist({}), 'privacy');
    expect(md).toContain(`${SENTENCE} ${formatRetentionDays(DEFAULT_LEAD_RETENTION_DAYS)} and`);
    expect(md).toContain('2 years');
  });

  test('the store and the policy read the same default, so they cannot drift', async () => {
    const { DEFAULT_RETENTION_DAYS } = await import('@getvitops/utils/notify');
    const { DEFAULT_LEAD_RETENTION_DAYS } = await import('@getvitops/config/providers');
    expect(DEFAULT_RETENTION_DAYS).toBe(DEFAULT_LEAD_RETENTION_DAYS);
  });

  test('keeps the sentence beside, not instead of, the consumer’s own retention wording', () => {
    const cfg = withPersist({ retentionDays: 365 });
    const withText = {
      ...cfg,
      site: {
        ...cfg.site,
        legal: {
          ...cfg.site.legal!,
          privacyPolicy: {
            ...cfg.site.legal!.privacyPolicy!,
            retention: '24 months after last contact',
          },
        },
      },
    } as Config;
    const md = renderMarkdown(withText, 'privacy');
    expect(md).toContain('we keep personal information for 24 months after last contact.');
    expect(md).toContain(`${SENTENCE} 1 year and then deleted.`);
  });

  test('changing the period changes the text, which un-reviews the document', () => {
    const a = renderBody(withPersist({ retentionDays: 90 }), 'privacy');
    expect(renderBody(withPersist({ retentionDays: 90 }), 'privacy')).toBe(a);
    expect(renderBody(withPersist({ retentionDays: 180 }), 'privacy')).not.toBe(a);
    expect(renderBody(withPersist(undefined), 'privacy')).not.toBe(a);
  });

  describe('leadLogWarnings', () => {
    test('is silent when the lead log is off', () => {
      expect(leadLogWarnings(fixture())).toEqual([]);
    });

    test('is silent when the policy is generated and states no competing period', () => {
      expect(leadLogWarnings(withPersist({}))).toEqual([]);
    });

    test('warns when the log is on and no privacy policy is generated to state the period', () => {
      const cfg = withPersist({});
      const off = {
        ...cfg,
        site: {
          ...cfg.site,
          legal: {
            ...cfg.site.legal!,
            privacyPolicy: { ...cfg.site.legal!.privacyPolicy!, enabled: false },
          },
        },
      } as Config;
      expect(leadLogWarnings(off)).toEqual([
        expect.stringMatching(/privacyPolicy.*not enabled.*how long/),
      ]);
    });

    test('warns when two retention statements would both be published', () => {
      const cfg = withPersist({});
      const both = {
        ...cfg,
        site: {
          ...cfg.site,
          legal: {
            ...cfg.site.legal!,
            privacyPolicy: { ...cfg.site.legal!.privacyPolicy!, retention: '24 months' },
          },
        },
      } as Config;
      expect(leadLogWarnings(both)).toEqual([expect.stringMatching(/both state a retention/)]);
    });
  });
});
