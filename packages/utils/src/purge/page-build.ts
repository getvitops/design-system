/**
 * Build-time half of per-page CSS for on-demand routes: split each full stylesheet into a core file
 * and an index of the patterns after it, and write a manifest the render-time middleware reads.
 *
 * A sheet is split only when it carries `CORE_END_RULE`, the marker the generator puts in the
 * tailwind bundle, so a site's other sheets (and the purged copies `purgeBuildOutput()` writes,
 * which drop the marker with every other unused rule) are left alone. Run it before the purge.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { compileIndex, splitCore } from './compile.ts';
import { CORE_END_RULE, PAGE_CSS_MANIFEST, type PageCssManifest } from './page.ts';
import { extractor } from './safelist.ts';

export interface PageCssBuildOptions {
  /** The built client output (`dist/client`, or `dist`). */
  clientDir: string;
  /** Where the web-component bundles live, relative to `clientDir`. Default `vitops`. */
  scriptsDir?: string;
}

export interface PageCssBuildReport {
  href: string;
  core: string;
  index: string;
  /** Bytes of the full sheet, its core, and the patterns the index covers. */
  full: number;
  coreBytes: number;
  patternBytes: number;
}

const hash = (text: string): string => createHash('sha256').update(text).digest('hex').slice(0, 8);

function scripts(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...scripts(path));
    // The theme editor is opt-in tooling; the middleware leaves a page that mounts it alone.
    else if (path.endsWith('.js') && entry.name !== 'editor.js') out.push(path);
  }
  return out;
}

/** Split every marked `/_astro/*.css` and write the manifest. An empty list: nothing to split. */
export function buildPageCss(options: PageCssBuildOptions): PageCssBuildReport[] {
  const { clientDir } = options;
  const astroDir = join(clientDir, '_astro');
  if (!existsSync(astroDir)) return [];
  const marker = CORE_END_RULE.slice(0, CORE_END_RULE.indexOf('{'));
  const sheets = readdirSync(astroDir).filter((f) => f.endsWith('.css'));

  // Classes the web components add at runtime count as present on every page.
  const extra = new Set<string>();
  for (const file of scripts(join(clientDir, options.scriptsDir ?? 'vitops')))
    for (const token of extractor(readFileSync(file, 'utf8'))) extra.add(token);

  const manifest: PageCssManifest = { v: 1, sheets: {} };
  const reports: PageCssBuildReport[] = [];
  const indexDir = join(clientDir, dirname(PAGE_CSS_MANIFEST));
  for (const file of sheets) {
    const css = readFileSync(join(astroDir, file), 'utf8');
    if (!css.includes(marker)) continue;
    const { core, patterns } = splitCore(css);
    if (!patterns) continue;
    const stem = basename(file, '.css');
    const coreName = `${stem}.core.${hash(core)}.css`;
    writeFileSync(join(astroDir, coreName), core);
    const index = JSON.stringify(compileIndex(patterns, extra));
    const indexName = `${stem}.${hash(index)}.json`;
    mkdirSync(indexDir, { recursive: true });
    writeFileSync(join(indexDir, indexName), index);
    const href = `/_astro/${file}`;
    const entry = {
      core: `/_astro/${coreName}`,
      index: `${dirname(PAGE_CSS_MANIFEST)}/${indexName}`,
    };
    manifest.sheets[href] = entry;
    reports.push({
      href,
      ...entry,
      full: css.length,
      coreBytes: core.length,
      patternBytes: patterns.length,
    });
  }
  if (reports.length) writeFileSync(join(clientDir, PAGE_CSS_MANIFEST), JSON.stringify(manifest));
  return reports;
}
