import { describe, expect, it } from 'vitest';
import { applyExemptions, ignoredFile, ignoredLines } from './lint-ignore.ts';
import type { LintFinding } from './lint.ts';

const finding = (file: string, line: number, cls = 'bg-nope'): LintFinding => ({
  file,
  line,
  cls,
  reason: 'r',
  severity: 'error',
});

describe('ignoredLines', () => {
  it('covers the marker line and the next, in any comment syntax', () => {
    const text = [
      'a',
      '<!-- vitops-lint-ignore -->',
      'b',
      'c',
      '/* vitops-lint-ignore */',
      'd',
    ].join('\n');
    expect([...ignoredLines(text)].sort((x, y) => x - y)).toEqual([2, 3, 5, 6]);
  });

  it('does not treat the file marker as a line marker', () => {
    expect(ignoredLines('// vitops-lint-ignore-file\nx').size).toBe(0);
  });
});

describe('ignoredFile', () => {
  it('matches globs against a normalised path', () => {
    expect(ignoredFile('./src/vendor/a.html', ['src/vendor/**'])).toBe(true);
    expect(ignoredFile('src\\vendor\\a.html', ['./src/vendor/**'])).toBe(true);
    expect(ignoredFile('src/pages/a.astro', ['src/vendor/**'])).toBe(false);
    expect(ignoredFile('src/a.astro', undefined)).toBe(false);
  });
  it('matches the absolute paths the default --src scan produces', () => {
    expect(ignoredFile('/site/src/vendor/a.html', ['src/vendor/**'], '/site')).toBe(true);
    expect(ignoredFile('/site/src/pages/a.astro', ['src/vendor/**'], '/site')).toBe(false);
  });
});

describe('applyExemptions', () => {
  const files: Record<string, string> = {
    'a.astro': 'line1\n<!-- vitops-lint-ignore -->\n<p class="bg-nope">\nline4',
    'b.astro': '// vitops-lint-ignore-file\n<p class="bg-nope">',
    'c.astro': '<p class="bg-nope">',
  };
  const read = (p: string) => files[p];

  it('drops findings on and under a marker, whole files, and allowed classes', () => {
    const all = [
      finding('a.astro', 3),
      finding('a.astro', 4),
      finding('b.astro', 2),
      finding('c.astro', 1),
      finding('c.astro', 1, 'tw-custom'),
    ];
    const { kept, suppressed } = applyExemptions(all, read, { allowClasses: ['tw-custom'] });
    expect(kept.map((f) => `${f.file}:${f.line}`)).toEqual(['a.astro:4', 'c.astro:1']);
    expect(suppressed).toBe(3);
  });

  it('drops files that match lint.ignore', () => {
    const { kept } = applyExemptions([finding('c.astro', 1)], read, { ignore: ['*.astro'] });
    expect(kept).toEqual([]);
  });
});
