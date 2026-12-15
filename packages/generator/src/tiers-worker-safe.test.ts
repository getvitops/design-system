import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vite-plus/test';

/**
 * `@getvitops/generator/tiers` is the pattern manifest as plain data, read by the EmDash plugin's
 * content lint inside a Worker. It must stay import-free: one import of the generator's own
 * modules and the Worker bundle can reach lightningcss again. Reads `src/`, not `dist/`, because a
 * module with no imports builds to a chunk with none.
 */
describe('@getvitops/generator/tiers', () => {
  it('imports nothing, so a Worker can load it', () => {
    const source = readFileSync(resolve(import.meta.dirname, 'tiers.ts'), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^\s*\/\/.*$/gm, '');
    const imports = [
      ...source.matchAll(/(?:^|\n)\s*(?:import|export)\s[^;]*?from\s+['"]([^'"]+)['"]/g),
    ].map((m) => m[1]);
    expect(imports).toEqual([]);
  });
});
