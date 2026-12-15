/**
 * Lint saved CMS content against the two-rung rule: a page is built from the patterns' blocks,
 * tweaked through their escape hatches, and an HTML block is only for a bespoke design.
 *
 * Every rule here catches a silent failure or a drift from the design system that nothing else
 * reports:
 *
 * - `unknown-class`: a `className` token the framework does not define renders as nothing.
 * - `unknown-variable`: a `style` custom property the design system does not read does nothing.
 * - `literal-colour`: a colour written as a value (`#fee`, `rgb(…)`) bypasses the build-time
 *   contrast check that every token passes.
 * - `html-reimplements`: an HTML block using a pattern's classes when that pattern has a block.
 * - `html-share`: most of an entry is HTML blocks, so the editor cannot change it.
 * - `html-css-size`: an HTML block carrying a large stylesheet of its own.
 *
 * Warn-only by design: the result informs (the CLI, a report), it never blocks a publish.
 * Pure and Worker-safe: it takes the parsed content and the site's vocabulary and returns issues.
 * `vitops emdash lint-content` is the CLI.
 */
import { TIERS } from '@getvitops/generator/tiers';

export interface ContentVocabulary {
  /** Every class the framework defines for this site. */
  classes: Iterable<string>;
  /** Every CSS custom property the design system emits or a pattern reads. */
  variables: Iterable<string>;
}

export interface ContentIssue {
  code:
    | 'unknown-class'
    | 'unknown-variable'
    | 'literal-colour'
    | 'html-reimplements'
    | 'html-share'
    | 'html-css-size';
  severity: 'warning' | 'suggestion';
  /** Where it is, e.g. `content[2].className`. */
  path: string;
  /** The block's `_type`. */
  block?: string;
  message: string;
  fix?: string;
}

/** EmDash's own HTML block type. */
export const HTML_BLOCK = 'htmlBlock';
/** Above this an HTML block's own CSS is a stylesheet, not a tweak. */
export const HTML_CSS_LIMIT = 2048;
/** Above this share of an entry's top-level blocks, the page is mostly hand-written. */
export const HTML_SHARE_LIMIT = 0.5;

const LITERAL_COLOUR = /#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(/i;

/** Classes that belong to a pattern which has a block, mapped to that block. */
const PATTERN_CLASSES: Map<string, { pattern: string; blocks: string[] }> = new Map(
  Object.entries(TIERS).flatMap(([pattern, e]) =>
    e.emdash?.length
      ? e.css.classes
          .filter((c) => !c.includes('__') && !c.includes('--'))
          .map((c) => [c, { pattern, blocks: e.emdash! }] as const)
      : [],
  ),
);

/** Walk any JSON, calling `visit` for every object with a string `_type`. */
function walk(
  node: unknown,
  path: string,
  visit: (block: Record<string, unknown>, path: string) => void,
): void {
  if (Array.isArray(node)) {
    node.forEach((child, i) => walk(child, `${path}[${i}]`, visit));
    return;
  }
  if (!node || typeof node !== 'object') return;
  const obj = node as Record<string, unknown>;
  if (typeof obj._type === 'string') visit(obj, path);
  for (const [key, value] of Object.entries(obj))
    if (value && typeof value === 'object') walk(value, path ? `${path}.${key}` : key, visit);
}

function classesIn(html: string): string[] {
  return [...html.matchAll(/\bclass\s*=\s*["']([^"']*)["']/gi)].flatMap((m) =>
    m[1]!.split(/\s+/).filter(Boolean),
  );
}

/** Lint one parsed entry, a list of entries, or a whole seed/export. */
export function lintContent(content: unknown, vocabulary: ContentVocabulary): ContentIssue[] {
  const classes = new Set(vocabulary.classes);
  const variables = new Set(vocabulary.variables);
  const issues: ContentIssue[] = [];

  walk(content, '', (block, path) => {
    const type = block._type as string;
    const cls = block.className ?? block.class_name;
    if (typeof cls === 'string')
      for (const token of cls.split(/\s+/).filter(Boolean))
        if (!classes.has(token))
          issues.push({
            code: 'unknown-class',
            severity: 'warning',
            path: `${path}.className`,
            block: type,
            message: `\`${token}\` is not a framework class, so it does nothing here (under the tailwind format, only classes the site's source already uses exist)`,
            fix: 'Run `vitops docs classes` for the vocabulary, or set a CSS variable in `style` instead.',
          });

    if (typeof block.style === 'string')
      for (const decl of block.style.split(';')) {
        const at = decl.indexOf(':');
        if (at < 0) continue;
        const name = decl.slice(0, at).trim();
        const value = decl.slice(at + 1).trim();
        if (name.startsWith('--') && !variables.has(name))
          issues.push({
            code: 'unknown-variable',
            severity: 'warning',
            path: `${path}.style`,
            block: type,
            message: `\`${name}\` is not a variable the design system reads, so setting it does nothing`,
            fix: 'Run `vitops docs tokens` for the names.',
          });
        if (LITERAL_COLOUR.test(value))
          issues.push({
            code: 'literal-colour',
            severity: 'warning',
            path: `${path}.style`,
            block: type,
            message: `\`${name}: ${value}\` is a literal colour, which skips the contrast check every token passes`,
            fix: 'Use `theme`, or `var(--color-…)` from `vitops docs tokens color`.',
          });
      }

    if (type === HTML_BLOCK) {
      const html = typeof block.html === 'string' ? block.html : '';
      const seen = new Set<string>();
      for (const c of classesIn(html)) {
        const hit = PATTERN_CLASSES.get(c);
        if (!hit || seen.has(hit.pattern)) continue;
        seen.add(hit.pattern);
        issues.push({
          code: 'html-reimplements',
          severity: 'suggestion',
          path: `${path}.html`,
          block: type,
          message: `this HTML block builds \`${hit.pattern}\` by hand (\`.${c}\`), which has a block an editor can change: ${hit.blocks.map((b) => `\`${b}\``).join(', ')}`,
          fix: `Replace it with ${hit.blocks[0]}, tweaked through theme, className and style.`,
        });
      }
      const css = typeof block.css === 'string' ? block.css : '';
      if (css.length > HTML_CSS_LIMIT)
        issues.push({
          code: 'html-css-size',
          severity: 'suggestion',
          path: `${path}.css`,
          block: type,
          message: `this HTML block carries ${css.length} characters of its own CSS: a design this bespoke is better as a template component, and a recurring one as a design-system change`,
        });
    }
  });

  // The share of hand-written HTML, per list of top-level blocks (a Portable Text field).
  walkFields(content, '', (blocks, path) => {
    const typed = blocks.filter(
      (b): b is Record<string, unknown> =>
        !!b && typeof b === 'object' && typeof (b as { _type?: unknown })._type === 'string',
    );
    const html = typed.filter((b) => b._type === HTML_BLOCK).length;
    if (typed.length >= 2 && html / typed.length > HTML_SHARE_LIMIT)
      issues.push({
        code: 'html-share',
        severity: 'suggestion',
        path,
        message: `${html} of ${typed.length} blocks here are HTML blocks, so most of this content cannot be edited in the editor`,
        fix: 'Rebuild the sections that have a pattern from its block (`vitops docs pattern`).',
      });
  });

  return issues;
}

/** Call `visit` for every array whose items are mostly Portable Text blocks. */
function walkFields(
  node: unknown,
  path: string,
  visit: (blocks: unknown[], path: string) => void,
): void {
  if (Array.isArray(node)) {
    if (node.some((b) => b && typeof b === 'object' && '_type' in b)) visit(node, path || '(root)');
    node.forEach((child, i) => walkFields(child, `${path}[${i}]`, visit));
    return;
  }
  if (!node || typeof node !== 'object') return;
  for (const [key, value] of Object.entries(node as Record<string, unknown>))
    if (value && typeof value === 'object') walkFields(value, path ? `${path}.${key}` : key, visit);
}
