/**
 * Generate a site's legal documents from its config.
 *
 * Shaped after `generateDocs` rather than after a `generate()` format, and the
 * reason is structural: `generate()` is keyed to a **`DesignSystem`**, while a
 * privacy policy renders from a **`Config`**. Bolting it on as a `Format`
 * would mean a format that ignores its own input. So this is a sibling public
 * function that returns a `{ relPath: content }` map and lets each caller write
 * it where it belongs — the CLI to stdout or a directory, the bricks build into
 * `dist/legal/`, the Astro integration into a content collection.
 *
 * Pure: no filesystem, no clock, no shared state.
 */
import { derivePolicyVars, type PolicyVars } from './derive.ts';
import {
  parseMarkdown,
  stripHeadingIds,
  toContentNodes,
  toHtmlFragment,
  toPortableText,
} from './render.ts';
import { DOC_ORDER, DOC_SLUGS, LOCALIZED_TEMPLATES, type LegalDoc } from './templates/index.ts';
import { legalLocale, type LegalLocale } from './phrases.ts';
import { REVIEW_NOTICES } from './templates/shared.ts';
import type { Config } from '../config.ts';
import type { ContentNode } from '@getvitops/utils/content';

export type LegalOutput = 'md' | 'html' | 'portable-text';

export interface GenerateLegalOptions {
  /** Which documents to render. Defaults to those enabled in the config. */
  docs?: LegalDoc[];
  /** Output format. Default `md`. */
  output?: LegalOutput;
  /** Language. Default: the site's `defaultLocale` (`fr-CA` renders French), else English. */
  locale?: LegalLocale;
}

/** The language a site's documents render in when none is asked for: its `defaultLocale`. */
export function defaultLegalLocale(cfg: Config): LegalLocale {
  return legalLocale(cfg.site.defaultLocale);
}

/**
 * The languages a site publishes its documents in, default first: one per distinct language in
 * `site.locales` that has templates (`en-CA` and `en-US` are one), so a bilingual site gets both.
 */
export function legalLocales(cfg: Config): LegalLocale[] {
  const first = defaultLegalLocale(cfg);
  const rest = Object.keys(cfg.site.locales ?? {}).map(legalLocale);
  return [...new Set([first, ...rest])];
}

const EXT: Record<LegalOutput, string> = {
  md: 'md',
  html: 'html',
  'portable-text': 'json',
};

/** Which documents the config asks for, in a stable order. */
export function enabledDocs(cfg: Config): LegalDoc[] {
  const legal = cfg.site.legal;
  const on: Record<LegalDoc, boolean> = {
    privacy: !!legal?.privacyPolicy?.enabled,
    terms: !!legal?.termsOfService?.enabled,
    cookies: !!legal?.cookieConsent?.enabled,
    accessibility: !!legal?.accessibilityStatement?.enabled,
  };
  return DOC_ORDER.filter((d) => on[d]);
}

/**
 * Render one document to markdown. The other outputs derive from this. `locale` defaults to the
 * site's `defaultLocale`; `vars`, when passed, must have been derived for the same locale.
 */
export function renderMarkdown(
  cfg: Config,
  doc: LegalDoc,
  vars?: PolicyVars,
  locale: LegalLocale = defaultLegalLocale(cfg),
): string {
  const jurisdiction = cfg.site.legal?.jurisdiction ?? 'ca';
  // `validateConfig` rejects an unregistered jurisdiction, so this is a guard for
  // callers that skipped validation rather than an expected path.
  const set = LOCALIZED_TEMPLATES[locale][jurisdiction];
  if (!set) throw new Error(`no legal templates for jurisdiction "${jurisdiction}"`);
  return set[doc](vars ?? derivePolicyVars(cfg, locale));
}

/**
 * Render one document as a `ContentNode` tree — the framework-agnostic shape the
 * site config already uses for `templates` of type `nodes`, so an Astro consumer
 * can hand it to `NodeRenderer` instead of injecting a string of HTML.
 */
export function renderNodes(cfg: Config, doc: LegalDoc, locale?: LegalLocale): ContentNode[] {
  return toContentNodes(parseMarkdown(renderMarkdown(cfg, doc, undefined, locale)));
}

/**
 * A document's markdown with the generator's review banners removed: what a person actually
 * signs off on. The banners say "have this reviewed", so they are not part of the thing reviewed,
 * and a review state bound to a hash of the body must not change because the banner is shown or
 * hidden. Removal is by exact match on the two exported constants, so a template that rewords a
 * banner without updating `REVIEW_NOTICES` fails `legal.test.ts` rather than leaving the banner in the hash.
 */
export function renderBody(
  cfg: Config,
  doc: LegalDoc,
  vars?: PolicyVars,
  locale?: LegalLocale,
): string {
  return renderMarkdown(cfg, doc, vars, locale)
    .split('\n')
    .filter((line) => !REVIEW_NOTICES.includes(line))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n');
}

/** {@link renderBody} as a `ContentNode` tree, ready for `nodesToHtml`. */
export function renderBodyNodes(cfg: Config, doc: LegalDoc, locale?: LegalLocale): ContentNode[] {
  return toContentNodes(parseMarkdown(renderBody(cfg, doc, undefined, locale)));
}

/**
 * Every enabled legal document, keyed by output path.
 *
 * Documents are keyed by filename (`privacy-policy.md`) rather than by document
 * id so a caller can write the map verbatim.
 */
export function generateLegal(
  cfg: Config,
  opts: GenerateLegalOptions = {},
): Record<string, string> {
  const output = opts.output ?? 'md';
  const docs = opts.docs ?? enabledDocs(cfg);
  // Derived once: every document asserts the same facts, and re-deriving per
  // document would let them disagree if the derivation ever stopped being pure.
  const locale = opts.locale ?? defaultLegalLocale(cfg);
  const vars = derivePolicyVars(cfg, locale);

  const out: Record<string, string> = {};
  for (const doc of docs) {
    const md = renderMarkdown(cfg, doc, vars, locale);
    const slug = DOC_SLUGS[doc];
    const content =
      output === 'md'
        ? stripHeadingIds(md)
        : output === 'html'
          ? toHtmlFragment(parseMarkdown(md))
          : JSON.stringify(toPortableText(parseMarkdown(md), slug), null, 2) + '\n';
    out[`${slug}.${EXT[output]}`] = content;
  }
  return out;
}

export { derivePolicyVars, type PolicyVars } from './derive.ts';
export {
  configuredLegalDescription,
  LEGAL_DESCRIPTIONS,
  legalDescription,
} from './descriptions.ts';
export {
  detectProcessorKeys,
  KNOWN_PROCESSORS,
  processorsMissingLocation,
  resolveProcessors,
} from './providers.ts';
export type { KnownProcessorKey, Processor, ProcessorStorage } from './providers.ts';
export {
  parseMarkdown,
  stripHeadingIds,
  toContentNodes,
  toHtmlFragment,
  toPortableText,
} from './render.ts';
export { CASL_SECTION_ID } from './templates/casl.ts';
export type { Block, Span } from './render.ts';
export {
  DOC_ORDER,
  DOC_SLUGS,
  LEGAL_PATHS,
  LEGAL_PATHS_FR,
  LOCALIZED_TEMPLATES,
  TEMPLATES,
  TEMPLATES_FR,
  legalPath,
  legalPaths,
} from './templates/index.ts';
export {
  QC_REVIEW_NOTICE,
  QC_REVIEW_NOTICE_FR,
  REVIEW_NOTICE,
  REVIEW_NOTICE_FR,
  REVIEW_NOTICES,
} from './templates/shared.ts';
export { LEGAL_LOCALES, legalLocale, type LegalLocale } from './phrases.ts';
export type { DocSet, LegalDoc } from './templates/index.ts';
