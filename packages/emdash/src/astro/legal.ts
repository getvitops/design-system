/**
 * Site-side lookup for the generated legal pages: which document (if any) is served at a slug,
 * with its review state and any editor-tuned metadata read from the plugin's stored records.
 *
 * Kept apart from `./legal-core.ts` so that module stays free of `emdash`'s database access (the plugin
 * route gets its settings from the route context; a page has to ask for them).
 */
import { getPluginSetting } from 'emdash';
import type { LegalDocument, LegalMetaRecords, LegalReviewRecords } from './legal-core.ts';
import { legalConfig, legalDocument, legalForPath } from './legal-core.ts';
import { LEGAL_META_KEY, LEGAL_SETTINGS_KEY } from './legal-constants.ts';

export { LEGAL_TAG } from './legal-constants.ts';

/**
 * The generated document for this URL slug, or `null` when the slug is not a legal route, the
 * document is not enabled in `site.legal`, or `config` is a bare design-system.json.
 *
 * An EmDash entry at the same slug is the caller's to look up first: an editor-written page wins
 * over the generated one, which is the escape hatch for a client whose lawyer supplied the text.
 * A review lookup that cannot run (no database in a unit test or `astro build` prerender) reads as
 * "nothing reviewed", never as reviewed.
 */
export async function resolveLegalDoc(
  config: unknown,
  slug: string,
  options: { siteEnv?: string } = {},
): Promise<LegalDocument | null> {
  const cfg = legalConfig(config, options.siteEnv);
  if (!cfg) return null;
  const found = legalForPath(cfg, slug);
  if (!found) return null;
  let records: LegalReviewRecords = {};
  let meta: LegalMetaRecords = {};
  try {
    [records, meta] = await Promise.all([
      getPluginSetting<LegalReviewRecords>('vitops', LEGAL_SETTINGS_KEY).then((r) => r ?? {}),
      getPluginSetting<LegalMetaRecords>('vitops', LEGAL_META_KEY).then((m) => m ?? {}),
    ]);
  } catch {
    // fall through with no records and no overrides
  }
  return legalDocument(cfg, found.doc, records, found.locale, meta);
}
