/**
 * `vitops audit` — performance + accessibility budgets over a built site.
 *
 * The planner (page discovery, status handling, budgets, report rendering) is pure and
 * lives in `@getvitops/utils/audit` beside `ads/`, `indexing/` and `onboarding/`, as
 * `plan.ts`; this file is wiring only — flags in, files + exit code out. The browser
 * tooling (Playwright, axe, Lighthouse) is lazy and optional, see `audit/run.ts`.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import {
  DEFAULT_BUDGETS,
  axeTagsFor,
  budgetsForTarget,
  buildReport,
  fetchSitemapPaths,
  preflight,
  formatSummary,
  parseImpacts,
  pathsFromSeed,
  planPages,
  reportFiles,
  runAudit,
  runCommand,
  startCompressingProxy,
  startPreview,
  type AuditBudgets,
  type CompressingProxy,
  type AuditTarget,
  type FormFactor,
} from '@getvitops/utils/audit';
import { msg } from '../args.ts';
import type { Args } from '../registry/flags.ts';
import { isoDate, writeAuditRecord } from '../audit-record.ts';
import { fail, loadConfig } from './shared.ts';

/** Dedicated port: not Astro's 4321, which a developer's own `astro dev` is likely on. */
const DEFAULT_PORT = 4398;

function num(flag: string, raw: string | undefined, fallback: number): number {
  if (raw === undefined) return fallback;
  const n = Number(raw);
  if (!Number.isFinite(n) || n <= 0) fail(`audit: --${flag} must be a positive number`);
  return n;
}

export async function cmdAudit(args: Args): Promise<void> {
  const dir = resolve(args.str('dir'));
  const formFactor = args.str('form-factor') as FormFactor;
  if (formFactor !== 'mobile' && formFactor !== 'desktop')
    fail('audit: --form-factor must be mobile or desktop');

  let impacts = DEFAULT_BUDGETS.blockingImpacts;
  const impactFlag = args.opt('impact');
  if (impactFlag) {
    try {
      impacts = parseImpacts(impactFlag);
    } catch (err) {
      fail(`audit: ${msg(err)}`);
    }
  }
  // The accessibility target is read from vitops.json when there is one. A site without one (or a
  // directory without a vitops.json at all) keeps the legacy tags and gate: the file is looked at,
  // never required. An explicit --impact still wins over what the target would imply.
  let target: AuditTarget | undefined;
  const siteFile = resolve(dir, args.str('input'));
  if (existsSync(siteFile)) {
    const a = (await loadConfig(siteFile, args.str('site-env'))).site?.accessibility;
    if (a?.level || a?.standard)
      target = {
        standard: a.standard ?? 'wcag21',
        level: a.level ?? 'AA',
        acceptedRisk: a.acceptedRisk,
        contrastToggle: a.contrastToggle,
      };
  }
  const baseBudgets: AuditBudgets = {
    lcpMs: num('lcp', args.opt('lcp'), DEFAULT_BUDGETS.lcpMs),
    cls: num('cls', args.opt('cls'), DEFAULT_BUDGETS.cls),
    tbtMs: num('tbt', args.opt('tbt'), DEFAULT_BUDGETS.tbtMs),
    blockingImpacts: impacts,
  };
  const budgets = impactFlag ? baseBudgets : budgetsForTarget(baseBudgets, target);
  if (target)
    console.log(
      `▸ accessibility target: ${target.standard} ${target.level}${
        target.level === 'none' ? ' (violations reported, not gated)' : ''
      }`,
    );

  // Menu-derived candidates: the EmDash seed, when there is one. Explicit `--seed` must
  // exist; the default location is only looked at, never required.
  const seedFlag = args.opt('seed');
  const seedPath = seedFlag ? resolve(seedFlag) : join(dir, 'seed', 'seed.json');
  let menuPaths: string[] = [];
  if (existsSync(seedPath)) {
    try {
      menuPaths = pathsFromSeed(JSON.parse(readFileSync(seedPath, 'utf8')));
    } catch (err) {
      fail(`audit: could not read menus from ${seedPath}: ${msg(err)}`);
    }
  } else if (seedFlag) fail(`audit: seed not found: ${seedPath}`);

  if (args.flag('build') && !args.opt('url')) {
    console.log('▸ building (astro build)');
    try {
      await runCommand('npx', ['--no-install', 'astro', 'build'], dir);
    } catch (err) {
      fail(`audit: build failed: ${msg(err)}`);
    }
  }

  // Missing peers or Chromium fail here, before any server exists to be left running.
  try {
    await preflight();
  } catch (err) {
    fail(`audit: ${msg(err)}`);
  }

  const runs = num('runs', args.opt('runs'), 3);
  let server: Awaited<ReturnType<typeof startPreview>> | undefined;
  let proxy: CompressingProxy | undefined;
  let baseUrl = args.opt('url');
  // `fail` and an uncaught throw skip `finally`, and Ctrl+C skips it too: stop the detached
  // preview on every way out, or the next run aborts with "port already in use".
  const stopServer = () => {
    void proxy?.stop();
    server?.stop();
  };
  const onSignal = (signal: NodeJS.Signals) => {
    stopServer();
    process.exit(signal === 'SIGINT' ? 130 : 143);
  };
  process.once('SIGINT', onSignal);
  process.once('SIGTERM', onSignal);
  process.once('exit', stopServer);
  try {
    if (!baseUrl) {
      const port = num('port', args.opt('port'), DEFAULT_PORT);
      console.log(`▸ astro preview on :${port}`);
      server = await startPreview({ cwd: dir, port });
      baseUrl = server.baseUrl;
    }
    // `astro preview` never compresses and the edge always does, and Lighthouse prices requests
    // by transfer size: without this every page paid for ~5x its HTML. A deployed `--url` is
    // already compressed, so the proxy fronts only the preview, or a local `--url` with --compress.
    if (server || args.flag('compress')) {
      proxy = await startCompressingProxy(baseUrl);
      console.log(`▸ compressing responses as the edge does (${proxy.url} → ${baseUrl})`);
      baseUrl = proxy.url;
    }
    // Planned once the server is up: the built sitemap is the page list when there is one.
    const sitemapPaths = await fetchSitemapPaths(baseUrl);
    const paths = planPages({
      sitemapPaths,
      menuPaths,
      extra: (args.opt('pages') ?? '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      includeDefaults: !args.flag('no-defaults'),
    });
    console.log(
      sitemapPaths.length
        ? `▸ ${sitemapPaths.length} page(s) from the sitemap`
        : '▸ no sitemap found; using menus and defaults',
    );
    console.log(`▸ auditing ${paths.length} candidate page(s) at ${baseUrl} (${formFactor})`);
    const pages = await runAudit({
      baseUrl,
      paths,
      budgets,
      formFactor,
      runs,
      ...(target ? { axeTags: axeTagsFor(target) } : {}),
      ...(target?.contrastToggle ? { contrastToggle: true } : {}),
      onProgress: (m) => console.log(`  ${m}`),
    });
    const report = buildReport({
      generatedAt: new Date().toISOString(),
      baseUrl,
      formFactor,
      budgets,
      pages,
      target,
    });

    const out = resolve(dir, args.str('out'));
    for (const [name, contents] of Object.entries(reportFiles(report))) {
      const file = join(out, name);
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, contents);
    }
    console.log(`\n${formatSummary(report)}\n\nReport: ${join(out, 'report.md')}`);

    if (!report.passed) {
      if (args.flag('warn')) console.log('(--warn: reporting only, exit 0)');
      else process.exitCode = 1;
      if (args.flag('record')) console.log('--record: skipped, the run did not pass.');
    } else if (args.flag('record')) {
      // A `none` target stops axe from failing pages, so a pass there says nothing about
      // accessibility — recording it would put a tested-on date on an untested site.
      if (target?.level === 'none')
        console.log('--record: skipped, site.accessibility.level is "none" (axe did not gate).');
      else if (!existsSync(siteFile)) console.log(`--record: skipped, ${siteFile} does not exist.`);
      else {
        const done = writeAuditRecord(siteFile, isoDate());
        console.log(
          done.written
            ? `--record: wrote testedOn and "automated" to site.legal.accessibilityStatement in ${siteFile}. conformance is untouched — set it after the manual checks.`
            : `--record: skipped, ${done.reason}`,
        );
      }
    }
  } catch (err) {
    // `fail` exits the process, which skips `finally` — stop the server first or the
    // detached preview outlives the run.
    stopServer();
    fail(`audit: ${msg(err)}`);
  } finally {
    stopServer();
  }
}
