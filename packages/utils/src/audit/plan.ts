/**
 * `vitops audit` — the pure half. Decides which pages to audit, whether a response
 * status means "skip" or "broken", whether a result breaches a budget, and how it
 * reads. Touches no network, no browser, no filesystem and no clock (the caller
 * passes `generatedAt`) — the same split `indexing/plan.ts` and `ads/plan.ts` make,
 * for the same reason: `plan.test.ts` can assert every consequential case, and the
 * executor (`run.ts`) decides nothing.
 */
import type {
  LegalReviewState,
  AuditBudgets,
  AuditReport,
  AuditTarget,
  AxeImpact,
  AxeViolation,
  BudgetFailure,
  FormFactor,
  PageContrast,
  PageMetrics,
  PageResult,
} from './types.ts';

export const DEFAULT_BUDGETS: AuditBudgets = {
  lcpMs: 2500,
  cls: 0.1,
  tbtMs: 200,
  blockingImpacts: ['serious', 'critical'],
};

/**
 * `wcag2a`/`wcag2aa` are what AODA (WCAG 2.0 AA) asks for; `wcag21a`/`wcag21aa` add the
 * 2.1 criteria we target. `wcag21aa` alone covers only the *new AA* criteria, not the
 * new level-A ones, so both 2.1 tags are listed.
 */
export const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

/**
 * The axe tags a declared target asks for. Tags are cumulative by version (2.1 and 2.2 are
 * supersets) and by level (AA includes A), so the set grows with both. `none` still lists the
 * version's A+AA tags: the report then describes what the site falls short of, it just never
 * fails the run (see `budgetsForTarget`).
 *
 * axe's tag vocabulary is its own and moves with releases (`wcag22aa` arrived in 4.5); a tag an
 * older axe does not know simply matches nothing, so a stale install under-reports rather than
 * erroring. The report prints the tags used so that is visible.
 */
export function axeTagsFor(target: Pick<AuditTarget, 'standard' | 'level'>): string[] {
  const upTo = target.standard === 'wcag20' ? 0 : target.standard === 'wcag21' ? 1 : 2;
  const level = target.level === 'none' ? 'AA' : target.level;
  const withAA = level === 'AA' || level === 'AAA';
  const tags = ['wcag2a'];
  if (withAA) tags.push('wcag2aa');
  if (upTo >= 1) tags.push('wcag21a');
  if (upTo >= 1 && withAA) tags.push('wcag21aa');
  if (upTo >= 2 && withAA) tags.push('wcag22aa');
  if (level === 'AAA') tags.push('wcag2aaa');
  return tags;
}

/**
 * Budgets as a declared target adjusts them. `none` removes the axe gate — violations are still
 * collected and printed, they just stop failing pages — while performance budgets are unchanged.
 * A level of A/AA/AAA keeps whatever impacts were configured.
 */
export function budgetsForTarget(
  budgets: AuditBudgets,
  target: Pick<AuditTarget, 'level'> | undefined,
): AuditBudgets {
  return target?.level === 'none' ? { ...budgets, blockingImpacts: [] } : budgets;
}

/** Pages tried on every run. `/` is required; the rest are skipped when they 404. */
export const DEFAULT_PAGES = ['/', '/privacy', '/terms', '/cookies', '/contact'];

export const DISCLAIMER =
  'A pass means no automated violations were found by axe-core and the performance budgets held. ' +
  'It is NOT an AODA / WCAG conformance certification: automated tools detect only a minority of ' +
  'WCAG failures. The manual checks below are still required.';

export const MANUAL_CHECKS = [
  'Keyboard order: tab through every page; order matches the visual and reading order, nothing is skipped or trapped.',
  'Focus visibility: a clear focus indicator on every interactive element, including in forced-colors / high-contrast mode.',
  'Screen reader pass: headings, landmarks, forms, dropdowns and the drawer menu read sensibly (NVDA or JAWS on Windows, VoiceOver on macOS/iOS).',
  'Reduced motion: with prefers-reduced-motion on, no essential information depends on animation and nothing auto-plays.',
  '200% zoom (and 400% reflow): no loss of content or function, no horizontal scrolling for text.',
  'Colour and contrast of imagery, gradients and text over images (axe cannot evaluate these).',
  'Meaningful alternative text, captions and transcripts for media.',
];

// ── Pages ───────────────────────────────────────────────────────────────────

/**
 * A menu-ish thing: EmDash seed (`items`), `getMenu()` (`items`, items with `children`),
 * or either shape nested. Only `name`, `url` and children are read.
 */
export interface MenuLike {
  name?: string;
  items?: MenuItemLike[];
}
export interface MenuItemLike {
  url?: string | null;
  children?: MenuItemLike[];
  items?: MenuItemLike[];
}

/**
 * Normalise to a site-relative path, or `undefined` for anything that is not an
 * auditable page of this site: external URLs, hash-only links, `mailto:`/`tel:`,
 * protocol-relative URLs, file downloads (anything with an extension) and the CMS
 * admin. Query and hash are dropped; a trailing slash is too (except the root).
 */
export function normalizePath(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  const u = url.trim();
  if (!u.startsWith('/') || u.startsWith('//')) return undefined;
  const bare = u.split(/[?#]/)[0] ?? '';
  const path = bare.length > 1 ? bare.replace(/\/+$/, '') : bare;
  if (!path) return undefined;
  if (/\.[a-z0-9]{1,6}$/i.test(path)) return undefined;
  if (path === '/_emdash' || path.startsWith('/_emdash/')) return undefined;
  return path;
}

function walk(items: MenuItemLike[] | undefined, out: string[]): void {
  for (const item of items ?? []) {
    const p = normalizePath(item.url);
    if (p) out.push(p);
    walk(item.children, out);
    walk(item.items, out);
  }
}

/** Is this one of the menus whose links are pages worth auditing? */
export function isAuditMenu(name: string | undefined): boolean {
  return !!name && (name.startsWith('primary') || name.startsWith('footer'));
}

/** Paths from the `primary*` / `footer*` menus (`footer-legal`, `primary-mobile`, …). */
export function pathsFromMenus(menus: MenuLike[]): string[] {
  const out: string[] = [];
  for (const m of menus) if (isAuditMenu(m.name)) walk(m.items, out);
  return out;
}

/** Same, from an EmDash seed file's parsed JSON (`{ menus: [...] }`). */
export function pathsFromSeed(seed: unknown): string[] {
  const menus = (seed as { menus?: unknown } | null)?.menus;
  return Array.isArray(menus) ? pathsFromMenus(menus as MenuLike[]) : [];
}

/** `<loc>` values in a sitemap or sitemap index, in document order. */
export function sitemapLocs(xml: string): string[] {
  return [...xml.matchAll(/<loc>\s*([^<\s][^<]*?)\s*<\/loc>/gi)].map((m) =>
    (m[1] as string).replace(/&amp;/g, '&'),
  );
}

/** A `<sitemapindex>` lists other sitemaps, not pages. */
export const isSitemapIndex = (xml: string) => /<sitemapindex[\s>]/i.test(xml);

/**
 * The page paths in a sitemap's `<loc>`s. The origin is dropped: a built sitemap names the
 * production host, and the audit reads the same paths from whatever server it was pointed at.
 */
export function pathsFromSitemapLocs(locs: string[]): string[] {
  const out: string[] = [];
  for (const loc of locs) {
    try {
      const { pathname } = new URL(loc);
      const path = normalizePath(pathname);
      if (path && !/\.(xml|txt)$/i.test(pathname)) out.push(path);
    } catch {
      /* not a URL */
    }
  }
  return out;
}

export interface PagePlanInput {
  /** Paths from the built sitemap. */
  sitemapPaths?: string[];
  /** Paths found in menus. */
  menuPaths?: string[];
  /** Paths from `--pages`. */
  extra?: string[];
  /**
   * Default true, but only used when the sitemap and the menus found nothing: guessing
   * `/privacy`, `/contact`… is the fallback, not an addition to a list the site already gave.
   * `--no-defaults` for a site that wants an exact list.
   */
  includeDefaults?: boolean;
}

/** The pages to try, `/` always first, unique, in a stable order. */
export function planPages(input: PagePlanInput = {}): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  const add = (p: string | undefined) => {
    if (p && !seen.has(p)) {
      seen.add(p);
      out.push(p);
    }
  };
  add('/');
  const discovered = (input.sitemapPaths?.length ?? 0) + (input.menuPaths?.length ?? 0) > 0;
  if (input.includeDefaults !== false && !discovered) for (const p of DEFAULT_PAGES) add(p);
  for (const p of input.sitemapPaths ?? []) add(p);
  for (const p of input.menuPaths ?? []) add(p);
  for (const p of input.extra ?? []) add(normalizePath(p));
  return out;
}

/**
 * What an HTTP status means for a candidate page. 404/410 → skipped (a single-page
 * site has no `/contact`, and that is fine) — except `/`, which must exist. Any other
 * non-2xx is an error: a 500 on `/privacy` is a defect, not an absent page.
 */
export function classifyStatus(
  path: string,
  httpStatus: number | undefined,
): { status: 'audited' | 'skipped' | 'error'; reason?: string } {
  if (httpStatus === undefined) return { status: 'error', reason: 'no response' };
  if (httpStatus >= 200 && httpStatus < 300) return { status: 'audited' };
  if (httpStatus === 404 || httpStatus === 410) {
    return path === '/'
      ? { status: 'error', reason: `/ returned ${httpStatus} — the home page must exist` }
      : { status: 'skipped', reason: `${httpStatus} — page does not exist on this site` };
  }
  return { status: 'error', reason: `HTTP ${httpStatus}` };
}

// ── Budgets ─────────────────────────────────────────────────────────────────

const IMPACT_RANK: Record<AxeImpact, number> = { minor: 0, moderate: 1, serious: 2, critical: 3 };

/** axe can report a null impact; treat it as `moderate`, never silently drop it. */
export function normalizeImpact(impact: string | null | undefined): AxeImpact {
  return impact && impact in IMPACT_RANK ? (impact as AxeImpact) : 'moderate';
}

/** `serious,critical` → impacts, rejecting typos so a budget cannot silently be empty. */
export function parseImpacts(list: string): AxeImpact[] {
  const parts = list
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  for (const p of parts)
    if (!(p in IMPACT_RANK))
      throw new Error(
        `unknown axe impact "${p}" (expected: minor | moderate | serious | critical)`,
      );
  if (parts.length === 0) throw new Error('at least one axe impact is required');
  return parts as AxeImpact[];
}

/** Everything that makes one audited page fail. Empty = the page passes. */
export function evaluatePage(
  metrics: PageMetrics | undefined,
  violations: AxeViolation[] | undefined,
  budgets: AuditBudgets,
): BudgetFailure[] {
  const failures: BudgetFailure[] = [];

  const check = (
    kind: 'lcp' | 'cls' | 'tbt',
    value: number | undefined,
    limit: number,
    label: string,
    unit: string,
  ) => {
    if (value === undefined || Number.isNaN(value)) {
      // A metric Lighthouse could not compute must not pass by default.
      failures.push({ kind: 'metric-missing', message: `${label} could not be measured` });
    } else if (value > limit) {
      failures.push({
        kind,
        message: `${label} ${fmt(value, unit)} exceeds the budget of ${fmt(limit, unit)}`,
      });
    }
  };
  check('lcp', metrics?.lcpMs, budgets.lcpMs, 'LCP', 'ms');
  check('cls', metrics?.cls, budgets.cls, 'CLS', '');
  check('tbt', metrics?.tbtMs, budgets.tbtMs, 'TBT', 'ms');

  for (const v of violations ?? []) {
    if (budgets.blockingImpacts.includes(v.impact)) {
      failures.push({
        kind: 'axe',
        message: `axe ${v.impact}: ${v.id} — ${v.help} (${v.nodeCount} node${v.nodeCount === 1 ? '' : 's'})`,
      });
    }
  }
  return failures;
}

function fmt(n: number, unit: string): string {
  const v = unit === 'ms' ? Math.round(n) : Number(n.toFixed(3));
  return unit ? `${v} ${unit}` : String(v);
}

/** Build a `PageResult` for a page that was not audited (skipped or error). */
export function unauditedPage(
  path: string,
  url: string,
  httpStatus: number | undefined,
  verdict: { status: 'skipped' | 'error'; reason?: string },
): PageResult {
  return {
    path,
    url,
    status: verdict.status,
    ...(httpStatus !== undefined ? { httpStatus } : {}),
    ...(verdict.reason ? { reason: verdict.reason } : {}),
    failures:
      verdict.status === 'error'
        ? [
            {
              kind: path === '/' ? 'required-page-missing' : 'page-error',
              message: verdict.reason ?? 'page error',
            },
          ]
        : [],
  };
}

const isContrastRule = (id: string): boolean => id.startsWith('color-contrast');

/**
 * Judge a page that declares the contrast toggle (WCAG technique G174). Pure.
 *
 * A contrast violation in the standard pass is not a failure *if* the page offers the toggle and
 * the high-contrast pass is clean of contrast violations: the conforming version exists and is
 * reachable. Everything else about the standard pass still gates. Without the toggle on the page
 * the alternative is not offered, so that is itself a failure (and the contrast violations stand);
 * and a contrast violation that survives the layer means the layer is not conforming, so the
 * standard pass's violations stand there too.
 */
export function resolveContrastToggle(
  violations: AxeViolation[],
  moreViolations: AxeViolation[],
  togglePresent: boolean,
): { gated: AxeViolation[]; contrast: PageContrast; failures: BudgetFailure[] } {
  const failures: BudgetFailure[] = [];
  const standardContrast = violations.filter((v) => isContrastRule(v.id));
  const remaining = moreViolations.filter((v) => isContrastRule(v.id));
  if (!togglePresent)
    failures.push({
      kind: 'toggle-missing',
      message:
        'site.accessibility.contrastToggle is set, but no `.contrast-toggle` control is on this page',
    });
  for (const v of remaining)
    failures.push({
      kind: 'axe',
      message: `axe ${v.impact}: ${v.id} still fails with the high-contrast layer on — it is not a conforming alternative (${v.nodeCount} node${v.nodeCount === 1 ? '' : 's'})`,
    });
  const cleared = togglePresent && remaining.length === 0;
  return {
    gated: cleared ? violations.filter((v) => !isContrastRule(v.id)) : violations,
    contrast: {
      toggle: togglePresent,
      viaToggle: cleared ? standardContrast.map((v) => v.id) : [],
    },
    failures,
  };
}

/**
 * The review state a generated legal page declares (`data-legal-review="pending|changed|reviewed"`),
 * read from its served HTML. Pure, so `vitops domain setup --check` (which fetches the live page)
 * and the browser audit agree on what counts. `undefined` for a page that is not a generated one,
 * including an editor-written page at the same slug.
 */
export function legalReviewFromHtml(html: string): LegalReviewState | undefined {
  const m = /\sdata-legal-review="(pending|changed|reviewed)"/.exec(html);
  return m?.[1] as LegalReviewState | undefined;
}

/** Whether a served `robots.txt` blocks the whole site (`Disallow: /` under `User-agent: *`). */
export function robotsTxtBlocks(txt: string): boolean {
  let star = false;
  for (const raw of txt.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, '').trim();
    const m = /^(user-agent|disallow)\s*:\s*(.*)$/i.exec(line);
    if (!m) continue;
    if (m[1]!.toLowerCase() === 'user-agent') star = m[2]!.trim() === '*';
    else if (star && m[2]!.trim() === '/') return true;
  }
  return false;
}

/** Whether a served page's `<meta name="robots">` says noindex. */
export function robotsMetaNoindex(html: string): boolean {
  for (const tag of html.match(/<meta\b[^>]*>/gi) ?? [])
    if (
      /\bname\s*=\s*["']?robots["']?/i.test(tag) &&
      /\bcontent\s*=\s*["'][^"']*\bnoindex\b/i.test(tag)
    )
      return true;
  return false;
}

/**
 * Where the three statements about indexing disagree: what the config expects, what `robots.txt`
 * serves and what the page's meta tag says. Two sources that differ is how a stage site ends up
 * crawlable (or production blocked) with nothing failing. Empty when they agree.
 */
export function robotsDisagreements(seen: {
  /** The config's own answer: is this environment meant to be noindex? */
  expectBlocked: boolean;
  /** `robots.txt` body, or `null` when it could not be fetched. */
  txt: string | null;
  /** The home page's HTML, or `null` when it could not be fetched. */
  html: string | null;
}): string[] {
  const out: string[] = [];
  const txtBlocks = seen.txt == null ? undefined : robotsTxtBlocks(seen.txt);
  const metaBlocks = seen.html == null ? undefined : robotsMetaNoindex(seen.html);
  const want = seen.expectBlocked ? 'noindex' : 'indexable';
  if (txtBlocks !== undefined && txtBlocks !== seen.expectBlocked)
    out.push(
      `robots.txt ${txtBlocks ? 'blocks' : 'allows'} crawling but the config says this environment is ${want}`,
    );
  if (metaBlocks !== undefined && metaBlocks !== seen.expectBlocked)
    out.push(
      `the page's robots meta ${metaBlocks ? 'says noindex' : 'allows indexing'} but the config says this environment is ${want}`,
    );
  if (txtBlocks !== undefined && metaBlocks !== undefined && txtBlocks !== metaBlocks)
    out.push(
      `robots.txt ${txtBlocks ? 'blocks' : 'allows'} crawling while the page's robots meta ${metaBlocks ? 'says noindex' : 'allows indexing'}`,
    );
  return out;
}

/**
 * Every `id` a page renders more than once, outside `<template>`, `<script>`, `<style>` and
 * comments. A repeated id is invisible until something resolves it: a `<label for>` and an
 * `aria-describedby` point at the first match, and a URL fragment reveals only the first (two forms
 * once shared `#form-sent`, so the second form's notice never showed). axe no longer reports it.
 * Used by `vitops audit` on each served page and by `vitops emdash check-prerender`.
 */
export function duplicateIds(html: string): string[] {
  const live = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(script|template|style)[\s\S]*?<\/\1>/gi, '');
  const seen = new Set<string>();
  const dup = new Set<string>();
  for (const m of live.matchAll(/<[a-z][^>]*?\sid\s*=\s*(?:"([^"]*)"|'([^']*)')/gi)) {
    const id = m[1] ?? m[2] ?? '';
    if (!id) continue;
    (seen.has(id) ? dup : seen).add(id);
  }
  return [...dup].sort();
}

/**
 * One page's metrics from several Lighthouse runs: the median of each, taken separately.
 *
 * Lighthouse's simulated throttling is not deterministic. A page whose LCP candidate depends on
 * which of two near-identical images paints first came out at 2.2 s on one run and 3.8 s on the
 * next, so a single sample passed or failed the budget by chance. The median of an odd number of
 * runs is a real run's value per metric and ignores one outlier in three. A metric missing from a
 * run is left out of that metric's median; missing from every run, it stays `undefined`, which
 * fails the page as before.
 */
export function medianMetrics(runs: PageMetrics[]): PageMetrics {
  const median = (values: Array<number | undefined>): number | undefined => {
    const known = values.filter((v): v is number => typeof v === 'number').sort((a, b) => a - b);
    if (!known.length) return undefined;
    const mid = Math.floor(known.length / 2);
    return known.length % 2 ? known[mid] : (known[mid - 1]! + known[mid]!) / 2;
  };
  const pick = <T>(get: (m: PageMetrics) => T) => runs.map(get);
  return {
    lcpMs: median(pick((m) => m.lcpMs)),
    cls: median(pick((m) => m.cls)),
    tbtMs: median(pick((m) => m.tbtMs)),
    scores: {
      performance: median(pick((m) => m.scores.performance)),
      seo: median(pick((m) => m.scores.seo)),
      bestPractices: median(pick((m) => m.scores.bestPractices)),
    },
  };
}

export function auditedPage(
  path: string,
  url: string,
  httpStatus: number,
  metrics: PageMetrics,
  violations: AxeViolation[],
  budgets: AuditBudgets,
  /** The second axe pass, when the site declares the contrast toggle. */
  more?: { violations: AxeViolation[]; toggle: boolean },
  /** The page's `data-legal-review` value, when it is a generated legal page. */
  legalReview?: string | null,
  /** Ids the served page renders more than once ({@link duplicateIds}). Reported, not a failure. */
  repeatedIds: string[] = [],
): PageResult {
  const resolved = more
    ? resolveContrastToggle(violations, more.violations, more.toggle)
    : undefined;
  return {
    path,
    url,
    status: 'audited',
    httpStatus,
    metrics,
    violations,
    ...(resolved ? { contrast: resolved.contrast } : {}),
    ...(legalReview === 'pending' || legalReview === 'changed' || legalReview === 'reviewed'
      ? { legalReview }
      : {}),
    ...(repeatedIds.length ? { duplicateIds: repeatedIds } : {}),
    failures: [
      ...evaluatePage(metrics, resolved?.gated ?? violations, budgets),
      ...(resolved?.failures ?? []),
    ],
  };
}

export function buildReport(input: {
  generatedAt: string;
  baseUrl: string;
  formFactor: FormFactor;
  budgets: AuditBudgets;
  pages: PageResult[];
  target?: AuditTarget | undefined;
}): AuditReport {
  return {
    generatedAt: input.generatedAt,
    baseUrl: input.baseUrl,
    formFactor: input.formFactor,
    budgets: input.budgets,
    axeTags: input.target ? axeTagsFor(input.target) : AXE_TAGS,
    target: input.target,
    pages: input.pages,
    passed: input.pages.every((p) => p.failures.length === 0),
    disclaimer: DISCLAIMER,
    manualChecks: MANUAL_CHECKS,
  };
}

// ── Rendering ───────────────────────────────────────────────────────────────

/** `/` → `home`, `/a/b` → `a-b`: a safe per-page filename. */
export function pageSlug(path: string): string {
  const s = path.replace(/^\/+|\/+$/g, '').replace(/[^a-zA-Z0-9]+/g, '-');
  return s || 'home';
}

const dash = (v: number | undefined, f: (n: number) => string) => (v === undefined ? '—' : f(v));

export function renderPageMarkdown(page: PageResult, budgets: AuditBudgets): string {
  const lines: string[] = [];
  const verdict =
    page.status === 'skipped' ? 'SKIPPED' : page.failures.length === 0 ? 'PASS' : 'FAIL';
  lines.push(`### \`${page.path}\` — ${verdict}`);
  lines.push('');
  if (page.status !== 'audited') {
    lines.push(page.reason ?? page.status);
    for (const f of page.failures) lines.push(`- ✖ ${f.message}`);
    return lines.join('\n');
  }
  const m = page.metrics;
  lines.push('| Metric | Value | Budget |', '| --- | --- | --- |');
  lines.push(
    `| LCP | ${dash(m?.lcpMs, (n) => `${Math.round(n)} ms`)} | ${budgets.lcpMs} ms |`,
    `| CLS | ${dash(m?.cls, (n) => n.toFixed(3))} | ${budgets.cls} |`,
    `| TBT | ${dash(m?.tbtMs, (n) => `${Math.round(n)} ms`)} | ${budgets.tbtMs} ms |`,
    `| Performance | ${dash(m?.scores.performance, String)} | — |`,
    `| SEO | ${dash(m?.scores.seo, String)} | — |`,
    `| Best practices | ${dash(m?.scores.bestPractices, String)} | — |`,
  );
  lines.push('');
  const v = page.violations ?? [];
  if (v.length === 0) lines.push('axe: no violations.');
  else {
    lines.push(`axe: ${v.length} violated rule${v.length === 1 ? '' : 's'}.`, '');
    for (const x of [...v].sort((a, b) => IMPACT_RANK[b.impact] - IMPACT_RANK[a.impact])) {
      const blocking = budgets.blockingImpacts.includes(x.impact) ? ' (blocking)' : '';
      lines.push(
        `- **${x.impact}**${blocking} \`${x.id}\` — ${x.help} · ${x.nodeCount} node${x.nodeCount === 1 ? '' : 's'} · [rule](${x.helpUrl})`,
      );
      for (const t of x.targets) lines.push(`  - \`${t}\``);
    }
  }
  if (page.contrast) {
    const c = page.contrast;
    lines.push(
      '',
      c.toggle
        ? `Contrast toggle: present.${
            c.viaToggle.length
              ? ` Conforming only with the high-contrast layer on: ${c.viaToggle.map((id) => `\`${id}\``).join(', ')}.`
              : ''
          }`
        : 'Contrast toggle: **missing** from this page.',
    );
  }
  if (page.legalReview) {
    lines.push(
      '',
      page.legalReview === 'reviewed'
        ? 'Legal review: reviewed.'
        : `⚠ Legal review: **${page.legalReview}**. ${
            page.legalReview === 'changed'
              ? 'This document changed since it was reviewed.'
              : 'Nobody has marked this document reviewed.'
          } Visitors see a review notice on it; mark it reviewed under Legal pages in the admin before launch.`,
    );
  }
  if (page.duplicateIds?.length) {
    lines.push(
      '',
      `⚠ Repeated ids: ${page.duplicateIds.map((id) => `\`${id}\``).join(', ')}. A label, a description or a #fragment reaches only the first; give each block its own anchor or id.`,
    );
  }
  if (page.failures.length) {
    lines.push('', 'Failures:');
    for (const f of page.failures) lines.push(`- ✖ ${f.message}`);
  }
  return lines.join('\n');
}

/** One sentence naming the declared target and any recorded accepted risk. `undefined` when none. */
export function describeTarget(target: AuditTarget | undefined): string | undefined {
  if (!target) return undefined;
  const label = target.level === 'none' ? 'no minimum level' : `level ${target.level}`;
  const std = target.standard.replace('wcag', 'WCAG ').replace(/(\d)(\d)$/, '$1.$2');
  const risk = target.acceptedRisk ? ` Accepted risk: ${target.acceptedRisk}` : '';
  const gate =
    target.level === 'none'
      ? ' Accessibility violations are reported but do not fail the run.'
      : '';
  return `Declared target (\`site.accessibility\`): ${std}, ${label}.${gate}${risk}`;
}

export function renderMarkdown(report: AuditReport): string {
  const lines: string[] = [];
  lines.push('# Performance and accessibility audit', '');
  lines.push(
    `**${report.passed ? 'PASS' : 'FAIL'}** · ${report.baseUrl} · ${report.formFactor} · ${report.generatedAt}`,
    '',
  );
  lines.push(`> ${report.disclaimer}`, '');
  const target = describeTarget(report.target);
  if (target) lines.push(target, '');
  lines.push(
    `Budgets: LCP < ${report.budgets.lcpMs} ms, CLS < ${report.budgets.cls}, TBT < ${report.budgets.tbtMs} ms, ` +
      `no axe ${report.budgets.blockingImpacts.join(' or ')} violations. axe tags: ${report.axeTags.join(', ')}.`,
    '',
  );
  lines.push(
    '| Page | Result | LCP | CLS | TBT | Perf | SEO | BP |',
    '| --- | --- | --- | --- | --- | --- | --- | --- |',
  );
  for (const p of report.pages) {
    const m = p.metrics;
    const verdict = p.status === 'skipped' ? 'skipped' : p.failures.length ? 'FAIL' : 'pass';
    lines.push(
      `| \`${p.path}\` | ${verdict} | ${dash(m?.lcpMs, (n) => `${Math.round(n)} ms`)} | ${dash(m?.cls, (n) => n.toFixed(3))} | ${dash(m?.tbtMs, (n) => `${Math.round(n)} ms`)} | ${dash(m?.scores.performance, String)} | ${dash(m?.scores.seo, String)} | ${dash(m?.scores.bestPractices, String)} |`,
    );
  }
  lines.push('');
  for (const p of report.pages) lines.push(renderPageMarkdown(p, report.budgets), '');
  lines.push('## Manual checks still required', '');
  for (const c of report.manualChecks) lines.push(`- [ ] ${c}`);
  lines.push('');
  return lines.join('\n');
}

const esc = (v: unknown) => String(v).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/**
 * A self-contained page a client can open from a CI artifact. No scripts, no external requests.
 *
 * It lists every violation on the site, which is useful to the owner and equally useful to anyone
 * building a complaint — so it is an **artifact only**: the CLI writes it under `.vitops/audit/`
 * and nothing in the toolchain places it in a build's output directory.
 */
export function renderHtml(report: AuditReport): string {
  const target = describeTarget(report.target);
  const rows = report.pages
    .map((p) => {
      const verdict = p.status === 'skipped' ? 'skipped' : p.failures.length ? 'FAIL' : 'pass';
      const v = [...(p.violations ?? [])]
        .sort((a, b) => IMPACT_RANK[b.impact] - IMPACT_RANK[a.impact])
        .map(
          (x) =>
            `<li><strong>${esc(x.impact)}</strong> <code>${esc(x.id)}</code> — ${esc(x.help)} (${x.nodeCount} node${x.nodeCount === 1 ? '' : 's'})<ul>${x.targets.map((t) => `<li><code>${esc(t)}</code></li>`).join('')}</ul></li>`,
        )
        .join('');
      return `<section><h2><code>${esc(p.path)}</code> — ${verdict}</h2>${
        p.reason ? `<p>${esc(p.reason)}</p>` : ''
      }${v ? `<ul>${v}</ul>` : p.status === 'audited' ? '<p>axe: no violations.</p>' : ''}${
        p.contrast
          ? `<p>Contrast toggle: ${
              p.contrast.toggle
                ? `present${
                    p.contrast.viaToggle.length
                      ? `; conforming only with the high-contrast layer on: ${p.contrast.viaToggle.map(esc).join(', ')}`
                      : ''
                  }`
                : '<strong>missing</strong>'
            }.</p>`
          : ''
      }</section>`;
    })
    .join('');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><title>Accessibility audit</title>
<style>:root{color-scheme:light dark}body{font:1rem/1.5 system-ui,sans-serif;max-width:60rem;margin:0 auto;padding:1rem}code{overflow-wrap:anywhere}blockquote{margin-inline:0;padding-inline-start:1rem;border-inline-start:.25rem solid currentColor}</style></head>
<body><h1>Performance and accessibility audit</h1>
<p><strong>${report.passed ? 'PASS' : 'FAIL'}</strong> · ${esc(report.baseUrl)} · ${esc(report.formFactor)} · ${esc(report.generatedAt)}</p>
<blockquote>${esc(report.disclaimer)}</blockquote>
${target ? `<p>${esc(target.replace(/`/g, ''))}</p>` : ''}
<p>axe tags: ${esc(report.axeTags.join(', '))}</p>
${rows}
<h2>Manual checks still required</h2><ul>${report.manualChecks.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
</body></html>
`;
}

/** Files to write, relative to the output dir: JSON + markdown overall and per page. */
export function reportFiles(report: AuditReport): Record<string, string> {
  const files: Record<string, string> = {
    'report.json': `${JSON.stringify(report, null, 2)}\n`,
    'report.md': renderMarkdown(report),
    'report.html': renderHtml(report),
  };
  for (const p of report.pages) {
    if (p.status === 'skipped') continue;
    const slug = pageSlug(p.path);
    files[`pages/${slug}.json`] = `${JSON.stringify(p, null, 2)}\n`;
    files[`pages/${slug}.md`] =
      `${renderPageMarkdown(p, report.budgets)}\n\n> ${report.disclaimer}\n`;
  }
  return files;
}

/** One-line-per-failure console summary. */
export function formatSummary(report: AuditReport): string {
  const lines: string[] = [];
  for (const p of report.pages) {
    if (p.status === 'skipped') lines.push(`  –  ${p.path}  skipped (${p.reason})`);
    else if (p.failures.length === 0) lines.push(`  ✓  ${p.path}`);
    else {
      lines.push(`  ✖  ${p.path}`);
      for (const f of p.failures) lines.push(`       ${f.message}`);
    }
  }
  lines.push('', report.passed ? '✓ no automated violations' : '✖ audit failed');
  lines.push('Note: a pass is NOT AODA certification — see the manual checks in report.md.');
  return lines.join('\n');
}
