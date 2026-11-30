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
