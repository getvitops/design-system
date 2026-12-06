import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vite-plus/test';
import { compileIndex } from './compile.ts';
import { buildPageCss } from './page-build.ts';
import {
  CORE_END_RULE,
  PAGE_CSS_MANIFEST,
  applyPageCss,
  linkedSheets,
  type CssIndex,
  type PageCssManifest,
} from './page.ts';

const SHEET = `@layer theme,base,components,utilities;
@layer base{h1{font-size:2rem}}
@layer components{.centered{margin:auto}${CORE_END_RULE}.carousel{display:grid}.tree{display:block}.combobox--enhanced{color:red}}
@layer utilities{.u-used{margin:0}.u-unused{margin:1px}}`;

describe('applyPageCss', () => {
  const manifest: PageCssManifest = {
    v: 1,
    sheets: { '/_astro/a.css': { core: '/_astro/a.core.1.css', index: '/i.json' } },
  };
  const index: CssIndex = compileIndex(
    '@layer components{.carousel{display:grid}.tree{display:block}}@layer utilities{.u-used{margin:0}.u-unused{margin:1px}}',
  );
  const indexes = new Map([['/_astro/a.css', index]]);
  const page = (body: string, head = '<link rel="stylesheet" href="/_astro/a.css">') =>
    `<html><head>${head}</head><body>${body}</body></html>`;

  it('swaps the full sheet for its core and the rules the page uses, in place', () => {
    const out = applyPageCss(page('<div class="carousel u-used"></div>'), manifest, indexes);
    expect(out).toContain(
      '<head><link rel="stylesheet" href="/_astro/a.core.1.css"><style data-vitops-page-css>',
    );
    expect(out).toContain('.carousel{display:grid}');
    expect(out).toContain('.u-used{margin:0}');
    expect(out).not.toContain('.tree{');
    expect(out).not.toContain('.u-unused');
  });

  it('loads the full sheet at the end of the body as a safety net, unless turned off', () => {
    const html = page('<p>x</p>');
    expect(applyPageCss(html, manifest, indexes)).toMatch(
      /<link rel="stylesheet" href="\/_astro\/a\.css" data-vitops-page-css="rest"><\/body>/,
    );
    expect(applyPageCss(html, manifest, indexes, { safetyNet: false })).not.toContain('rest');
  });

  it('leaves a sheet the manifest does not know, or has no index for, linked as it was', () => {
    const head = '<link href="/_astro/other.css" rel="stylesheet">';
    expect(applyPageCss(page('', head), manifest, indexes)).toBe(page('', head));
    expect(applyPageCss(page(''), manifest, new Map())).toBe(page(''));
  });

  it('reads attributes in any order and drops a duplicate link', () => {
    const head =
      '<link href=\'/_astro/a.css\' rel=stylesheet><link rel="stylesheet" href="/_astro/a.css">';
    const out = applyPageCss(page('', head), manifest, indexes, { safetyNet: false });
    expect(out.match(/a\.core\.1\.css/g)).toHaveLength(1);
    expect(out).not.toContain('href="/_astro/a.css"');
    expect(linkedSheets(page('', head), manifest)).toEqual(['/_astro/a.css']);
  });

  it('never lets the CSS close the style element early', () => {
    const tricky = compileIndex('.carousel::after{content:"</style><script>"}');
    const out = applyPageCss(
      page('<div class="carousel"></div>'),
      manifest,
      new Map([['/_astro/a.css', tricky]]),
    );
    expect(out).not.toContain('</style><script>');
  });
});

describe('buildPageCss', () => {
  let dir = '';
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  const site = () => {
    dir = mkdtempSync(join(tmpdir(), 'page-css-'));
    mkdirSync(join(dir, '_astro'));
    mkdirSync(join(dir, 'vitops'));
    writeFileSync(join(dir, '_astro', 'tw.css'), SHEET);
    writeFileSync(join(dir, '_astro', 'scoped.css'), '.x{color:red}');
    writeFileSync(join(dir, 'vitops', 'combobox.js'), 'el.classList.add("combobox--enhanced")');
    return dir;
  };

  it('splits the marked sheet, writes the core and the index, and lists them in the manifest', () => {
    const root = site();
    const [report, ...rest] = buildPageCss({ clientDir: root });
    expect(rest).toEqual([]);
    expect(report!.href).toBe('/_astro/tw.css');

    const manifest = JSON.parse(
      readFileSync(join(root, PAGE_CSS_MANIFEST), 'utf8'),
    ) as PageCssManifest;
    const entry = manifest.sheets['/_astro/tw.css']!;
    expect(Object.keys(manifest.sheets)).toEqual(['/_astro/tw.css']);
    expect(entry.core).toMatch(/^\/_astro\/tw\.core\.[0-9a-f]{8}\.css$/);

    const core = readFileSync(join(root, entry.core), 'utf8');
    expect(core).toContain('.centered{margin:auto}');
    expect(core).not.toContain('.carousel');

    const index = JSON.parse(readFileSync(join(root, entry.index), 'utf8')) as CssIndex;
    const html =
      '<html><head><link rel="stylesheet" href="/_astro/tw.css"></head><body><div class="tree"></div></body></html>';
    const out = applyPageCss(html, manifest, new Map([['/_astro/tw.css', index]]));
    expect(out).toContain('.tree{display:block}');
    expect(out).not.toContain('.carousel{');
    // A class a web component adds at runtime is kept on every page.
    expect(out).toContain('.combobox--enhanced{color:red}');
  });

  it('writes nothing when no sheet carries the marker', () => {
    const root = site();
    writeFileSync(join(root, '_astro', 'tw.css'), '.a{color:red}');
    expect(buildPageCss({ clientDir: root })).toEqual([]);
    expect(readdirSync(root)).not.toContain('_vitops');
  });
});
