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
 * Worker-safe: only `@getvitops/generator/{config,legal}` (pinned by `legal-worker-safe.test.ts`
 * in the generator) and Web Crypto.
 */
import { isConfig, resolveConfig, type Config } from '@getvitops/generator/config';
import {
  DOC_ORDER,
  DOC_SLUGS,
  LEGAL_PATHS,
  enabledDocs,
  renderBody,
  renderBodyNodes,
  type LegalDoc,
} from '@getvitops/generator/legal';
import type { ContentNode } from '@getvitops/utils/content';

export { LEGAL_ROUTE_PATH, LEGAL_SETTINGS_KEY, LEGAL_TAG } from './legal-constants.ts';

export interface LegalReviewRecord {
  /** SHA-256 (hex) of the document body at the time it was reviewed. */
  hash: string;
  /** ISO timestamp. */
  reviewedAt: string;
  /** Who clicked, when EmDash knows (a session user); otherwise absent. */
  reviewedBy?: string | undefined;
}

export type LegalReviewRecords = Partial<Record<LegalDoc, LegalReviewRecord>>;

/**
 * - `unreviewed`: nobody has marked it reviewed.
 * - `changed`: reviewed once, but the document reads differently now.
 * - `reviewed`: reviewed, and unchanged since.
 */
export type LegalStatus = 'unreviewed' | 'changed' | 'reviewed';

export interface LegalDocState {
  doc: LegalDoc;
  /** The route it is served at (`/privacy`). */
  path: string;
  title: string;
  status: LegalStatus;
  hash: string;
  reviewedAt?: string | undefined;
  reviewedBy?: string | undefined;
}

export interface LegalDocument extends LegalDocState {
  nodes: ContentNode[];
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

/** Which document, if any, is served at this URL path (`/privacy`, with or without a slash). */
export function docForPath(cfg: Config, pathname: string): LegalDoc | undefined {
  const path = `/${pathname.replace(/^\/+|\/+$/g, '')}`;
  return enabledDocs(cfg).find((d) => LEGAL_PATHS[d] === path);
}

/** One document's state, from config and the stored review records. */
export async function legalState(
  cfg: Config,
  doc: LegalDoc,
  records: LegalReviewRecords,
): Promise<LegalDocState> {
  const body = renderBody(cfg, doc);
  const hash = await sha256(body);
  const record = records[doc];
  return {
    doc,
    path: LEGAL_PATHS[doc],
    title: titleOf(body, doc),
    status: statusOf(hash, record),
    hash,
    ...(record ? { reviewedAt: record.reviewedAt, reviewedBy: record.reviewedBy } : {}),
  };
}

/** Every enabled document's state, in the generator's stable order. */
export async function legalStates(
  cfg: Config,
  records: LegalReviewRecords,
): Promise<LegalDocState[]> {
  return Promise.all(
    DOC_ORDER.filter((d) => enabledDocs(cfg).includes(d)).map((d) => legalState(cfg, d, records)),
  );
}

/** One document ready to render: its nodes (banners removed) plus its review state. */
export async function legalDocument(
  cfg: Config,
  doc: LegalDoc,
  records: LegalReviewRecords,
): Promise<LegalDocument> {
  return { ...(await legalState(cfg, doc, records)), nodes: renderBodyNodes(cfg, doc) };
}

/** Documents that still need a person: anything not `reviewed`. */
export const needsReview = (states: LegalDocState[]): LegalDocState[] =>
  states.filter((s) => s.status !== 'reviewed');
