/**
 * Suppression for `vitops lint`.
 *
 * A linter with no way to say "this one is deliberate" gets switched off, and then it catches
 * nothing. Three escape hatches, cheapest first:
 *
 * - `vitops-lint-ignore` in a comment silences findings on **its own line and the next one**
 *   (so it works trailing a class attribute or sitting above it).
 * - `vitops-lint-ignore-file` anywhere in a file silences the whole file.
 * - `lint.ignore` (globs) and `lint.allowClasses` (names) in the config, for what is always exempt.
 *
 * The marker is matched as a bare token, not a comment syntax: HTML, JSX, CSS and JS all have
 * different comment forms and the linter reads all of them, so it asks only whether the token
 * is on the line. A `--strict` CI run honours these too; strictness is a choice about what
 * counts as a failure, not a reason to remove an exception someone wrote down.
 */
import { isAbsolute, matchesGlob, relative } from 'node:path';
import type { LintFinding } from './lint.ts';

const LINE_MARKER = /vitops-lint-ignore(?!-file)/;
const FILE_MARKER = /vitops-lint-ignore-file/;

export interface LintExemptions {
  /** Globs of files to skip. */
  ignore?: readonly string[];
  /** Class names to accept as resolvable. */
  allowClasses?: readonly string[];
}

/**
 * The file paths a glob list exempts. Normalises `./` and Windows separators first, and makes an
 * absolute path relative to `cwd`: the default scan resolves `--src`, so every path it finds is
 * absolute, and a documented glob like `src/vendor/**` matched only the relative paths a
 * pre-commit hook passes.
 */
export function ignoredFile(
  path: string,
  globs: readonly string[] | undefined,
  cwd: string = process.cwd(),
): boolean {
  if (!globs?.length) return false;
  const rel = isAbsolute(path) ? relative(cwd, path) : path;
  const p = rel.replace(/\\/g, '/').replace(/^\.\//, '');
  return globs.some((g) => matchesGlob(p, g.replace(/^\.\//, '')));
}

/** Lines (1-based) a `vitops-lint-ignore` comment covers: its own and the next. */
export function ignoredLines(text: string): Set<number> {
  const out = new Set<number>();
  text.split('\n').forEach((line, i) => {
    if (LINE_MARKER.test(line)) {
      out.add(i + 1);
      out.add(i + 2);
    }
  });
  return out;
}

/**
 * Drop the findings an exemption covers. `read` supplies a file's text (a finding only carries
 * its path); each file is read once.
 */
export function applyExemptions(
  findings: LintFinding[],
  read: (path: string) => string | undefined,
  exempt: LintExemptions = {},
): { kept: LintFinding[]; suppressed: number } {
  const lines = new Map<string, Set<number> | 'all'>();
  const allowed = new Set(exempt.allowClasses ?? []);
  const lookup = (path: string): Set<number> | 'all' => {
    let hit = lines.get(path);
    if (!hit) {
      const text = read(path) ?? '';
      hit = FILE_MARKER.test(text) ? 'all' : ignoredLines(text);
      lines.set(path, hit);
    }
    return hit;
  };
  const kept: LintFinding[] = [];
  for (const f of findings) {
    const covered = lookup(f.file);
    const skip =
      ignoredFile(f.file, exempt.ignore) ||
      allowed.has(f.cls) ||
      covered === 'all' ||
      covered.has(f.line);
    if (!skip) kept.push(f);
  }
  return { kept, suppressed: findings.length - kept.length };
}
