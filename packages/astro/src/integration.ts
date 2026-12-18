/**
 * @getvitops/astro — the Astro integration. One entry wires the design system's
 * `<head>` contributions into a consumer site:
 *   - favicons + PWA manifest (generated into public/),
 *   - the web-component runtime bundles (copied into public/vitops/),
 *   - (opt-in) the design-system CSS, generated + auto-injected (no manual import).
 * The `<Head />` component (shipped alongside) renders the tags, reading resolved
 * config from the `virtual:getvitops/head` module this integration provides.
 */
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import type { LegalOutput, SiteFont, StylesheetFormat } from '@getvitops/generator';
import { isConfig, LEGAL_PATHS, renderRobotsTxt, resolveConfig } from '@getvitops/generator';
import {
  type FaviconLink,
  collectIconRefs,
  faviconLinks,
  generateFavicons,
  generateIconInclude,
  resolveIcon,
  scanFiles,
  writeFaviconManifest,
} from '@getvitops/utils';
// Aliased: this module's own default export is `vitops` (the integration).
import vitopsPlugin from '@getvitops/vite';
// Type only — the encoder itself is loaded by the Vite plugin, in the pass that
// runs it, so a project without a `media` option never reaches ffmpeg.
import type { OutputKind as MediaOutputKind } from '@getvitops/utils/media';
import { REVIEWS_CACHE_PATH, readCache as readReviewsCache } from '@getvitops/utils/reviews';
import { environmentOrigin } from '@getvitops/utils/url';
import type { AstroIntegration } from 'astro';
import {
  consentCategories,
  type GetvitopsAnalyticsOptions,
  type GetvitopsConsentOptions,
  type OptionalConsentCategory,
  resolveAnalytics,
} from './analytics.ts';
import { type GetvitopsAdsOptions, resolveAds } from './ads.ts';
import { writePagesSitemap } from './pages-sitemap.ts';
import { type HeadFont, resolveFonts } from './fonts.ts';
import { astroI18nFromSite, localeConsistencyWarnings } from './i18n.ts';
import { consentRequester, type ConsentRequester } from './consent-requester.ts';
import { DEFAULT_LOCALE_GLOBAL } from './ui-strings.ts';
import {
  type GetvitopsPolyfillOptions,
  type HeadPolyfillData,
  resolvePolyfills,
} from './polyfills.ts';
import type { GetvitopsSeoOptions } from './seo.ts';
import { injectElementPreloads, type ElementManifest } from './preload-elements.ts';
import { resolveSiteOrigin, type SiteOriginSource } from './site-origin.ts';
import { tailwindSources } from './tailwind-sources.ts';
import { mergeSeoDefaults, resolveSeoDefaults } from './seo-defaults.ts';
import { TRACKING_ENDPOINT, type GetvitopsTrackingOptions, resolveTracking } from './tracking.ts';

export interface GetvitopsFaviconOptions {
  /** Source SVG or PNG. */
  source: string;
  lowResSource?: string;
  /** App name → enables `site.webmanifest` (theming only; see `webmanifest.installable`). */
  name?: string;
  /** PWA theme color (also `<meta name="theme-color">`). */
  themeColor?: string;
  backgroundColor?: string;
}

/**
 * Video encoding. A sibling of `favicon`, not a widening of `css`.
 *
 * Mirrors `VitopsMediaOptions` in `@getvitops/vite`, which is where it runs — see
 * the `media` field on `GetvitopsOptions` for why.
 */
export interface GetvitopsMediaOptions {
  /** Directory of unprocessed video, walked recursively. Default: `'raw'`. */
  raw?: string;
  /** Where encoded outputs go. Default: `'src/assets/processed'`. */
  out?: string;
  /** Cap the output width, keeping aspect ratio. Default 1920; 0 disables. */
  maxWidth?: number;
  /** Quality on VP9's CRF scale (0–63, lower is better). Default 32. */
  crf?: number;
  /** Optional bitrate ceiling, e.g. `'2M'`. Absent means constant quality. */
  maxBitrate?: string;
  /** Keep the audio track. Default false — the common case is a muted loop. */
  audio?: boolean;
  /** Timestamp (seconds) the poster frame comes from. Default 0. */
  posterTime?: number;
  /** Which outputs to produce. Default: webm, mp4 and a poster. */
  outputs?: MediaOutputKind[];
  /** Cache file. Default `.vitops/media-manifest.json`. */
  manifest?: string;
}

export interface GetvitopsCssOptions {
  /**
   * Path to the config (default `'design-system.json'`).
   *
   * May be a `design-system.json` **or** the larger site config that embeds one
   * (`company.json` / `vitops.json`) — they are told apart by shape. Pointing this
   * at a site config makes the top-level `site` option redundant and lets
   * `legal` and `fonts` default their own `input` to it, so the path is declared
   * once.
   */
  input?: string;
  /**
   * Which `designSystem.themes` entry to build, when `input` is a site config.
   * Default: the config's `defaultTheme`, else `default`.
   */
  theme?: string;
  /**
   * Output format (default 'tailwind'). Narrower than the generator's `Format`
   * on purpose: this option exists to produce a stylesheet to inject, and the
   * `design` format emits only `DESIGN.md`. Run that one via the CLI
   * (`vitops generate --format design --out .`).
   */
  format?: StylesheetFormat;
  /** Directory the generated CSS is written to (default 'src/styles'). */
  out?: string;
  /**
   * Auto-inject the generated stylesheet into every SSR page (default true).
   * Set false when other integrations add routes that must not inherit the
   * design system (e.g. EmDash's `/_emdash/admin`) — then import the generated
   * file (`<out>/tailwind.css` or `<out>/styles.css`) from your site layout so
   * only your own pages (and previews rendered through them) are styled.
   */
  inject?: boolean;
  /**
   * Strip stylesheet rules no prerendered page uses (default true). The tailwind format inlines
   * every pattern partial into `@layer components`, which Tailwind never prunes, so without this a
   * site ships the rules for patterns it never renders (roughly 40% of the sheet on a typical
   * site). Runs after the build against the built HTML and the web-component bundles; on-demand
   * routes (CMS pages, admin) keep the full sheet. Set `false`, or `VITOPS_PURGE_CSS=0`, to turn
   * it off, for example to bisect a visual difference.
   */
  purge?: boolean;
  /**
   * Prepare per-page CSS for on-demand routes (default true, tailwind format only). The build
   * splits the stylesheet into a shared core file and an index of the pattern rules after it, and
   * writes `/_vitops/page-css/manifest.json`. Nothing changes on a page until the site adds
   * `vitopsPageCss()` from `@getvitops/astro/middleware` to its `src/middleware.ts`, which then
   * inlines only the rules each rendered page uses. `VITOPS_PAGE_CSS=0` also turns it off.
   */
  pageCss?: boolean;
  /**
   * Also flip to dark when the visitor's OS asks and they have made no explicit
   * choice — `@media (prefers-color-scheme: dark)`.
   *
   * Off by default: turning it on flips the site dark for dark-OS visitors, which
   * is a visible change to an existing site. Turning it **on** is what makes
   * `<wc-color-scheme-toggle>`'s "System" position do anything (System removes the
   * theme attribute, so without this block it falls through to light), and it is
   * the only way a no-JS page gets the OS appearance at all.
   *
   * The site config's `designSystem.defaultColorScheme: "system"` says the same thing and is the
   * better home for it when you have one — this option wins if both are set, and
   * exists because requiring a whole `Config` to set one boolean would be out
   * of proportion.
   */
  systemColorScheme?: boolean;
}

export interface GetvitopsSiteOptions {
  /** Path to the site config (JSON). */
  input: string;
  /** Environment whose A/B variant applies (default 'production'). */
  siteEnv?: string;
  /**
   * Set Astro's `i18n` from `site.locales` when the site has more than one language (default true):
   * the default language at the bare route, every other one under its prefix (`/fr/…`). Skipped when
   * `astro.config.mjs` sets its own `i18n`, which then only gets checked against `site.locales`.
   */
  i18n?: boolean;
}

export interface GetvitopsLegalOptions {
  /**
   * Path to the site config (JSON) the documents are rendered from. Optional
   * when the top-level `site` option is set — it defaults to that file, since
   * they are almost always the same one.
   */
  input?: string;
  /**
   * Where to write them (default 'src/content/legal'). The default is a content
   * collection: the documents are markdown, and a collection is what lets a page
   * render one through your own layout rather than the integration injecting a
   * route (which nothing in this package does).
   */
  out?: string;
  /** Output format (default 'md'). */
  format?: LegalOutput;
  /** Environment whose A/B variant applies (default 'production'). */
  siteEnv?: string;
}

/** `changefreq`, mirroring @astrojs/sitemap's `ChangeFreq`. */
export type GetvitopsSitemapChangeFreq =
  | 'always'
  | 'hourly'
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'yearly'
  | 'never';

/** One sitemap entry, mirroring @astrojs/sitemap's `SitemapItem`. */
export interface GetvitopsSitemapEntry {
  url: string;
  lastmod?: string;
  changefreq?: GetvitopsSitemapChangeFreq;
  priority?: number;
  /** Alternate-language variants. `lang` is required, as upstream requires it. */
  links?: { lang: string; hreflang?: string; url: string }[];
}

/**
 * Forwarded verbatim to `@astrojs/sitemap`. Deliberately a hand-written subset of
 * its `SitemapOptions` rather than a re-export: aliasing would put an
 * `import … from '@astrojs/sitemap'` — and, transitively via `SitemapItem`, from
 * `sitemap` — into this package's published .d.mts, which cannot resolve for the
 * consumers who don't install the optional peer. Worse, `skipLibCheck` (on by
 * default via astro's base tsconfig) *suppresses* that error, silently degrading
 * the option to `any` instead of failing loudly.
 *
 * Need something not listed here (e.g. `chunks`)? Add `sitemap()` to your own
 * `integrations` array — getvitops detects it and leaves yours in charge.
 */
export interface GetvitopsSitemapOptions {
  /** Keep a page out of the sitemap. Receives the page's full absolute URL. */
  filter?: (page: string) => boolean;
  /** Absolute URLs of pages Astro doesn't build but the site serves. */
  customPages?: string[];
  /**
   * Routes to leave out of `pages-sitemap.xml` on an EmDash site, e.g. `['/']` for an `index.astro`
   * that renders a CMS entry (its git date would be the template's, not the content's). Only read
   * there; with `@astrojs/sitemap` use `filter`.
   */
  exclude?: string[];
  /** Absolute URLs of externally-generated sitemaps to list in the index. */
  customSitemaps?: string[];
  /** Max entries per file before it splits (default 45000). */
  entryLimit?: number;
  /** Filename prefix (default 'sitemap' → `sitemap-index.xml`). */
  filenameBase?: string;
  changefreq?: GetvitopsSitemapChangeFreq;
  lastmod?: Date;
  priority?: number;
  /** Per-entry rewrite; return `undefined` to drop the entry. */
  serialize?: (
    item: GetvitopsSitemapEntry,
  ) => GetvitopsSitemapEntry | Promise<GetvitopsSitemapEntry | undefined> | undefined;
  /** Emit `<xhtml:link rel="alternate">` for localised routes. */
  i18n?: { defaultLocale: string; locales: Record<string, string> };
  /** XSL stylesheet to prettify the XML (path relative to `site`, or absolute URL). */
  xslURL?: string;
  /** XML namespaces to exclude (all included by default). */
  namespaces?: { news?: boolean; xhtml?: boolean; image?: boolean; video?: boolean };
}

export interface GetvitopsOptions {
  /**
   * Your site config — the one place to name it.
   *
   * A `Config` records site-level facts, several of which other options here
   * need: `designSystem.defaultColorScheme` decides whether the generated colour layer
   * carries a `prefers-color-scheme` block, `fonts` can supply the webfont
   * declarations, and `legal` renders from it. Set this and each of those reads
   * it, rather than repeating the path per feature. Every one can still be given
   * explicitly, which wins.
   *
   * Needs `css`, since the generation runs in the Vite plugin `css` registers.
   */
  site?: GetvitopsSiteOptions;
  favicon?: GetvitopsFaviconOptions;
  /**
   * Web manifest behaviour. `installable` (default: the site config's
   * `site.webmanifest.installable`, else false) writes `display: "standalone"`,
   * so Chromium and Edge offer to install the site; otherwise the manifest says
   * `display: "browser"` and only themes it.
   */
  webmanifest?: { installable?: boolean };
  /**
   * Encode raw video into WebM + an MP4 fallback + a poster frame.
   *
   * Import the results like any other asset, so Vite content-hashes them:
   *
   * ```astro
   * import hero from '../assets/processed/hero.webm';
   * import poster from '../assets/processed/hero.jpg';
   * <video poster={poster.src} autoplay muted loop playsinline>
   *   <source src={hero} type="video/webm" />
   * </video>
   * ```
   *
   * Cached on source content and encode settings, so a rebuild costs a hash per
   * file rather than an encode. **Commit the outputs and
   * `.vitops/media-manifest.json`** — ffmpeg output is not reproducible across
   * versions, so re-encoding in CI churns the diff on every toolchain bump.
   *
   * Needs `ffmpeg` on PATH, and fails the build without it rather than skipping:
   * a page referencing a video that was never encoded is broken, not degraded.
   *
   * Needs `css`, since it runs in the Vite plugin `css` registers.
   */
  media?: GetvitopsMediaOptions;
  /** Copy + link the web-component bundles (default true). */
  webComponents?: boolean;
  /**
   * How the `<wc-*>` elements reach the page. `'auto'` (default) loads `loader.js`, which finds
   * the tags a page uses and imports only those modules (and what each depends on), and keeps
   * watching for tags that arrive later. `'eager'` loads `elements.js`, which registers every
   * element up front: one request, but a page with a single `<wc-copy>` still downloads the
   * carousel, the tree and the combobox. Needs `webComponents`.
   */
  componentLoading?: 'auto' | 'eager';
  /**
   * Which feature-detected polyfills the page may load. Everything core depends on is on by
   * default; `disable` leaves one out, and `enable: ['temporal']` turns on the one opt-in
   * polyfill. See `GetvitopsPolyfillOptions`. Needs `webComponents`.
   */
  polyfills?: GetvitopsPolyfillOptions;
  /** Generate + auto-inject the design-system CSS. Off unless provided. */
  css?: GetvitopsCssOptions;
  /**
   * Ship the live theme editor (default false).
   *
   * Copies `editor.js` into `public/vitops/`, loads it from `<Head />`, and mirrors
   * the generated `design-manifest.json` next to it so `<wc-theme-editor>` resolves
   * its default `/vitops/design-manifest.json`. Requires the `css` option, in any format (the
   * manifest is emitted by `tailwind` and `css` alike) — place the `<wc-theme-editor>` tag in
   * your layout yourself.
   *
   * Editing is live on any deploy; **saving back** to `design-system.json` needs the
   * dev server, so on a static build that button simply isn't rendered.
   */
  editor?: boolean;
  /**
   * Ship what a host needs to embed `<wc-theme-editor>`, WITHOUT loading it from `<Head />`
   * (default false). Writes into `public/vitops/`: `design-manifest.json`, `editor.js`, a
   * standalone `editor.css`, and `design-system-editor.html`, a page that mounts the editor.
   *
   * For hosts outside the site's own pages, such as the EmDash admin
   * (`@getvitops/emdash`'s `designSystemEditor`, which iframes that page so the design
   * system never leaks into the admin's styles). Public pages don't pay for the bundle.
   * Requires the `css` option, in any format.
   */
  editorManifest?: boolean;
  /**
   * Render the site's legal documents (privacy policy, terms, cookie notice)
   * from a site config, and re-render when it changes. Off unless provided.
   *
   * Requires `css`, which is what registers the Vite plugin that runs the
   * generation — without it the documents would be written once and never
   * refresh. Not using `css`? Run `vitops legal` from the CLI instead; it is the
   * same renderer and works in any stack.
   */
  legal?: GetvitopsLegalOptions;
  /**
   * Load webfonts through Astro's Fonts API and emit `<Font />` for each from
   * `<Head />`. Off unless provided.
   *
   * This is the seam the design system deliberately lacks. `design-system.json`'s
   * `fonts` block holds **stacks only** — `--font-<name>` tokens and nothing else: no
   * `@font-face`, no preload, no metrics-matched fallback. Declaring the family here
   * makes the token resolvable *and* loaded, so the token keeps pointing at a
   * `cssVariable` rather than at a literal stack the browser has no file for:
   *
   * ```js
   * vitops({ fonts: [{ name: 'League Spartan', provider: 'fontsource',
   *                       cssVariable: '--font-league-spartan',
   *                       weights: ['100 900'], subsets: ['latin'], preload: true }] })
   * ```
   * ```jsonc
   * // design-system.json
   * "fonts": { "display": "var(--font-league-spartan), sans-serif" }
   * ```
   *
   * Pass a **string** instead to read the array from a site config's `fonts` block —
   * the same declarations, kept next to the rest of the site's facts. (`siteEnv`
   * picks the A/B variant, as in `legal`.) With the top-level `site` option set,
   * plain `true` does the same thing without repeating the path.
   *
   * Independent of `css`: the loading runs in `astro:config:setup`, not in the Vite
   * plugin. Both `<Head />` and the config entry are required — Astro's `fonts:`
   * config resolves the files, and `<Font />` is what puts the `@font-face` on the
   * page — so a declaration without `<Head />` in your layout loads nothing.
   */
  fonts?: boolean | string | SiteFont[] | GetvitopsFontsOptions;
  /**
   * Emit `sitemap-index.xml` + `sitemap-0.xml` via `@astrojs/sitemap`, and link it
   * from `<Head />`. Off unless provided; `true` uses its defaults.
   *
   * Needs `@astrojs/sitemap` (an optional peer — install it yourself) and the
   * `site` astro.config option, since a sitemap lists absolute URLs.
   *
   * With `emdash()` registered this does something different: EmDash serves its own
   * database-driven `/sitemap.xml` (dated from each entry's `updated_at`), which cannot
   * list `src/pages` routes, so a build writes `public/pages-sitemap.xml` for exactly
   * those, with git dates — and writes nothing when there are none. `vitops search
   * notify` finds and submits it alongside EmDash's. It defers to `@astrojs/sitemap`
   * when you already list it yourself. Note `@astrojs/sitemap` enumerates
   * **prerendered** routes only, so on-demand pages of an `output: 'server'` site are
   * not listed.
   */
  sitemap?: boolean | GetvitopsSitemapOptions;
  /**
   * Site-level defaults for `<Seo />` (`@getvitops/astro/Seo.astro`) — site name,
   * title template, Open Graph + Twitter defaults, verification tokens.
   *
   * These come from `site.seo` in the site config (with `organization.name` as the site
   * name); this option is an **override** merged over that, field by field, for a value
   * an app wants to set in code. Per-page props override both.
   *
   * Needs the `site` astro.config option for canonical and `og:url`; without it
   * `<Seo />` omits every absolute-URL tag rather than deriving one from the
   * request, and this warns at build time.
   *
   * On an EmDash site prefer `<EmDashHead>`, which covers the same tags from the
   * CMS — using both double-emits them.
   */
  seo?: GetvitopsSeoOptions;
  /**
   * Resolve semantic icon names centrally and, on a server build, derive which
   * icons to bundle by scanning your source. Off unless provided; `true` uses
   * the defaults below.
   *
   * Two separate jobs, and it is worth knowing which one you are buying:
   *
   * 1. **Naming.** `<Icon name="menu" />` resolves through the semantic map, so
   *    the icon set is a config value rather than something spelled out at every
   *    call site. A name containing `:` passes through untouched — that is the
   *    escape hatch for a set-specific glyph.
   * 2. **Bundle size.** astro-icon is zero-config on a static build, but under
   *    `output: 'server'` it bundles EVERY icon in a set unless given an
   *    `include` map. That is the list consumers end up hand-maintaining. Here it
   *    is derived by scanning `scan` for icon references, merged with anything
   *    you declare. On a static build no `include` is passed at all, because
   *    there is nothing to trim.
   *
   * Names the scanner cannot read statically (`<Icon name={expr} />`) are
   * reported with file and line, not guessed at — declare them in `include`.
   */
  icons?: boolean | GetvitopsIconsOptions;
  /**
   * Analytics tags for `<Analytics />` — Google Analytics, Microsoft Clarity,
   * Matomo, Plausible. Off unless provided.
   *
   * **Read from `site.analytics` by default** (`googleAnalyticsId`, `clarityId`,
   * `plausibleDomain`, `matomo`), the block the cookie notice discloses providers from, so a
   * provider the config names is the tag that loads and the two cannot drift. Pass this option
   * to add one the config does not state, to override one, or to set `strategy`; it wins per
   * provider. A provider given here but absent from the config still warns.
   *
   * Every tag loads off the critical path (`strategy`, default `'idle'`: after
   * `load`, on an idle callback) and, when it sets cookies, only after consent.
   *
   * Which consent category a provider needs is derived from whether it sets
   * cookies, not declared — so configuring a cookie-setting provider without
   * `consent` warns rather than silently tracking everyone.
   */
  analytics?: GetvitopsAnalyticsOptions;
  /**
   * The consent gate: `@getvitops/core/consent` + `<CookieConsent />`. Off unless
   * provided; `true` uses its defaults.
   *
   * A sibling of `analytics`, not part of it. The gate is general — anything
   * marked `data-consent="<category>"` waits on the same choice, so A/B
   * assignment, personalisation and third-party embeds use it too, and a site can
   * enable it with no analytics configured at all.
   *
   * Pair it with `legal` so the cookie notice describes the categories this
   * actually offers.
   */
  consent?: boolean | GetvitopsConsentOptions;
  /**
   * Ad-click attribution for `<Tracking />` — capture click IDs and UTMs from the
   * landing URL into the `_ac` cookie, so a conversion can be attributed to the
   * ad that produced it. Off unless provided.
   *
   * `_ac` is a 90-day identifier, so writing it waits on consent (`marketing` by
   * default) — and **asking for that permission is what raises the banner**, on
   * the arrival that carried a click ID and on no other. A visitor who arrives
   * organically has nothing to attribute and is never asked.
   *
   * Read the cookie back with `parseTrackingCookie` from
   * `@getvitops/utils/tracking`, and turn a conversion into a notification with
   * `@getvitops/utils/notify`.
   */
  tracking?: boolean | GetvitopsTrackingOptions;
}

export interface GetvitopsFontsOptions {
  /** Path to a site config (JSON) whose `fonts` array holds the declarations. */
  input?: string;
  /** Declarations written inline; merged after anything `input` supplies. */
  families?: SiteFont[];
  /** Environment whose A/B variant applies to `input` (default 'production'). */
  siteEnv?: string;
}

export interface GetvitopsIconsOptions {
  /** Icon set for UI chrome. Default `'fa7-solid'`. */
  ui?: string;
  /** Icon set for brand marks. Default `'simple-icons'`. */
  brand?: string;
  /**
   * Weight for suffix-weighted sets like Phosphor (`'bold'`, `'fill'`, …).
   * Ignored by sets that split weights across collections, e.g. Font Awesome.
   */
  weight?: string;
  /**
   * Icons to bundle, in `generateIconInclude`'s shape:
   * `{ semantic: ['menu'], 'simple-icons': ['zoho'] }`.
   *
   * Merged with what the scan finds. Declared names that don't resolve **throw**
   * (a config error); scanned names that don't resolve only **warn** (a source
   * typo shouldn't kill the dev server).
   */
  include?: Parameters<typeof generateIconInclude>[0];
  /**
   * How `<Icon />` draws the glyph.
   *
   * `'inline'` (default) reads it from the `@iconify-json/*` collection and
   * inlines the `<svg>` — no runtime request, no icon-integration peer.
   * `'sprite'` emits `<use href="…/icons.svg#id">` instead, for pages served
   * where the sprite is already on the origin.
   *
   * Note this is separate from `register`: whether astro-icon is registered for
   * YOUR OWN `<Icon>` usage is a different question from how ours renders.
   */
  engine?: 'inline' | 'sprite';
  /**
   * Register the icon integration for you (default true). Set false when you
   * already list `icon()` in `integrations` yourself — the scan, the sprite and
   * the resolver still run either way.
   */
  register?: boolean;
  /** Directories to scan, relative to the project root. Default `['src']`; `false` disables. */
  scan?: string[] | false;
  /** Public href of the sprite, for the `'sprite'` engine. Default `'/vitops/icons.svg'`. */
  sprite?: string;
  /** Aliases applied before the semantic map — legacy names, or values stored in CMS content. */
  overrides?: Record<string, string>;
}

/**
 * What `<Tracking />` emits — pulled out to its own named type (rather than
 * inline in `HeadData`, which `head.test.ts`'s regex-based drift guard reads
 * line-by-line) purely so the formatter's line-wrapping doesn't turn each of
 * its fields into a false top-level `HeadData` key match.
 */
interface HeadTrackingData {
  enabled: boolean;
  category: string;
  cookies: string[];
  /** First enabled `site.experiments` entry's cookie name — see tracking.ts. */
  abVariantCookie: string | null;
  /**
   * `site.tracking.phoneNumbers` — the real number plus a tracking number per ad platform.
   * Null when none is configured, so `<Tracking />` emits no phone attributes at all.
   */
  phoneNumbers: { number: string; sources: Record<string, string | undefined> } | null;
  /**
   * True when `site.ads.google.callTracking` is set: Google's own tag swaps a Google
   * visit's number, so the capture script must not also swap one.
   */
  googleCallTracking: boolean;
}

/**
 * Serialised into the virtual module with `JSON.stringify`, so every field here
 * must be JSON-representable — no functions. (That is why the sitemap's *href*
 * lives here and its options, which carry `filter`/`serialize`, do not.)
 */
interface HeadData {
  favicons: boolean;
  faviconLinks: FaviconLink[];
  themeColor: string | null;
  webComponents: boolean;
  /** Which element entry `<Head />` loads: the on-demand `loader.js`, or the all-in-one `elements.js`. */
  componentLoading: 'auto' | 'eager';
  /** A dark-only site: `<Head />` omits the stored colour-scheme bootstrap (nothing to flip to). */
  darkOnly: boolean;
  /** Written onto the polyfills `<script>` tag as `data-polyfills-enable` / `-disable`. */
  polyfills: HeadPolyfillData;
  wcBase: string;
  editor: boolean;
  /** `<link rel="sitemap">` target, or null when no sitemap was registered. */
  sitemap: string | null;
  /**
   * Families registered by `vitops({ fonts })`, for `<Font />`. Only ours: a
   * `cssVariable` Astro cannot resolve makes `<Font />` throw, so this must never
   * include a family declared elsewhere (a user-level `fonts:`, or EmDash's).
   */
  fonts: HeadFont[];
  /** `config.site`, so `<Seo />` has a canonical base even without `Astro.site`. */
  site: string | null;
  /** Site-level `<Seo />` defaults. Function-free, hence serialisable. */
  seo: GetvitopsSeoOptions;
  /** `<Analytics />` providers. IDs and flags only — function-free. */
  analytics: GetvitopsAnalyticsOptions;
  /** Is the consent gate active? Decides whether tags are gated at all. */
  consent: boolean;
  /** Categories `<CookieConsent />` offers unless a page overrides them. */
  consentCategories: OptionalConsentCategory[];
  /** Cookie-notice URL for the banner, or null. */
  consentPolicyUrl: string | null;
  /** Does `<Head />` need to load `consent.js`? (gate enabled, or a tag needs scheduling) */
  consentRuntime: boolean;
  /**
   * What `<Tracking />` emits, or null when tracking is off. Resolved here rather
   * than in the component because its warnings belong beside the others, and the
   * offered consent categories it checks against are known only at this point.
   */
  /** `abVariantCookie` is the first enabled `site.experiments` entry's cookie name — see tracking.ts. */
  tracking: HeadTrackingData | null;
  /** Enabled `site.experiments`, keyed the same way, each resolved to its cookie name — for `<Analytics />`'s reporting hook. */
  experiments: Record<string, { cookieName: string }>;
  /** `site.analytics.matomo.abVariantDimensions` — passed through for the same reporting hook. */
  matomoAbVariantDimensions: Record<string, number>;
  /**
   * What `<Ads />` emits: the `site.ads` properties plus whether this environment
   * fires them at all. Read from the site config here rather than in the component
   * because that is where the config is already parsed, and because the offered
   * consent categories must know a `marketing` demand exists before the banner is
   * built.
   */
  ads: { enabled: boolean; properties: GetvitopsAdsOptions } | null;
  /**
   * `site.security.turnstile.siteKey` (public), for form blocks that render the
   * Turnstile widget. Null when none is configured — a form then renders with no
   * widget and no third-party reference at all.
   */
  turnstileSiteKey: string | null;
  /**
   * `site.security.turnstile.required` (default true): the server refuses a post with no valid
   * token, so the widget must not promise a send when its check cannot run.
   */
  turnstileRequired: boolean;
  /** How a visitor whose spam check cannot run can reach the organization instead. */
  turnstileContact: { phone: string | null; email: string | null };
  /**
   * Who asks for consent on an email-list opt-in, and where its details are (SOR/2012-36, s. 4);
   * see `consent-requester.ts`. Null with no site config.
   */
  consentRequester: Omit<ConsentRequester, 'missing'> | null;
}

/**
 * Which providers `vitops({ analytics })` configures that the site config's
 * own `analytics` block does not.
 *
 * The two are separate surfaces on purpose — the integration must not import
 * `Config` — but they describe the same site, and a disagreement between them
 * is a compliance defect rather than a style issue: `vitops legal` derives the
 * cookie notice from the site config, so a provider missing there is a tag the
 * site runs and its own notice never mentions. That is precisely what the
 * generator's processor table exists to prevent.
 *
 * Read is best-effort — the `legal` step already reports an unreadable config,
 * and a second copy of that error helps nobody.
 */
const SITE_CONFIG_KEYS: Record<string, string> = {
  googleAnalytics: 'googleAnalyticsId',
  clarity: 'clarityId',
  matomo: 'matomo',
  plausible: 'plausibleDomain',
};

function undisclosedProviders(configPath: string, analytics: GetvitopsAnalyticsOptions): string[] {
  let declared: Record<string, unknown>;
  try {
    // `site.analytics`, matching the three-section config. Reading the wrong path
    // here does not fail quietly in the harmless direction: an empty `declared`
    // makes *every* configured provider look undisclosed, so the warning would
    // fire on correct configs and stop being worth reading.
    const parsed = JSON.parse(readFileSync(configPath, 'utf8')) as {
      site?: { analytics?: unknown };
    };
    declared = (parsed.site?.analytics ?? {}) as Record<string, unknown>;
  } catch {
    return [];
  }
  return Object.keys(SITE_CONFIG_KEYS).filter(
    (key) =>
      analytics[key as keyof GetvitopsAnalyticsOptions] !== undefined &&
      !declared[SITE_CONFIG_KEYS[key] as string],
  );
}

/**
 * Read `site.locales`/`site.defaultLocale` out of the site config, for
 * `localeConsistencyWarnings` to check against Astro's own `i18n` block.
 *
 * Best-effort, matching `readSiteAds`'s shape exactly: a malformed or missing
 * config is silence here, since every other consumer of this file already
 * validates it loudly elsewhere in the same hook.
 */
function readSiteLocales(
  configPath: string,
  siteEnv: string,
): { locales: Record<string, unknown>; defaultLocale: string } | null {
  try {
    const cfg = resolveConfig(JSON.parse(readFileSync(configPath, 'utf8')), siteEnv);
    return { locales: cfg.site.locales, defaultLocale: cfg.site.defaultLocale };
  } catch {
    return null;
  }
}

/**
 * Resolve `site.seo` (plus `organization.name` as the site-name fallback) out of the site config.
 *
 * Best-effort, like `readSiteLocales`: a malformed or missing config is silence here, since every
 * other consumer of the file validates it loudly in the same hook. An empty object means "the
 * config states no SEO defaults", which is also what no site config at all means.
 */
function readSiteSeo(configPath: string, siteEnv: string): GetvitopsSeoOptions {
  try {
    return resolveSeoDefaults(
      resolveConfig(JSON.parse(readFileSync(configPath, 'utf8')), siteEnv),
      {
        env: siteEnv,
      },
    );
  } catch {
    return {};
  }
}

/**
 * Read `site.ads` and this environment's ads switch out of the site config.
 *
 * Best-effort, like `undisclosedProviders`: every other consumer of this file
 * validates it loudly elsewhere in the same hook, and a second copy of that error
 * helps nobody. `resolveConfig` is used rather than a bare `JSON.parse` so an A/B
 * variant's `overrides` are applied first — a variant that changes which pixels
 * run is exactly the kind of thing overrides exist for.
 *
 * The environment switch cascades `ads` → `analytics` → true. An environment that
 * has already said "no analytics here" has said the interesting half of it; making
 * a consumer repeat themselves to stop conversion pixels would mean a preview
 * deploy fires them by default, which is the wrong way for this to fail.
 */
function readSiteAds(
  configPath: string,
  siteEnv: string,
): { enabled: boolean; properties: GetvitopsAdsOptions } | null {
  try {
    const cfg = resolveConfig(JSON.parse(readFileSync(configPath, 'utf8')), siteEnv);
    const properties = cfg.site.ads;
    if (!properties || Object.keys(properties).length === 0) return null;
    const env = cfg.site.environments?.[siteEnv];
    return {
      enabled: env?.ads ?? env?.analytics ?? true,
      properties: properties as GetvitopsAdsOptions,
    };
  } catch {
    return null;
  }
}

const SITE_ORIGIN_LABEL: Record<SiteOriginSource, string> = {
  env: 'EMDASH_SITE_URL',
  environment: 'site.environments.<env>.url',
  canonical: 'site.domains.canonical',
};

/** `site.environments[env].url` and `site.domains.canonical`. Best-effort, like `readSiteAds`. */
function readSiteOriginFacts(
  configPath: string,
  siteEnv: string,
): { environmentUrl?: string | undefined; canonical?: string | undefined } {
  try {
    const cfg = resolveConfig(JSON.parse(readFileSync(configPath, 'utf8')), siteEnv);
    return {
      environmentUrl: environmentOrigin(cfg.site.environments?.[siteEnv]),
      canonical: cfg.site.domains?.canonical,
    };
  } catch {
    return {};
  }
}

/**
 * Whether the site is dark-only (`designSystem.defaultColorScheme: "dark"`). Its generated CSS has
 * no light appearance, so a remembered `light` choice cannot render correctly: `<Head />` skips
 * the bootstrap that would apply it. Best-effort, like `readSiteAds`.
 */
function readSiteDarkOnly(configPath: string, siteEnv: string): boolean {
  try {
    const cfg = resolveConfig(JSON.parse(readFileSync(configPath, 'utf8')), siteEnv);
    return cfg.designSystem?.defaultColorScheme === 'dark';
  } catch {
    return false;
  }
}

/**
 * Read `site.security.turnstile` and the contact details its failure message offers.
 * Best-effort, like `readSiteAds`. The phone and email are the organization's own, falling back to
 * its primary location, so a site that stated them once does not state them again.
 */
function readSiteTurnstile(
  configPath: string,
  siteEnv: string,
): {
  siteKey: string | null;
  required: boolean;
  contact: { phone: string | null; email: string | null };
} {
  const none = { siteKey: null, required: true, contact: { phone: null, email: null } };
  try {
    const cfg = resolveConfig(JSON.parse(readFileSync(configPath, 'utf8')), siteEnv);
    const org = cfg.organization;
    const primary = org?.primaryLocation ? org.locations?.[org.primaryLocation] : undefined;
    return {
      siteKey: cfg.site.security?.turnstile?.siteKey || null,
      required: cfg.site.security?.turnstile?.required ?? true,
      contact: {
        phone: org?.phone ?? primary?.phone ?? null,
        email: org?.email ?? primary?.email ?? null,
      },
    };
  } catch {
    return none;
  }
}

/** Best-effort, like `readSiteTurnstile`: who a sign-up form names as asking for consent. */
function readSiteConsentRequester(configPath: string, siteEnv: string): ConsentRequester | null {
  try {
    return consentRequester(resolveConfig(JSON.parse(readFileSync(configPath, 'utf8')), siteEnv));
  } catch {
    return null;
  }
}

/**
 * Read `site.experiments` + `site.analytics.matomo.abVariantDimensions` out of
 * the site config, resolving each experiment's cookie name (default
 * `_ab_<key>`, matching `vitopsAbTesting()`'s own default) so `<Analytics />`
 * doesn't need to know the fallback rule itself.
 *
 * Mirrors `readSiteAds`'s shape: best-effort, only enabled experiments
 * (a disabled one has no cookie to read and shouldn't cost every provider's
 * bootstrap a no-op check), `null` when nothing's configured.
 */
function readSiteExperiments(
  configPath: string,
  siteEnv: string,
): {
  experiments: Record<string, { cookieName: string }>;
  matomoAbVariantDimensions: Record<string, number>;
  /** The first enabled experiment's cookie name — see tracking.ts's own docblock for why only one. */
  primaryCookie: string | null;
} | null {
  try {
    const cfg = resolveConfig(JSON.parse(readFileSync(configPath, 'utf8')), siteEnv);
    const configured = cfg.site.experiments;
    if (!configured || Object.keys(configured).length === 0) return null;
    const experiments: Record<string, { cookieName: string }> = {};
    let primaryCookie: string | null = null;
    for (const [key, experiment] of Object.entries(configured)) {
      if (!experiment.enabled) continue;
      const cookieName = experiment.cookieName ?? `_ab_${key}`;
      experiments[key] = { cookieName };
      primaryCookie ??= cookieName;
    }
    if (Object.keys(experiments).length === 0) return null;
    return {
      experiments,
      matomoAbVariantDimensions: cfg.site.analytics?.matomo?.abVariantDimensions ?? {},
      primaryCookie,
    };
  } catch {
    return null;
  }
}

/**
 * Is `site.crm` configured and not explicitly disabled?
 *
 * Mirrors `readSiteAds`'s "read the config, decide nothing else" shape — this
 * only answers the one question `hasConversionRoute`'s warning needs, not the
 * whole `CrmConfig`, which the consumer's own route file builds from the same
 * config however it likes.
 */
function siteCrmEnabled(configPath: string, siteEnv: string): boolean {
  try {
    const cfg = resolveConfig(JSON.parse(readFileSync(configPath, 'utf8')), siteEnv);
    return Boolean(cfg.site.crm && cfg.site.crm.enabled !== false);
  } catch {
    return false;
  }
}

/** Is `site.campaigns` configured and not explicitly disabled? Same shape as `siteCrmEnabled`. */
function siteCampaignsEnabled(configPath: string, siteEnv: string): boolean {
  try {
    const cfg = resolveConfig(JSON.parse(readFileSync(configPath, 'utf8')), siteEnv);
    return Boolean(cfg.site.campaigns && cfg.site.campaigns.enabled !== false);
  } catch {
    return false;
  }
}

/**
 * The consent + tracking facts a site config already states.
 *
 * These were the one pair the integration did not read. `site.tracking` and
 * `site.legal.cookieConsent` drive the **generated cookie notice**, while
 * `vitops({ consent, tracking })` drove the **runtime** — two hand-synced
 * declarations of the same fact with nothing checking them against each other.
 * The failure that produces is precisely the one the rest of the toolchain is
 * fastidious about avoiding: a site can ship a cookie notice naming categories
 * its banner never offers, or promising attribution that no capture script
 * implements, and the build is clean. That is a compliance defect, not a
 * documentation gap.
 *
 * Read as DEFAULTS, the same as `css` / `fonts` / `favicon` / `ads` — the
 * config is where a site's facts live, and an integration option is how you
 * override one. A genuine contradiction is an error rather than a warning; see
 * `consentTrackingConflicts`.
 */
function readSiteConsentTracking(
  configPath: string,
  siteEnv: string,
): { tracking?: GetvitopsTrackingOptions; consentEnabled?: boolean; categories?: string[] } | null {
  try {
    const cfg = resolveConfig(JSON.parse(readFileSync(configPath, 'utf8')), siteEnv);
    const t = cfg.site.tracking;
    const cc = cfg.site.legal?.cookieConsent;
    if (!t && !cc) return null;
    return {
      ...(t ? { tracking: t as GetvitopsTrackingOptions } : {}),
      ...(cc ? { consentEnabled: cc.enabled } : {}),
      ...(cc?.categories ? { categories: cc.categories } : {}),
    };
  } catch {
    return null;
  }
}

/**
 * The analytics providers a site config already states, as `<Analytics />` options.
 *
 * `site.analytics` is what the generated cookie notice discloses providers from, and
 * `vitops({ analytics })` is what loads the tags: two declarations of one fact, with only a
 * one-way check (a provider in the option but not the config warns). A site that copied
 * `clarityId` out of its own `vitops.json` into the option, as vitops-website did, was keeping the
 * pair in step by hand. Reading the config as the default removes the copy; an explicit option
 * still wins per provider (see `mergeAnalytics`). `googleTagManagerId` has no `<Analytics />`
 * provider, so it is left to the notice alone.
 */
export function analyticsFromSite(
  site:
    | {
        googleAnalyticsId?: string | undefined;
        plausibleDomain?: string | undefined;
        clarityId?: string | undefined;
        matomo?: { url: string; siteId: string; cookies?: boolean | undefined } | undefined;
      }
    | undefined,
): GetvitopsAnalyticsOptions {
  if (!site) return {};
  return {
    ...(site.googleAnalyticsId ? { googleAnalytics: site.googleAnalyticsId } : {}),
    ...(site.clarityId ? { clarity: site.clarityId } : {}),
    ...(site.plausibleDomain ? { plausible: site.plausibleDomain } : {}),
    ...(site.matomo
      ? {
          matomo: {
            url: site.matomo.url,
            siteId: site.matomo.siteId,
            ...(site.matomo.cookies !== undefined ? { cookies: site.matomo.cookies } : {}),
          },
        }
      : {}),
  };
}

/** Config providers as defaults, the option over them per provider (and for `strategy`). */
export function mergeAnalytics(
  fromSite: GetvitopsAnalyticsOptions,
  option: GetvitopsAnalyticsOptions | undefined,
): GetvitopsAnalyticsOptions | undefined {
  const merged = { ...fromSite, ...option };
  return Object.keys(merged).length ? merged : undefined;
}

/**
 * The consent options with the config's `categories` filled in when the option does not state
 * its own. An object `consent` option used to replace the config's list outright, so a site that
 * passed `{ policyUrl }` silently lost the categories its cookie notice already named, and the
 * banner fell back to the provider-derived default (which always includes `preferences`).
 */
export function mergeConsentOptions(
  option: boolean | GetvitopsConsentOptions | undefined,
  siteCategories: string[] | undefined,
): GetvitopsConsentOptions {
  const fromSite = siteCategories
    ? ({ categories: siteCategories } as GetvitopsConsentOptions)
    : {};
  return typeof option === 'object' ? { ...fromSite, ...option } : fromSite;
}

/** Best-effort read of `site.analytics`, the shape `readSiteConsentTracking` has. */
function readSiteAnalytics(configPath: string, siteEnv: string): GetvitopsAnalyticsOptions {
  try {
    const cfg = resolveConfig(JSON.parse(readFileSync(configPath, 'utf8')), siteEnv);
    return analyticsFromSite(cfg.site.analytics);
  } catch {
    return {};
  }
}

/**
 * Contradictions between the config and an explicit integration option.
 *
 * Absent-vs-present is a default and resolves silently. `true` vs `false` on the
 * same fact is not resolvable — one of the two documents is wrong, and picking
 * either quietly is how a notice and a banner get out of step. The message names
 * both sides so the fix does not require guessing which one won.
 */
export function consentTrackingConflicts(
  site: { tracking?: { enabled?: boolean | undefined } | undefined; consentEnabled?: boolean },
  opts: { consent?: unknown; tracking?: unknown },
  configPath: string,
): string[] {
  const out: string[] = [];
  const optConsent = opts.consent === undefined ? undefined : !!opts.consent;
  if (
    site.consentEnabled !== undefined &&
    optConsent !== undefined &&
    site.consentEnabled !== optConsent
  )
    out.push(
      `consent: ${configPath} sets site.legal.cookieConsent.enabled: ${site.consentEnabled}, ` +
        `but vitops({ consent: ${optConsent} }) says the opposite. The generated cookie notice ` +
        `follows the config and the banner follows the option, so one of them would describe a ` +
        `site that does not exist. Set them the same, or drop the option and let the config decide.`,
    );
  const optTracking =
    opts.tracking === undefined
      ? undefined
      : opts.tracking === true
        ? true
        : opts.tracking === false
          ? false
          : ((opts.tracking as { enabled?: boolean }).enabled ?? true);
  if (
    site.tracking?.enabled !== undefined &&
    optTracking !== undefined &&
    site.tracking.enabled !== optTracking
  )
    out.push(
      `tracking: ${configPath} sets site.tracking.enabled: ${site.tracking.enabled}, but ` +
        `vitops({ tracking: ${optTracking} }) says the opposite. The cookie notice discloses \`_ac\` ` +
        `from the config while the capture script ships from the option — so the site would either ` +
        `disclose a cookie it never sets, or set one it never discloses.`,
    );
  return out;
}

/**
 * Does a route answer `TRACKING_ENDPOINT`?
 *
 * Checked by filename rather than through Astro's route manifest, because this
 * runs in `astro:config:setup` — before routes are collected. The extension set
 * covers the ways a consumer can author the same endpoint; a false negative
 * costs a warning, a false positive costs the whole point of the check, so this
 * errs toward looking in more places.
 */
function hasConversionRoute(root: string): boolean {
  const base = resolve(root, 'src/pages', TRACKING_ENDPOINT.replace(/^\//, ''));
  return ['.ts', '.js', '.mjs', '.astro'].some(
    (ext) => existsSync(`${base}${ext}`) || existsSync(join(base, `index${ext}`)),
  );
}

const VIRTUAL_ID = 'virtual:getvitops/head';
const RESOLVED_ID = `\0${VIRTUAL_ID}`;

function virtualHeadPlugin(data: HeadData) {
  return {
    name: '@getvitops/astro:virtual-head',
    resolveId(id: string) {
      return id === VIRTUAL_ID ? RESOLVED_ID : null;
    },
    load(id: string) {
      return id === RESOLVED_ID ? `export default ${JSON.stringify(data)};` : null;
    },
  };
}

/**
 * What `<Icon />` needs to resolve a name at render time.
 *
 * JSON only, same rule as `HeadData` — which is precisely why there is no
 * `resolver` field. `resolveIcon` is a pure function in `@getvitops/utils` that
 * the component imports statically; what varies per site is the *data* it takes.
 */
interface IconsData {
  engine: 'inline' | 'sprite' | 'none';
  /**
   * Absolute project root, for resolving `@iconify-json/*`.
   *
   * Explicit rather than `process.cwd()`: the collections are a dependency of
   * the SITE, and the cwd is wherever the process happened to start — a task
   * runner invoking astro from a monorepo root resolves nothing and every icon
   * renders as an empty box, with no error to explain it.
   */
  root: string;
  ui: string;
  brand: string;
  weight: string | null;
  overrides: Record<string, string>;
  sprite: string | null;
}

const ICONS_ID = 'virtual:getvitops/icons';
const RESOLVED_ICONS_ID = `\0${ICONS_ID}`;

function virtualIconsPlugin(data: IconsData) {
  return {
    name: '@getvitops/astro:virtual-icons',
    resolveId(id: string) {
      return id === ICONS_ID ? RESOLVED_ICONS_ID : null;
    },
    load(id: string) {
      return id === RESOLVED_ICONS_ID ? `export default ${JSON.stringify(data)};` : null;
    },
  };
}

const ORGANIZATION_ID = 'virtual:getvitops/organization';
const RESOLVED_ORGANIZATION_ID = `\0${ORGANIZATION_ID}`;

/**
 * `organization.locations` and the default locale as a build-time import, for server-rendered
 * components that cannot read the config file (the EmDash `vitops_location` block runs in a
 * Worker). Only the locations are exposed, not the rest of the config. With no site config, or a
 * file that fails to resolve, it serves an empty set, so the block renders an editor placeholder
 * and the build does not fail. The config is a watch file, so an edit reaches a dev server.
 */
function virtualOrganizationPlugin(configPath: string | undefined, siteEnv: string) {
  return {
    name: '@getvitops/astro:virtual-organization',
    resolveId(id: string) {
      return id === ORGANIZATION_ID ? RESOLVED_ORGANIZATION_ID : null;
    },
    load(this: { addWatchFile?: (id: string) => void } | void, id: string) {
      if (id !== RESOLVED_ORGANIZATION_ID) return null;
      let data: { defaultLocale: string; locations: Record<string, unknown> } = {
        defaultLocale: 'en',
        locations: {},
      };
      if (configPath) {
        this?.addWatchFile?.(configPath);
        try {
          const cfg = resolveConfig(JSON.parse(readFileSync(configPath, 'utf8')), siteEnv);
          data = {
            defaultLocale: cfg.site.defaultLocale,
            locations: cfg.organization?.locations ?? {},
          };
        } catch {
          // Serve the empty set: the block says why it is empty, and a build must not fail here.
        }
      }
      return `export default ${JSON.stringify(data)};`;
    },
  };
}

const REVIEWS_ID = 'virtual:getvitops/reviews';
const RESOLVED_REVIEWS_ID = `\0${REVIEWS_ID}`;

/**
 * The committed `.vitops/reviews.json` cache as a build-time import, for server-rendered
 * components that cannot read the filesystem (the EmDash `vitops_reviews` block runs in a
 * Worker — and, with pages prerendered, inside the Cloudflare adapter's local workerd).
 *
 * **An absent or unusable file serves an EMPTY cache, never an error.** A fresh scaffold has
 * no `.vitops/reviews.json` (nothing has run `vitops reviews` yet) and a build must not fail
 * for it; the block renders an editor placeholder instead. `readCache` already treats a
 * corrupt or wrong-version file as absent, which is the same rule — the failure is silent
 * here only because the consumer of this module reports it.
 *
 * Read in `load`, not at plugin construction, and the file is registered as a watch file, so
 * a dev server picks up a re-run of `vitops reviews` without a restart.
 */
function virtualReviewsPlugin(root: string) {
  const path = resolve(root, REVIEWS_CACHE_PATH);
  return {
    name: '@getvitops/astro:virtual-reviews',
    resolveId(id: string) {
      return id === REVIEWS_ID ? RESOLVED_REVIEWS_ID : null;
    },
    load(this: { addWatchFile?: (id: string) => void } | void, id: string) {
      if (id !== RESOLVED_REVIEWS_ID) return null;
      this?.addWatchFile?.(path);
      const cache = readReviewsCache(path) ?? { version: 1, locations: {} };
      return `export default ${JSON.stringify(cache)};`;
    },
  };
}

/** Defaults live here so the component and the integration can't drift. */
const ICON_DEFAULTS = {
  ui: 'fa7-solid',
  brand: 'simple-icons',
  sprite: '/vitops/icons.svg',
  scan: ['src'],
} as const;

/**
 * Probe an optional icon integration so it can be registered for the consumer's
 * OWN `<Icon>` usage. Nothing here decides how our `<Icon />` renders — that is
 * `engine`, and it never needs a peer.
 */
/**
 * Indirection so the bundler can't resolve the specifier statically. See the
 * import site in the `tailwind` branch for why that matters.
 */
const TAILWIND_VITE = '@tailwindcss/vite';

async function probeIconPackage(name: 'astro-icon' | 'astro-iconset'): Promise<boolean> {
  try {
    await import(/* @vite-ignore */ name);
    return true;
  } catch {
    return false;
  }
}

/**
 * Does the file at `path` hold a site config rather than a bare design system?
 *
 * Swallows a missing or unparseable file and answers `false`: this only decides
 * whether the other options may default their paths to this one, and the real
 * read happens in the Vite plugin, which reports a parse error properly. Failing
 * the build here would turn "your JSON has a trailing comma" into an error about
 * an option the consumer never set.
 */
function readsAsConfig(path: string): boolean {
  try {
    return isConfig(JSON.parse(readFileSync(path, 'utf8')));
  } catch {
    return false;
  }
}

/** Whether the site config sets `site.webmanifest.installable`; false when absent or unreadable. */
function siteInstallable(root: string, siteInput: string | undefined, siteEnv?: string): boolean {
  if (!siteInput) return false;
  try {
    const cfg = resolveConfig(
      JSON.parse(readFileSync(resolve(root, siteInput), 'utf8')),
      siteEnv ?? 'production',
    );
    return cfg.site.webmanifest?.installable === true;
  } catch {
    return false;
  }
}

/** Whether the site config sets `site.icons.sprite` — the fact that makes the generator emit icons.svg. */
function siteWantsSprite(root: string, siteInput: string | undefined, siteEnv?: string): boolean {
  if (!siteInput) return false;
  try {
    const cfg = resolveConfig(
      JSON.parse(readFileSync(resolve(root, siteInput), 'utf8')),
      siteEnv ?? 'production',
    );
    return Boolean((cfg.site.icons as { sprite?: boolean } | undefined)?.sprite);
  } catch {
    return false;
  }
}

/**
 * A standalone page hosting `<wc-theme-editor>`, for a host that cannot load the
 * framework CSS itself (the EmDash admin embeds this in an iframe, so the design
 * system never touches the admin's own styles). `?save=<url>` supplies the save
 * endpoint, which is the host's to name, not this integration's.
 */
function writeEditorHost(dest: string): void {
  mkdirSync(dest, { recursive: true });
  writeFileSync(
    join(dest, 'design-system-editor.html'),
    `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Design system editor</title>
<link rel="stylesheet" href="/vitops/editor.css">
</head>
<body>
<script type="module">
  await import('/vitops/editor.js');
  const el = document.createElement('wc-theme-editor');
  el.setAttribute('manifest', '/vitops/design-manifest.json');
  const save = new URLSearchParams(location.search).get('save');
  if (save && save.startsWith('/')) el.setAttribute('save-endpoint', save);
  document.body.append(el);
</script>
</body>
</html>
`,
  );
}

/**
 * Add `modulepreload` hints for each prerendered page's `<wc-*>` elements. Returns the number of
 * pages changed. A build without the manifest (an older core) is left alone.
 */
function preloadElementsInBuild(clientDir: string): number {
  const manifestFile = join(clientDir, 'vitops', 'elements', 'manifest.json');
  if (!existsSync(manifestFile)) return 0;
  const manifest = JSON.parse(readFileSync(manifestFile, 'utf8')) as ElementManifest;
  let changed = 0;
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) walk(path);
      else if (entry.name.endsWith('.html')) {
        const html = readFileSync(path, 'utf8');
        const next = injectElementPreloads(html, manifest, '/vitops');
        if (next !== html) {
          writeFileSync(path, next);
          changed++;
        }
      }
    }
  };
  walk(clientDir);
  return changed;
}

export default function vitops(opts: GetvitopsOptions = {}): AstroIntegration {
  // Decided in `astro:config:setup` (need the resolved format and the command), read in
  // `astro:build:done`.
  let purgeCss = false;
  let pageCss = false;
  let preloadElements = false;
  return {
    name: '@getvitops/astro',
    hooks: {
      'astro:config:setup': async ({ command, config, updateConfig, injectScript, logger }) => {
        const root = fileURLToPath(config.root);
        const publicDir = fileURLToPath(config.publicDir);
        const webComponents = opts.webComponents !== false;
        preloadElements = command === 'build' && webComponents && opts.componentLoading !== 'eager';
        // Validated here so a typo fails the build instead of silently loading the wrong set.
        const polyfills = resolvePolyfills(opts.polyfills);
        if (opts.polyfills && !webComponents)
          logger.warn('polyfills has no effect with `webComponents: false` (no bundle to load).');
        const editor = opts.editor === true;
        if ((editor || opts.editorManifest) && !opts.css)
          logger.warn(
            'editor/editorManifest needs a `css` config — it reads design-manifest.json.',
          );
        if (opts.legal && !opts.css)
          logger.warn(
            'legal: needs a `css` config — the generation runs in the Vite plugin that `css` ' +
              'registers. Run `npx vitops legal` instead if you do not use `css`.',
          );
        if (opts.media && !opts.css)
          logger.warn(
            'media: needs a `css` config — the encoding runs in the Vite plugin that `css` ' +
              'registers. Run `npx vitops media` instead if you do not use `css`.',
          );
        // Where the site config is, if there is one. `css.input` counts when it
        // is itself a site config — that is the common setup once a consumer
        // keeps their tokens inside `company.json`, and making every option
        // repeat the path is exactly the friction this is meant to remove.
        // The effective path, default included, so the answer matches what the
        // Vite plugin will actually read rather than only covering the case
        // where the option was written out.
        const cssInput = opts.css ? (opts.css.input ?? 'design-system.json') : undefined;
        const siteInput =
          opts.site?.input ??
          (cssInput != null && readsAsConfig(resolve(root, cssInput)) ? cssInput : undefined);
        if (opts.site && !opts.css)
          logger.warn(
            'site: needs a `css` config — it is read during generation, which runs in the Vite ' +
              'plugin that `css` registers. Without it the site config changes nothing here.',
          );
        // Astro's `site` is where block images learn which origin they may transform
        // (`BlockImage` reads `Astro.site`; a prerender's own origin is localhost, so without
        // this a page silently ships the full-size original). Derive it for builds only, never
        // overriding a `site` the project set, and never touching `emdash({ siteUrl })`, which
        // also becomes the passkey origin.
        if (command === 'build' && !config.site) {
          const siteEnv = opts.site?.siteEnv ?? 'production';
          const found = resolveSiteOrigin({
            env: process.env.EMDASH_SITE_URL,
            siteEnv,
            ...(siteInput ? readSiteOriginFacts(resolve(root, siteInput), siteEnv) : {}),
          });
          if (found) {
            updateConfig({ site: found.origin });
            logger.info(`site: ${found.origin} (from ${SITE_ORIGIN_LABEL[found.source]})`);
          }
        }
        // `legal` only needs its own `input` when it points somewhere other than
        // the site config; the two are almost always the same file.
        const legalInput = opts.legal?.input ?? siteInput;
        if (opts.legal && !legalInput)
          throw new Error(
            '[vitops] legal: needs `legal.input` (a site config path), the top-level `site` ' +
              'option, or a `css.input` that is itself a site config.',
          );
        // See i18n.ts's own docblock for why this is a warning, not the hard
        // error a consent contradiction gets: either side can legitimately be
        // configured without the other.
        if (siteInput) {
          const siteLocales = readSiteLocales(
            resolve(root, siteInput),
            opts.site?.siteEnv ?? 'production',
          );
          // A bilingual site gets Astro i18n routing from `site.locales`, unless the project wrote
          // its own block, which is then only checked against it.
          const derived =
            config.i18n || opts.site?.i18n === false ? undefined : astroI18nFromSite(siteLocales);
          if (derived) {
            updateConfig({ i18n: derived });
            logger.info(
              `i18n: ${derived.locales.join(', ')} from site.locales (default ${derived.defaultLocale})`,
            );
          }
          for (const warning of localeConsistencyWarnings(siteLocales, config.i18n))
            logger.warn(warning);
          // The default-text language for server-rendered components (`ui-strings.ts`): a page
          // with no Astro i18n locale falls back to `site.defaultLocale`, not English.
          if (siteLocales?.defaultLocale)
            injectScript(
              'page-ssr',
              `globalThis[${JSON.stringify(DEFAULT_LOCALE_GLOBAL)}] = ${JSON.stringify(siteLocales.defaultLocale)};`,
            );
        }
        // `site.seo` is the source; `vitops({ seo })` overrides it field by field (ADR-0002).
        const seoDefaults = mergeSeoDefaults(
          siteInput
            ? readSiteSeo(resolve(root, siteInput), opts.site?.siteEnv ?? 'production')
            : {},
          opts.seo,
        );
        // A config that only supplies the organization name (so a site name) is not "seo
        // configured"; warn only when the site actually asked for <Seo /> defaults.
        if (opts.seo || Object.keys(seoDefaults).some((k) => k !== 'siteName')) {
          // Warn once here rather than letting every page silently drop its
          // canonical — a missing absolute URL is invisible in the output.
          if (!config.site)
            logger.warn(
              'seo: needs the `site` astro.config option (your deployed URL) — without it <Seo /> ' +
                'omits canonical, og:url and any relative og:image rather than guessing an origin.',
            );
          // Only an explicit `seo` option says `<Seo />` is wanted. Config-derived defaults do
          // not: `site.seo` also feeds indexing and robots, and `environments.*.robots` alone makes
          // the defaults non-empty, so keying this on them made the stock template warn about a
          // component it never renders.
          if (opts.seo && config.integrations.some((i) => i.name === 'emdash'))
            logger.warn(
              'seo: emdash() is registered, and its <EmDashHead> emits the same title/description/' +
                'canonical/og tags from the CMS. Use one or the other — rendering both duplicates ' +
                'every tag. Drop the `seo` option to let <EmDashHead> own them.',
            );
        }
        // Analytics + consent are resolved here rather than in the component:
        // resolveAnalytics is pure, its warnings belong beside the others, and
        // step 2 needs to know whether the consent bundle has to be copied.
        //
        // The site config supplies defaults for both, and a genuine
        // contradiction fails the build — see `readSiteConsentTracking`.
        const siteConsent = siteInput
          ? readSiteConsentTracking(resolve(root, siteInput), opts.site?.siteEnv ?? 'production')
          : null;
        if (siteConsent) {
          const conflicts = consentTrackingConflicts(siteConsent, opts, siteInput as string);
          if (conflicts.length)
            throw new Error(
              `vitops: the site config and the integration options disagree about consent.\n\n` +
                conflicts.map((c) => `  • ${c}`).join('\n\n'),
            );
        }
        const consentEnabled =
          opts.consent !== undefined ? !!opts.consent : !!siteConsent?.consentEnabled;
        // A `categories` list the notice already states is the banner's row set: the two must
        // agree, and the notice is the document a regulator reads. An explicit `categories` in an
        // object option still wins; the rest of the object no longer discards the config's list.
        const consentOpts = mergeConsentOptions(opts.consent, siteConsent?.categories);
        // The providers the config declares are the tags that load; an option adds or overrides.
        const analyticsOpts = mergeAnalytics(
          siteInput
            ? readSiteAnalytics(resolve(root, siteInput), opts.site?.siteEnv ?? 'production')
            : {},
          opts.analytics,
        );
        const analytics = resolveAnalytics(analyticsOpts, { consent: consentEnabled });
        // What the banner *can* ask, not what it will. Since `<wc-consent>` reveals
        // only the rows something has demanded and the visitor hasn't answered, an
        // unused row costs a hidden `<label>` and nothing else — so the default is
        // deliberately wider than what we can detect. `analytics` covers
        // consumer-authored `data-consent` markup (an A/B split, an embed) that no
        // build-time scan can see; `preferences` covers core's own
        // `<wc-color-scheme-toggle>`, which demands it when a scheme is picked.
        //
        // This used to be a guess standing in for a fact — falling back to
        // `['analytics']` and then showing that banner to everyone. The runtime now
        // has the fact, so this only has to be generous enough not to be in its way.
        // `marketing` is the one that isn't free: it is the category a visitor is
        // most likely to read as "this site advertises at me", so it is offered
        // only when something configured actually needs it — a tag that says so,
        // or attribution capture, which demands it at runtime the moment someone
        // arrives on an ad click. This is the build-time half of that pair: the
        // banner must have a row for the category the capture script will ask for.
        const trackingOpts: GetvitopsTrackingOptions | undefined =
          opts.tracking === true
            ? { enabled: true }
            : opts.tracking ||
              // `site.tracking` is what the cookie notice already discloses `_ac`
              // from, so reading it here is what makes the two halves agree by
              // default instead of by hand.
              (siteConsent?.tracking?.enabled ? siteConsent.tracking : undefined);
        // Ad properties come from the site config, not an integration option — the
        // ad account is a fact about the site, and `vitops ads setup`, `ads lint`
        // and the cookie notice read the same block. Resolved before the categories
        // are chosen, because a pixel is a `marketing` demand and the banner must
        // have a row for it.
        const adsConfig = siteInput
          ? readSiteAds(resolve(root, siteInput), opts.site?.siteEnv ?? 'production')
          : null;
        const turnstile = siteInput
          ? readSiteTurnstile(resolve(root, siteInput), opts.site?.siteEnv ?? 'production')
          : { siteKey: null, required: true, contact: { phone: null, email: null } };
        const requester = siteInput
          ? readSiteConsentRequester(resolve(root, siteInput), opts.site?.siteEnv ?? 'production')
          : null;
        if (requester?.missing.length)
          logger.warn(
            `site.campaigns collects email sign-ups, but a request for consent must say who is asking ` +
              `and how to reach them (SOR/2012-36, s. 4). Set: ${requester.missing.join('; ')}.`,
          );
        const experimentsConfig = siteInput
          ? readSiteExperiments(resolve(root, siteInput), opts.site?.siteEnv ?? 'production')
          : null;
        const detectedCategories = consentCategories([
          ...analytics.tags,
          ...resolveAds(adsConfig?.properties, { consent: consentEnabled, enabled: true }).tags,
        ]);
        const defaultCategories: OptionalConsentCategory[] = ['analytics', 'preferences'];
        const trackingCategory = trackingOpts?.enabled
          ? (trackingOpts.category ?? 'marketing')
          : null;
        if (detectedCategories.includes('marketing') || trackingCategory === 'marketing')
          defaultCategories.push('marketing');
        const offeredCategories: OptionalConsentCategory[] =
          consentOpts.categories ?? defaultCategories;
        for (const warning of analytics.warnings) logger.warn(warning);

        const tracking = resolveTracking(trackingOpts, {
          consent: consentEnabled,
          consentCategories: offeredCategories,
        });
        for (const warning of tracking.warnings) logger.warn(warning);
        // The capture script beacons `tel:` conversions at a fixed path, but the
        // route that answers it is the consumer's to write. Nothing connected
        // the two: a missing or differently-named route means every beacon 404s
        // and conversions vanish with no error on either side. The route file is
        // a build-time fact, so this is checkable.
        if (tracking.enabled && !hasConversionRoute(root)) {
          logger.warn(
            `tracking is on, so the capture script beacons \`tel:\` conversions to ` +
              `${TRACKING_ENDPOINT}, but no route answers that path. Add ` +
              `\`src/pages/api/track.ts\` exporting \`createConversionRoute(...)\` from ` +
              `\`@getvitops/astro/routes\` — otherwise every call conversion is silently lost.`,
          );
        }
        // The same "config asserts a fact nothing implements" gap Turnstile hit:
        // `site.crm` names a provider, but nothing writes to it unless a route
        // passes the `crm` option to `createConversionRoute()`.
        if (
          siteInput &&
          siteCrmEnabled(resolve(root, siteInput), opts.site?.siteEnv ?? 'production') &&
          !hasConversionRoute(root)
        ) {
          logger.warn(
            `site.crm is configured, but no route answers ${TRACKING_ENDPOINT}. Add ` +
              `\`src/pages/api/track.ts\` exporting \`createConversionRoute({ crm: {...}, ... })\` ` +
              `from \`@getvitops/astro/routes\` — otherwise submissions never reach the CRM.`,
          );
        }
        // Same gap for email-list signups: `site.campaigns` subscribes nobody unless a route
        // passes the `campaigns` option to `createConversionRoute()`.
        if (
          siteInput &&
          siteCampaignsEnabled(resolve(root, siteInput), opts.site?.siteEnv ?? 'production') &&
          !hasConversionRoute(root)
        ) {
          logger.warn(
            `site.campaigns is configured, but no route answers ${TRACKING_ENDPOINT}. Add ` +
              `\`src/pages/api/track.ts\` exporting \`createConversionRoute({ campaigns: {...}, ... })\` ` +
              `from \`@getvitops/astro/routes\` — otherwise nobody is ever subscribed.`,
          );
        }

        // Resolved a second time, now against the categories the banner will
        // actually offer and this environment's switch, so its warnings are about
        // the build that ships rather than the probe above.
        const ads = resolveAds(adsConfig?.properties, {
          consent: consentEnabled,
          consentCategories: offeredCategories,
          enabled: adsConfig?.enabled ?? true,
        });
        for (const warning of ads.warnings) logger.warn(warning);

        // `legalInput`, not `opts.legal.input` — the path is now a cascade
        // (explicit legal input → `site.input` → a `css.input` that reads as a
        // site config), so a consumer who declares `legal: {}` and lets it fall
        // through still gets the disclosure check rather than skipping it.
        if (opts.analytics && legalInput) {
          const undisclosed = undisclosedProviders(resolve(root, legalInput), opts.analytics);
          if (undisclosed.length)
            logger.warn(
              `analytics: ${undisclosed.join(', ')} ${undisclosed.length === 1 ? 'is' : 'are'} ` +
                "configured here but absent from your site config's `analytics` block, so the " +
                'cookie notice `legal` generates will not disclose ' +
                `${undisclosed.length === 1 ? 'it' : 'them'}. Add ` +
                `${undisclosed.map((k) => SITE_CONFIG_KEYS[k]).join(', ')} to ${legalInput}.`,
            );
        }

        const hasManifest = !!(opts.favicon?.name && opts.favicon?.themeColor);
        let hasSvg = false;

        // 1. Favicons + manifest → public/
        if (opts.favicon) {
          const source = resolve(root, opts.favicon.source);
          hasSvg = source.endsWith('.svg');
          await generateFavicons({
            source,
            outputDir: publicDir,
            ...(opts.favicon.lowResSource
              ? { lowResSource: resolve(root, opts.favicon.lowResSource) }
              : {}),
            // Also the manifest's `background_color`. The maskable outputs are
            // composited onto it, so the raster and the manifest agree.
            ...(opts.favicon.backgroundColor
              ? { backgroundColor: opts.favicon.backgroundColor }
              : {}),
          });
          if (opts.favicon.name && opts.favicon.themeColor) {
            await writeFaviconManifest(publicDir, {
              name: opts.favicon.name,
              themeColor: opts.favicon.themeColor,
              installable:
                opts.webmanifest?.installable ??
                siteInstallable(root, siteInput, opts.site?.siteEnv),
              ...(opts.favicon.backgroundColor
                ? { backgroundColor: opts.favicon.backgroundColor }
                : {}),
            });
          }
          logger.info('generated favicons + manifest → public/');
        }

        // 1b. Webfonts → Astro's `fonts:` config (+ <Font /> data for <Head />)
        let headFonts: HeadFont[] = [];
        // `site.fonts` is a declaration of intent, so leaving the option unset must
        // not silently drop it: no @font-face, no preload and no warning was the
        // failure. An explicit `fonts: false` still opts out. A config that fails to
        // resolve is left to the css pass to report, with its field paths.
        let fontsOpt = opts.fonts;
        if (fontsOpt === undefined && siteInput) {
          try {
            const cfg = resolveConfig(
              JSON.parse(readFileSync(resolve(root, siteInput), 'utf8')),
              opts.site?.siteEnv ?? 'production',
            );
            if ((cfg.site.fonts ?? []).length > 0) {
              fontsOpt = true;
              logger.info(
                `fonts: ${siteInput} declares site.fonts, so webfonts are on (pass fonts: false to opt out)`,
              );
            }
          } catch {
            // reported by the css pass
          }
        }
        if (fontsOpt) {
          const given: GetvitopsFontsOptions = Array.isArray(fontsOpt)
            ? { families: fontsOpt }
            : typeof fontsOpt === 'string'
              ? { input: fontsOpt }
              : fontsOpt === true
                ? {}
                : fontsOpt;
          // `fonts: true` (or an options object with no `input`) reads the site
          // config's own `fonts` array — one place to declare a family, next to
          // the rest of the site's facts. That config is wherever it is: the
          // `site` option, or `css.input` when it is one.
          const o: GetvitopsFontsOptions = {
            ...given,
            ...(given.input == null && given.families == null && siteInput
              ? { input: siteInput, ...(opts.site?.siteEnv ? { siteEnv: opts.site.siteEnv } : {}) }
              : {}),
          };
          const declared: SiteFont[] = [];
          if (o.input) {
            // resolveConfig validates and throws with field paths, so a typo'd
            // provider fails the build here rather than resolving to a fallback stack.
            const cfg = resolveConfig(
              JSON.parse(readFileSync(resolve(root, o.input), 'utf8')),
              o.siteEnv ?? 'production',
            );
            declared.push(...(cfg.site.fonts ?? []));
          }
          declared.push(...(o.families ?? []));

          if (declared.length === 0) {
            logger.warn(
              'fonts: nothing declared — no webfonts will load. Add families, or drop the option.',
            );
          } else {
            // A user-level `fonts:` is already on `config` here; another integration's
            // is not (its updateConfig may not have run yet). Astro concatenates the
            // arrays, and two entries on one variable means the last wins silently —
            // so flag the half we can actually see.
            const existing = new Set(
              ((config as { fonts?: { cssVariable?: string }[] }).fonts ?? []).map(
                (f) => f.cssVariable,
              ),
            );
            const { fonts, head } = resolveFonts(declared);
            for (const f of head)
              if (existing.has(f.cssVariable))
                logger.warn(
                  `fonts: ${f.cssVariable} is already declared in your astro.config \`fonts\` ` +
                    'array. Astro resolves one family per variable, so one of the two will be ' +
                    'dropped — remove it from one place.',
                );
            updateConfig({ fonts });
            headFonts = head;
            const preloaded = head.filter((f) => f.preload !== false).length;
            logger.info(
              `fonts: ${fonts.length} famil${fonts.length === 1 ? 'y' : 'ies'} registered ` +
                `via Astro's Fonts API (${preloaded} preloaded) — <Head /> emits <Font /> for each`,
            );
          }
        }

        // 2. Web-component bundles → public/vitops/
        //
        // `consent.js` is copied independently of `webComponents`: the gate is
        // what decides whether third-party tags run, so a site that turned the
        // element runtime off and still asked for consent must not silently lose
        // it — that failure mode is tags loading for everyone.
        const consentRuntime = consentEnabled || analytics.needsRuntime;
        if (webComponents || consentRuntime) {
          const corePkg = fileURLToPath(import.meta.resolve('@getvitops/core/package.json'));
          const coreDist = join(dirname(corePkg), 'dist');
          const dest = join(publicDir, 'vitops');
          if (existsSync(coreDist)) {
            // Both entries are always copied (`elements.js` is a few hundred bytes of imports): the
            // EmDash `fragments` mode picks its own, and the two must not have to agree.
            const bundles = webComponents
              ? ['polyfills.js', 'deferred.js', 'loader.js', 'elements.js', 'elements', 'chunks']
              : [];
            // `chunks/` replaced `polyfills/` as the shared-chunk folder; do not leave a stale copy.
            rmSync(join(dest, 'polyfills'), { recursive: true, force: true });
            if (consentRuntime) bundles.push('consent.js');
            if (editor || opts.editorManifest) bundles.push('editor.js');
            for (const f of bundles) {
              const src = join(coreDist, f);
              if (existsSync(src)) cpSync(src, join(dest, f), { recursive: true });
            }
            if (opts.editorManifest) writeEditorHost(dest);
            logger.info('copied web-component bundles → public/vitops/');
          } else {
            logger.warn(
              `@getvitops/core dist not found (${coreDist}); run build:core. Skipping WC copy.`,
            );
          }
        }

        // 3. Sitemap — opt-in, delegated to the official @astrojs/sitemap.
        //
        // Registered through updateConfig rather than imported at module scope,
        // because the package is an optional peer. Astro core has no
        // addIntegration() (that is Starlight's plugin API), but appending here is
        // supported: runHookConfigSetup re-reads `integrations.length` each
        // iteration and assigns the merged array back onto the settings, and
        // @astrojs/sitemap declares no `astro:config:setup` hook at all — only
        // config:done / routes:resolved / build:done, which all run afterwards.
        //
        // Runs before the virtual head module so <Head /> can link the result.
        let sitemapHref: string | null = null;
        if (opts.sitemap) {
          const registered = config.integrations.map((i) => i.name);
          if (registered.includes('@astrojs/sitemap')) {
            logger.info(
              'sitemap: @astrojs/sitemap is already in your integrations — leaving yours in charge.',
            );
          } else if (registered.includes('emdash')) {
            // EmDash owns /sitemap.xml and dates every CMS entry itself. What it cannot list is
            // `src/pages` — see pages-sitemap.ts for why that gets its own file, and why the file
            // is not written when there is nothing to put in it.
            if (!config.site) {
              logger.warn(
                'sitemap: needs the `site` astro.config option (your deployed URL) — a sitemap ' +
                  'lists absolute URLs. Skipping.',
              );
            } else if (command === 'build') {
              const o = opts.sitemap === true ? undefined : opts.sitemap;
              await writePagesSitemap({
                root,
                publicDir,
                site: config.site,
                exclude: o?.exclude,
                customPages: o?.customPages,
                log: (m) => logger.info(`sitemap: ${m}`),
                warn: (m) => logger.warn(`sitemap: ${m}`),
              });
            }
          } else if (!config.site) {
            logger.warn(
              'sitemap: needs the `site` astro.config option (your deployed URL) — a sitemap lists ' +
                'absolute URLs. Skipping.',
            );
          } else {
            // Optional peer, loaded the same way as @tailwindcss/vite below.
            //
            // The import is cast because the option surface here is this package's
            // narrowed mirror, not @astrojs/sitemap's own `SitemapOptions`: the two
            // disagree on `serialize`'s entry type (upstream's `changefreq` is the
            // `EnumChangefreq` enum, ours the string union a consumer actually
            // wants to write). The shapes are identical at runtime — the value is
            // forwarded verbatim. Cast the module rather than widening the local to
            // `(o?: unknown)`, which is the wrong variance: a target accepting
            // `unknown` promises to accept *any* argument, which upstream doesn't.
            type SitemapFactory = (o?: GetvitopsSitemapOptions) => AstroIntegration;
            let sitemap: SitemapFactory;
            try {
              ({ default: sitemap } = (await import('@astrojs/sitemap')) as unknown as {
                default: SitemapFactory;
              });
            } catch {
              throw new Error(
                '[vitops] sitemap requires `@astrojs/sitemap` in your devDependencies — ' +
                  'install it, or drop the `sitemap` option.',
              );
            }
            if (config.output === 'server')
              logger.warn(
                "sitemap: output: 'server' — @astrojs/sitemap lists prerendered routes only, so " +
                  'on-demand pages are left out. Add `export const prerender = true` to the pages ' +
                  'you want indexed, or list them in `sitemap.customPages`.',
              );
            const sitemapOpts = opts.sitemap === true ? undefined : opts.sitemap;
            updateConfig({ integrations: [sitemap(sitemapOpts)] });
            sitemapHref = `/${sitemapOpts?.filenameBase ?? 'sitemap'}-index.xml`;
            logger.info(`sitemap registered → ${sitemapHref.slice(1)}`);
          }
        }

        // 3b. The IndexNow key file.
        //
        // Derived from the site config rather than an option of its own: the key
        // is already declared there for `vitops search notify`, and a second place to
        // write it is a second place for it to disagree. Nothing else is needed
        // to opt in — a config with `seo.indexing.indexNow.key` has, by saying so,
        // asked for the file that makes the key usable.
        //
        // Not a secret. IndexNow verifies host ownership by fetching this file
        // back, so publishing it *is* the mechanism.
        if (siteInput) {
          try {
            const cfg = resolveConfig(
              JSON.parse(readFileSync(resolve(root, siteInput), 'utf8')),
              opts.site?.siteEnv ?? 'production',
            );
            const key = cfg.site.seo?.indexing?.indexNow?.key;
            if (key) {
              mkdirSync(publicDir, { recursive: true });
              writeFileSync(join(publicDir, `${key}.txt`), `${key}\n`);
              logger.info(`IndexNow key file → public/${key}.txt`);
            }

            // 3c. robots.txt — the same environment.robots fact search notify's
            // noindex gate already reads. Unlike the key file, this is written
            // only if the consumer has not already placed one: today's
            // `RobotsSchema` is a single directive string, with no way to
            // express path-level rules (`Disallow: /admin`), so a hand-authored
            // file may carry more than the config can express and must not be
            // silently overwritten every build.
            //
            // Not on an EmDash site. EmDash serves `/robots.txt` from a route that reads its
            // own `staging` setting per database, so the stage worker is `Disallow: /` and
            // production is not, from the same code. A static `public/robots.txt` is served
            // before any route and would pin one answer into both workers: the stage copy
            // would be crawlable, or production would be blocked. One source per site.
            const robotsPath = join(publicDir, 'robots.txt');
            if (config.integrations.some((i) => i.name === 'emdash')) {
              if (existsSync(robotsPath))
                logger.warn(
                  'public/robots.txt shadows the robots.txt EmDash serves (which follows the ' +
                    "database's staging setting, so stage stays noindex). Delete it, and put " +
                    'extra rules in Settings → SEO → robots.txt instead.',
                );
            } else if (!existsSync(robotsPath)) {
              mkdirSync(publicDir, { recursive: true });
              writeFileSync(
                robotsPath,
                renderRobotsTxt(cfg, { env: opts.site?.siteEnv ?? 'production' }),
              );
              logger.info('robots.txt → public/robots.txt');
            }
          } catch (err) {
            // Never fatal. Every other consumer of this config validates it
            // loudly elsewhere in this hook; failing the build a second time,
            // here, would just bury the first message.
            logger.warn(`IndexNow key file / robots.txt skipped: ${(err as Error).message}`);
          }
        }

        // 4. Icons — resolve names centrally, and derive the bundle on a server build.
        //
        // Everything here has to finish BEFORE the updateConfig that appends the
        // icon integration, because an appended integration's own
        // astro:config:setup runs after this hook returns — it cannot be handed
        // options computed later. That is why the scan is synchronous rather than
        // deferred to the Vite plugin's buildStart, which runs far too late.
        let iconsData: IconsData | null = null;
        if (opts.icons) {
          const o: GetvitopsIconsOptions = opts.icons === true ? {} : opts.icons;
          const ui = o.ui ?? ICON_DEFAULTS.ui;
          const brand = o.brand ?? ICON_DEFAULTS.brand;
          const spriteHref = o.sprite ?? ICON_DEFAULTS.sprite;

          // Declared icons first. An unresolvable name here THROWS — it's a
          // config error, and generateIconInclude has always been loud about it.
          // `exactOptionalPropertyTypes` is on, so an optional key has to be
          // absent rather than explicitly undefined.
          const weightOpt = o.weight ? { weight: o.weight } : {};
          const include: Record<string, string[]> = o.include
            ? generateIconInclude({ ui, brand, ...weightOpt, ...o.include })
            : {};
          const add = (prefix: string, name: string) => {
            const list = (include[prefix] ??= []);
            if (!list.includes(name)) list.push(name);
          };

          // Then whatever the source actually references.
          const scanDirs = o.scan === false ? [] : (o.scan ?? [...ICON_DEFAULTS.scan]);
          const unresolved: string[] = [];
          const dynamic: { file: string; line: number; expr: string }[] = [];
          for (const dir of scanDirs) {
            const abs = resolve(root, dir);
            if (!existsSync(abs)) continue;
            const found = collectIconRefs(scanFiles(abs));
            dynamic.push(
              ...found.dynamic.map((d) => ({
                file: relative(root, d.file),
                line: d.line,
                expr: d.expr,
              })),
            );
            for (const name of found.names) {
              // Already qualified — group it under its own prefix verbatim.
              const colon = name.indexOf(':');
              if (colon > 0) {
                add(name.slice(0, colon), name.slice(colon + 1));
                continue;
              }
              // A scanned name that doesn't resolve only WARNS. It is far more
              // likely a local SVG (astro-icon reads src/icons/*.svg by bare
              // name) or a sprite id than a mistake, and a dev server that dies
              // on a typo in a template is worse than one that tells you.
              try {
                const q = resolveIcon(name, ui, weightOpt);
                add(q.slice(0, q.indexOf(':')), q.slice(q.indexOf(':') + 1));
              } catch {
                unresolved.push(name);
              }
            }
          }

          // `include` only matters where a bundle is at stake. astro-icon is
          // zero-config on a static build; passing a list there would trim
          // nothing and risk dropping a glyph the scan couldn't see.
          const wantsInclude = config.output !== 'static';
          if (dynamic.length && wantsInclude) {
            logger.warn(
              `icons: ${dynamic.length} icon name(s) are computed at runtime and cannot be ` +
                `bundled automatically:\n` +
                dynamic.map((d) => `  ${d.file}:${d.line}  ${d.expr}`).join('\n') +
                `\n  Declare them in \`icons.include\` (or set \`icons.scan: false\` to silence this).`,
            );
          }
          if (unresolved.length)
            logger.warn(
              `icons: ${unresolved.length} name(s) are not in the semantic map for '${ui}': ` +
                `${unresolved.join(', ')}. Left as-is — fine for a local src/icons/*.svg or a ` +
                `sprite id, a typo otherwise.`,
            );

          const engine: IconsData['engine'] = o.engine ?? 'inline';
          if (o.sprite && !opts.css)
            logger.warn(
              'icons: the sprite is written by the same pass that generates the CSS, so ' +
                '`sprite` without `css` produces no file. Add `css`, or run `vitops icons --sprite`.',
            );

          const registered = config.integrations.map((i) => i.name);
          const already = registered.find((n) => n === 'astro-icon' || n === 'astro-iconset');
          if (o.register === false) {
            logger.info('icons: register: false — resolving names only, not registering anything.');
          } else if (already) {
            // Only the registration is skipped. The resolver, the scan and the
            // sprite are not astro-icon's job, so they still run.
            logger.info(
              `icons: ${already} is already in your integrations — leaving yours in charge.`,
            );
          } else {
            // Registered for the consumer's OWN `<Icon>` (astro-icon's), and to
            // hand it the derived include. Independent of how ours renders —
            // `<Icon />` inlines from the collection and needs no integration —
            // so a missing package is silence, not an error.
            const pkg = (await probeIconPackage('astro-icon'))
              ? 'astro-icon'
              : (await probeIconPackage('astro-iconset'))
                ? 'astro-iconset'
                : null;
            if (pkg) {
              type IconFactory = (o?: Record<string, unknown>) => AstroIntegration;
              const { default: icon } = (await import(/* @vite-ignore */ pkg)) as unknown as {
                default: IconFactory;
              };
              updateConfig({ integrations: [icon(wantsInclude ? { include } : {})] });
              logger.info(
                wantsInclude
                  ? `icons: ${pkg} registered — bundling ${Object.values(include).flat().length} icon(s)`
                  : `icons: ${pkg} registered (output: 'static' — no include needed)`,
              );
            }
          }

          iconsData = {
            engine,
            root,
            ui,
            brand,
            weight: o.weight ?? null,
            overrides: o.overrides ?? {},
            sprite: engine === 'sprite' || o.sprite ? spriteHref : null,
          };
        }

        // 5. Virtual head module for <Head/>
        updateConfig({
          vite: {
            // `<Icon>` imports `@getvitops/generator/icons-sprite`, which imports `@iconify/utils`.
            // On the Cloudflare adapter `astro dev` evaluates the worker bundle in workerd, where
            // an un-prebundled CommonJS dependency fails with "module is not defined" on EVERY
            // route that reaches it (the build is unaffected: Rollup handles the interop). The
            // dev optimizer only discovers dependencies a site's own sources import, so one
            // reached through a package's `.astro` file, e.g. a plugin block that renders
            // `<ReviewCard>`, is never pre-bundled. Naming it here, relative to this package so
            // it resolves under pnpm's strict layout, fixes dev for every site using `<Icon>`.
            ssr: {
              optimizeDeps: { include: ['@getvitops/astro > @getvitops/generator/icons-sprite'] },
            },
            plugins: [
              virtualReviewsPlugin(root),
              virtualOrganizationPlugin(
                siteInput ? resolve(root, siteInput) : undefined,
                opts.site?.siteEnv ?? 'production',
              ),
              virtualIconsPlugin(
                iconsData ?? {
                  engine: 'none',
                  root,
                  ui: ICON_DEFAULTS.ui,
                  brand: ICON_DEFAULTS.brand,
                  weight: null,
                  overrides: {},
                  sprite: null,
                },
              ),
              virtualHeadPlugin({
                favicons: !!opts.favicon,
                faviconLinks: opts.favicon ? faviconLinks({ hasSvg, manifest: hasManifest }) : [],
                themeColor: opts.favicon?.themeColor ?? null,
                webComponents,
                componentLoading: opts.componentLoading ?? 'auto',
                darkOnly: opts.css?.systemColorScheme
                  ? false
                  : siteInput
                    ? readSiteDarkOnly(resolve(root, siteInput), opts.site?.siteEnv ?? 'production')
                    : false,
                polyfills,
                wcBase: '/vitops',
                editor,
                sitemap: sitemapHref,
                fonts: headFonts,
                site: config.site ?? null,
                seo: seoDefaults,
                analytics: analyticsOpts ?? {},
                consent: consentEnabled,
                consentCategories: offeredCategories,
                // A config-driven site has its cookie notice generated by `vitops legal`, and the
                // toolchain's convention puts it at `/cookies` (the file stem is `cookie-notice`;
                // the route is not). An explicit `policyUrl` always wins.
                consentPolicyUrl:
                  consentOpts.policyUrl ??
                  (consentEnabled && siteInput ? LEGAL_PATHS.cookies : null),
                consentRuntime,
                tracking: tracking.enabled
                  ? {
                      enabled: true,
                      category: tracking.category,
                      cookies: tracking.cookies,
                      abVariantCookie: experimentsConfig?.primaryCookie ?? null,
                      phoneNumbers: trackingOpts?.phoneNumbers ?? null,
                      googleCallTracking: !!adsConfig?.properties?.google?.callTracking,
                    }
                  : null,
                experiments: experimentsConfig?.experiments ?? {},
                matomoAbVariantDimensions: experimentsConfig?.matomoAbVariantDimensions ?? {},
                ads: adsConfig,
                turnstileSiteKey: turnstile.siteKey,
                turnstileRequired: turnstile.required,
                turnstileContact: turnstile.contact,
                consentRequester: requester
                  ? {
                      names: requester.names,
                      details: requester.details,
                      address: requester.address,
                      phone: requester.phone,
                      email: requester.email,
                    }
                  : null,
              }),
            ],
          },
        });

        // 6. CSS — generate + compile + auto-inject (consumer imports nothing).
        if (opts.css) {
          const format: StylesheetFormat = opts.css.format ?? 'tailwind';
          // Typed out above, but a plain-JS config reaches here unchecked and
          // would otherwise fail late with an unresolvable `styles.css` import.
          if ((format as string) === 'design')
            throw new Error(
              "[vitops] css.format: 'design' emits only DESIGN.md, not a stylesheet. " +
                'Run `npx vitops generate --format design --out .` for that file, and set ' +
                "css.format to 'tailwind' | 'css' | 'bricks' here.",
            );
          const out = opts.css.out ?? 'src/styles';
          const plugins = [
            vitopsPlugin({
              input: opts.css.input ?? 'design-system.json',
              ...(opts.css.theme != null ? { theme: opts.css.theme } : {}),
              format,
              out,
              // Mirrored inside the generate pass so the served copy can never be
              // missing on a cold start or stale after a config edit.
              ...(editor || opts.editorManifest ? { editorManifestDir: publicDir } : {}),
              // Same mirroring rule as the manifest: the bytes are produced by
              // this pass, so the copy belongs inside it rather than in the hook.
              //
              // Also when the SITE CONFIG asks for the sprite (`site.icons.sprite`):
              // that alone makes the generator write icons.svg, but only the `icons`
              // option used to mirror it, so the file was generated and never
              // served — `/vitops/icons.svg` fell through to the catch-all.
              ...(iconsData?.sprite || siteWantsSprite(root, siteInput, opts.site?.siteEnv)
                ? { spriteDir: publicDir }
                : {}),
              // Same reasoning: inside the pass, so the documents track the site
              // config in dev instead of going stale after the first build.
              ...(opts.legal ? { legal: { ...opts.legal, input: legalInput as string } } : {}),
              // Byte-producing, so it belongs in the pass rather than in this hook.
              // Its own cache makes a rebuild cheap; nothing here needs to gate it.
              ...(opts.media ? { media: opts.media } : {}),
              // Read during generation for the site-level facts the stylesheet
              // depends on — currently `designSystem.defaultColorScheme`, which decides
              // whether the colour layer carries a prefers-color-scheme block.
              ...(opts.site ? { site: opts.site } : {}),
              ...(opts.css.systemColorScheme != null
                ? { systemColorScheme: opts.css.systemColorScheme }
                : {}),
              // Tailwind skips node_modules; name the packages whose renderers use classes.
              ...(format === 'tailwind'
                ? {
                    sources: tailwindSources(resolve(root, out), (pkg) =>
                      createRequire(resolve(root, 'package.json')).resolve(`${pkg}/package.json`),
                    ),
                  }
                : {}),
            }),
          ];
          // Tailwind is an optional peer — only the `tailwind` format needs it,
          // so it's loaded here rather than imported at module scope. (The
          // plugin is typed against a newer vite than @getvitops/vite's peer;
          // the Plugin shapes are structurally compatible at runtime — Astro
          // forwards them verbatim — so bridge the two type identities.)
          //
          // The specifier goes through a constant, with `@vite-ignore`, for the
          // same reason `probeIconPackage` does it: a statically analysable
          // `import('@tailwindcss/vite')` makes the bundler FOLLOW the module
          // even on a `css`-format site that never reaches this branch, and the
          // chain ends at @tailwindcss/oxide's native `.node` binding, which it
          // cannot parse. That failed the whole build with an opaque
          // "stream did not contain valid UTF-8" — for a site not using Tailwind
          // at all. `optional peer` has to mean optional to the bundler too.
          if (format === 'tailwind') {
            let tailwindcss: () => unknown[];
            try {
              ({ default: tailwindcss } = (await import(
                /* @vite-ignore */ TAILWIND_VITE
              )) as unknown as { default: () => unknown[] });
            } catch {
              throw new Error(
                "[vitops] css.format: 'tailwind' requires `tailwindcss` and `@tailwindcss/vite` " +
                  'in your devDependencies — install them, or switch to css.format: ' +
                  "'css' for the standalone bundle.",
              );
            }
            plugins.push(...(tailwindcss() as unknown as typeof plugins));
          }
          // `never`: with Astro 7.4's `DeepPartial<AstroConfig>`, comparing the plugin array against
          // Vite's `PluginOption` blows TypeScript's instantiation depth (TS2321). The array is
          // built from real Vite plugins above, so the cast loses nothing a check would catch.
          updateConfig({ vite: { plugins: plugins as never } });
          const cssFile = format === 'tailwind' ? 'tailwind.css' : 'styles.css';
          purgeCss =
            command === 'build' &&
            opts.css.purge !== false &&
            process.env.VITOPS_PURGE_CSS !== '0' &&
            format !== 'bricks';
          pageCss =
            command === 'build' &&
            opts.css.pageCss !== false &&
            process.env.VITOPS_PAGE_CSS !== '0' &&
            format === 'tailwind';
          if (opts.css.inject !== false) {
            const cssPath = resolve(root, out, cssFile);
            injectScript('page-ssr', `import ${JSON.stringify(cssPath)};`);
            logger.info(`design-system CSS (${format}) auto-injected from ${out}/${cssFile}`);
          } else {
            logger.info(
              `design-system CSS (${format}) generated at ${out}/${cssFile} (inject: false — import it from your layout)`,
            );
          }
        }
      },
      'astro:build:done': async ({ dir, logger }) => {
        if (preloadElements) {
          const n = preloadElementsInBuild(fileURLToPath(dir));
          if (n) logger.info(`modulepreload hints added to ${n} page(s)`);
        }
        const kb = (n: number) => `${(n / 1024).toFixed(1)}KB`;
        // Before the purge: it splits the original sheets, which on-demand routes keep linking.
        if (pageCss) {
          const { buildPageCss } = await import('@getvitops/utils/purge');
          for (const r of buildPageCss({ clientDir: fileURLToPath(dir) }))
            logger.info(
              `page CSS for ${r.href}: core ${kb(r.coreBytes)} + per-page patterns from ${kb(r.patternBytes)} (full ${kb(r.full)})`,
            );
        }
        if (!purgeCss) return;
        const { purgeBuildOutput } = await import('@getvitops/utils/purge');
        const reports = await purgeBuildOutput({ clientDir: fileURLToPath(dir) });
        for (const r of reports) logger.info(`purged ${r.href}: ${kb(r.before)} -> ${kb(r.after)}`);
      },
    },
  };
}
