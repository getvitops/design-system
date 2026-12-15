/**
 * The jurisdiction registry.
 *
 * Adding a jurisdiction is: author the three templates, add one key here, add
 * one member to `JURISDICTIONS` in `config.ts`. The `satisfies` below makes the
 * second and third steps a compile error if you skip either — a config could
 * otherwise name a jurisdiction with no templates behind it and silently render
 * against the wrong body of law.
 *
 * Every jurisdiction owes every document. A partial set would mean
 * `legal.termsOfService.enabled` silently emitting nothing.
 */
import type { Jurisdiction } from '../../config.ts';
import type { PolicyVars } from '../derive.ts';
import { accessibilityStatement } from './accessibility.ts';
import { cookiesCa } from './cookies.ca.ts';
import { cookiesQc } from './cookies.qc.ts';
import { privacyCa } from './privacy.ca.ts';
import { privacyQc } from './privacy.qc.ts';
import { termsCa } from './terms.ca.ts';
import { termsQc } from './terms.qc.ts';
import { accessibilityStatementFr } from './accessibility.fr.ts';
import { cookiesCaFr } from './cookies.ca.fr.ts';
import { cookiesQcFr } from './cookies.qc.fr.ts';
import { privacyCaFr } from './privacy.ca.fr.ts';
import { privacyQcFr } from './privacy.qc.fr.ts';
import { termsCaFr } from './terms.ca.fr.ts';
import { termsQcFr } from './terms.qc.fr.ts';
import type { LegalLocale } from '../phrases.ts';

export type LegalDoc = 'privacy' | 'terms' | 'cookies' | 'accessibility';

export type DocSet = Record<LegalDoc, (v: PolicyVars) => string>;

export const TEMPLATES = {
  ca: {
    privacy: privacyCa,
    terms: termsCa,
    cookies: cookiesCa,
    accessibility: accessibilityStatement,
  },
  qc: {
    privacy: privacyQc,
    terms: termsQc,
    cookies: cookiesQc,
    accessibility: accessibilityStatement,
  },
} satisfies Record<Jurisdiction, DocSet>;

/**
 * The French documents. Each `*.fr.ts` is the twin of its English template and must change with
 * it; `*.fr.test.ts` pins heading and bullet parity so a section added in English and not in
 * French fails a test.
 */
export const TEMPLATES_FR = {
  ca: {
    privacy: privacyCaFr,
    terms: termsCaFr,
    cookies: cookiesCaFr,
    accessibility: accessibilityStatementFr,
  },
  qc: {
    privacy: privacyQcFr,
    terms: termsQcFr,
    cookies: cookiesQcFr,
    accessibility: accessibilityStatementFr,
  },
} satisfies Record<Jurisdiction, DocSet>;

/** Every jurisdiction's documents in every language. `TEMPLATES` stays the English set. */
export const LOCALIZED_TEMPLATES: Record<LegalLocale, Record<Jurisdiction, DocSet>> = {
  en: TEMPLATES,
  fr: TEMPLATES_FR,
};

/** Stable output order, independent of which docs a given config enables. */
export const DOC_ORDER: LegalDoc[] = ['privacy', 'terms', 'cookies', 'accessibility'];

/** Output filename stem per document — also the Bricks shortcode's allowlist. */
export const DOC_SLUGS: Record<LegalDoc, string> = {
  privacy: 'privacy-policy',
  terms: 'terms-of-service',
  cookies: 'cookie-notice',
  accessibility: 'accessibility-statement',
};

/**
 * The route each document is published at by convention. This is NOT the file
 * stem: `cookies` is written to `cookie-notice.*` but belongs at `/cookies`, the
 * same way `privacy-policy.*` belongs at `/privacy`. The stems are long-form
 * filenames; the routes are the short URLs the template seed, the audit's
 * default page list and the consent banner's default link all assume.
 */
export const LEGAL_PATHS: Record<LegalDoc, string> = {
  privacy: '/privacy',
  terms: '/terms',
  cookies: '/cookies',
  accessibility: '/accessibility',
};

/** The French routes, by the same convention: short, unaccented, the noun a reader would type. */
export const LEGAL_PATHS_FR: Record<LegalDoc, string> = {
  privacy: '/confidentialite',
  terms: '/conditions-utilisation',
  cookies: '/temoins',
  accessibility: '/accessibilite',
};

const PATHS: Record<LegalLocale, Record<LegalDoc, string>> = {
  en: LEGAL_PATHS,
  fr: LEGAL_PATHS_FR,
};

/**
 * Where a document is served. The site's default language takes the bare route (`/privacy` on an
 * English site, `/confidentialite` on a French one); any other language is prefixed with its code
 * (`/fr/confidentialite`), the shape Astro's i18n routing gives a non-default locale.
 */
export function legalPath(doc: LegalDoc, locale: LegalLocale, defaultLocale: LegalLocale): string {
  return locale === defaultLocale ? PATHS[locale][doc] : `/${locale}${PATHS[locale][doc]}`;
}

/**
 * Every path a document answers at in `locale`: {@link legalPath}, plus the English route for the
 * default language when that is not English, so a French site's existing `/privacy` link keeps
 * working after its documents became French.
 */
export function legalPaths(
  doc: LegalDoc,
  locale: LegalLocale,
  defaultLocale: LegalLocale,
): string[] {
  const main = legalPath(doc, locale, defaultLocale);
  return locale === defaultLocale && locale !== 'en' ? [main, LEGAL_PATHS[doc]] : [main];
}
