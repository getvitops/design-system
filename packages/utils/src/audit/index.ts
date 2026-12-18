/**
 * `vitops audit` — performance + accessibility budgets over a built site.
 *
 * Its own subpath (`@getvitops/utils/audit`), like `./media`: it is the only module
 * here that drives a browser. `plan.ts` is pure; `run.ts` loads `playwright`,
 * `@axe-core/playwright` and `lighthouse` lazily as optional peers.
 */
export {
  AXE_TAGS,
  axeTagsFor,
  budgetsForTarget,
  describeTarget,
  renderHtml,
  DEFAULT_BUDGETS,
  DEFAULT_PAGES,
  DISCLAIMER,
  MANUAL_CHECKS,
  auditedPage,
  buildReport,
  classifyStatus,
  duplicateIds,
  evaluatePage,
  formatSummary,
  isAuditMenu,
  legalReviewFromHtml,
  medianMetrics,
  robotsDisagreements,
  robotsMetaNoindex,
  robotsTxtBlocks,
  normalizeImpact,
  normalizePath,
  pageSlug,
  parseImpacts,
  pathsFromMenus,
  pathsFromSeed,
  pathsFromSitemapLocs,
  planPages,
  renderMarkdown,
  renderPageMarkdown,
  reportFiles,
  resolveContrastToggle,
  sitemapLocs,
  unauditedPage,
} from './plan.ts';
export type { MenuItemLike, MenuLike, PagePlanInput } from './plan.ts';
export {
  fetchSitemapPaths,
  isPortFree,
  preflight,
  runAudit,
  runCommand,
  startPreview,
} from './run.ts';
export type { PreviewServer, RunOptions } from './run.ts';
export { chooseEncoding, startCompressingProxy } from './compress.ts';
export type { CompressingProxy } from './compress.ts';
export type * from './types.ts';
