/**
 * The build and content commands: `generate`, `init`, `validate`, `favicon`, `media`, `icons`,
 * `legal`, `robots`, `reviews`, `agents`, `docs` and `lint`. Each takes the parsed `Args` the
 * registry (`../registry/commands.ts`) hands it; nothing here reads argv.
 *
 * Every client brings their own consumer-editable design-system.json (or the vitops.json that
 * embeds one).
 */
import { pathToFileURL } from 'node:url';
import { writeFileSync, existsSync, readFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, join, dirname, relative, extname } from 'node:path';
import { createRequire } from 'node:module';
import {
  buildIconSprite,
  generate,
  validate,
  defaultConfig,
  defaultSiteConfig,
  generateDocs,
  generateLegal,
  LEGAL_LOCALES,
  enabledDocs,
  processorsMissingLocation,
  accessibilityStatementWarnings,
  leadLogWarnings,
  legalDescriptionWarnings,
  DOC_ORDER,
  JURISDICTION_COUNTRIES,
  isConfig,
  resolveInput,
  resolveConfig,
  resolveTheme,
  roleColorUtilities,
  functionalRole,
  expandPalette,
  roleHue,
  roleKind,
  movedTokens,
  renderRobotsTxt,
  SCHEMA_LOCAL_PATH,
  CONFIG_SCHEMA_LOCAL_PATH,
  type Format,
  type StylesheetFormat,
  type DesignSystem,
  type LegalDoc,
  type LegalLocale,
  type LegalOutput,
  type ResolvedInput,
  type Config,
  type Stack,
  TIERS,
  TIER_NAMES,
} from '@getvitops/generator';
import {
  collectIconRefs,
  generateFavicons,
  generateIconInclude,
  resolveIcon,
  scanFiles,
} from '@getvitops/utils';
// Its own subpath: `indexing` is the only network-touching module in utils, and the
// other commands should not pull it in. Only `googleAccessToken`/`GoogleAuthLike`
// are needed here — everything else that used to be imported for `search notify`
// now lives in commands/search.ts.
import { googleAccessToken, type GoogleAuthLike } from '@getvitops/utils/indexing';
// Its own subpath for the same reason: `reviews` is network-touching (Google
// Business Profile). `formatPlan` is aliased against `@getvitops/utils/media`'s
// own `formatPlan`, imported below.
import {
  fetchReviews,
  formatPlan as formatReviewsPlan,
  mergeCache,
  plan as planReviews,
  readCache as readReviewsCache,
  selectReviews,
  toCache,
  writeCache as writeReviewsCache,
  type LocationReviews,
  type ReviewsConfig,
} from '@getvitops/utils/reviews';
// Its own subpath for the same reason: `media` shells out to ffmpeg, and no other
// command should carry it.
import {
  formatPlan as formatMediaPlan,
  processMedia,
  type MediaConfig,
  type OutputKind,
} from '@getvitops/utils/media';
import { msg } from '../args.ts';
import type { Args } from '../registry/flags.ts';
import { loadGoogleOAuth, requireAdcProject } from '../credentials.ts';
import {
  fail,
  loadConfig,
  readJsonOrFail,
  siteConfig,
  withRenameHint,
  writeOut,
} from './shared.ts';
import {
  AGENTS_END,
  AGENTS_START,
  detectStack,
  linkPackagedSkills,
  renderAgentsBlock,
  TOPICS,
  upsertAgentsBlock,
} from '../agents.ts';
import {
  DOC_LOOKUPS,
  hooksIn,
  patternAnswer,
  renderPattern,
  renderPatternList,
  renderTokens,
  sections,
  tokenAnswers,
  type Hook,
} from '../docs-lookup.ts';
import { lintCss } from '../lint-css.ts';
import { applyExemptions, ignoredFile, type LintExemptions } from '../lint-ignore.ts';
import { fixMainLayout, LAYOUT_RULES, lintFooterLayout, lintMainLayout } from '../lint-layout.ts';
import { lintMarkup } from '../lint-markup.ts';
import { lintVariables } from '../lint-vars.ts';
import { applyRenames, lintTokens } from '../lint-tokens.ts';
import { type LintFinding, lintSource, vocabulary } from '../lint.ts';

const FORMATS = new Set<Format>(['bricks', 'css', 'tailwind', 'design']);
// `lint` judges class names against what a build emits, and the `design` format
// emits no CSS at all — so it is a valid target for `generate` and a category
// error for `lint`.
const LINT_FORMATS = new Set<StylesheetFormat>(['bricks', 'css', 'tailwind']);

// `legal` reads a *site* config, not a design-system.json, and has its own
// output set — it renders documents, not stylesheets.
const LEGAL_DOCS = new Set<LegalDoc>(DOC_ORDER);
const LEGAL_OUTPUTS = new Set<LegalOutput>(['md', 'html', 'portable-text']);

export async function cmdGenerate(a: Args) {
  const values = a.values;
  const input = resolve(values.input as string);
  if (!existsSync(input)) fail(withRenameHint(`config not found: ${input}`));
  const site = values.site ? resolve(values.site as string) : undefined;
  if (site && !existsSync(site)) fail(`site config not found: ${site}`);
  const formats = (values.format as string)
    .split(',')
    .map((f) => f.trim())
    .filter(Boolean);
  for (const f of formats)
    if (!FORMATS.has(f as Format))
      fail(`unknown format "${f}" (expected: bricks | css | tailwind | design)`);
  // TODO(10.0): remove the bricks format (and this warning) with the rest of the deprecations.
  if (formats.includes('bricks'))
    console.error(
      '! --format bricks is deprecated and is removed in 10.0.0: it gets fixes only, no new features. Use css or tailwind.',
    );

  for (const format of formats as Format[]) {
    try {
      const res = await generate({
        input,
        format,
        outDir: values.out as string,
        ...(site ? { site } : {}),
        ...(values.theme ? { theme: values.theme as string } : {}),
        ...(values['site-env'] ? { siteEnv: values['site-env'] as string } : {}),
      });
      console.log(`✓ ${format} → ${res.outDir} (${res.written.length} paths)`);
    } catch (err) {
      fail(msg(err));
    }
  }
}

/**
 * `vitops init` writes a starter `design-system.json`; `--site` writes a starter
 * `vitops.json` instead — the umbrella `Config` that embeds the design system under
 * `designSystem.themes.default`, since there is no file-level `extends` and a
 * scaffolded config can't merely reference a sibling file (see `defaultSiteConfig`'s
 * docblock in `@getvitops/generator`). `--name`/`--url` fill the two facts a
 * consumer almost certainly has on hand; everything else stays the documented
 * placeholder, edited by hand or via `vitops setup` (see AGENTS.md's "Client
 * onboarding" section).
 */
export function cmdInit(a: Args) {
  const values = a.values;
  const out = resolve(
    (values.out as string) ?? (values.site ? 'vitops.json' : 'design-system.json'),
  );
  if (existsSync(out) && !values.force) fail(`${out} already exists (use --force to overwrite)`);
  if (values.site) {
    const config = defaultSiteConfig({
      name: values.name as string | undefined,
      url: values.url as string | undefined,
    });
    writeFileSync(out, JSON.stringify(config, null, 2) + '\n');
    console.log(`✓ wrote ${out}`);
    console.log(`  Edit it, then: vitops validate ${relative('.', out)}`);
    console.log(
      `  Editors read the "$schema" (${CONFIG_SCHEMA_LOCAL_PATH}) for autocomplete + validation — ` +
        `the installed copy, so it matches the toolchain you build with.`,
    );
    return;
  }
  writeFileSync(out, JSON.stringify(defaultConfig(), null, 2) + '\n');
  console.log(`✓ wrote ${out}`);
  console.log(
    `  Edit it, then: vitops generate --input ${relative('.', out)} --format tailwind --out src/styles`,
  );
  console.log(
    `  Editors read the "$schema" (${SCHEMA_LOCAL_PATH}) for autocomplete + validation — ` +
      `the installed copy, so it matches the toolchain you build with.`,
  );
}

/**
 * Validate a config against the schema its shape says it is.
 *
 * Routing on kind rather than asking the caller matters here: pointed at a site
 * config, the design-system schema used to report a single `unrecognized_keys`
 * for `designSystem` and nothing about the file's actual contents — a wrong
 * answer that reads like a right one. A site config is validated whole, which
 * also covers the cross-field integrity JSON Schema can't express.
 */
export function cmdValidate(a: Args) {
  const path = resolve(a.positionals[0] ?? a.str('input'));
  const raw = readJsonOrFail(path, 'config');
  const json = a.flag('json');
  // Collected, then printed once: as text, or with --json as `{ ok, kind, issues, warnings }`.
  const issues: { code: string; message: string; file: string; path?: string }[] = [];
  const warnings: string[] = [];
  const at = (p: readonly PropertyKey[]) => p.map(String).join('.') || '(root)';
  let kind: 'config' | 'design-system' = 'design-system';
  let summary = `${path} is valid`;

  if (isConfig(raw)) {
    kind = 'config';
    let site: Config | undefined;
    try {
      site = resolveConfig(raw, a.opt('site-env'));
    } catch (err) {
      // Already formatted as one issue per line, with field paths.
      issues.push({
        code: 'INVALID_CONFIG',
        message: msg(err).replace(/^Invalid site config:\n/, ''),
        file: path,
      });
    }
    if (site) {
      // Each theme is validated in turn: `validateConfig` checks the `extends` chain
      // resolves, not that what it resolves to is a complete design system, so a
      // theme could pass there and still fail to build.
      const themes = (site.designSystem?.themes ?? {}) as Parameters<typeof resolveTheme>[0];
      for (const name of Object.keys(themes)) {
        const result = validate(resolveTheme(themes, name));
        for (const w of result.warnings) warnings.push(`designSystem.themes.${name}: ${w}`);
        for (const e of result.errors)
          issues.push({
            code: 'INVALID_THEME',
            message: `designSystem.themes.${name} is not a complete design system: ${e.message}`,
            file: path,
            path: `designSystem.themes.${name}.${at(e.path)}`,
          });
      }
      // Legal but probably not intended: a lead log with no policy stating how long it keeps things.
      warnings.push(...leadLogWarnings(site));
      // A legal page description long enough for search results to truncate.
      warnings.push(...legalDescriptionWarnings(site));
      const n = Object.keys(themes).length;
      summary = `${path} is a valid site config (${n} theme${n === 1 ? '' : 's'})`;
    }
  } else {
    const result = validate(raw);
    warnings.push(...result.warnings);
    for (const e of result.errors)
      issues.push({
        code: 'INVALID_DESIGN_SYSTEM',
        message: e.message,
        file: path,
        path: at(e.path),
      });
  }

  const ok = issues.length === 0;
  if (json) {
    console.log(JSON.stringify({ ok, kind, issues, warnings }, null, 2));
  } else {
    for (const w of warnings) console.warn(`  ! ${w}`);
    if (ok) console.log(`✓ ${summary}`);
    else {
      console.error(`✖ ${path} is invalid${kind === 'config' ? ' as a site config' : ''}:`);
      for (const e of issues) console.error(e.path ? `  • ${e.path}: ${e.message}` : e.message);
    }
  }
  if (!ok) process.exit(1);
}

export async function cmdFavicon(a: Args) {
  const values = a.values;
  // `--source` since 9.x: `-i/--input` means the site config everywhere else. The old spelling
  // still parses, hidden from help.
  const given = a.opt('source') ?? a.opt('input');
  if (!given) fail('favicon: --source <svg|png> is required');
  const source = resolve(given);
  if (!existsSync(source)) fail(`source not found: ${source}`);
  try {
    const written = await generateFavicons({
      source,
      outputDir: values.out as string,
      ...(values['low-res'] ? { lowResSource: resolve(values['low-res'] as string) } : {}),
      ...(values.background ? { backgroundColor: values.background as string } : {}),
    });
    console.log(`✓ favicons → ${a.str('out')} (${written.length} files)`);
  } catch (err) {
    fail(msg(err));
  }
}

const OUTPUT_KINDS = new Set<OutputKind>(['webm', 'mp4', 'poster']);

/**
 * `vitops media` — encode a directory of raw video into web-ready outputs.
 *
 * Flags only, with no config file, following `favicon`: `site.favicon` exists in
 * the schema and `cmdFavicon` still doesn't read it. The same reasoning applies
 * more strongly here — `legal`, `icons` and `indexing` are anchored to a
 * `Config` because what they emit *describes the site*, and an encoder setting
 * describes a build step.
 */
export async function cmdMedia(a: Args) {
  const values = a.values;

  // Parsed here rather than passed through as strings, so a typo is caught before
  // ffmpeg spends minutes encoding at a quality nobody asked for.
  const num = (flag: string, raw: string | undefined): number | undefined => {
    if (raw === undefined) return undefined;
    const n = Number(raw);
    if (!Number.isFinite(n) || n < 0) fail(`media: --${flag} must be a non-negative number`);
    return n;
  };

  let outputs: OutputKind[] | undefined;
  if (values.outputs) {
    outputs = (values.outputs as string).split(',').map((s) => s.trim()) as OutputKind[];
    for (const kind of outputs)
      if (!OUTPUT_KINDS.has(kind))
        fail(`media: unknown output "${kind}" (expected: webm | mp4 | poster)`);
  }

  const maxWidth = num('max-width', values['max-width'] as string | undefined);
  const crf = num('crf', values.crf as string | undefined);
  const posterTime = num('poster-time', values['poster-time'] as string | undefined);

  const config: MediaConfig = {
    ...(maxWidth !== undefined ? { maxWidth } : {}),
    ...(crf !== undefined ? { crf } : {}),
    ...(values['max-bitrate'] ? { maxBitrate: values['max-bitrate'] as string } : {}),
    ...(values.audio ? { audio: true } : {}),
    ...(posterTime !== undefined ? { posterTime } : {}),
    ...(outputs ? { outputs } : {}),
  };

  try {
    const result = await processMedia({
      raw: values.raw as string,
      out: values.out as string,
      config,
      manifest: values.manifest as string,
      force: values.force as boolean,
      dry: values.dry as boolean,
      // An encode is minutes of silence otherwise, which reads as a hang.
      onProgress: (message) => console.error(`  … ${message}`),
    });

    if (values.dry) {
      console.log(formatMediaPlan(result.plan));
      return;
    }
    console.log(
      `✓ media → ${a.str('out')} (${result.written.length} written, ${result.skipped} unchanged)`,
    );
    for (const note of result.plan.notes) console.error(`  ! ${note}`);
  } catch (err) {
    fail(msg(err));
  }
}

/**
 * Read + parse + validate the design system at `path`, or exit with a message.
 *
 * `path` may be a `design-system.json` **or** the larger site config that embeds
 * one — every command that judges source against the design system (`docs`,
 * `lint`, `agents`) accepts either, so a consumer who keeps their tokens in
 * `company.json` doesn't have to maintain a second file for the tooling's sake.
 * `resolveInput` tells them apart by shape and resolves the theme.
 */
function loadDesignSystem(path: string, theme?: string): DesignSystem {
  const raw = readJsonOrFail(path, 'config');
  let resolved: ResolvedInput;
  try {
    resolved = resolveInput(raw, theme != null ? { theme } : {});
  } catch (err) {
    // resolveConfig formats one issue per line; a bad --theme is one line.
    fail(`${path}: ${msg(err)}`);
  }
  const result = validate(resolved.designSystem);
  if (!result.ok) {
    const where = resolved.theme != null ? ` (designSystem.themes.${resolved.theme})` : '';
    console.error(`✖ ${path}${where} is invalid:`);
    for (const e of result.errors)
      console.error(`  • ${e.path.join('.') || '(root)'}: ${e.message}`);
    process.exit(1);
  }
  // Warnings go to stderr, not stdout: `vitops docs <topic>` is designed to be
  // piped, so anything here must not land in the piped document. They used to
  // be dropped entirely on this path, which meant `docs` and `agents` stayed
  // silent about collisions that `generate` and `validate` both reported.
  for (const w of result.warnings) console.warn(`  ! ${w}`);
  return result.data;
}

/**
 * Report the icon vocabulary a project actually uses, and optionally build the
 * sprite from it.
 *
 * A sibling of `legal` rather than a widening of `lint`: `lint` judges classes
 * against a design-system.json, whereas icons are anchored to a Config.
 *
 * Exit codes carry the same distinction the Astro integration makes. A name the
 * config DECLARES but that doesn't resolve is a config error and fails the
 * command; a name only the SCAN found is reported and tolerated, because a bare
 * unmapped name is more often a local src/icons/*.svg than a mistake. Runtime-
 * computed names are listed with file and line so they can be declared, never
 * guessed at.
 */
export async function cmdIcons(a: Args) {
  const sitePath = a.path('input');
  const icons = existsSync(sitePath)
    ? (((await loadConfig(sitePath, a.str('site-env'))).site.icons ?? {}) as Record<
        string,
        unknown
      >)
    : {};
  const ui = (icons.ui as string) ?? 'fa7-solid';
  const brand = (icons.brand as string) ?? 'simple-icons';
  const weight = icons.weight as string | undefined;
  const weightOpt = weight ? { weight } : {};

  // Declared first — this throws on an unresolvable name, by design.
  let include: Record<string, string[]> = {};
  try {
    include = generateIconInclude({ ...(icons as object) } as Parameters<
      typeof generateIconInclude
    >[0]);
  } catch (e) {
    fail(msg(e));
  }
  const add = (prefix: string, name: string) => {
    const list = (include[prefix] ??= []);
    if (!list.includes(name)) list.push(name);
  };

  const srcDir = a.path('src');
  const scanned = existsSync(srcDir) ? collectIconRefs(scanFiles(srcDir)) : null;
  const unmapped: string[] = [];
  for (const name of scanned?.names ?? []) {
    const colon = name.indexOf(':');
    if (colon > 0) {
      add(name.slice(0, colon), name.slice(colon + 1));
      continue;
    }
    try {
      const q = resolveIcon(name, ui, weightOpt);
      add(q.slice(0, q.indexOf(':')), q.slice(q.indexOf(':') + 1));
    } catch {
      unmapped.push(name);
    }
  }

  const dynamic = (scanned?.dynamic ?? []).map((d) => ({
    file: relative(process.cwd(), d.file),
    line: d.line,
    expr: d.expr,
  }));
  const total = Object.values(include).flat().length;

  let sprite: { ids: string[]; missing: string[] } | null = null;
  if (a.flag('sprite')) {
    const aliases: Record<string, string> = {};
    for (const name of (icons.semantic as string[]) ?? []) {
      try {
        aliases[`icon-${name}`] = resolveIcon(name, ui, weightOpt);
      } catch {
        /* already reported by generateIconInclude above */
      }
    }
    const built = await buildIconSprite({ include, aliases });
    writeOut(join(a.path('out'), 'icons.svg'), built.svg);
    sprite = { ids: built.ids, missing: built.missing };
  }

  if (a.flag('json')) {
    process.stdout.write(
      `${JSON.stringify({ ui, brand, weight: weight ?? null, include, unmapped, dynamic, sprite }, null, 2)}\n`,
    );
  } else {
    console.log(`icon sets: ui=${ui} brand=${brand}${weight ? ` weight=${weight}` : ''}`);
    for (const [prefix, names] of Object.entries(include))
      console.log(`  ${prefix}: ${names.length} — ${names.join(', ')}`);
    console.log(`✓ ${total} icon(s) across ${Object.keys(include).length} set(s)`);
    if (sprite) console.log(`✓ sprite → ${a.path('out')}/icons.svg (${sprite.ids.length} symbols)`);
    for (const d of dynamic)
      console.log(`  ! ${d.file}:${d.line}  ${d.expr} — computed at runtime, declare it in icons`);
    if (unmapped.length)
      console.log(
        `  ! not in the '${ui}' map: ${unmapped.join(', ')} (fine for a local svg or sprite id)`,
      );
    if (sprite?.missing.length)
      console.log(`  ! absent from the sprite: ${sprite.missing.join(', ')}`);
  }

  // Dynamic holes and unmapped bare names are warnings, not failures — same
  // tolerance `lint` shows template holes, but visible rather than silent.
  if (sprite?.missing.length) process.exitCode = 1;
}

export async function cmdLegal(a: Args) {
  const output = a.str('format') as LegalOutput;
  const localeArg = a.str('locale');
  if (localeArg && !LEGAL_LOCALES.includes(localeArg as LegalLocale))
    fail(`unknown locale "${localeArg}" (expected: ${LEGAL_LOCALES.join(' | ')})`);
  if (!LEGAL_OUTPUTS.has(output))
    fail(`unknown format "${output}" (expected: ${[...LEGAL_OUTPUTS].join(' | ')})`);

  const requested = a.list('doc');
  for (const d of requested)
    if (!LEGAL_DOCS.has(d as LegalDoc))
      fail(`unknown doc "${d}" (expected: ${[...LEGAL_DOCS].join(' | ')})`);

  const site = await siteConfig(a);
  const docs = requested.length ? (requested as LegalDoc[]) : enabledDocs(site);
  if (docs.length === 0)
    fail(
      'no legal documents are enabled — set site.legal.privacyPolicy.enabled (or termsOfService / cookieConsent / accessibilityStatement) in your config, or name one with --doc',
    );

  const files = generateLegal(site, {
    docs,
    output,
    ...(localeArg ? { locale: localeArg as LegalLocale } : {}),
  });

  /**
   * A processor placed nowhere cannot appear in the cross-border disclosure — there
   * is nothing true to say about it — so it drops out of that section silently,
   * which is the failure that looks tidy. Reported here rather than in the document:
   * a policy must not editorialise about its own gaps.
   *
   * On **stderr** because stdout is the document and gets piped or redirected.
   */
  if (docs.includes('privacy'))
    for (const name of processorsMissingLocation(site))
      console.error(
        `  ! ${name}: no country, storage or operatorCountry declared — it will not appear in the cross-border transfer disclosure. Add one, or state storage: [{ country: "${JURISDICTION_COUNTRIES[site.site.legal?.jurisdiction ?? 'ca']}" }] to say it does not leave the country.`,
      );

  // The statement's own warnings (email as the only channel, an external audit with no auditor…).
  // Legal but probably not intended, so they never block, and stderr for the same reason as above.
  if (docs.includes('accessibility'))
    for (const w of accessibilityStatementWarnings(site)) console.error(`  ! ${w}`);

  const REVIEW =
    '  These are generated from your config and are not legal advice — review them before publishing.';

  if (!a.opt('out')) {
    process.stdout.write(Object.values(files).join('\n'));
    // On stderr, so it survives a redirect of the document itself. It used to be
    // omitted entirely on this path — the one path where the output is most
    // likely being piped straight into a page.
    console.error(REVIEW);
    return;
  }
  const outDir = a.path('out');
  mkdirSync(outDir, { recursive: true });
  // Enabling a document is a config edit with consequences outside the config —
  // a new file needs a page, a route, a menu link, a policyUrl. Flipping
  // `cookieConsent.enabled` silently produced `cookie-notice.*` and said only
  // "3 files", so nothing pointed at the work that had just appeared.
  const isNew = (name: string) => !existsSync(join(outDir, name));
  const added = Object.keys(files).filter(isNew);
  for (const [name, content] of Object.entries(files)) writeFileSync(join(outDir, name), content);
  console.log(`✓ legal → ${outDir}`);
  for (const name of Object.keys(files))
    console.log(`    ${name}${added.includes(name) ? '  (new)' : ''}`);
  // An accessibility statement only helps if it can be found: the footer link on every page is part
  // of the obligation (and of the skill's checklist), and nothing else in the build will say so.
  if (added.some((n) => n.startsWith('accessibility')))
    console.log(
      '\n  The accessibility statement must be linked from the footer of every page, labelled "Accessibility". ' +
        'The page that shows it should carry the high-contrast toggle and set `lang`.',
    );
  if (added.length)
    console.log(
      added.length === 1
        ? `\n  That document is new. It needs somewhere to live: a page or route that renders it, ` +
            `and a link to it${added[0]?.startsWith('cookie') ? ' — including the URL your consent banner points at' : ''}.`
        : `\n  Those ${added.length} documents are new. Each needs somewhere to live: a page or ` +
            `route that renders it, and a link to it — for a cookie notice, including the URL your ` +
            `consent banner points at.`,
    );
  console.log(REVIEW);
}

/**
 * `robots.txt` — anchored to a `Config` like `legal`/`icons`/`search`, because
 * what it emits describes a site (which environment, which sitemap) rather
 * than a token set.
 */
export async function cmdRobots(a: Args) {
  const siteEnv = a.str('site-env');
  const site = await loadConfig(a.path('input'), siteEnv);
  const content = renderRobotsTxt(site, { env: siteEnv });

  if (!a.opt('out')) {
    process.stdout.write(content);
    return;
  }
  const file = join(a.path('out'), 'robots.txt');
  writeOut(file, content);
  console.log(`✓ robots.txt → ${file}`);
}

/**
 * Fetch and cache a client's Google Business Profile reviews.
 *
 * Reviews live only on the legacy v4 Business Profile API, and the calling GCP
 * project must be allowlisted by Google before any call succeeds — see
 * `@getvitops/utils/reviews`'s `gbp.ts`. Auth is always user OAuth (the same
 * VITOPS_GOOGLE_* / ADC credential `search setup` uses): reading a client's own
 * reviews is a person acting with owner/manager rights, not a deploy robot.
 *
 * The cache (`.vitops/reviews.json` by default) is meant to be committed — a
 * build should not need a live Google credential to render reviews that change
 * slowly. `--check` fetches and diffs against it without writing, for CI to flag
 * a stale commit; a real run merges only the locations it fetched, so one
 * location's failure leaves every other location's cached reviews untouched.
 */
export async function cmdReviews(a: Args) {
  const site = await siteConfig(a);
  const reviewsConfig = site.site.reviews as ReviewsConfig | undefined;
  const knownLocations = new Set(
    Object.entries(site.organization?.locations ?? {})
      .filter(([, loc]) => loc.listings?.google)
      .map(([key]) => key),
  );

  // Env-only, no network — safe to resolve before the --dry check, the same way
  // `search setup`'s credential presence shapes its own plan.
  const oauth = loadGoogleOAuth();

  const p = planReviews({
    config: reviewsConfig,
    knownLocations,
    hasCredential: !!oauth,
    ...(a.opt('location') ? { onlyLocation: a.str('location') } : {}),
  });

  console.log(formatReviewsPlan(p));
  if (p.blocked) return;

  const active = p.locations.filter((l) => !l.skip);
  if (a.flag('dry')) {
    console.log('\n(--dry: nothing was fetched)');
    return;
  }

  const cachePath = a.path('cache');
  const existing = readReviewsCache(cachePath);

  const project = site.site?.google?.project;
  requireAdcProject(project, a.str('input'));
  const auth: GoogleAuthLike = {
    token: await googleAccessToken({ kind: 'oauth', oauth: oauth! }),
    ...(project ? { quotaProject: project } : {}),
  };

  const fetched: Record<string, LocationReviews> = {};
  let failed = false;
  for (const loc of active) {
    const r = await fetchReviews(auth, loc.accountId!, loc.locationId!);
    if (!r.ok) {
      console.error(`✖ ${loc.key}: ${r.message}`);
      failed = true;
      continue;
    }
    console.log(`✓ ${loc.key}: ${r.reviews.length} review(s)`);
    fetched[loc.key] = {
      locationId: loc.locationId!,
      accountId: loc.accountId!,
      fetchedAt: new Date().toISOString(),
      ...(r.averageRating !== undefined ? { averageRating: r.averageRating } : {}),
      ...(r.totalReviewCount !== undefined ? { totalReviewCount: r.totalReviewCount } : {}),
      reviews: r.reviews,
    };
  }

  // ── --check: read-only, and nothing is written ──────────────────────────────
  if (a.flag('check')) {
    let drift = false;
    for (const [key, loc] of Object.entries(fetched)) {
      const before = existing?.locations[key];
      const beforeIds = new Set((before?.reviews ?? []).map((rv) => rv.id));
      const afterIds = loc.reviews.map((rv) => rv.id);
      const changed =
        beforeIds.size !== afterIds.length || afterIds.some((id) => !beforeIds.has(id));
      if (changed) {
        drift = true;
        console.log(
          `  ~ ${key}: cache is stale (${before?.reviews.length ?? 0} → ${loc.reviews.length})`,
        );
      }
    }
    if (drift || failed) process.exit(1);
    console.log('\n✓ cache matches live reviews');
    return;
  }

  if (Object.keys(fetched).length) {
    const merged = toCache(mergeCache(existing, fetched).locations);
    writeReviewsCache(cachePath, merged);
    console.log(`  cache → ${relative(process.cwd(), cachePath)}`);

    if (a.opt('out')) {
      const outDir = a.path('out');
      mkdirSync(outDir, { recursive: true });
      for (const [key, loc] of Object.entries(merged.locations)) {
        const locConfig = reviewsConfig?.locations[key];
        const selected = locConfig ? selectReviews(loc.reviews, locConfig) : loc.reviews;
        writeFileSync(join(outDir, `${key}.json`), `${JSON.stringify(selected, null, 2)}\n`);
      }
      console.log(`  selected reviews → ${outDir}`);
    }
  }

  if (failed) process.exit(1);
}

// The framework asset root shipped inside @getvitops/generator (holds the Bricks
// PHP that generateDocs reads for the element reference).
function generatorAssetsDir(): string {
  const pkg = createRequire(import.meta.url).resolve('@getvitops/generator/package.json');
  return join(dirname(pkg), 'assets');
}

/** Print a live reference doc, or one lookup, rendered from the project's config. */
export async function cmdDocs(a: Args) {
  const [topic, arg] = a.positionals;
  const json = a.flag('json');
  const wanted = a.opt('stack');
  const stack: Stack =
    wanted === 'bricks' ? 'other' : ((wanted as Stack | undefined) ?? detectStack(process.cwd()));
  // Bricks is deprecated: its topic is listed only when asked for by name.
  const pages = Object.keys(TOPICS).filter((n) => n !== 'elements' || wanted === 'bricks');
  const topicList = () =>
    [
      ...Object.entries(DOC_LOOKUPS).map(
        ([name, l]) => `  ${`${name} ${l.arg}`.padEnd(18)} ${l.summary}`,
      ),
      ...pages.map((name) => `  ${name.padEnd(18)} ${TOPICS[name]!.summary}`),
    ].join('\n');
  if (!topic && !a.flag('all')) {
    console.log(
      `vitops docs <topic> [name] — a live reference, rendered from this project\n\nTopics:\n${topicList()}\n\n` +
        'classes, config and blocks also take a name, which narrows the page to the sections that mention it.\n' +
        'Also: vitops docs --all (every page, concatenated); --json on any of them.',
    );
    return;
  }
  if (topic === 'pattern') return docsPattern(arg, stack, json);
  if (topic === 'tokens') return docsTokens(a, arg, json);
  if (topic && !TOPICS[topic]) fail(`unknown topic "${topic}". Valid topics:\n${topicList()}`);

  const names = a.flag('all') ? pages : [topic as string];
  // An external topic (blocks) needs no design system, so don't demand a config for it.
  const docs = names.every((n) => TOPICS[n]!.external)
    ? {}
    : generateDocs(loadDesignSystem(a.path('input'), a.opt('theme')), generatorAssetsDir());
  const parts: string[] = [];
  for (const name of names) {
    const t = TOPICS[name]!;
    if (!t.external) {
      // A prose topic whose guidance moved to a skill says so first. The page stays until 10.0.
      const pointer = t.skill
        ? `> The \`${t.skill}\` skill carries this guidance; this page is removed in 10.0.0.\n\n`
        : '';
      parts.push(pointer + (docs as Record<string, string>)[t.path]!);
      continue;
    }
    // Rendered by the plugin that owns the data; the generator cannot import it.
    const doc = (await emdashModule())?.renderBlocksDoc?.() ?? null;
    if (doc) parts.push(doc);
    else if (!a.flag('all'))
      fail(`topic "${name}" needs @getvitops/${t.external} installed in this project`);
  }
  let text = parts.join('\n');
  if (arg) {
    // A config path (`site.chrome`) is found by its last segment, which is how the page heads it.
    const last = arg.split('.').pop()!;
    const found =
      [arg, `\`${last}\``, last].map((q) => sections(text, q)).find((f) => f.length) ?? [];
    if (!found.length) fail(`no section of "${topic}" mentions "${arg}"`);
    text = found.join('\n\n') + '\n';
  }
  if (json)
    console.log(JSON.stringify({ topic, ...(arg ? { name: arg } : {}), markdown: text }, null, 2));
  else process.stdout.write(text);
}

/** The override hooks a pattern's hand-written partial exposes (none for a generated-only one). */
function patternHooks(name: string): Hook[] {
  const partial = TIERS[name]?.css.partial;
  if (!partial) return [];
  const file = join(generatorAssetsDir(), 'css', partial);
  return existsSync(file) ? hooksIn(readFileSync(file, 'utf8')) : [];
}

async function docsPattern(name: string | undefined, stack: Stack, json: boolean) {
  if (!name) {
    if (json)
      console.log(
        JSON.stringify(
          TIER_NAMES.map((n) => {
            const p = patternAnswer(n, stack)!;
            return { name: n, call: p.call, tiers: p.tiers };
          }),
          null,
          2,
        ),
      );
    else process.stdout.write(renderPatternList(stack));
    return;
  }
  const answer = patternAnswer(name, stack, patternHooks(name));
  if (!answer) {
    const near = TIER_NAMES.filter((n) => n.includes(name) || name.includes(n));
    fail(
      `no pattern "${name}"${near.length ? ` (did you mean ${near.join(', ')}?)` : ''}. ` +
        'Run `vitops docs pattern` for the list.',
    );
  }
  const blocksDoc = answer.blocks.length ? ((await emdashModule())?.renderBlocksDoc?.() ?? '') : '';
  const blockDocs = answer.blocks.flatMap((b) => sections(blocksDoc, b).slice(0, 1));
  if (json) console.log(JSON.stringify({ ...answer, blockDocs }, null, 2));
  else process.stdout.write(renderPattern(answer, blockDocs));
}

/** What the site's design system defines: every emitted token (with its config path) and class. */
export interface DesignVocabulary {
  reverseIndex: Record<string, string>;
  classes: string[];
  /** Every variable a page may set: the tokens plus each pattern's override hooks. */
  variables: string[];
}

/**
 * Build the css format into a scratch directory and read back what it defines. The design
 * system alone, not the site config: a site config would also build the icon sprite and legal
 * pages, which need packages these lookups have no use for.
 */
export async function designVocabulary(a: Args): Promise<DesignVocabulary> {
  const dir = mkdtempSync(join(tmpdir(), 'vitops-vocab-'));
  try {
    const input = join(dir, 'design-system.json');
    writeFileSync(input, JSON.stringify(loadDesignSystem(a.path('input'), a.opt('theme'))));
    await generate({ input, format: 'css', outDir: join(dir, 'out') });
    const { reverseIndex } = JSON.parse(
      readFileSync(join(dir, 'out', 'design-manifest.json'), 'utf8'),
    ) as { reverseIndex: Record<string, string> };
    const css = readFileSync(join(dir, 'out', 'styles.css'), 'utf8');
    // A class selector: `.` then a name, unescaped (`\:` is part of a Tailwind-style name).
    const classes = new Set(
      [...css.matchAll(/\.((?:[\w-]|\\.)+)/g)].map((m) => m[1]!.replace(/\\(.)/g, '$1')),
    );
    // The reverse index maps config paths, so it misses tokens with no single path (the space
    // scale); every custom property the stylesheet declares is the complete list.
    const variables = new Set([
      ...Object.keys(reverseIndex),
      ...[...css.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]!),
    ]);
    for (const n of TIER_NAMES) for (const h of patternHooks(n)) variables.add(h.name);
    return { reverseIndex, classes: [...classes].sort(), variables: [...variables].sort() };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

async function docsTokens(a: Args, prefix: string | undefined, json: boolean) {
  let reverseIndex: Record<string, string> = {};
  let declared: string[] = [];
  try {
    ({ reverseIndex, variables: declared } = await designVocabulary(a));
  } catch (err) {
    fail(`could not read the tokens: ${msg(err)}`);
  }
  const hooks = Object.fromEntries(TIER_NAMES.map((n) => [n, patternHooks(n)]));
  const tokens = tokenAnswers(reverseIndex, hooks, prefix ?? '', declared);
  if (json) console.log(JSON.stringify(tokens, null, 2));
  else process.stdout.write(renderTokens(tokens, prefix ?? ''));
}

/** `@getvitops/emdash`, resolved from the project (not from the CLI), when it is installed. */
async function emdashModule(): Promise<{ renderBlocksDoc?: () => string } | null> {
  try {
    // `require.resolve` rejects an ESM-only `exports` map, but `./package.json` is exported
    // for exactly this: find the package, then read its `import` entry from the manifest.
    const manifest = createRequire(join(process.cwd(), 'package.json')).resolve(
      '@getvitops/emdash/package.json',
    );
    const exp = (
      JSON.parse(readFileSync(manifest, 'utf8')) as {
        exports: Record<string, { import: string }>;
      }
    ).exports['.']!.import;
    return (await import(pathToFileURL(join(dirname(manifest), exp)).href)) as {
      renderBlocksDoc?: () => string;
    };
  } catch {
    return null;
  }
}

export async function cmdLint(a: Args) {
  const values = a.values;
  const positionals = a.positionals;
  const format = values.format as StylesheetFormat;
  if (!LINT_FORMATS.has(format))
    fail(`unknown format "${format}" (expected: bricks | css | tailwind)`);
  const ds = loadDesignSystem(resolve(a.str('input')), values.theme as string | undefined);
  const srcDir = resolve(values.src as string);
  if (!positionals.length && !existsSync(srcDir)) fail(`source directory not found: ${srcDir}`);
  // `site.lint` in a full config: what is always exempt. Read from the raw document, which the
  // schema has already validated (a design-system.json has no such key).
  const exempt: LintExemptions =
    (
      readJsonOrFail(resolve(a.str('input')), 'config') as {
        site?: { lint?: LintExemptions };
      }
    ).site?.lint ?? {};

  // Ask the generator what it actually emits rather than re-deriving the rules
  // here — a linter that models the vocabulary separately just drifts into
  // reporting classes that do exist.
  const palette = expandPalette(ds.colors.palette);
  const roleClasses = roleColorUtilities(
    Object.entries(ds.colors.roles).map(([role, spec]) =>
      functionalRole(role, roleHue(spec), palette[roleHue(spec)]!, roleKind(spec)),
    ),
    ds.colors.utilities ?? ['bg', 'text', 'icon', 'border'],
  ).map((u) => u.cls);

  // Explicit paths win over the scan. A pre-commit hook is handed whatever was
  // staged, which includes deletions and files of every kind, so unreadable and
  // uninteresting paths are skipped rather than fatal — a hook that fails because
  // someone staged a PNG is a hook that gets removed.
  const LINTABLE = new Set(['.astro', '.html', '.js', '.jsx', '.ts', '.tsx', '.vue', '.svelte']);
  const named = positionals
    .filter((p) => LINTABLE.has(extname(p)) || extname(p) === '.css')
    .flatMap((p) => {
      try {
        return [{ path: p, text: readFileSync(resolve(p), 'utf8') }];
      } catch {
        return [];
      }
    });
  // `.css` is not in the default extension set — the class linter reads markup,
  // not stylesheets — so the reuse rules get their own pass. Component files are
  // scanned twice on purpose: once for their class attributes, once for any
  // `<style>` block, which is where hand-rolled layout tends to accumulate.
  const skipped = (f: { path: string }) => ignoredFile(f.path, exempt.ignore);
  const files = (
    positionals.length ? named.filter((f) => extname(f.path) !== '.css') : scanFiles(srcDir)
  ).filter((f) => !skipped(f));
  const cssFiles = (
    positionals.length ? named : [...files, ...scanFiles(srcDir, { exts: ['.css'] })]
  ).filter((f) => !skipped(f));
  // Nothing staged that this command has an opinion about — say so and succeed,
  // rather than reporting a clean run over zero files as if it had checked them.
  if (positionals.length && !cssFiles.length) {
    console.log('✓ no lintable files among the paths given');
    return;
  }
  // The pre-1.0 colour grammar, built from this config's own role names. Read
  // from CSS and <style> blocks — the half of a codebase that references the
  // design system by token rather than by class, and the half nothing checked.
  const renames = movedTokens(ds.colors.roles);
  // `vitops-lint-ignore` comments and `lint.allowClasses` are applied to every producer, so
  // `--fix` also leaves an exempted token or layout line alone.
  const texts = new Map(cssFiles.map((f) => [f.path, f.text]));
  const exempted = <T extends LintFinding>(list: T[]): T[] =>
    applyExemptions(list, (path) => texts.get(path), exempt).kept as T[];
  const tokenFindings = exempted(lintTokens(cssFiles, renames));
  // Unknown variables and literal colours need the names the design system emits, which only a
  // generate knows. A config that cannot generate is reported by `validate`; skip the rule here.
  let known: string[] | undefined;
  try {
    known = (await designVocabulary(a)).variables;
  } catch {
    known = undefined;
  }
  const hatches = { styleAttrs: 0, styleBlocks: 0, cssFiles: 0 };
  const variableFindings = known ? exempted(lintVariables(cssFiles, known, hatches)) : [];
  const layoutFindings = exempted([...lintMainLayout(files), ...lintFooterLayout(files)]);
  const findings = [
    ...exempted(lintSource(files, vocabulary(ds, roleClasses), format)),
    ...exempted(lintCss(cssFiles, format)),
    // Markup shape, which is the only one of the three that can see a repeated
    // card set laid out with no bad class and no hand-written CSS — every class
    // real, the pattern simply unused. Reads `files`, not `cssFiles`: a stylesheet
    // has no markup, and passing the doubled list would report each component
    // twice.
    ...exempted(lintMarkup(files)),
    ...layoutFindings,
    ...tokenFindings,
    ...variableFindings,
  ];
  const hatchLine =
    `escape hatches: ${hatches.styleAttrs} style attribute${hatches.styleAttrs === 1 ? '' : 's'}, ` +
    `${hatches.styleBlocks} <style> block${hatches.styleBlocks === 1 ? '' : 's'}, ` +
    `${hatches.cssFiles} site CSS file${hatches.cssFiles === 1 ? '' : 's'}`;

  if (values.fix === true) {
    // Only the token renames are rewritten. Everything else this command
    // reports is a judgement call — `bg-navy-d`'s "suggestion" is the linter's
    // best guess at what you meant, and silently writing a guess into source is
    // worse than printing it.
    const byFile = new Map<string, Set<string>>();
    for (const f of tokenFindings)
      (byFile.get(f.file) ?? byFile.set(f.file, new Set()).get(f.file)!).add(f.fix.from);
    for (const [file, names] of byFile) {
      const subset = Object.fromEntries([...names].map((n) => [n, renames[n] as string]));
      writeFileSync(file, applyRenames(readFileSync(file, 'utf8'), subset));
    }
    // `<main class="centered">` is the other mechanical fix: removing one class token.
    const layoutFiles = new Set(layoutFindings.map((f) => f.file));
    for (const file of layoutFiles) writeFileSync(file, fixMainLayout(readFileSync(file, 'utf8')));
    const remaining = findings.length - tokenFindings.length - layoutFindings.length;
    console.log(
      `✓ rewrote ${tokenFindings.length} token reference${tokenFindings.length === 1 ? '' : 's'} ` +
        `in ${byFile.size} file${byFile.size === 1 ? '' : 's'}` +
        (layoutFiles.size
          ? `; removed .centered from <main>/<SiteFooter> in ${layoutFiles.size} file${layoutFiles.size === 1 ? '' : 's'} (wrap hand-written page content in <div class="centered">)`
          : '') +
        (remaining
          ? `\n! ${remaining} other finding${remaining === 1 ? '' : 's'} need a decision — ` +
            `re-run without --fix to see ${remaining === 1 ? 'it' : 'them'}`
          : ''),
    );
    if (remaining) process.exitCode = 1;
    return;
  }

  // Name what was actually checked. With explicit paths `--src` was never read,
  // and reporting it would claim a scan that did not happen.
  const scope = positionals.length ? 'the files given' : (values.src as string);
  const scanned = positionals.length ? cssFiles.length : files.length;

  if (a.flag('json')) {
    // `{ ok, issues }`, the shape every agent-facing read shares. `ok` follows the same rule as
    // the exit code: errors fail, suggestions fail only under --strict.
    const strictFail = values.strict === true;
    const ok = !findings.some((f) => f.severity === 'error' || strictFail);
    console.log(
      JSON.stringify(
        {
          ok,
          scanned,
          escapeHatches: hatches,
          issues: findings.map((f) => ({
            code: f.severity === 'error' ? 'LINT_ERROR' : 'LINT_SUGGESTION',
            severity: f.severity,
            rule: f.cls,
            message: f.reason,
            file: f.file,
            line: f.line,
            ...(f.suggestion ? { fix: f.suggestion } : {}),
          })),
        },
        null,
        2,
      ),
    );
    if (!ok) process.exitCode = 1;
    return;
  }

  if (!findings.length) {
    console.log(
      `✓ no unresolvable framework classes or missed primitives in ${scope} ` +
        `(${scanned} file${scanned === 1 ? '' : 's'} checked)\n  ${hatchLine}`,
    );
    return;
  }

  const errors = findings.filter((f) => f.severity === 'error');
  const suggestions = findings.filter((f) => f.severity === 'suggestion');
  // Errors first: a class that resolves to nothing is a defect, a reuse
  // suggestion is a judgement call, and mixing them buries the former.
  for (const f of [...errors, ...suggestions]) {
    console.error(`${f.file}:${f.line}  ${f.severity === 'error' ? f.cls : `(${f.cls})`}`);
    console.error(`    ${f.reason}`);
    if (f.suggestion) console.error(`    try: ${f.suggestion}`);
  }

  const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  const parts: string[] = [];
  const layoutErrors = errors.filter((f) => LAYOUT_RULES.has(f.cls));
  const classErrors = errors.length - layoutErrors.length;
  if (classErrors) parts.push(count(classErrors, 'unresolvable class', 'unresolvable classes'));
  if (layoutErrors.length) parts.push(count(layoutErrors.length, 'layout error', 'layout errors'));
  if (suggestions.length) parts.push(count(suggestions.length, 'suggestion', 'suggestions'));
  const failing = errors.length > 0 || (values.strict === true && suggestions.length > 0);
  console.error(
    `\n${failing ? '✖' : '!'} ${parts.join(', ')} in ` +
      `${scanned} file${scanned === 1 ? '' : 's'}` +
      (suggestions.length && !values.strict ? ' (suggestions do not fail; use --strict)' : '') +
      `\n  ${hatchLine}`,
  );
  if (failing) process.exit(1);
}

/**
 * Find the config when `design-system.json` isn't there.
 *
 * Keyed to SHAPE, not just to the filename — `resolveInput` already tells a
 * design system from the config that embeds one, and consumers name that file
 * whatever they like (`company.json`, `vitops.json`). The candidate list is
 * ordered, and a tie is resolved by taking the first. This is the normal path for
 * a scaffolded site (whose config is `vitops.json`), so it is silent; the path it
 * picks is written into the managed block, and `-i` overrides it.
 */
function discoverConfig(cwd: string): string | undefined {
  const candidates = ['design-system.json', 'vitops.json', 'company.json', 'organization.json'];
  for (const name of candidates) {
    const p = resolve(cwd, name);
    if (!existsSync(p)) continue;
    try {
      const raw = JSON.parse(readFileSync(p, 'utf8'));
      // Either kind counts: a bare design system, or a config that embeds one.
      if (isConfig(raw) || (raw && typeof raw === 'object' && 'colors' in raw)) return name;
    } catch {
      // Unparseable: not a candidate, and the real error surfaces if -i names it.
    }
  }
  return undefined;
}

export function cmdAgents(a: Args) {
  const values = a.values;
  // This command WRITES documentation, so getting the input path wrong is not a
  // missing feature, it is a false statement committed to the repo: it used to
  // warn and then write "tokens live in design-system.json" into a project whose
  // tokens are in company.json, with the emitted commands broken to match. So
  // when no -i is given, look for the config rather than assuming it — and fail
  // if there is nothing to name.
  let inputRel = a.opt('input') ?? 'design-system.json';
  if (a.opt('input') === undefined && !existsSync(resolve(inputRel))) {
    const found = discoverConfig(process.cwd());
    if (found) {
      inputRel = found;
    } else {
      fail(
        withRenameHint(`config not found: ${resolve(inputRel)}`) +
          `\n  This command writes the path into ${a.str('out')}, so it will not guess one. ` +
          `Pass -i <path> if your tokens live elsewhere (a site config works), or run \`vitops init\`.`,
      );
    }
  }
  // Validate the config (fail on an invalid one). Docs themselves are rendered
  // live by `vitops docs`, so nothing is generated into the repo from it here.
  let ds: DesignSystem | null = null;
  if (existsSync(resolve(inputRel)))
    ds = loadDesignSystem(resolve(inputRel), values.theme as string | undefined);
  else console.warn(`  ⚠ ${inputRel} not found — run \`vitops init\` to scaffold one`);

  // Explicit --docs-dir = legacy layout: write the docs bundle as files, no skill.
  const legacyDocsDir = values['docs-dir'] as string | undefined;
  let summary: string;
  let legacyBlock: string | undefined;

  if (legacyDocsDir) {
    if (!ds) fail(`--docs-dir needs a config to render docs from (${inputRel} not found)`);
    let docs: Record<string, string> = {};
    try {
      docs = generateDocs(ds, generatorAssetsDir());
    } catch (err) {
      fail(`could not generate docs: ${msg(err)}`);
    }
    for (const [rel, content] of Object.entries(docs)) {
      const p = resolve(legacyDocsDir, rel);
      mkdirSync(dirname(p), { recursive: true });
      writeFileSync(p, content);
    }
    summary = `wrote ${Object.keys(docs).length} docs to ${legacyDocsDir}/`;
    legacyBlock = [
      AGENTS_START,
      `Built with the Vitops design system (\`@getvitops/*\`); tokens and site facts live in \`${inputRel}\`.`,
      `Prefer its classes and patterns over hand-written CSS. Reference docs are in \`${legacyDocsDir}/\``,
      `(\`css/classes.md\`, \`authoring.md\`, \`formats.md\`, \`bricks/elements.md\`); regenerate with \`vitops agents --docs-dir ${legacyDocsDir}\`.`,
      AGENTS_END,
    ].join('\n');
  } else {
    // Link every skill the installed @getvitops/* packages ship (by package, so a non-EmDash site
    // never gets the EmDash ones) and prune links whose target is gone. Nothing is generated into
    // the repo.
    const { linked, pruned, warnings } = linkPackagedSkills(process.cwd());
    for (const warn of warnings) console.warn(`  ⚠ ${warn}`);
    for (const p of pruned) console.log(`  · removed stale link ${p}`);
    if (linked.length)
      summary = `linked ${linked.length} skill${linked.length === 1 ? '' : 's'} into {.agents,.claude}/skills`;
    else {
      console.warn(
        '  ⚠ no @getvitops/* package with skills found in node_modules — install @getvitops/cli as a devDependency, then re-run `vitops agents`',
      );
      summary = 'no skill linked';
    }
  }

  const stack = (a.opt('stack') as Stack | undefined) ?? detectStack(process.cwd());
  const block = legacyBlock ?? renderAgentsBlock({ config: inputRel, stack });

  const outPath = resolve(values.out as string);
  const existing = existsSync(outPath) ? readFileSync(outPath, 'utf8') : undefined;
  const { text, action } = upsertAgentsBlock(existing, block);
  if (existing === undefined) mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, text);
  const verb = { created: 'created', updated: 'updated block in', added: 'added block to top of' }[
    action
  ];
  console.log(`✓ ${verb} ${a.str('out')} + ${summary}`);
}
