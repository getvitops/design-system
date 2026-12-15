/**
 * Two drifts from the design system that render without complaint:
 *
 * - **An unknown CSS variable.** `var(--card-pad)` when the framework's hook is `--p-card`
 *   resolves to its fallback (or to nothing), so the override silently does nothing. A name is
 *   known when the design system emits it, a pattern partial reads it, or the site itself declares
 *   it (`--brand-angle: 12deg` in its own CSS is a site variable, not a typo).
 * - **A literal colour.** `#1a2b3c` or `oklch(…)` in site CSS or a `style` attribute bypasses the
 *   contrast check every token passes at build time, and stops following the palette.
 *
 * Both are suggestions, so they fail only under `--strict`: a site can have a good reason, and a
 * linter that fails a build on its first run gets removed. Generated files are skipped by their
 * banner, as in `lint-css.ts`.
 */
import { extractStyleBlocks } from './css-scan.ts';
import type { LintFinding } from './lint.ts';

const GENERATED = /^\s*\/\*!?\s*GENERATED\b|do not edit by hand\./;
const DECLARED = /(--[\w-]+)\s*:/g;
const USED = /var\(\s*(--[\w-]+)/g;
const LITERAL = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/;
/** `style="…"` attribute values in markup (not Astro's `style={…}` object form). */
const STYLE_ATTR = /\bstyle\s*=\s*"([^"]*)"/g;

const lineAt = (text: string, index: number): number => text.slice(0, index).split('\n').length;

interface Chunk {
  file: string;
  /** CSS text: a stylesheet, a `<style>` block, or one `style` attribute's declarations. */
  css: string;
  /** Line in `file` where `css` starts. */
  line: number;
}

function chunks(files: { path: string; text: string }[]): Chunk[] {
  const out: Chunk[] = [];
  for (const f of files) {
    if (GENERATED.test(f.text.slice(0, 400))) continue;
    if (f.path.endsWith('.css')) {
      out.push({ file: f.path, css: f.text, line: 1 });
      continue;
    }
    for (const b of extractStyleBlocks(f.text))
      out.push({ file: f.path, css: b.css, line: b.line });
    for (const m of f.text.matchAll(STYLE_ATTR))
      out.push({ file: f.path, css: m[1] ?? '', line: lineAt(f.text, m.index ?? 0) });
  }
  return out;
}

const stripComments = (css: string): string =>
  css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));

/**
 * @param known every variable the design system emits or a pattern reads (`designVocabulary`).
 * @param counts filled with how many escape hatches the scan saw, for the summary line.
 */
export function lintVariables(
  files: { path: string; text: string }[],
  known: Iterable<string>,
  counts?: { styleAttrs: number; styleBlocks: number; cssFiles: number },
): LintFinding[] {
  const all = chunks(files);
  if (counts) {
    for (const f of files) {
      if (GENERATED.test(f.text.slice(0, 400))) continue;
      if (f.path.endsWith('.css')) counts.cssFiles += 1;
      else {
        counts.styleBlocks += extractStyleBlocks(f.text).length;
        counts.styleAttrs += [...f.text.matchAll(STYLE_ATTR)].length;
      }
    }
  }
  const names = new Set(known);
  for (const c of all) for (const m of c.css.matchAll(DECLARED)) names.add(m[1]!);

  const findings: LintFinding[] = [];
  const seen = new Set<string>();
  const push = (f: LintFinding) => {
    const key = `${f.file}:${f.line}:${f.cls}`;
    if (seen.has(key)) return;
    seen.add(key);
    findings.push(f);
  };
  for (const c of all) {
    const css = stripComments(c.css);
    for (const m of css.matchAll(USED)) {
      const name = m[1]!;
      if (name.startsWith('--_') || names.has(name)) continue;
      push({
        file: c.file,
        line: c.line + lineAt(css, m.index ?? 0) - 1,
        cls: name,
        severity: 'suggestion',
        reason: `\`${name}\` is not a variable the design system defines or this site declares, so it resolves to its fallback`,
        suggestion: '`vitops docs tokens` lists the names',
      });
    }
    css.split('\n').forEach((text, i) => {
      // A declaration's value only: selectors (`#id`) and `url(…#frag)` are not colours.
      const at = text.indexOf(':');
      if (at < 0 || /url\(/.test(text)) return;
      const value = text.slice(at + 1);
      const hit = LITERAL.exec(value);
      if (!hit || /^\s*[{,]/.test(value)) return;
      push({
        file: c.file,
        line: c.line + i,
        cls: text.trim().slice(0, 60),
        severity: 'suggestion',
        reason:
          'a literal colour skips the contrast check every token passes and stops following the palette',
        suggestion: 'use a colour token (`vitops docs tokens color`) or a role class',
      });
    });
  }
  return findings;
}
