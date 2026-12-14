/**
 * Legal pages, rendered by the platform instead of pasted in.
 *
 * `vitops.json` records the facts (who the business is, which providers the site uses, which
 * documents are enabled); `@getvitops/generator/legal` turns them into prose. This module is the
 * EmDash half: it renders a document at request time and tracks whether a person has **reviewed**
 * it, which is the thing the generator's banner cannot know.
 *
 * **Review is bound to the content, not to a click.** "Mark reviewed" stores a SHA-256 of the
 * document body (the banners removed, see `renderBody`). Change the config so the document reads
 * differently and the stored hash no longer matches: the page goes back to a banner and the admin
 * says "changed since review". A click that outlived the text it approved would be a false
 * assurance, which is the one failure a legal page cannot afford.
 *
 * **One review per language.** A bilingual site publishes each document in every language of
 * `site.locales` (`legalLocales()`), and each translation is reviewed on its own: a lawyer who read
 * the English has not read the French. The default language's record keeps the bare document key
 * (`privacy`) it always had, so existing reviews survive; another language's is `privacy:fr`.
 *
 * Worker-safe: only `@getvitops/generator/{config,legal}` (pinned by `legal-worker-safe.test.ts`
 * in the generator) and Web Crypto.
 */
import { isConfig, resolveConfig, type Config } from '@getvitops/generator/config';
import {
  DOC_ORDER,
  DOC_SLUGS,
  defaultLegalLocale,
  enabledDocs,
  legalLocales,
  legalPath,
  legalDescription,
  legalPaths,
  renderBody,
  renderBodyNodes,
  type LegalDoc,
  type LegalLocale,
} from '@getvitops/generator/legal';
import type { ContentNode } from '@getvitops/utils/content';

export {
  LEGAL_META_KEY,
  LEGAL_ROUTE_PATH,
  LEGAL_SETTINGS_KEY,
  LEGAL_TAG,
} from './legal-constants.ts';

export interface LegalReviewRecord {
  /** SHA-256 (hex) of the document body at the time it was reviewed. */
  hash: string;
  /** ISO timestamp. */
  reviewedAt: string;
  /** Who clicked, when EmDash knows (a session user); otherwise absent. */
  reviewedBy?: string | undefined;
}

/** Keyed by {@link reviewKey}: `privacy` for the default language, `privacy:fr` for another. */
export type LegalReviewRecords = Partial<Record<string, LegalReviewRecord>>;

/** What an editor tuned on one copy of a document in the admin. */
export interface LegalMetaRecord {
  /** Meta description override. Absent or empty: the config's, else the generated default. */
  description?: string | undefined;
}

/** Keyed by {@link reviewKey}, like the review records. */
export type LegalMetaRecords = Partial<Record<string, LegalMetaRecord>>;

/** The record key for one document in one language. */
export function reviewKey(cfg: Config, doc: LegalDoc, locale: LegalLocale): string {
  return locale === defaultLegalLocale(cfg) ? doc : `${doc}:${locale}`;
}

/**
 * - `unreviewed`: nobody has marked it reviewed.
 * - `changed`: reviewed once, but the document reads differently now.
 * - `reviewed`: reviewed, and unchanged since.
 */
export type LegalStatus = 'unreviewed' | 'changed' | 'reviewed';

export interface LegalDocState {
  doc: LegalDoc;
  /** The language this copy is in. */
  locale: LegalLocale;
  /** Its review-record key ({@link reviewKey}); unique across documents and languages. */
  key: string;
  /** The route it is served at (`/privacy`, `/fr/confidentialite`). */
  path: string;
  title: string;
  /**
   * The page's meta description: the editor's override, else `site.legal.<doc>.description`,
   * else the generated default (`legalDescription()`).
   */
  description: string;
  /** What {@link description} would be without the editor's override: the admin's placeholder. */
  defaultDescription: string;
  status: LegalStatus;
  hash: string;
  reviewedAt?: string | undefined;
  reviewedBy?: string | undefined;
}

export interface LegalDocument extends LegalDocState {
  nodes: ContentNode[];
  /**
   * The same document in every language the site publishes it in, default first, this one included:
   * what a language switcher links to and what the page's `hreflang` alternates list.
   */
  translations: { locale: LegalLocale; href: string }[];
}

/** SHA-256 of a string, as lowercase hex. */
export async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function statusOf(hash: string, record: LegalReviewRecord | undefined): LegalStatus {
  if (!record) return 'unreviewed';
  return record.hash === hash ? 'reviewed' : 'changed';
}

/** The full site `Config`, or undefined for a bare design-system.json (nothing to render from). */
export function legalConfig(raw: unknown, siteEnv = 'production'): Config | undefined {
  return isConfig(raw) ? resolveConfig(raw, siteEnv) : undefined;
}

/** First `# Heading` of the markdown, which is how every template names its document. */
function titleOf(body: string, doc: LegalDoc): string {
  return /^#\s+(.+)$/m.exec(body)?.[1]?.trim() ?? DOC_SLUGS[doc];
}

/**
 * Which document, in which language, is served at this URL path (`/privacy`, `/fr/confidentialite`,
 * with or without slashes). A French-default site also answers at the English routes.
 */
export function legalForPath(
  cfg: Config,
  pathname: string,
): { doc: LegalDoc; locale: LegalLocale } | undefined {
  const path = `/${pathname.replace(/^\/+|\/+$/g, '')}`;
  const fallback = defaultLegalLocale(cfg);
  for (const locale of legalLocales(cfg))
    for (const doc of enabledDocs(cfg))
      if (legalPaths(doc, locale, fallback).includes(path)) return { doc, locale };
  return undefined;
}

/** Which document, if any, is served at this URL path, in any language. See {@link legalForPath}. */
export function docForPath(cfg: Config, pathname: string): LegalDoc | undefined {
  return legalForPath(cfg, pathname)?.doc;
}

/** One document's state, from config and the stored review records. */
export async function legalState(
  cfg: Config,
  doc: LegalDoc,
  records: LegalReviewRecords,
  locale: LegalLocale = defaultLegalLocale(cfg),
  meta: LegalMetaRecords = {},
): Promise<LegalDocState> {
  const body = renderBody(cfg, doc, undefined, locale);
  const hash = await sha256(body);
  const key = reviewKey(cfg, doc, locale);
  const record = records[key];
  const defaultDescription = legalDescription(cfg, doc, locale);
  return {
    doc,
    locale,
    key,
    path: legalPath(doc, locale, defaultLegalLocale(cfg)),
    title: titleOf(body, doc),
    description: meta[key]?.description?.trim() || defaultDescription,
    defaultDescription,
    status: statusOf(hash, record),
    hash,
    ...(record ? { reviewedAt: record.reviewedAt, reviewedBy: record.reviewedBy } : {}),
  };
}

/** Every enabled document's state in every language, in the generator's stable order. */
export async function legalStates(
  cfg: Config,
  records: LegalReviewRecords,
  meta: LegalMetaRecords = {},
): Promise<LegalDocState[]> {
  return Promise.all(
    everyCopy(cfg).map(({ doc, locale }) => legalState(cfg, doc, records, locale, meta)),
  );
}

/** Every enabled document × every published language, document-major (privacy en, privacy fr, …). */
export function everyCopy(cfg: Config): { doc: LegalDoc; locale: LegalLocale }[] {
  const docs = DOC_ORDER.filter((d) => enabledDocs(cfg).includes(d));
  return docs.flatMap((doc) => legalLocales(cfg).map((locale) => ({ doc, locale })));
}

/** One document ready to render: its nodes (banners removed) plus its review state. */
export async function legalDocument(
  cfg: Config,
  doc: LegalDoc,
  records: LegalReviewRecords,
  locale: LegalLocale = defaultLegalLocale(cfg),
  meta: LegalMetaRecords = {},
): Promise<LegalDocument> {
  return {
    ...(await legalState(cfg, doc, records, locale, meta)),
    nodes: renderBodyNodes(cfg, doc, locale),
    translations: legalTranslations(cfg, doc),
  };
}

/** Where `doc` is served in each language the site publishes it in, default first. */
export function legalTranslations(
  cfg: Config,
  doc: LegalDoc,
): { locale: LegalLocale; href: string }[] {
  const fallback = defaultLegalLocale(cfg);
  return legalLocales(cfg).map((locale) => ({ locale, href: legalPath(doc, locale, fallback) }));
}

/** Documents that still need a person: anything not `reviewed`. */
export const needsReview = (states: LegalDocState[]): LegalDocState[] =>
  states.filter((s) => s.status !== 'reviewed');
