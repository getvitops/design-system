/**
 * Site config → the facts a legal document asserts.
 *
 * The division of labour here is the whole point: **the config records facts,
 * the template owns prose.** Nothing in this module writes a sentence a lawyer
 * would need to review, and nothing in a template invents a fact. That is what
 * lets the wording be corrected without touching a consumer's config, and a
 * consumer's provider to change without touching the prose.
 *
 * Everything it returns is derived from config the site already has to hold to
 * function — which analytics ID is set, which forms exist, where it deploys —
 * plus the facts a consumer declares in `legal.privacyPolicy`. There is no
 * source of truth here beyond `Config`.
 *
 * Pure: no I/O, no clock. `lastUpdated` comes from the config rather than
 * `Date.now()` so a rebuild produces a byte-identical document.
 */
import { DEFAULT_LEAD_RETENTION_DAYS } from '@getvitops/config/providers';
import { t } from '@getvitops/utils/content';
import {
  JURISDICTION_COUNTRIES,
  resolvePrivacyContact,
  type ContactObject,
  type Config,
} from '../config.ts';
import { deriveAccessibilityVars, type AccessibilityVars } from './accessibility.ts';
import { resolveProcessors, type Processor } from './providers.ts';
import { link } from './templates/shared.ts';

/**
 * The facts every legal template renders from.
 *
 * List-shaped fields are `string[]`, not pre-joined strings, because they land
 * in bullet positions: a template that splices an empty string into a list emits
 * a stray `-` bullet, and that is exactly the kind of silent breakage a
 * published policy must not have.
 */
export interface PolicyVars {
  businessName: string;
  url: string;
  /** Reads after "at": "…contact our Privacy Officer at <this>." */
  mailingAddress: string;
  /** The privacy policy's own date. Terms and the cookie notice carry theirs below. */
  lastUpdated: string | undefined;
  termsLastUpdated: string | undefined;
  cookiesLastUpdated: string | undefined;
  /** Extra retention sentence, when the consumer stated one. */
  retention: string | undefined;
  /**
   * How long form submissions kept in the site's lead log are held, as prose ("2 years"). Present
   * only when `site.notifications.persist` is set, and derived from its `retentionDays` rather than
   * typed again, so the policy cannot state a period the store does not enforce.
   */
  leadRetention: string | undefined;
  /** A consumer-supplied governing-law phrase, which wins over the two below. */
  governingLaw: string | undefined;
  /** Province/territory, spelled out — "Ontario", never "ON". */
  governingProvince: string | undefined;
  governingCountry: string;

  /** Circumstances in which personal information is collected. */
  collectionReasons: string[];
  /** Categories of personal information collected. */
  piiCollected: string[];
  /** What the browser sends automatically. */
  techInfo: string[];
  /** Why that technical information is used. */
  techInfoPurposes: string[];
  /** What cookies track. */
  cookieTracked: string[];
  /** Why cookies are used. */
  cookiePurposes: string[];
  /** A sentence about the consent tool, or `undefined` when there is none. */
  cookieTool: string | undefined;
  /** How collected information is used. */
  usePurposes: string[];
  /** Choices a visitor has. */
  optOutOptions: string[];
  /** The subset of `optOutOptions` about cookies — an e-mail unsubscribe link is
   * not a cookie choice, and listing it in a cookie notice reads as padding. */
  cookieOptOutOptions: string[];

  processors: Processor[];
  /**
   * Cookies the site sets itself.
   *
   * Separate from `processors`, which are third parties — no provider table would
   * ever name a first-party cookie, so without this the notice can say "we do not
   * set cookies" while `_ac` sits in the visitor's browser.
   */
  firstPartyCookies: { name: string; purpose: string; retention: string }[];
  /**
   * The country this document frames transfers as *leaving*, from the jurisdiction
   * rather than the org's address — a `ca` policy says "outside of Canada" even for
   * a business incorporated elsewhere. (`governingCountry` is the address, and
   * drives a different sentence: the terms' governing-law clause.)
   */
  jurisdictionCountry: string;
  /**
   * Reads after "including": foreign countries where information rests, with no
   * category attached — the broad claim.
   */
  storageCountries: string | undefined;
  /**
   * Foreign storage locations holding only SOME categories. Structured rather than
   * pre-joined, because the connective ("in the case of") is the template's word,
   * not a fact. Disjoint from `storageCountries`: a country already claimed
   * unscoped is never repeated here, since the unscoped claim is the broader one.
   */
  scopedStorage: { country: string; scope: string }[];
  /**
   * Reads after "the laws of": foreign jurisdictions that can compel a provider to
   * produce information, EXCLUDING any already named in `storageCountries` —
   * saying US law reaches information already disclosed as stored in the US adds a
   * sentence and no fact.
   */
  operatorCountries: string | undefined;
  /**
   * Reads after "including": "…the United States and the European Union".
   *
   * @deprecated Split into `storageCountries` and `operatorCountries`, which keep
   * residency and legal reach apart. Retained, and still every country the field
   * ever named, so a consumer's own template renders what it always rendered.
   */
  countries: string | undefined;
  consentModel: 'opt-in' | 'opt-out' | 'none';
  cookieCategories: string[];
  /** Name of the privacy contact, when `privacyOfficer` is an inline contact with one. */
  privacyOfficerName: string | undefined;
  /** Title of the person in charge of privacy, as declared (`privacyOfficerTitle`). */
  privacyOfficerTitle: string | undefined;
  /** `legal.privacyPolicy.impactAssessments === true` — an attestation, never inferred. */
  transferAssessment: boolean;
  /**
   * Technologies on the site that can identify or profile a visitor, as noun
   * phrases: providers that set cookies, session replay, ad attribution, ad pixels.
   * Derived from what the config already enables; empty when none is.
   */
  trackingTechnologies: string[];
  /** A form asks for a newsletter/subscription — the one signal that the site sends commercial e-mail. */
  newsletterSignup: boolean;
  /** What the accessibility statement asserts; see `accessibility.ts`. Only that document reads it. */
  accessibility: AccessibilityVars;
}

// ── Helpers ─────────────────────────────────────────────────────────────────────

/** "A", "A and B", "A, B and C". */
export function list(items: string[]): string {
  if (items.length <= 1) return items[0] ?? '';
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

/** Order-preserving dedupe — the bullet lists are assembled from several sources. */
const uniq = (items: (string | undefined)[]): string[] => [
  ...new Set(items.filter((s): s is string => !!s)),
];

/**
 * Render a contact into the phrase that follows "at". Prefers e-mail (the
 * channel a reader can actually use from the page) and adds the postal address
 * when there is one, because access and correction requests are commonly posted.
 */
function formatContact(contact: ContactObject | undefined): string {
  if (!contact) return '';
  const a = contact.address;
  const postal =
    a &&
    [
      a.streetAddress,
      a.addressLocality,
      [a.addressRegion, a.postalCode].filter(Boolean).join(' '),
      a.addressCountry,
    ]
      .filter(Boolean)
      .join(', ');
  const email = contact.email ? link(contact.email, `mailto:${contact.email}`) : undefined;
  if (email && postal) return `${email}, or by mail at ${postal}`;
  return email ?? postal ?? '';
}

/**
 * What a form field actually collects, as a noun phrase.
 *
 * Typed fields carry their meaning (`email` is an e-mail address in any form);
 * `text` does not, so it falls back to the field's name. A policy that under-
 * describes what a form collects is the failure mode worth avoiding, so an
 * unrecognised text field lands in a catch-all bullet rather than being dropped.
 */
function fieldPhrase(name: string, type: string): string | undefined {
  switch (type) {
    // `hidden` is not visitor-supplied and a honeypot exists to be left empty —
    // describing either as collected information would be inaccurate.
    case 'hidden':
      return undefined;
    case 'email':
      return 'your e-mail address';
    case 'tel':
      return 'your telephone number';
    case 'url':
      return 'any website address you provide';
    case 'date':
      return 'any dates you provide';
    case 'file':
      return 'any files or documents you upload';
    case 'textarea':
      return 'the content of the messages you send us';
    case 'number':
      return 'any numeric details you provide';
    case 'password':
      return 'account credentials';
    case 'select':
    case 'radio':
    case 'checkbox':
    case 'checkboxes':
      return 'your answers to the questions we ask';
    default:
      break;
  }
  if (/name/i.test(name)) return 'your name';
  if (/compan|organi|business/i.test(name)) return 'your company or organization name';
  if (/address|street|city|province|state|postal|zip|country/i.test(name))
    return 'your mailing address';
  return 'the other details you enter in our forms';
}

const PROVINCES: Record<string, string> = {
  AB: 'Alberta',
  BC: 'British Columbia',
  MB: 'Manitoba',
  NB: 'New Brunswick',
  NL: 'Newfoundland and Labrador',
  NS: 'Nova Scotia',
  NT: 'Northwest Territories',
  NU: 'Nunavut',
  ON: 'Ontario',
  PE: 'Prince Edward Island',
  QC: 'Quebec',
  SK: 'Saskatchewan',
  YT: 'Yukon',
};

/**
 * `addressRegion` is conventionally a two-letter code, which is right for a
 * postal address and wrong inside a governing-law clause — "the laws of ON" is
 * not a sentence a lawyer would sign off. Anything already spelled out (or from
 * another country) passes through untouched.
 */
function expandProvince(region: string | undefined): string | undefined {
  if (!region) return undefined;
  return PROVINCES[region.toUpperCase()] ?? region;
}

/** Every field across every `form` template, honeypots excluded. */
function formFields(site: Config['site']): { name: string; type: string }[] {
  const out: { name: string; type: string }[] = [];
  for (const tpl of Object.values(site.templates ?? {})) {
    if (tpl.type !== 'form') continue;
    for (const f of tpl.fields ?? []) out.push({ name: f.name, type: f.type });
  }
  return out;
}

// ── Derivation ──────────────────────────────────────────────────────────────────

/**
 * A retention period in days as it reads in a policy. Whole years only for an exact multiple of 365,
 * otherwise exact days: "6 months" for 180 days would be a rounding the store does not make, and a
 * published retention period is a promise.
 */
export function formatRetentionDays(days: number): string {
  if (days % 365 === 0) {
    const years = days / 365;
    return `${years} year${years === 1 ? '' : 's'}`;
  }
  return `${days} day${days === 1 ? '' : 's'}`;
}

export function derivePolicyVars(cfg: Config): PolicyVars {
  // The two sections this reads from. Everything the policy asserts about the
  // *company* comes from `organization`; everything it asserts about what the
  // *site* does (forms, analytics, cookies, A/B) comes from `site`.
  const site = cfg.site;
  const org = cfg.organization;
  const locale = site.defaultLocale;
  const legal = site.legal;
  const privacy = legal?.privacyPolicy;
  const processors = resolveProcessors(cfg);
  const fields = formFields(site);
  const hasForms = fields.length > 0;
  // Any configured provider counts, whether its config is an ID string
  // (`googleAnalyticsId`) or an object (`matomo`). Checking only for strings
  // would silently under-report a Matomo-only site as having no analytics at all.
  const hasAnalytics = Object.values(site.analytics ?? {}).some((v) =>
    typeof v === 'string' ? v.length > 0 : !!v,
  );
  const cookieProcessors = processors.filter((p) => p.cookies?.length);
  const consent = legal?.cookieConsent;
  const contact = resolvePrivacyContact(cfg);

  const businessName =
    org?.legalName ?? (org?.name != null ? t(org.name, locale, locale) : undefined) ?? 'we';

  const collectionReasons = uniq([
    'contact us through e-mail, telephone, mail or other correspondence',
    hasForms ? 'submit one of the forms on our Site' : undefined,
    org?.services && Object.keys(org.services).length > 0
      ? 'register for a service we provide'
      : undefined,
    fields.some((f) => /newsletter|subscribe|mailing/i.test(f.name))
      ? 'register to receive our newsletter'
      : undefined,
  ]);

  // Only claim to collect what a configured form actually asks for. With no
  // forms, the generic categories stand in — the site still receives whatever a
  // visitor sends by e-mail.
  const piiCollected = uniq([
    ...(hasForms
      ? fields.map((f) => fieldPhrase(f.name, f.type))
      : [
          'your full name',
          'contact information, such as your address, telephone number, or e-mail address',
        ]),
    'any other personal information that you choose to submit to us',
  ]);

  // Session replay is a materially different disclosure from page-view analytics
  // and cannot be folded into `hasAnalytics`: a policy that lists "the pages you
  // view" while the site records mouse movement, scrolling and clicks is
  // under-disclosing, not summarising.
  const hasSessionReplay = !!site.analytics?.clarityId;

  const techInfo = uniq([
    'your domain name',
    'your numerical IP address',
    hasAnalytics ? 'the pages you view and the files you request' : undefined,
    hasAnalytics ? 'the type of browser and operating system you use' : undefined,
    hasAnalytics ? 'the address of the site that referred you' : undefined,
    hasSessionReplay
      ? 'a recording of how you interacted with a page, including mouse movement, scrolling and clicks'
      : undefined,
  ]);

  const techInfoPurposes = uniq([
    hasAnalytics ? 'measure the performance of our Site' : undefined,
    hasSessionReplay ? 'see where visitors encounter difficulty using our Site' : undefined,
    site.security?.turnstile?.siteKey
      ? 'protect our Site and its forms from automated abuse'
      : undefined,
    'better understand how visitors use our Site',
    'improve our Site to better meet your needs',
  ]);

  const ab = site.abTesting;

  /**
   * A site offering the `preferences` category stores at least one setting the
   * visitor chose — `<wc-color-scheme-toggle>` writes `vitops-color-scheme` to local
   * storage, gated on exactly this category. The banner asking about it while the
   * notice never mentions it is the disclosure gap `providers.ts` exists to
   * prevent, just on the browser-storage side rather than the third-party one.
   */
  const hasPreferences = consent?.enabled === true && !!consent.categories?.includes('preferences');

  /**
   * `site.tracking.enabled` writes the `_ac` cookie: the click ID from the ad a
   * visitor followed, kept for 90 days so a later enquiry can be attributed to
   * the campaign that produced it. It is first-party and never leaves the site,
   * which is exactly why nothing in the provider table would ever mention it —
   * and why it has to be stated here instead. A notice that lists every
   * third-party cookie while omitting the one the site sets itself is the same
   * disclosure defect, pointed inward.
   */
  const hasAdTracking = site.tracking?.enabled === true;

  const cookieTracked = uniq([
    'your IP address',
    'the type of web browser and operating system used',
    'the pages of the Site visited',
    hasPreferences
      ? 'display settings you have chosen, such as light or dark appearance'
      : undefined,
    hasAdTracking ? 'which advertisement or campaign brought you to our Site' : undefined,
    ab?.enabled ? 'which version of a page you were shown' : undefined,
    hasSessionReplay ? 'how you moved through and interacted with a page' : undefined,
  ]);

  const cookiePurposes = uniq([
    'keep the Site functioning as you move between pages',
    hasAnalytics ? 'understand how our Site is used, in aggregate' : undefined,
    hasPreferences ? 'remember display settings you choose, between visits' : undefined,
    hasAdTracking
      ? 'attribute an enquiry to the advertisement that brought you here, for up to 90 days'
      : undefined,
    hasSessionReplay ? 'recognise a returning visit as part of the same session' : undefined,
    ab?.enabled ? 'keep you on a consistent version of the Site between visits' : undefined,
    site.security?.turnstile?.siteKey ? 'distinguish visitors from automated traffic' : undefined,
  ]);

  // Not "shown when you first visit": the banner is raised by whatever needs the
  // permission, at the point it needs it — on arrival for an analytics tag, on the
  // click for a display setting. A site that gates nothing never shows one at all,
  // so promising a first-visit banner would describe a thing that never happens.
  const cookieTool = consent?.enabled
    ? consent.type === 'opt-in'
      ? 'You may also choose which categories of cookies to allow using the consent banner, which appears when something on the Site first needs your permission, and you may change that choice at any time.'
      : 'You may also withdraw your consent to non-essential cookies at any time using the consent controls on our Site.'
    : undefined;

  const usePurposes = uniq([
    'respond to your inquiries',
    'supply you with requested products or services',
    site.notifications?.email
      ? 'route your message to the appropriate person in our organization'
      : undefined,
    site.tracking?.enabled ? 'measure the effectiveness of our marketing' : undefined,
    'send you informational or promotional communication',
    'carry out other purposes that are disclosed to you and to which you consent',
    'carry out any other purpose permitted or required by law',
  ]);

  const cookieOptOutOptions = uniq([
    'You may configure your browser to refuse cookies, though parts of our Site may not function as intended.',
    consent?.enabled ? cookieTool : undefined,
    ...processors
      .filter((p) => p.optOut)
      .map((p) => `You may opt out of ${p.name} directly at ${p.optOut}.`),
  ]);

  const optOutOptions = uniq([
    'You may unsubscribe from any commercial e-mail we send using the "unsubscribe" link in that e-mail.',
    ...cookieOptOutOptions,
  ]);

  /**
   * The cross-border disclosure, as two facts rather than one flattened list.
   *
   * Order matters here — each step narrows what the next may claim:
   *
   * 1. Anything in this jurisdiction is not a transfer at all, so it is filtered
   *    out. Without this, `country: "Canada"` rendered "outside of Canada,
   *    including Canada".
   * 2. An unscoped storage country is the BROAD claim; a scoped one covering the
   *    same country would only narrow it, so it is dropped as redundant.
   * 3. An operator country already named as storage adds no fact — "US law reaches
   *    information stored in the US" is a sentence, not information.
   *
   * Steps 2 and 3 are what make the rendered output byte-identical for every config
   * that used `country` (which desugars to both facts).
   *
   * No geography is inferred — "France" is not resolved into "the European Union".
   * Only what the config states is asserted, which is the `matomoLocation` rule.
   */
  const jurisdictionCountry = JURISDICTION_COUNTRIES[legal?.jurisdiction ?? 'ca'];
  // Compare loosely: "the United States" and "United States" are one fact, and a
  // template must never have to know that "canada" is "Canada".
  const norm = (c: string) =>
    c
      .trim()
      .toLowerCase()
      .replace(/^the\s+/, '');
  const foreign = (c: string) => norm(c) !== norm(jurisdictionCountry);

  const allStorage = processors.flatMap((p) => p.storage ?? []);
  const unscoped = uniq(
    allStorage.filter((s) => !s.scope && foreign(s.country)).map((s) => s.country),
  );
  const storageCountries = list(unscoped);
  const named = new Set(unscoped.map(norm));
  const scopedStorage = [
    ...new Map(
      allStorage
        .filter((s) => s.scope && foreign(s.country) && !named.has(norm(s.country)))
        .map((s) => [`${norm(s.country)}|${s.scope!}`, { country: s.country, scope: s.scope! }]),
    ).values(),
  ];
  const operatorCountries = list(
    uniq(processors.map((p) => p.operatorCountry)).filter((c) => foreign(c) && !named.has(norm(c))),
  );

  // Back-compat: every country the old field ever named, unfiltered, in processor
  // order — storage before operator, matching how `country` desugars.
  const countries = list(
    uniq(
      processors.flatMap((p) => [...(p.storage ?? []).map((s) => s.country), p.operatorCountry]),
    ),
  );

  const address = contact?.address ?? org?.address;

  const trackingTechnologies = uniq([
    ...cookieProcessors.map((p) => `${p.name} (${p.purpose})`),
    hasSessionReplay ? 'session recording of how you interact with a page' : undefined,
    hasAdTracking
      ? 'advertising attribution (the `_ac` cookie described in our Cookie Notice)'
      : undefined,
    ...Object.keys(site.ads ?? {}).map((a) => `${a} advertising measurement`),
  ]);

  return {
    businessName,
    url: site.domains?.canonical ?? '',
    mailingAddress: formatContact(contact),
    lastUpdated: privacy?.lastUpdated,
    termsLastUpdated: legal?.termsOfService?.lastUpdated ?? undefined,
    cookiesLastUpdated: legal?.cookieConsent?.lastUpdated,
    retention: privacy?.retention,
    leadRetention: site.notifications?.persist
      ? formatRetentionDays(site.notifications.persist.retentionDays ?? DEFAULT_LEAD_RETENTION_DAYS)
      : undefined,
    governingLaw: legal?.termsOfService?.governingLaw,
    governingProvince: expandProvince(address?.addressRegion),
    governingCountry: address?.addressCountry ?? 'Canada',
    collectionReasons,
    piiCollected,
    techInfo,
    techInfoPurposes,
    cookieTracked,
    cookiePurposes,
    cookieTool,
    usePurposes,
    optOutOptions,
    cookieOptOutOptions,
    processors,
    firstPartyCookies: hasAdTracking
      ? [
          {
            name: '_ac',
            purpose:
              'records the advertisement or campaign you arrived from, so an enquiry can be attributed to it',
            retention: '90 days',
          },
        ]
      : [],
    jurisdictionCountry,
    storageCountries: storageCountries || undefined,
    scopedStorage,
    operatorCountries: operatorCountries || undefined,
    countries: countries || undefined,
    consentModel: consent?.enabled ? (consent.type ?? 'opt-in') : 'none',
    cookieCategories: consent?.categories ?? [],
    privacyOfficerName: contact?.name,
    privacyOfficerTitle: privacy?.privacyOfficerTitle,
    transferAssessment: privacy?.impactAssessments === true,
    trackingTechnologies,
    // Either a form carries a newsletter-ish field, or the site declares an email-list signup
    // (`site.campaigns`) outright. The second is the stronger signal and needs no field-name guess.
    newsletterSignup:
      (site.campaigns != null && site.campaigns.enabled !== false) ||
      fields.some((f) => /newsletter|subscribe|mailing/i.test(f.name)),
    accessibility: deriveAccessibilityVars(cfg),
  };
}
