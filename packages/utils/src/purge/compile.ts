/**
 * Build-time half of the per-page purge: parse the full stylesheet once into a `CssIndex`
 * (see `./page.ts`, which filters it per page without a parser).
 *
 * Node-only (postcss, postcss-selector-parser). Selectors reduce to the tokens a page must carry;
 * anything this cannot reason about reduces to *no requirement*, so the rule is kept. The safelist
 * from `./safelist.ts` is baked in here, so the runtime filter needs no regexes.
 */
import postcss, { type AtRule, type ChildNode, type Rule } from 'postcss';
import selectorParser from 'postcss-selector-parser';
import { CORE_END_RULE, type CssIndex, type IndexNode, type Need } from './page.ts';
import { DYNAMIC_ATTRIBUTES, SAFELIST } from './safelist.ts';

/** Alternatives (any one will do) per requirement; a selector needs every requirement. */
type Needs = string[][];

/** At-rules with a body that are kept whole, whatever the page. */
const ALWAYS = new Set([
  'font-face',
  'keyframes',
  '-webkit-keyframes',
  'property',
  'font-feature-values',
  'counter-style',
  'page',
  'view-transition',
]);

const DYNAMIC = new Set<string>(DYNAMIC_ATTRIBUTES);
const isGreedy = (name: string): boolean => SAFELIST.greedy.some((re) => re.test(name));
const isStandard = (name: string): boolean => SAFELIST.standard.some((re) => re.test(name));

/** `:is(...)`/`:where(...)`/`:matches(...)` hold alternatives; every other function pseudo is ignored. */
const ANY_OF = new Set([':is', ':where', ':matches', ':-webkit-any', ':-moz-any']);

/**
 * Needs of one complex selector, or `null` when it can never be dropped (greedy safelist).
 * Combinators are flattened: `.a .b` just needs both `a` and `b` somewhere on the page.
 */
function selectorNeeds(sel: selectorParser.Selector): Needs | null {
  const needs: Needs = [];
  let keep = false;
  const visit = (node: selectorParser.Node): void => {
    switch (node.type) {
      case 'class':
      case 'id':
      case 'tag': {
        const name = node.value;
        if (isGreedy(name)) keep = true;
        else if (!isStandard(name)) needs.push([name]);
        return;
      }
      case 'attribute': {
        const attr = (node as selectorParser.Attribute).attribute;
        if (!DYNAMIC.has(attr)) needs.push([attr]);
        return;
      }
      case 'pseudo': {
        if (!ANY_OF.has(node.value.toLowerCase())) return; // :not(), :has(), ::slotted(), ::before
        const alts: string[] = [];
        for (const inner of (node as selectorParser.Pseudo).nodes) {
          const innerNeeds = selectorNeeds(inner as selectorParser.Selector);
          // A branch with no requirement matches anything: the whole group is satisfied.
          if (!innerNeeds || !innerNeeds.length) return;
          // `.a .b` inside `:is()` is an AND of two tokens; asking for one is a safe over-keep.
          alts.push(...innerNeeds[0]!);
        }
        if (alts.length) needs.push(alts);
        return;
      }
      default:
        return; // universal, nesting, combinator, comment, string
    }
  };
  sel.each(visit); // a selector's children are flat; :is() and friends recurse in `visit`
  return keep ? null : needs;
}

function ruleNeeds(rule: Rule): Needs[] {
  const any: Needs[] = [];
  try {
    selectorParser((root) => {
      root.each((sel) => {
        any.push(selectorNeeds(sel) ?? []);
      });
    }).processSync(rule.selector);
  } catch {
    return [[]]; // a selector the parser rejects is kept
  }
  return any.length ? any : [[]];
}

function compileNodes(nodes: ChildNode[], intern: (token: string) => number): IndexNode[] {
  const out: IndexNode[] = [];
  for (const node of nodes) {
    if (node.type === 'comment') continue;
    if (node.type === 'rule') {
      // A rule with nested rules is judged by its own selector and kept (or dropped) whole.
      const any = ruleNeeds(node);
      // One selector with no requirement matches every page: store the rule as unconditional.
      if (any.some((needs) => !needs.length)) out.push({ c: node.toString() });
      else
        out.push({
          c: node.toString(),
          a: any.map((needs) =>
            needs.map((alts): Need => {
              const ids = [...new Set(alts.map(intern))];
              return ids.length === 1 ? ids[0]! : ids;
            }),
          ),
        });
    } else if (node.type === 'atrule') {
      const at = node as AtRule;
      // A body-less at-rule (`@layer a, b;`) prints without its `;` — that belongs to the parent.
      if (!at.nodes) out.push(`${at.toString()};`);
      else if (ALWAYS.has(at.name.toLowerCase())) out.push(at.toString());
      else
        out.push({
          o: `@${at.name}${at.params ? ` ${at.params}` : ''}{`,
          k: compileNodes(at.nodes, intern),
        });
    } else out.push(`${node.toString()};`); // stray declarations at the root
  }
  return out;
}

/**
 * Parse a stylesheet into the index `filterCss()` reads. `extra` is tokens that must count as
 * present on every page (the classes the web-component bundles add at runtime): only those the
 * stylesheet actually names are kept, so the scripts themselves never ship to the Worker.
 */
export function compileIndex(css: string, extra: Iterable<string> = []): CssIndex {
  const t: string[] = [];
  const ids = new Map<string, number>();
  const intern = (token: string): number => {
    let id = ids.get(token);
    if (id === undefined) {
      id = t.length;
      t.push(token);
      ids.set(token, id);
    }
    return id;
  };
  const n = compileNodes(postcss.parse(css).nodes, intern);
  const x: number[] = [];
  for (const token of extra) {
    const id = ids.get(token);
    if (id !== undefined) x.push(id);
  }
  return { v: 2, t, x, n };
}

const MARKER_SELECTOR = CORE_END_RULE.slice(0, CORE_END_RULE.indexOf('{'));

const holdsMarker = (node: ChildNode): boolean => {
  if (node.type === 'rule' && node.selector === MARKER_SELECTOR) return true;
  return 'nodes' in node && !!node.nodes?.some(holdsMarker);
};

/** Split a node list at the marker, cloning any wrapper (`@layer components {}`) that straddles it. */
function splitNodes(nodes: ChildNode[]): {
  before: ChildNode[];
  after: ChildNode[];
  found: boolean;
} {
  const before: ChildNode[] = [];
  const after: ChildNode[] = [];
  let found = false;
  for (const node of nodes) {
    if (found) after.push(node.clone());
    else if (node.type === 'rule' && node.selector === MARKER_SELECTOR) found = true;
    else if ('nodes' in node && node.nodes?.some(holdsMarker)) {
      const inner = splitNodes(node.nodes);
      found = true;
      const head = node.clone({ nodes: [] }) as ChildNode & { append(...n: ChildNode[]): void };
      const tail = node.clone({ nodes: [] }) as ChildNode & { append(...n: ChildNode[]): void };
      head.append(...inner.before);
      tail.append(...inner.after);
      before.push(head);
      after.push(tail);
    } else before.push(node.clone());
  }
  return { before, after, found };
}

/**
 * Cut a compiled stylesheet at `CORE_END_RULE`: `core` is everything before it (theme, base,
 * tokens, utilities and the start of the components layer), `patterns` everything after, with the
 * enclosing `@layer components {}` reopened so it stands alone. The marker rule is removed.
 * `core` then loads first, so source order inside the layer is unchanged. When the sheet has no
 * marker, everything is `core` and `patterns` is empty.
 */
export function splitCore(css: string): { core: string; patterns: string } {
  const { before, after, found } = splitNodes(postcss.parse(css).nodes);
  if (!found) return { core: css, patterns: '' };
  const text = (nodes: ChildNode[]): string => postcss.root({ nodes }).toString();
  return { core: text(before), patterns: text(after) };
}
