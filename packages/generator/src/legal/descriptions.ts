/**
 * The meta description of each generated legal document: what a search result shows under its
 * title.
 *
 * Hand-written rather than lifted from the document's first paragraph, because those openings
 * are legal prose ("By using our website, you signify your consent…") and make poor snippets.
 * Without a description of its own, every legal page inherits the site's tagline, and an SEO
 * audit flags them all as duplicates of each other.
 *
 * Three layers, most specific first:
 * 1. an override an editor sets on the page (the EmDash admin, stored outside the config),
 * 2. `site.legal.<doc>.description` in the config,
 * 3. the default below.
 *
 * This module resolves the second and third. A description is metadata, not document text, so it
 * is never part of the review hash: changing it does not un-review a document.
 */
import type { Config } from '../config.ts';
import { derivePolicyVars, type PolicyVars } from './derive.ts';
import type { LegalLocale } from './phrases.ts';
import type { LegalDoc } from './templates/index.ts';

/**
 * Only the business name is interpolated: `url` can be empty, and a French `de` before a name
 * would need elision (`d’Acme`) that a template cannot do safely. Each reads as one sentence of
 * about 160 characters at most for a typical name.
 */
export const LEGAL_DESCRIPTIONS: Record<
  LegalLocale,
  Record<LegalDoc, (v: PolicyVars) => string>
> = {
  en: {
    privacy: (v) =>
      `How ${v.businessName} collects, uses, discloses and protects your personal information, and how to access or correct it.`,
    terms: (v) =>
      `The terms that govern your use of the ${v.businessName} website, and what you agree to by using it.`,
    cookies: (v) =>
      `The cookies and similar technologies ${v.businessName} uses on its website, what each one does, and how to change your choice.`,
    accessibility: (v) =>
      `How ${v.businessName} approaches accessibility on its website, and how to request an accessible format or give feedback.`,
  },
  fr: {
    privacy: (v) =>
      `Comment ${v.businessName} recueille, utilise, communique et protège vos renseignements personnels, et comment y accéder ou les faire corriger.`,
    terms: (v) =>
      `Les conditions qui régissent votre utilisation du site Web exploité par ${v.businessName}, et ce que vous acceptez en l’utilisant.`,
    cookies: (v) =>
      `Les témoins et technologies similaires utilisés par ${v.businessName} sur son site Web, leur rôle et comment modifier votre choix.`,
    accessibility: (v) =>
      `Comment ${v.businessName} aborde l’accessibilité de son site Web, et comment demander un format accessible ou nous faire part de vos commentaires.`,
  },
};

/** The config block each document's settings live in. */
function docConfig(cfg: Config, doc: LegalDoc) {
  const legal = cfg.site.legal;
  switch (doc) {
    case 'privacy':
      return legal?.privacyPolicy;
    case 'terms':
      return legal?.termsOfService;
    case 'cookies':
      return legal?.cookieConsent;
    case 'accessibility':
      return legal?.accessibilityStatement;
  }
}

/**
 * The description `site.legal.<doc>.description` sets for this language, if any.
 *
 * Follows the `Localizable` convention (a plain string applies to every language) with one
 * deliberate difference from `t()`: a map that lacks this language yields nothing, rather than
 * the default language's text, so a French page falls back to the French default and not to
 * English copy.
 */
export function configuredLegalDescription(
  cfg: Config,
  doc: LegalDoc,
  locale: LegalLocale,
): string | undefined {
  const value = docConfig(cfg, doc)?.description;
  if (value == null) return undefined;
  const text = typeof value === 'string' ? value : value[locale];
  return text?.trim() || undefined;
}

/**
 * A document's meta description in `locale`: the config's, else the generated default. `vars`,
 * when passed, must have been derived for the same locale.
 */
export function legalDescription(
  cfg: Config,
  doc: LegalDoc,
  locale: LegalLocale,
  vars?: PolicyVars,
): string {
  return (
    configuredLegalDescription(cfg, doc, locale) ??
    LEGAL_DESCRIPTIONS[locale][doc](vars ?? derivePolicyVars(cfg, locale))
  );
}
