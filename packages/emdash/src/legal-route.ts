/**
 * The `vitops.legal` plugin route, mounted at `/_emdash/api/plugins/vitops/legal`. It is the
 * admin's whole view of the generated legal pages.
 *
 * - `GET` lists every enabled document with its review status and the HTML to preview.
 * - `POST { doc, locale?, hash }` marks one language's copy of a document reviewed (`locale`
 *   defaults to the site's default language). The client sends the hash of what it showed
 *   the reviewer; if the document has changed since (config edited in another tab, a deploy
 *   landed), the server refuses with 409 instead of recording approval of text nobody read.
 * - `POST { doc, locale?, revoke: true }` takes the mark off.
 * - `POST { doc, locale?, description }` sets that copy's meta description; an empty string
 *   clears the override, so the page falls back to `site.legal.<doc>.description`, then to the
 *   generated default. Stored apart from the review records (`LEGAL_META_KEY`): metadata is not
 *   document text, so tuning it neither needs nor disturbs a review.
 *
 * Admin-only (`plugins:manage`): marking a legal document reviewed is the one action on this page
 * that changes what the public sees, so it is not an editor's to do by default. The page cache
 * is purged by `designSavePurge()` on a successful POST here, the same middleware that purges on a
 * design-system save: a plugin route has no cache handle of its own.
 */
import { pluginResponse } from 'emdash';
import type { PluginRoute, RouteContext } from 'emdash';
import type { Config } from '@getvitops/generator/config';
import {
  DOC_ORDER,
  defaultLegalLocale,
  enabledDocs,
  legalLocales,
  type LegalDoc,
  type LegalLocale,
} from '@getvitops/generator/legal';
import { nodesToHtml } from '@getvitops/utils/content';
import { LEGAL_META_KEY, LEGAL_SETTINGS_KEY } from './astro/legal-constants.ts';
import {
  everyCopy,
  legalConfig,
  legalDocument,
  needsReview,
  reviewKey,
  type LegalMetaRecords,
  type LegalReviewRecords,
} from './astro/legal-core.ts';

export interface LegalOptions {
  /** The site's own `vitops.json`, as for `designSystemEditor.config`. */
  config: unknown;
  /** The environment whose `site` block is rendered. Default `production`. */
  siteEnv?: string;
}

function json(status: number, body: unknown) {
  return pluginResponse({
    status,
    headers: { 'content-type': 'application/json' },
    body: { kind: 'text', value: JSON.stringify(body) },
  });
}

const enabled = (cfg: Config, doc: LegalDoc): boolean => enabledDocs(cfg).includes(doc);
const isDoc = (v: unknown): v is LegalDoc => DOC_ORDER.includes(v as LegalDoc);

export function createLegalRoute(opts: LegalOptions): PluginRoute {
  return {
    methods: ['GET', 'POST'],
    response: 'raw',
    permission: 'plugins:manage',
    handler: async (ctx: RouteContext) => {
      const cfg = legalConfig(opts.config, opts.siteEnv);
      if (!cfg) return json(200, { documents: [], needsReview: 0 });
      const records = (await ctx.settings.get<LegalReviewRecords>(LEGAL_SETTINGS_KEY)) ?? {};
      const meta = (await ctx.settings.get<LegalMetaRecords>(LEGAL_META_KEY)) ?? {};

      if (ctx.request.method === 'GET') {
        const docs = await Promise.all(
          everyCopy(cfg).map(({ doc, locale }) => legalDocument(cfg, doc, records, locale, meta)),
        );
        return json(200, {
          documents: docs.map(({ nodes, ...state }) => ({ ...state, html: nodesToHtml(nodes) })),
          needsReview: needsReview(docs).length,
        });
      }

      const body = ctx.input as
        | {
            doc?: unknown;
            locale?: unknown;
            hash?: unknown;
            revoke?: unknown;
            description?: unknown;
          }
        | undefined;
      if (!isDoc(body?.doc))
        return json(400, { error: 'doc must be one of ' + DOC_ORDER.join(', ') });
      const doc = body.doc;
      if (!enabled(cfg, doc)) return json(404, { error: `${doc} is not enabled in site.legal` });
      const published = legalLocales(cfg);
      const locale = (body.locale ?? defaultLegalLocale(cfg)) as LegalLocale;
      if (!published.includes(locale))
        return json(400, { error: 'locale must be one of ' + published.join(', ') });
      const key = reviewKey(cfg, doc, locale);

      if (body.description !== undefined) {
        if (typeof body.description !== 'string')
          return json(400, { error: 'description must be a string' });
        const description = body.description.trim();
        const { [key]: previous, ...others } = meta;
        const { description: _old, ...kept } = previous ?? {};
        const next = description ? { ...kept, description } : kept;
        await ctx.settings.set(LEGAL_META_KEY, {
          ...others,
          ...(Object.keys(next).length ? { [key]: next } : {}),
        } satisfies LegalMetaRecords);
        return json(200, { ok: true });
      }

      if (body.revoke === true) {
        const { [key]: _gone, ...rest } = records;
        await ctx.settings.set(LEGAL_SETTINGS_KEY, rest);
        return json(200, { ok: true });
      }

      const current = await legalDocument(cfg, doc, records, locale, meta);
      if (typeof body.hash !== 'string' || body.hash !== current.hash)
        return json(409, {
          error: 'This document changed after you opened it. Reload and review the current text.',
        });
      const who = ctx.user ? (ctx.user.name ?? ctx.user.email) : undefined;
      await ctx.settings.set(LEGAL_SETTINGS_KEY, {
        ...records,
        [key]: {
          hash: current.hash,
          reviewedAt: new Date().toISOString(),
          ...(who ? { reviewedBy: who } : {}),
        },
      } satisfies LegalReviewRecords);
      return json(200, { ok: true });
    },
  };
}
