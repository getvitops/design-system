/**
 * Per-page CSS: the render-time half of the purge. Worker-safe (no Node builtins, no parser).
 *
 * `compileIndex()` (`./compile.ts`, build time) turns the full stylesheet into a `CssIndex`: an
 * ordered tree of rules, each carrying the tokens a page must contain for the rule to matter.
 * This module takes that index plus the HTML a page just rendered and prints only the rules that
 * page can match. It is table lookups and string joins, so it runs on every SSR cache miss
 * without a CSS parser in the Worker.
 *
 * Matching mirrors PurgeCSS so the two stay comparable: one flat token set (classes, ids, tag
 * names, attribute names and values all land in it), a rule is kept when any of its selectors has
 * every required token present. Over-keeping is always safe; dropping a rule a page uses is the
 * bug, so every approximation in the compiler errs towards keeping.
 *
 * The format is compact on purpose (it ships in the server bundle): tokens are interned into one
 * table `t` and rules refer to them by position.
 */
import { extractor } from './safelist.ts';

/**
 * The rule the generator drops into the tailwind bundle's `components` layer, right after the last
 * partial that belongs in the shared "core" sheet. It carries no styles anyone uses; `splitCore()`
 * (compile.ts) cuts the compiled stylesheet there and removes it.
 */
export const CORE_END_RULE = '.vitops-core-end{--_vitops-core-end:1}';
/** The last partial (in `index.css` order) that stays in core: the layout family, before the overlays. */
export const CORE_END_AFTER_PARTIAL = 'patterns/reveal.css';

/** A required token (index into `CssIndex.t`), or alternatives where any one will do (`:is()`). */
export type Need = number | number[];

export type IndexNode =
  /** Kept whatever the page: `@layer a, b;`, `@font-face`, `@keyframes`, `@property`. */
  | string
  /** A style rule: `c` is the rule as written, `a` its selectors' needs (absent: always kept). */
  | { c: string; a?: Need[][] }
  /** A grouping at-rule (`@media`, `@supports`, `@layer x {}`): `o` is its opening, printed only if a child is. */
  | { o: string; k: IndexNode[] };

export interface CssIndex {
  v: 2;
  /** Token table. */
  t: string[];
  /** Indices into `t` that count as present on every page (classes the runtime scripts add). */
  x: number[];
  n: IndexNode[];
}

/** Every token the stylesheet's selectors could be matched against. */
export function collectTokens(html: string, extra: Iterable<string> = []): Set<string> {
  const tokens = new Set<string>(extra);
  for (const token of extractor(html)) {
    tokens.add(token);
    // `a.b`, `x[y]` and `[a][b]` are one token to the extractor; selectors name the parts.
    if (/[.[\]]/.test(token)) for (const part of token.split(/[.[\]]+/)) if (part) tokens.add(part);
  }
  for (const m of html.matchAll(/<([a-z][a-z0-9-]*)/gi)) tokens.add(m[1]!.toLowerCase());
  return tokens;
}

function emit(nodes: IndexNode[], have: Uint8Array): string {
  let out = '';
  for (const node of nodes) {
    if (typeof node === 'string') out += node;
    else if ('k' in node) {
      const inner = emit(node.k, have);
      if (inner) out += `${node.o}${inner}}`;
    } else if (
      !node.a ||
      node.a.some((needs) =>
        needs.every((need) => (typeof need === 'number' ? have[need] : need.some((i) => have[i]))),
      )
    )
      out += node.c;
  }
  return out;
}

/** The stylesheet text one page needs. `tokens` comes from `collectTokens(html)`. */
export function filterCss(index: CssIndex, tokens: Set<string>): string {
  const have = new Uint8Array(index.t.length);
  for (let i = 0; i < have.length; i++) if (tokens.has(index.t[i]!)) have[i] = 1;
  for (const i of index.x) have[i] = 1;
  return emit(index.n, have);
}

/** Where `buildPageCss()` writes its manifest, under the client output. */
export const PAGE_CSS_MANIFEST = '/_vitops/page-css/manifest.json';

/** One full stylesheet the build split: its always-loaded core and the index of everything after. */
export interface PageCssSheet {
  /** The core sheet (theme, base, utilities, layout patterns), hashed and served as a file. */
  core: string;
  /** The `CssIndex` JSON for the patterns after the core, hashed and served as a file. */
  index: string;
}

export interface PageCssManifest {
  v: 1;
  /** Keyed by the full sheet's href as pages link it (`/_astro/x.css`). */
  sheets: Record<string, PageCssSheet>;
}

export interface ApplyPageCssOptions {
  /**
   * Also load the full sheet at the end of `<body>` (default true). It does not block rendering,
   * and it covers a rule the index could not attribute to the page (a class only a script of the
   * site's own adds). The page renders from core plus its inline rules either way.
   */
  safetyNet?: boolean;
}

const LINK = /<link\b[^>]*>/gi;
const attr = (tag: string, name: string): string | undefined =>
  new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i')
    .exec(tag)
    ?.slice(1)
    .find((v) => v !== undefined);

/** The split sheets a page links, in document order. */
export function linkedSheets(html: string, manifest: PageCssManifest): string[] {
  const out: string[] = [];
  for (const [tag] of html.matchAll(LINK)) {
    if (attr(tag, 'rel')?.toLowerCase() !== 'stylesheet') continue;
    const href = attr(tag, 'href');
    if (href && href in manifest.sheets && !out.includes(href)) out.push(href);
  }
  return out;
}

/**
 * Rewrite a rendered page so each split sheet becomes its core `<link>` followed by an inline
 * `<style>` of the pattern rules this page can match. `indexes` holds the parsed index per full
 * href; a sheet with no index is left linked as it was. Pure, so it is tested without a Worker.
 *
 * The inline rules follow the core link where the full sheet was, so cascade order (and the
 * `@layer` order the core declares) is unchanged.
 */
export function applyPageCss(
  html: string,
  manifest: PageCssManifest,
  indexes: Map<string, CssIndex>,
  options: ApplyPageCssOptions = {},
): string {
  let tokens: Set<string> | undefined;
  const replaced: string[] = [];
  let out = html.replace(LINK, (tag) => {
    if (attr(tag, 'rel')?.toLowerCase() !== 'stylesheet') return tag;
    const href = attr(tag, 'href');
    const sheet = href ? manifest.sheets[href] : undefined;
    const index = href ? indexes.get(href) : undefined;
    if (!href || !sheet || !index) return tag;
    if (replaced.includes(href)) return '';
    replaced.push(href);
    tokens ??= collectTokens(html);
    // `</style` inside the CSS would close the element early; `\/` is the same character to CSS.
    const css = filterCss(index, tokens).replace(/<\/style/gi, '<\\/style');
    return `<link rel="stylesheet" href="${sheet.core}"><style data-vitops-page-css>${css}</style>`;
  });
  if (replaced.length && options.safetyNet !== false) {
    const rest = replaced
      .map((href) => `<link rel="stylesheet" href="${href}" data-vitops-page-css="rest">`)
      .join('');
    out = /<\/body>/i.test(out) ? out.replace(/<\/body>/i, `${rest}</body>`) : out + rest;
  }
  return out;
}
