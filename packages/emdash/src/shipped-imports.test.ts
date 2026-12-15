/**
 * `src/astro` and `src/admin` ship as raw source (`files` in package.json) and are bundled by the
 * CONSUMER's build, while everything else in `src/` is bundled into `dist/` and never shipped. A
 * relative import that climbs out of a shipped folder therefore resolves here and nowhere else: the
 * scaffolded site's dev server dies on "Could not resolve '../legal.ts'". Unit tests cannot see it,
 * because they run from the repo; this is the guard.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { describe, expect, it } from 'vite-plus/test';

const SRC = import.meta.dirname;
const SHIPPED = ['astro', 'admin'].map((d) => join(SRC, d));
const IMPORT = /(?:from|import)\s+['"](\.{1,2}\/[^'"]+)['"]/g;

function files(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return files(p);
    return /\.(ts|tsx|astro)$/.test(e.name) && !/\.(test|container-test)\.tsx?$/.test(e.name)
      ? [p]
      : [];
  });
}

describe('shipped source', () => {
  for (const root of SHIPPED) {
    it(`${root.slice(SRC.length + 1)}/ imports only what ships with it`, () => {
      const bad: string[] = [];
      for (const file of files(root)) {
        for (const m of readFileSync(file, 'utf8').matchAll(IMPORT)) {
          const target = resolve(dirname(file), m[1]!);
          if (!target.startsWith(root + sep)) bad.push(`${file.slice(SRC.length + 1)} → ${m[1]}`);
          else if (!existsSync(target))
            bad.push(`${file.slice(SRC.length + 1)} → ${m[1]} (missing)`);
        }
      }
      expect(bad).toEqual([]);
    });
  }
});

/**
 * The plugin runs in a Worker, and `@getvitops/generator`'s root entry carries lightningcss, whose
 * native binary a Worker cannot load ("Calling `require` for ../lightningcss.linux-x64-gnu.node").
 * `lintContent` once took `TIERS` from the root and broke every scaffolded site's first request.
 * Runtime values come from the Worker-safe subpaths (`/config`, `/tokens`, `/legal`, `/tiers`);
 * a type-only import is erased and is fine.
 */
describe('generator imports', () => {
  it('take no runtime value from the generator root entry', () => {
    const ROOT_VALUE =
      /(?:^|\n)\s*(?:import|export)\s+(?!type\b)[^;]*?from\s+['"]@getvitops\/generator['"]/;
    const bad = files(SRC).filter((f) => ROOT_VALUE.test(readFileSync(f, 'utf8')));
    expect(bad.map((f) => f.slice(SRC.length + 1))).toEqual([]);
  });
});
