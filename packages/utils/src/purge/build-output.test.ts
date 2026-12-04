import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vite-plus/test';
import { purgeBuildOutput } from './index.ts';

/**
 * The scan reads built HTML plus the web-component bundles, because some classes are added at
 * runtime. The CSS is nested under `wc-theme-editor` with `&`, as the built sheet is. The theme editor's bundle is opt-in tooling, so it is read only when a page mounts the
 * element: it renders its section and icon markup itself, and a purge that never saw those
 * classes strips the panel's layout and its icon masks.
 */
const CSS =
  'wc-theme-editor{& .ed-section{padding:1px}& .ed-icon--caret{mask-image:none}}.unused-thing{color:red}';
const EDITOR_JS = 'el.className = "ed-section"; i.className = "ed-icon ed-icon--caret";';

let dir = '';
afterEach(() => rmSync(dir, { recursive: true, force: true }));

function site(pageBody: string): string {
  dir = mkdtempSync(join(tmpdir(), 'purge-build-'));
  mkdirSync(join(dir, '_astro'));
  mkdirSync(join(dir, 'vitops'));
  writeFileSync(join(dir, '_astro', 'a.css'), CSS);
  writeFileSync(join(dir, 'vitops', 'editor.js'), EDITOR_JS);
  writeFileSync(
    join(dir, 'index.html'),
    `<html><head><link rel="stylesheet" href="/_astro/a.css"></head><body>${pageBody}</body></html>`,
  );
  return dir;
}

const purgedSheet = (root: string) =>
  readFileSync(
    join(
      root,
      '_astro',
      readdirSync(join(root, '_astro')).find((f) => /\.p[0-9a-f]{8}\.css$/.test(f))!,
    ),
    'utf8',
  );

describe('purgeBuildOutput and the theme editor bundle', () => {
  it('keeps the editor’s runtime classes when a page mounts <wc-theme-editor>', async () => {
    const root = site('<wc-theme-editor></wc-theme-editor>');
    await purgeBuildOutput({ clientDir: root });
    const out = purgedSheet(root);
    expect(out).toContain('.ed-section');
    expect(out).toContain('.ed-icon--caret');
    expect(out).not.toContain('.unused-thing');
  });

  it('does not read the editor bundle on a page that never mounts it', async () => {
    const root = site('<p>plain</p>');
    await purgeBuildOutput({ clientDir: root });
    const out = purgedSheet(root);
    expect(out).not.toContain('.ed-section');
    expect(out).not.toContain('.unused-thing');
  });
});
