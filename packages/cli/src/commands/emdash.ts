/**
 * `vitops emdash` — build-time steps for an EmDash site on the Cloudflare adapter.
 *
 * These used to be copied into every scaffold as `scripts/*.mjs`, which froze each fix at
 * scaffold time. As commands they arrive with `@getvitops/cli`, so a site's `package.json`
 * keeps one-line entries and `vp update` delivers the logic (the same move `vitops setup`
 * made for the template's old `init-github`/`init-hosting` scripts).
 *
 * The scaffold renders pages on demand, so `prepare-db` and `check-prerender` now matter only to a
 * site that still prerenders a route; `build` skips the check when the build wrote no pages.
 *
 *   prepare-db        migrate and seed the LOCAL D1 a prerendering build reads from
 *   check-prerender   fail if a prerendered page is not a real page
 *   form-template     copy a vitops_form block into site.templates
 *   build             `astro build`, then the same checks, plus a failure for any block with no renderer
 *   schema, db        move content between environments without losing the target's work (see emdash-env.ts)
 *
 * Why both exist (for a prerendering site): `astro build` prerenders every page inside a local workerd against a local D1
 * (`.wrangler/state`), never the deployed database. The template sets
 * `migrations.runtime: 'check'`, so a build against a local database with pending migrations
 * prerenders EmDash's one-line "Database migrations are required" response into every page,
 * and the build still succeeds. A fresh CI runner, a first deploy, a `SKIP_PULL_CONTENT=1`
 * build and an upgrade deploy all hand the build exactly that database.
 */
import { spawn, spawnSync } from 'node:child_process';
import {
  closeSync,
  existsSync,
  mkdirSync,
  openSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { legacyConfigHint, validateConfig } from '@getvitops/generator';
import { createServer } from 'node:net';
import { join, relative } from 'node:path';
import {
  brokenInternalLinks,
  deliveryProblem,
  formFieldNames,
  uninventoriedFields,
  hasConversionForm,
  h1Count,
  missingBlockComponents,
  missingTypeRoleRules,
  prerenderProblem,
  duplicateIds,
  PENDING_MIGRATIONS,
  routeOf,
  sitemapOrphans,
} from '../prerender-check.ts';
import { findFormBlocks, withTemplate } from '../form-template.ts';
import { designVocabulary } from './build.ts';
import { fail } from './shared.ts';
import type { Args } from '../registry/flags.ts';

/**
 * Import `@getvitops/emdash` as the project installed it. `require.resolve('@getvitops/emdash')`
 * throws for a package whose `exports` carry only an `import` condition, so resolve its
 * `package.json` (always exported) and read the ESM entry from there.
 */
async function importProjectEmdash<T>(): Promise<T | undefined> {
  try {
    const req = createRequire(join(process.cwd(), 'noop.js'));
    const manifestPath = req.resolve('@getvitops/emdash/package.json');
    const pkg = JSON.parse(readFileSync(manifestPath, 'utf8')) as {
      exports?: { '.'?: { import?: string } | string };
    };
    const root = pkg.exports?.['.'];
    const entry = typeof root === 'string' ? root : root?.import;
    if (!entry) return undefined;
    return (await import(pathToFileURL(join(manifestPath, '..', entry)).href)) as T;
  } catch {
    return undefined;
  }
}

function freePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = (server.address() as { port: number }) ?? { port: 0 };
      server.close(() => resolve(port));
    });
  });
}

/**
 * Poll until `test` passes. `died` is asked after each miss and may return why waiting is pointless
 * (the dev server printed an error and is gone), so a broken config fails in seconds, not after the
 * full timeout.
 */
async function until(
  test: () => Promise<boolean>,
  what: string,
  ms = 120_000,
  died?: () => string | undefined,
) {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) {
    try {
      if (await test()) return;
    } catch {
      // not up yet
    }
    const why = died?.();
    if (why) throw new Error(`${what} did not start: ${why}`);
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error(`timed out waiting for ${what}`);
}

const log = (msg: string) => console.log(`prepare-db: ${msg}`);

/**
 * GET `url`, retrying a dropped connection or a 5xx for up to `ms`. The first run of a dev server
 * re-optimises dependencies after the setup request has touched new modules, and Vite's program
 * reload drops whatever request is in flight ("fetch failed"), so a single attempt reports a broken
 * runtime that is merely restarting. A runtime that really is broken still answers 5xx at the
 * deadline, and that last response is returned for the caller to report; a 4xx is returned at once.
 */
export async function fetchSettled(
  url: string,
  ms = 30_000,
  deps: {
    fetchImpl?: typeof fetch;
    sleep?: (ms: number) => Promise<void>;
    now?: () => number;
  } = {},
): Promise<Response> {
  const fetchImpl = deps.fetchImpl ?? fetch;
  const sleep = deps.sleep ?? ((t: number) => new Promise<void>((r) => setTimeout(r, t)));
  const now = deps.now ?? Date.now;
  const deadline = now() + ms;
  for (;;) {
    try {
      const res = await fetchImpl(url);
      if (res.status < 500 || now() >= deadline) return res;
    } catch (err) {
      if (now() >= deadline) throw err;
    }
    await sleep(1000);
  }
}

/**
 * `astro dev --background` detaches: the server outlives the command that started it, so
 * capturing its output through pipes would leave this process waiting on the daemon's inherited
 * handles, which looks exactly like a hang. Output is ignored and every call has a timeout.
 *
 * `--background` is passed explicitly. Astro 7 only detaches on its own when it detects an AI
 * agent, so without the flag this worked under an agent and blocked until the timeout in CI.
 */
const DEV_LOG = '.vitops/prepare-db.log';
/** Where Astro writes a background server's own output. */
const ASTRO_DEV_LOG = '.astro/dev.log';
const astro = (args: string[]) => {
  // Output goes to a file, not a pipe: the daemon keeps the handle open, and a pipe would make
  // this process wait on it (which looks exactly like a hang). The file is read back on failure.
  mkdirSync('.vitops', { recursive: true });
  const fd = openSync(DEV_LOG, 'a');
  try {
    return spawnSync(
      existsSync('node_modules/.bin/astro') ? 'node_modules/.bin/astro' : 'astro',
      args,
      { stdio: ['ignore', fd, fd], timeout: 300_000, env: { ...process.env, CI: '1' } },
    );
  } finally {
    closeSync(fd);
  }
};
/** Arguments that start the dev server detached; see the note above on why `--background`. */
export const astroDevArgs = (port: number) => [
  'dev',
  '--background',
  '--port',
  String(port),
  '--host',
  '127.0.0.1',
];
const readLog = (file: string) => {
  try {
    return readFileSync(file, 'utf8');
  } catch {
    return '';
  }
};
const logTail = (lines = 30) =>
  [readLog(ASTRO_DEV_LOG), readLog(DEV_LOG)]
    .filter((text) => text.trim())
    .join('\n')
    .trimEnd()
    .split('\n')
    .slice(-lines)
    .join('\n');
// An error line from the dev server, once it has printed one, means it is not coming up.
const devError = () => {
  const tail = logTail(60);
  const line = tail.split('\n').find((l) => /\[(?:ERROR|error)\]|^\s*(?:\w+)?Error:|ERR_/.test(l));
  return line?.trim();
};

/** `vitops.json` must parse and validate before a dev server is asked to read it. */
function checkSiteConfig(siteFile = 'vitops.json') {
  if (!existsSync(siteFile)) {
    // Silent before the rename; now a project still on `site.json` would skip validation
    // without a word, so say what to run.
    const hint = legacyConfigHint();
    if (hint) fail(hint);
    return;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(siteFile, 'utf8'));
  } catch (e) {
    fail(`${siteFile} is not valid JSON: ${(e as Error).message}`);
  }
  const result = validateConfig(parsed);
  if (!result.ok)
    fail(
      `${siteFile} is not a valid site config:\n` +
        result.errors
          .map((i) => `  ${(i.path ?? []).join('.') || '(root)'}: ${i.message}`)
          .join('\n') +
        '\n\nThe dev server would exit on this without saying why. Fix it, or run `vitops validate`.',
    );
}

/**
 * Starts `astro dev` once, calls EmDash's `dev-bypass` setup endpoint (the non-interactive
 * setup wizard: it runs migrations, `dev: 'auto'`, and applies the seed), checks the home page
 * renders, stops. Only ever writes the local `.wrangler/state`, which is disposable; the dev
 * administrator it creates lives in that copy and is never deployed. Content already there
 * (from `pull-content`) is kept: the seed applies with `onConflict: skip`.
 */
export async function cmdPrepareDb() {
  if (process.env.SKIP_PREPARE_LOCAL_DB) {
    log('SKIP_PREPARE_LOCAL_DB set — leaving the local database as it is.');
    return;
  }
  checkSiteConfig();
  mkdirSync('.vitops', { recursive: true });
  writeFileSync(DEV_LOG, '');
  const port = await freePort();
  const base = `http://127.0.0.1:${port}`;

  log(`starting astro dev on ${base} ...`);
  const started = astro(astroDevArgs(port));
  if ((started.error as NodeJS.ErrnoException | undefined)?.code === 'ENOENT')
    fail(
      '`astro` is not on PATH. Run it through the package scripts (`vp exec vitops emdash prepare-db`).',
    );
  if (started.status !== 0)
    fail(
      `could not start astro dev (${started.signal ?? `exit ${started.status}`}). ` +
        'It is killed after 5 minutes (exit 143 = SIGTERM). Run `astro dev` by hand to see why.',
    );

  let failure: Error | null = null;
  try {
    await until(
      async () => (await fetch(`${base}/_emdash/api/setup/status`)).ok,
      'astro dev',
      120_000,
      devError,
    );
    log('dev server is up; migrating and seeding (first run can take a minute) ...');
    // A database that is already set up may decline; the home page check decides if it matters.
    const setup = await fetch(`${base}/_emdash/api/setup/dev-bypass?redirect=/`, {
      redirect: 'manual',
      signal: AbortSignal.timeout(120_000),
    });
    if (setup.status >= 400)
      console.warn(
        `prepare-db: dev-bypass answered ${setup.status}; checking the home page anyway.`,
      );

    const home = await fetchSettled(`${base}/`);
    const html = await home.text();
    if (!home.ok)
      throw new Error(`astro dev answered ${home.status} on / — the dev runtime is broken`);
    if (PENDING_MIGRATIONS.test(html))
      throw new Error('the local database still has pending migrations');
    log('the local database is migrated and the home page renders.');
  } catch (e) {
    failure = e as Error;
  } finally {
    astro(['dev', 'stop']);
  }
  if (failure) {
    const tail = logTail();
    if (tail) console.error(`prepare-db: last of ${ASTRO_DEV_LOG} and ${DEV_LOG}:\n${tail}\n`);
  }
  if (failure)
    fail(
      `${failure.message}\nRefusing to continue: prerendering now would publish error pages as the site.`,
    );
}

function* filesWith(dir: string, ext: string): Generator<string> {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* filesWith(path, ext);
    else if (entry.name.endsWith(ext)) yield path;
  }
}
const htmlFiles = (dir: string) => filesWith(dir, '.html');
const cssFiles = (dir: string) => [...filesWith(dir, '.css')];

export function cmdCheckPrerender(a: Args) {
  const root = a.positionals[0] ?? 'dist/client';
  const strict = a.flag('strict');
  if (!existsSync(root)) fail(`${root} does not exist (run \`astro build\` first).`);
  const bad: string[] = [];
  const unstyled: string[] = [];
  const outline: string[] = [];
  const dead: string[] = [];
  const repeated: string[] = [];
  let formPage: string | undefined;
  const formFields = new Set<string>();
  const routes = new Set([...htmlFiles(root)].map((f) => routeOf(relative(root, f))));
  const css = cssFiles(root)
    .map((f) => readFileSync(f, 'utf8'))
    .join('\n');
  let count = 0;
  for (const file of htmlFiles(root)) {
    // The toolkit's own assets (the theme editor page, …) are not site pages: no h1, no outline.
    if (relative(root, file).startsWith('vitops/')) continue;
    count += 1;
    const html = readFileSync(file, 'utf8');
    const why = prerenderProblem(html);
    if (why) bad.push(`  ${file} ${why}`);
    else {
      const h1s = h1Count(html);
      if (h1s !== 1 && !file.endsWith('/404.html')) outline.push(`  ${file}: ${h1s} <h1>`);
    }
    if (!why && hasConversionForm(html)) {
      formPage ??= file;
      for (const n of formFieldNames(html)) formFields.add(n);
    }
    if (!why) {
      const ids = duplicateIds(html);
      if (ids.length) repeated.push(`  ${file}: ${ids.join(', ')}`);
      const links = brokenInternalLinks(html, routes);
      if (links.length) dead.push(`  ${file}: ${links.join(', ')}`);
    }
    if (!why && css) {
      const missing = missingTypeRoleRules(html, css);
      if (missing.length) unstyled.push(`  ${file}: ${missing.join(', ')}`);
    }
  }
  if (count === 0) fail(`no .html files under ${root}.`);
  if (bad.length)
    fail(
      `the build prerendered pages that are not real pages:\n${bad.join('\n')}\n\n` +
        'The local database the build reads is probably unmigrated. Run `vp exec vitops emdash prepare-db` ' +
        '(it migrates and seeds the local D1 through `astro dev`), then build again.',
    );
  if (unstyled.length) {
    const note =
      `type-role classes with no rule in the built CSS (they render at body size):\n${unstyled.join('\n')}\n\n` +
      'Tailwind does not scan node_modules. Use @getvitops/astro >= the release that adds the ' +
      "`@source` lines, or add `@source` for the package that renders them to the site's stylesheet.";
    if (strict) fail(note);
    console.warn(`check-prerender: warning: ${note}`);
  }
  if (formPage) {
    const siteFile = a.str('site');
    let siteConfig: unknown;
    try {
      if (existsSync(siteFile)) siteConfig = JSON.parse(readFileSync(siteFile, 'utf8'));
    } catch {
      siteConfig = undefined; // an unreadable config is `vitops validate`'s to report
    }
    if (siteConfig) {
      const problem = deliveryProblem(siteConfig);
      if (problem) {
        const note =
          `${formPage} has a form, but ${problem}. The route refuses submissions until one is set, ` +
          'so the first visitor to send a message would be told it failed. Run `vitops email setup` ' +
          'for the sender domain once it is.';
        if (strict) fail(note);
        console.warn(`check-prerender: warning: ${note}`);
      }
      const missing = uninventoriedFields(siteConfig, [...formFields].sort());
      if (missing.length) {
        const note =
          `the form collects ${missing.join(', ')}, which no site.templates form entry in ${siteFile} ` +
          'lists. `vitops legal` builds the privacy policy\'s "what we collect" from those entries, ' +
          'so the generated policy would under-report. Mirror the fields in a `type: "form"` template.';
        if (strict) fail(note);
        console.warn(`check-prerender: warning: ${note}`);
      }
    }
  }
  const orphaned = [...filesWith(root, '.xml')]
    .filter((f) => /sitemap[^/\\]*\.xml$/.test(f))
    .flatMap((f) => sitemapOrphans(readFileSync(f, 'utf8'), routes));
  if (orphaned.length) {
    const note =
      `the sitemap lists URLs the build did not produce (a search engine would be sent to 404s):\n` +
      `${orphaned
        .slice(0, 10)
        .map((u) => `  ${u}`)
        .join('\n')}${orphaned.length > 10 ? `\n  … and ${orphaned.length - 10} more` : ''}\n\n` +
      'A collection with no `urlPattern` is listed as /<collection>/<slug>. Set the pattern on the ' +
      "collection (the seed's `urlPattern`, or Content types in the admin) to the path the site serves.";
    if (strict) fail(note);
    console.warn(`check-prerender: warning: ${note}`);
  }
  if (dead.length) {
    const note =
      `links to pages the build did not produce (they would 404):\n${dead.join('\n')}\n\n` +
      'Publish the page, or mark the menu item as a planned link by adding `draft` to its CSS ' +
      'classes so it is not rendered until the page exists.';
    if (strict) fail(note);
    console.warn(`check-prerender: warning: ${note}`);
  }
  if (repeated.length) {
    const note =
      `pages that render the same id twice (a label, a description or a #fragment then reaches only ` +
      `the first):\n${repeated.join('\n')}\n\n` +
      'Give each repeated block its own anchor, or pass a distinct `id` to the component.';
    if (strict) fail(note);
    console.warn(`check-prerender: warning: ${note}`);
  }
  if (outline.length) {
    const note =
      `pages whose outline has not exactly one <h1>:\n${outline.join('\n')}\n\n` +
      'Give each page one: set a `vitops_hero` (or section) heading level to h1, or let the ' +
      'layout render the title, and make other display headings h2 or p.';
    if (strict) fail(note);
    console.warn(`check-prerender: warning: ${note}`);
  }
  console.log(`check-prerender: ${count} prerendered page(s) look like real pages.`);
}

/**
 * `vitops emdash form-template --from <seed.json|export.json> [--name <key>] [--site <vitops.json>]`:
 * copy a `vitops_form` block's fields into `site.templates`, so the generated privacy policy and
 * `check-prerender` know what the form collects. Hand-written entries are easy to get wrong (a
 * field type the policy's schema does not have fails with only a path); this uses the renderer's
 * own resolver, so the names are the ones the form submits.
 */
export async function cmdFormTemplate(a: Args) {
  const flag = (name: string) => a.opt(name);
  const from = flag('from') ?? (existsSync('seed/seed.json') ? 'seed/seed.json' : undefined);
  const siteFile = flag('site') ?? 'vitops.json';
  const dry = a.flag('dry');
  if (!from) fail('give --from <seed.json or content export containing a vitops_form block>.');
  if (!existsSync(from!)) fail(`${from} does not exist.`);
  if (!existsSync(siteFile)) fail(`${siteFile} does not exist (use --site <path>).`);

  const blocks = findFormBlocks(JSON.parse(readFileSync(from!, 'utf8')));
  if (blocks.length === 0) fail(`no vitops_form block found in ${from}.`);
  const requested = flag('name');
  if (blocks.length > 1 && !requested)
    fail(
      `${blocks.length} vitops_form blocks in ${from}; this writes one entry. Name it with --name <key> ` +
        'and narrow --from to the one you mean (a content export of a single entry).',
    );
  const name = requested ?? 'contact';

  const emdash = await importProjectEmdash<{ formTemplateFromBlock: (b: unknown) => unknown }>();
  if (!emdash) fail('@getvitops/emdash is not installed in this project (run from the site root).');
  const template = emdash!.formTemplateFromBlock(blocks[0]);
  const { config, changed } = withTemplate(
    JSON.parse(readFileSync(siteFile, 'utf8')),
    name,
    template,
  );
  const check = validateConfig(config);
  if (!check.ok)
    fail(
      `the template would make ${siteFile} invalid:\n` +
        check.errors.map((i) => `  ${(i.path ?? []).join('.')}: ${i.message}`).join('\n'),
    );
  if (!changed) return console.log(`form-template: site.templates.${name} is already up to date.`);
  if (dry) return console.log(JSON.stringify({ [name]: template }, null, 2));
  writeFileSync(siteFile, `${JSON.stringify(config, null, 2)}\n`);
  console.log(
    `form-template: wrote site.templates.${name} to ${siteFile}. Run your formatter on it.`,
  );
}

/**
 * `astro build` and then `check-prerender`, failing on any block type EmDash reported as having
 * no component. That report is a build-log warning, not an exit code, so the build's output is
 * streamed through unchanged and scanned afterwards.
 */
export async function cmdBuild(a: Args) {
  const bin = existsSync('node_modules/.bin/astro') ? 'node_modules/.bin/astro' : 'astro';
  let log = '';
  const code = await new Promise<number>((resolve) => {
    const child = spawn(bin, ['build'], { stdio: ['inherit', 'pipe', 'pipe'] });
    child.stdout.on('data', (d) => {
      log += d;
      process.stdout.write(d);
    });
    child.stderr.on('data', (d) => {
      log += d;
      process.stderr.write(d);
    });
    child.on('error', () => resolve(1));
    child.on('close', (c) => resolve(c ?? 1));
  });
  if (code !== 0) process.exit(code);
  const missing = missingBlockComponents(log);
  if (missing.length)
    fail(
      `the build rendered nothing for these block types (no component registered):\n` +
        missing.map((t) => `  ${t}`).join('\n') +
        '\n\nEvery page using them was published without that content. If they are `vitops_*` ' +
        'blocks, the plugin block map was empty for this build: check that no module imported by ' +
        '`@getvitops/emdash/astro` imports `emdash/ui` statically (an import cycle), and that the ' +
        'plugin is registered in astro.config.mjs.',
    );
  // A site that renders on demand writes no HTML at build time, so there is nothing to check.
  // The check stays for a site that still prerenders some route.
  const root = a.positionals[0] ?? 'dist/client';
  if (!hasPrerenderedPages(root)) {
    console.log('build: no prerendered pages (pages render on demand); skipping check-prerender.');
    return;
  }
  cmdCheckPrerender(a);
}

/** Whether the build wrote any site page, ignoring the toolkit's own `vitops/` assets. */
export function hasPrerenderedPages(root: string): boolean {
  if (!existsSync(root)) return false;
  for (const file of htmlFiles(root)) {
    if (!relative(root, file).startsWith('vitops/')) return true;
  }
  return false;
}

/**
 * `vitops emdash check-seed [file]`: check the `vitops_*` blocks in a seed against the plugin's
 * definitions (EmDash's `validateSeed` does not know them). Exits 1 on any error.
 */
export async function cmdCheckSeed(a: Args) {
  const file = a.positionals[0] ?? 'seed/seed.json';
  if (!existsSync(file)) fail(`${file} does not exist (pass the seed path).`);
  const emdash = await importProjectEmdash<{
    checkSeedBlocks: (seed: unknown) => { level: string; path: string; message: string }[];
  }>();
  if (!emdash) fail('@getvitops/emdash is not installed in this project (run from the site root).');
  const problems = emdash!.checkSeedBlocks(JSON.parse(readFileSync(file, 'utf8')));
  for (const p of problems) console.log(`${p.level}: ${file} ${p.path}: ${p.message}`);
  const errors = problems.filter((p) => p.level === 'error').length;
  console.log(
    `check-seed: ${errors} error${errors === 1 ? '' : 's'}, ${problems.length - errors} warning${problems.length - errors === 1 ? '' : 's'} in ${file}.`,
  );
  if (errors > 0) process.exit(1);
}

interface LintIssue {
  code: string;
  severity: string;
  path: string;
  block?: string;
  message: string;
  fix?: string;
}

/**
 * `vitops emdash lint-content [--file <json> | --url <url>]`: check saved content against the
 * two-rung rule (unknown classes and variables in the escape hatches, literal colours, HTML blocks
 * that rebuild a pattern which has a block). Warn-only: it always exits 0, because content is the
 * editor's and a report should inform a publish, never block it.
 */
export async function cmdLintContent(a: Args) {
  const file = a.opt('file');
  const url = a.opt('url');
  if (!file && !url) fail('pass --file <content.json> or --url <entry JSON URL>.');
  const emdash = await importProjectEmdash<{
    lintContent: (
      content: unknown,
      vocab: { classes: string[]; variables: string[] },
    ) => LintIssue[];
  }>();
  if (!emdash?.lintContent)
    fail(
      '@getvitops/emdash (with lintContent) is not installed in this project (run from the site root).',
    );
  let content: unknown;
  if (file) {
    if (!existsSync(file)) fail(`${file} does not exist.`);
    content = JSON.parse(readFileSync(file, 'utf8'));
  } else {
    const res = await fetch(url!, { headers: { accept: 'application/json' } });
    if (!res.ok) fail(`${url} answered ${res.status}: pass an exported entry with --file instead.`);
    content = await res.json();
  }
  const vocab = await designVocabulary(a);
  const issues = emdash!.lintContent(content, vocab);
  if (a.flag('json')) {
    console.log(JSON.stringify({ ok: issues.length === 0, issues }, null, 2));
    return;
  }
  for (const i of issues)
    console.log(`${i.severity}: ${i.path}: ${i.message}${i.fix ? `\n  fix: ${i.fix}` : ''}`);
  const counts = issues.reduce<Record<string, number>>(
    (n, i) => ({ ...n, [i.code]: (n[i.code] ?? 0) + 1 }),
    {},
  );
  console.log(
    `lint-content: ${issues.length} issue${issues.length === 1 ? '' : 's'}${
      issues.length
        ? ` (${Object.entries(counts)
            .map(([c, n]) => `${n} ${c}`)
            .join(', ')})`
        : ''
    }.`,
  );
}
