# Vitops toolchain changelog

Release notes for the `@getvitops/*` packages — what changed, what broke, and how to migrate.

`@getvitops/core`, `generator`, `utils`, `cli`, `vite` and `astro` share **one version**: they are
released together and are only supported in matching versions (the generator embeds a snapshot of
core's CSS and web-component bundles, and the Astro integration copies the _installed_ core's
bundles into your `public/` — mixing versions can leave the CSS and the components disagreeing).
`@getvitops/emdash` and `@getvitops/create` version independently.

Per-package detail — including every release before 0.7.0 — ships with each package:
`node_modules/@getvitops/<pkg>/CHANGELOG.md`.

## 9.0.0-alpha.21 (+ `@getvitops/emdash` 2.0.0-alpha.23, `@getvitops/create` 0.9.0-alpha.17) — alpha channel

Prerelease on the `alpha` dist-tag; not on `latest`. The themes: segmented tabs and a round of tab layout fixes, one masthead offset variable (`--top-offset`) instead of two, a canonical-host redirect in `vitops domain setup`, and onboarding fixes from review of the campaigns and hosting commands. **No consumer-facing change in `@getvitops/vite`** beyond the `fixed` version bump, and none in `@getvitops/config` beyond two corrected field descriptions (`site.chrome.masthead.height` / `inset` now name `--top-offset`). `@getvitops/skills` is not released. Generated tokens are unchanged.

**Breaking / behaviour changes**

- **`--header-offset` is gone** (`@getvitops/core`, **all formats**). It was a second name for `--top-offset`, which a sticky or fixed `.masthead` sets. **Migration:** a page that set `--header-offset` by hand for a header that is not a `.masthead` sets `--top-offset` instead; a page with a pinned `.masthead` needs nothing. Not reachable by `vitops lint --fix`, which rewrites `var(--…)` references, and the usual use here is a declaration.
- **`site.domains.canonical` must be `https:` with no path, query or port** (`@getvitops/generator`'s `validateConfig`). It is now also the site's primary hostname (see Added). **Migration:** change an `http://` canonical to `https://`, and drop any path (`https://example.com/en` becomes `https://example.com`).
- **`HostingSetup.devResources` is now `resources`, and required** (`@getvitops/utils/hosting` API only; no CLI or config change). **Migration:** a caller of `plan()` passes `resources: true`. In JavaScript the old key is silently ignored and D1 and R2 are skipped, so search for it. It shipped in 9.0.0-alpha.17 without a note. Not a `vitops lint --fix` case: it is TypeScript, not a class or token.
- **`@getvitops/emdash` peers on `@getvitops/astro` and `@getvitops/core` `>=9.0.0-alpha.21`**, the release that adds `<Tabs variant>`. Update the toolchain packages together.

**Added**

- **Segmented tabs** (`@getvitops/core` **all formats**, `@getvitops/astro`, `@getvitops/emdash`). `<Tabs variant="segmented">`, or `tabs--segmented` on a hand-written `<wc-tabs class="tabs">`, draws the tab list as one joined button bar built from `.group-inline` / `.group-block` and `.bordered`. EmDash's Tabs block gains a "Tab style" setting; existing blocks stay underlined.
- **`vitops domain setup` redirects the www/apex twin and plain HTTP to the canonical host** (`@getvitops/cli`, `utils`) with one Cloudflare Redirect Rule (`ref: vitops_canonical_host`), once the site is live on its domain. It patches only its own rule, gives a twin host with no records a proxied `AAAA 100::` placeholder, warns when the canonical host changes, and `domain check` exits 1 when the rule is missing. The bootstrap session token now includes Zone > Single Redirect > Edit; a hand-made `CLOUDFLARE_API_TOKEN` needs it too. `@getvitops/create`'s `SETUP.html` and setup skill gain the step.
- **`--navshell-sticky-gap`** (`@getvitops/core`, **all formats**, default `1rem`): the space between `--top-offset` and the navshell's pinned aside.

**Fixed**

- **Tailwind only: anchors and focused elements clear a pinned masthead** (`@getvitops/generator`). The Tailwind output never carried `global.css`'s `html { scroll-padding-block-start: var(--top-offset) }`; it is now emitted in Tailwind's `@layer base`. Other `global.css` rules, including the forced-colors focus ring, are still missing from Tailwind builds and are tracked for a later release.
- **An EmDash block anchor no longer lands twice the masthead's height down the page** (`@getvitops/core`, **all formats**). `.block-anchor` now adds only `--block-anchor-offset` (default `0px`) on top of the scroll padding.
- **`.sticky-sidebar` and `.sticky-nav` stick below a pinned masthead** (`@getvitops/core`, **all formats**): their defaults start from `--top-offset`.
- **Tabs** (`@getvitops/core`, **all formats**): inactive panels no longer push the selected one down, the list no longer shows a vertical scrollbar, the focus ring is square, a panel's first block takes no gap after the hidden heading, vertical labels start-align, and the selected tab keeps its `Highlight` indicator in forced-colors mode. No markup or API change.
- **The theme editor applies non-colour edits to every scheme** (`@getvitops/core`, editor bundle only): only colour is per-scheme, as in the saved design system. Dark-only overrides stored by an earlier version are discarded on load.
- **Onboarding commands** (`@getvitops/cli`, `utils`):
  - **Worker secrets:** they reach every worker of the `--input` config, including a `dev-main` site's `-dev` worker, which since prod-first had the Turnstile site key but no secret.
  - **`campaigns setup`:** it creates Google contact groups straight after a first sign-in, and creates a list whose id slot is present but empty.
  - **`campaigns connect`:** it refuses a `--provider` that contradicts `site.campaigns.provider`.
  - **Microsoft 365 signups:** a failed duplicate lookup no longer drops the signup.
  - **`setup hosting`:** it no longer writes an environment without `url`, or a `wrangler.jsonc` comma inside a trailing comment.
  - **`lint.ignore`:** its globs now match in a normal `vitops lint` run.

## 9.0.0-alpha.20 (+ `@getvitops/emdash` 2.0.0-alpha.22) — alpha channel

Prerelease on the `alpha` dist-tag; not on `latest`. One CSS fix in `@getvitops/core`, which `@getvitops/generator` ships in its CSS snapshot. **No consumer-facing change in `@getvitops/astro`, `cli`, `config`, `utils`, `vite` or `@getvitops/emdash`** beyond the version bump (`fixed` group, or a dependency on it for emdash). `@getvitops/create` and `@getvitops/skills` are not released. Generated tokens are unchanged, and no code edits are needed.

**Fixed**

- **`<wc-entries>`'s wide table no longer collapses code-only columns to one character** (`@getvitops/core`, **all formats**). Inline `<code>` uses `overflow-wrap: anywhere`, which lets it shrink to a single character, and the generated `.entries__table` sizes its columns from that minimum. A column holding only code, such as the row titles or file paths, was squeezed to one character a line while a prose column took the room. In wide mode the row titles no longer wrap and every other column has a minimum width (`--entries-column-min`, default `6em`). If those don't fit, the wide projection table scrolls inside the element instead of overflowing the page.

## 9.0.0-alpha.19 (+ `@getvitops/emdash` 2.0.0-alpha.21, `@getvitops/create` 0.9.0-alpha.16, `@getvitops/skills` 0.1.0-alpha.10) — alpha channel

Prerelease on the `alpha` dist-tag; not on `latest`. **No consumer-facing change in `@getvitops/vite`** beyond the `fixed` version bump, and none in `@getvitops/config` beyond one corrected field description. The themes: a noun-first CLI declared in one registry, agent guidance that matches the site's stack, lint for what agents and editors write, wrappers for the patterns that only had CSS, and a dependency refresh. Pattern CSS changes reach **all formats** (listed under Added); the generated tokens are unchanged.

**Breaking / behaviour changes**

- **`vitops` commands are noun-first** (`@getvitops/cli`). Each onboarding tool is a group with `setup` (idempotent, `--dry`) and `check` (read-only, exits 1 on drift): `repo`, `hosting`, `stage`, `turnstile`, `email`, `crm`, `campaigns`, `search`, `ads`, `domain`. `vitops setup` (was `setup all`) runs them all; `--check` runs every check. **Migration:** the old spellings (`setup repo`, `setup crm`, `setup all`, `ads lint` as a check, `emdash db guard-dev`, …) keep working as aliases until 10.0.0 and print the new spelling; update a site's `package.json` scripts from the table in the `@getvitops/cli` changelog. Not reachable by `vitops lint --fix`: these are commands in scripts, not classes or tokens.
- **Argument parsing is strict** (`@getvitops/cli`). A closed list rejects a bad value (`[INVALID_ARGUMENT] --provider: expected one of …`), and `emdash` subcommands now reject unknown flags instead of ignoring them.
- **The EmDash skills move to `@getvitops/emdash` and are renamed** (`emdash-building-pages` + `emdash-custom-blocks` become `vitops-emdash-pages`; `emdash-contact-form` and `emdash-content-and-deploys` gain the `vitops-` prefix). **Migration:** delete the `emdash-*` lines from `.gitignore`, then run `vp install` (or `vitops agents sync`) to relink them and rewrite the `AGENTS.md` block.
- **EmDash block text fields no longer pre-fill English** (`@getvitops/emdash`). Nine fields (button text, link labels, carousel and gallery labels, the form's submit label and success message, image-compare labels) start empty and render the page locale's word. Blocks already saved keep their text.
- **`<wc-config-preview>` renders on the first edit, not on page load** (`@getvitops/core`; web components only).

**Added**

- **Agent guidance by stack** (`@getvitops/cli`, `generator`, `skills`, `emdash`, `create`). The `AGENTS.md` block holds the two-rung rule (the pattern's block or component, then framework markup only for a bespoke design) worded for EmDash or plain Astro. `vitops agents sync` links every installed `@getvitops/*` package's skills and drops dead links. `vitops docs pattern [name]`, `docs tokens [prefix]` and `docs classes|config|blocks <name>` answer lookups, with `--json`.
- **Lint for agent and editor output** (`@getvitops/cli`, `emdash`). New `vitops emdash lint-content --file|--url` (warn-only) checks saved content for unknown classes and variables, literal colours and hand-built patterns. `vitops lint` suggests on unknown `var()` names and literal colours (errors under `--strict`), reads `class:list`, and counts escape hatches.
- **Wrappers for CSS-only patterns.** `@getvitops/astro`: `<SplitLink>`, `<Dialog>`, `<Tag>`, `<Comments>`, `<FilteredList>`, and `<Badges kind="status">`; all work without JS. `@getvitops/emdash`: `vitops_splitLink`, `vitops_dialog`, a Status style on `vitops_badges`. `@getvitops/core` (**all formats**): `.status`, the split-link caret's open state, and focus-leave closing in `deferred.js`.
- **Pricing names the recommended plan** (`@getvitops/astro`, `emdash`, `core` **all formats**): a featured plan's heading carries screen-reader text, and a plan takes an optional `badge` in a new `.pricing-card__badge`.
- **`.media--reverse` and `.media--stack`** (`@getvitops/core`, **all formats**): the figure at the inline end, and a breakpoint-free stack (`--media-body-min`).
- **`<wc-image-compare>`'s no-JS fallback is a two-radio switch** (`@getvitops/core` `.image-compare__switch`, **all formats**; `vitops_imageCompare` renders it), so the upgrade no longer shifts the page. Markup without the switch keeps the old stacked fallback.
- **Templates** (`@getvitops/create`): current dependencies (Astro 7.5, vite-plus 1.10, wrangler 4.173, pnpm 12.29), a `src/site.css`, and wireframe placeholders under `public/placeholder/` that content can name.

**Fixed**

- A looping or autoplaying `<wc-carousel>` no longer scrolls the page (`@getvitops/core`).
- The static template's `init:hosting` and `setup` scripts passed a flag the CLI rejects. **Migration:** replace `--no-dev-resources` with `--no-resources` in `package.json`.
- The templates' Claude Code session hook installed Node 24 against a Node 26 pin. **Migration:** change `24` to `26` in `.claude/hooks/session-start.sh`.
- A cleared Copy button or image-compare label rendered empty instead of the locale's word.
- Skills no longer point at files that exist only in the toolkit repo, and `vitops emdash` errors name `vitops emdash prepare-db`.

**Dependencies:** the CSS anchor positioning polyfill moves to `@oddbird/css-anchor-positioning` 0.10.2 and colour maths to `colorjs.io` 0.7; generated CSS and tokens are byte-identical for css and tailwind.

## `@getvitops/emdash` 2.0.0-alpha.20 — alpha channel

Prerelease on the `alpha` dist-tag; not on `latest`. Only `@getvitops/emdash` changes; the toolchain stays at 9.0.0-alpha.18. No pattern CSS changes (**no format affected**).

**Fixed**

- **`vitopsHosting()` route rules no longer cache EmDash's admin and API.** Astro matches route rules by URL path, so the `/[...slug]` rule (one day) also covered `/_emdash/...`. An anonymous visit to `/_emdash/admin/device` cached EmDash's 302 to the login page, which was then served to every editor, so `emdash login` could never be approved. A new `'/_emdash/[...path]': { maxAge: 0 }` rule outranks the catch-all. **Migration:** a site that spreads `routeRules` from `vitopsHosting()` gets it on upgrade; one that added its own copy of the rule can drop it. A redirect already in the edge cache stays until it expires or the cache is purged.

## 9.0.0-alpha.18 (+ `@getvitops/emdash` 2.0.0-alpha.19, `@getvitops/create` 0.9.0-alpha.15, `@getvitops/skills` 0.1.0-alpha.9) — alpha channel

Prerelease on the `alpha` dist-tag; not on `latest`. **No consumer-facing change in `@getvitops/core` or `@getvitops/config`** beyond the `fixed` version bump. No pattern CSS changes in this release (**no format affected**). The themes: stage sites editors can sign in to, Turnstile secrets for workers added later, EmDash 1.7.1, and a meta description for every generated legal page.

**Breaking / behaviour changes**

- **The generated `site.webmanifest` no longer makes a site installable** (`@getvitops/utils`, `vite`, `astro`, `generator`). It now says `display: "browser"`: name, icons and theme colours stay, but Chromium and Edge no longer offer an install prompt. **Migration:** a site that relied on being installable sets `site.webmanifest.installable: true` in `vitops.json`, or passes `webmanifest: { installable: true }` to `vitops()`.
- **A stage or dev database copy now points EmDash's Site URL at its own environment** (`@getvitops/cli`, `utils`). `vitops emdash db copy --target stage|dev` (and `stage setup` and the sync workflows) used to keep production's `site:url`, so the stage site's magic links went to production while production's passkeys did not work on stage, and nobody could sign in. The copy now rewrites `site:url` and `emdash:site_url` to the target's address from `site.environments`, or deletes them when none is set. Production is never a copy target. **Migration for a stage site that is locked out now:** rerun the copy, or run `npx wrangler d1 execute <name>-stage --remote --command "DELETE FROM options WHERE name IN ('site:url', 'emdash:site_url');"`, then sign in by magic link and register a passkey on stage.

**Added**

- **`vitops turnstile setup --rotate-secret`** rotates an existing widget's secret with Cloudflare's two-hour grace period and writes it to every site worker, production and stage, so a stage worker added after the widget gets `VITOPS_TURNSTILE_SECRET`. Without the flag an existing widget keeps its secret; Cloudflare allows one rotation every two hours.
- **Account-owned bootstrap tokens**: `VITOPS_CF_BOOTSTRAP_TOKEN` may be an account-owned token (Account API Tokens: Edit) as well as a user-owned one; minting falls back to the account endpoint when `CLOUDFLARE_ACCOUNT_ID` is set.
- **Meta descriptions for legal pages** (`@getvitops/generator`, `cli`, `emdash`): each document gets its own description, from the EmDash Legal pages admin, then `site.legal.<document>.description` (a `Localizable`), then a generated English and French default (`legalDescription()`). It is not part of the review hash. `@getvitops/emdash/astro` adds `entryDescription(data)` for an entry's SEO-panel description. **Existing EmDash sites** pass a description to `<Layout>` by hand; the `@getvitops/emdash` changelog has the lines.
- **The EmDash template moves to EmDash 1.7.1** (`@getvitops/create`) and `src/worker.ts` exports `EmDashWorker` as the default, which EmDash 1.7 needs to purge the cache for scheduled publishes. **Existing sites:** bump `emdash` and `@emdash-cms/cloudflare` to `^1.7.1`, change `src/worker.ts` to `export { EmDashWorker as default, PluginBridge } from '@emdash-cms/cloudflare/worker';`, and run `npx emdash media repair-usage --all --url <site>` once. The deploy scripts already run `emdash migrate` for the new migrations.

**Fixed**

- `vitopsPageCss()` and `vitopsPreloadElements()` no longer hang every page when their manifest is missing, as in `astro dev` (production was not affected). Their own fetches carry an `x-vitops-subrequest` header and pass through; a custom `fetch` given to `vitopsPageCss()` should forward its new second argument.
- `vitops emdash prepare-db` retries the home-page check for up to 30 seconds while the dev server restarts after optimising dependencies, instead of failing with "fetch failed".
- `vitops turnstile setup --dry` no longer crashes on a stale `CLOUDFLARE_API_TOKEN`; an unreadable account is a blocked row in the plan.

## 9.0.0-alpha.17 (+ `@getvitops/emdash` 2.0.0-alpha.18, `@getvitops/create` 0.9.0-alpha.14, `@getvitops/skills` 0.1.0-alpha.8) — alpha channel

Prerelease on the `alpha` dist-tag; not on `latest`. **No consumer-facing change in `@getvitops/vite`** beyond the `fixed` version bump. The themes of this release: bilingual sites (English and Canadian French), server-side ad conversions that honour consent, a durable lead log, prod-first EmDash sites with one-pass onboarding, legal pages generated in the platform, per-page CSS for on-demand pages, and more of the EmDash block markup available as `@getvitops/astro` components. Every new option defaults to the previous output unless listed below.

**Breaking / behaviour changes**

- **Google Ads server uploads move to the Data Manager API** (`@getvitops/utils`, `astro`; server route only, **no format affected**). Google stopped accepting new integrations on `UploadClickConversions`. The refresh token must now be minted with the `https://www.googleapis.com/auth/datamanager` scope; there is no developer token. **Migration:** mint a new refresh token with that scope; a token for the old API answers 403 and the notification email says so. Not yet verified against a live account: run one upload with `validateOnly` first.
- **Server-side ad uploads honour the visitor's `marketing` choice** (`@getvitops/utils`, `astro`; **no format affected**). A visitor who declined is never reported, even with a stale `_ac` cookie; hashed email and phone are sent only on an explicit grant.
- **Legal documents render in the site's `defaultLocale`** (`@getvitops/generator`; generated text, every format that writes legal documents). A French-default site now gets French documents. **Migration:** pass `locale: 'en'` to `generateLegal()`, or `vitops legal --locale en`, to keep English. English sites are unchanged.
- **Legal documents each print their own date, in one long format, with contact emails and provider URLs as links** (`@getvitops/generator`; generated text). The terms and cookie notice used to print the privacy policy's date. **Migration:** none; set `site.legal.cookieConsent.lastUpdated` to date the cookie notice.
- **`[hidden]` always hides** (`@getvitops/core`; **css/bricks only**, tailwind already had it from preflight). An `!important` base rule no component `display` can override; `hidden="until-found"` still works. **Migration:** none; delete any `[hidden]{display:none}` patch you added.
- **Editor-written text gets body-sized headings** (`@getvitops/core` CSS, **all formats**; `@getvitops/emdash`). `<VitopsContent>` and the legal pages add the new `.longform` wrapper, so a page body's `h2` is smaller than before and unclassed lists get their markers back. **Migration:** `<VitopsContent longform={false}>` keeps the old sizes.
- **Server-rendered components and web components write their default text in the page's language** (`@getvitops/astro`, `core`; **no CSS change**). English pages are unchanged string for string; a French page gets French. The French wording has not been reviewed by a translator.
- **New scaffolds only** (`@getvitops/create`): the EmDash template is prod-first (`ci.yml` + `deploy.yml` on `main`, no `dev` branch, optional stage worker via `vitops stage setup`) and no longer seeds placeholder `/privacy`, `/terms` and `/cookies` pages (they are generated from `site.legal`). Existing sites need no change; each package changelog has the steps to adopt either.
- **`vitops()` no longer writes `public/robots.txt` on an EmDash site** (`@getvitops/astro`), because EmDash serves its own per database; it warns when one exists.

**Added**

- **Bilingual sites.** `site.locales` with more than one language sets Astro's `i18n` (default language unprefixed, others under `/fr/…`); `<LanguageSwitcher>`; `loadEntry()` reads the page's language and reports a fallback; `entrySlug()`, `entryTranslations()`; legal pages in both languages with a review state per language (`/fr/confidentialite`); French legal templates for `ca` and `qc`; `vitops_nav` reads the page's language copy of its menu. The template's `<html lang>` follows the page. French legal text needs review by a fluent reader and counsel before publishing.
- **Meta Conversions API** (`createConversionRoute({ metaCapi })`, `site.ads.meta.reporting: "server"`), with the same consent rules and an `event_id` for de-duplication. Not yet verified against a live pixel. `vitops ads setup|lint` name the Worker secrets for server reporting. The EmDash template wires both platforms when `reporting` is `"server"`.
- **Durable lead log**: `site.notifications.persist` keeps each submission with its consent evidence in the site database, with a Leads admin page (search by email, CSV export, delete, erase an address) and retention (default 730 days) that the privacy policy states for you.
- **Legal pages in the platform** (`vitopsEmdash({ legal: true })`): generated per request from `site.legal`, with a review state an admin clears and that editing the config resets.
- **Prod-first environments and one-pass onboarding**: `site.environments.<env>.defaultUrl` / `onDomain` (served and `noindex` on the `workers.dev` host until cutover); `vitops setup` runs every step with a `deferred` outcome for what arrives later; a bootstrap token mints short-lived Cloudflare tokens; `vitops crm connect`, `email setup`, `crm setup`, `stage setup`.
- **Per-page CSS for on-demand pages** (**tailwind only**): `vitopsPageCss()` middleware inlines only the pattern rules a page can match beside a shared core file. The EmDash template uses it; existing sites add it to `src/middleware.ts`.
- **New blocks and patterns** (`@getvitops/core` CSS **all formats**, `emdash`, `astro`): `vitops_comparison` / `<ComparisonTable>` (`.table--comparison`), a timeline variant of steps (`.steps--timeline`), `vitops_posts` / `<PostList>` plus post pages in the template, the sub-navigation bar (`.subnav`), `.tag-select` / `<TagSelect>` and a tag look for form choices, a `radio` form field, `.card__icon`, a `flat` layout for `vitops_section`, and a `menu` / `auto` variant for `<wc-color-scheme-toggle>`.
- **Block markup as Astro components** (`@getvitops/astro`): `<Callout>`, `<Steps>`, `<InlineText>`, `<TextBody>`, `<Pricing>`, `<Badges>`, `<Logos>`, `<Banner>`, `<Accordion>`, `<Testimonial>`, `<Hero>`, `<Flow>`, `<Embed>`, `<ActionLink>`. The EmDash blocks render through them; their markup is the same apart from the order of some root classes and styles.
- **Safer client editing** (`@getvitops/emdash`): `editorMode: 'client'` hides the raw `className` and `style` fields; the palette colour is a select of the site's hues; callout and stats sizes are named fields instead of CSS recipes.
- **Campaign providers**: `google-contacts`, `microsoft-365` and `zoho-contacts`, and Zoho Campaigns' Canadian data centre (`dataCenter: "ca"`).
- **`vitops lint` exemptions**: `vitops-lint-ignore` comments, `site.lint.ignore` and `site.lint.allowClasses`.
- **Skills**: `vitops-ux-laws`; `vitops-emdash-pages` warns that an API or MCP update replaces a whole field.

**Fixed**

- The spam check no longer promises a send the server will refuse: `site.security.turnstile.required` (default `true`) drives both the route and `<wc-turnstile>`, which offers Try again and the phone and email when the check cannot load.
- The design-system editor's git sync commits to `main` on a prod-first site instead of a missing `dev` branch, and only from the production worker.
- `.navlist` items no longer take `.rhythm`'s top margin (**all formats**); the colour-scheme toggle keeps an accessible name below 400px; a table row header gets the cells' padding.
- `<ContactForm>` notices render after the form, so a hidden notice adds no gap; `generate()` no longer rewrites unchanged files (which restarted `astro dev`); `loadEntry` types `entry.data` per collection again.

## 9.0.0-alpha.16 (+ `@getvitops/emdash` 2.0.0-alpha.17, `@getvitops/create` 0.9.0-alpha.13, `@getvitops/skills` 0.1.0-alpha.7) — alpha channel

Prerelease on the `alpha` dist-tag; not on `latest`. **No consumer-facing change in `@getvitops/config` or `@getvitops/vite`** beyond the `fixed` version bump, and `@getvitops/utils` changes only by the purge-safelist entry under Fixed. Two things change behaviour for an existing EmDash site: public pages render on demand (the template; a site migrates by hand, below) and `sub` in `vitops_section` now renders `*accent*`. Every new block option defaults to the previous output.

**Breaking / behaviour changes**

- **EmDash pages render on demand and are cached at the edge, so a publish is live on the next request** (`@getvitops/emdash`, `astro`, `cli`, `create`; no CSS change, **all formats unaffected**). The scaffolded template no longer prerenders its content routes. **Migration for an existing site:** delete the `prerender` exports and `getStaticPaths`, add `cache` / `routeRules` from `vitopsHosting()` plus `toolbar: 'client'` to `astro.config.mjs`, add `src/middleware.ts` (`vitopsHeaders`, `designSavePurge`), and drop `pull-content`, `prepare-local-db`, `prepare-db` in the deploy scripts and the `emdash-publish` dispatch trigger. The reusable workflows run those scripts only when the site defines them, so an un-migrated site keeps deploying. Details are in the `@getvitops/emdash` and `@getvitops/astro` changelogs.
- **`vitops_section` is block-type version 3** (`@getvitops/emdash`, `create`). Adds `attach` and `split_align`; versions 1 and 2 stay as shipped. **Migration:** re-seed, or run the site's `apply-block-types`, to add the two fields; existing sections render as before. **Behaviour change:** the lead-in (`sub`) now renders `*accent*` like the heading, so a lead-in containing literal asterisks shows an accent.

**Added**

- **The HTML block renders with the whole framework** (`@getvitops/emdash`). An inline HTML block gets Tier 1 classes, shipped `wc-*` elements, inline `svg`, `button` / `details` / `dialog`, `aria-*` and its `css` field (emitted unscoped: prefix selectors with a section `anchor`). A CSS field with `url(`, `@import`, `@font-face`, a `\` escape or `<` is dropped whole. Anyone who can edit content may write HTML-block CSS, as in EmDash.
- **Options on existing blocks** (`@getvitops/core`, `generator`, `emdash`; pattern CSS reaches **all formats**):
  - `vitops_stats` `layout: inline` puts the figure beside its text (`.stats--inline`, `--stats-max-inline-size`).
  - `vitops_section` `attach: close | flush` closes the gap to the section above (the section above trims its own padding through `:has()`, so nothing overlaps; an engine without `:has()` keeps the larger gap), and `split_align: title` starts a split section's body level with the heading.
  - `vitops_cards`: the title element can be `p` or `span`; per-card `eyebrow` and checklist `marker`; blank lines in a body make paragraphs (one paragraph keeps its single `<p>`); tags no longer stretch into tall ovals.
  - `vitops_steps`: `layout: grid`, `variant`, `size: compact` and `fill: scroll` (the existing `steps--animated`, now reachable without `className`).
  - `.list--marker` with `--list-marker`, `--callout-text-measure`, `--callout-title-size`, `--details-marker-color`.
- **`vitops_flow` block and the `.flow` pattern** (`@getvitops/emdash`, `core`, `generator`; **all formats**, about 0.5 KB gzipped). Boxed steps joined by a labelled connector line; it wraps onto new lines by itself, and `flow--column` forces a column with down arrows.
- **`.logo` primitive, `<Logo>` and the `vitops_logo` block** (`@getvitops/core`, `astro`, `emdash`, `generator`; **all formats**). One brand mark, an image and a name, placed in a `.logos` row, a marquee, a banner or a footer. `vitops_logos` renders each entry through `<Logo>` and gains a per-entry `nameDisplay` (`visible` | `hidden` | `tooltip`); the tooltip name dismisses on Escape through `deferred.js`. **Migration:** none; existing `vitops_logos` content renders as before, and a linked entry's `<a>` now carries `class="logo"`.
- **`@getvitops/skills`:** `vitops-emdash-pages` gains `recipes.md` (block options and scoped-CSS recipes for status rows, mock window frames and multi-column flows); `vitops-emdash-pages` states the bar for a new block and the HTML-block ladder.

**Fixed**

- **Pricing plan cards stack to one column in a narrow container** (`@getvitops/core`, `generator`; **all formats**). The grid had no narrow breakpoint, so a two-plan row stayed two-up on a phone.
- **EmDash's native table follows the site's surface and border tokens** (`@getvitops/core`, `generator`; **all formats**) instead of light fallback colours, which were wrong on a dark scheme.
- **The CSS purge keeps the theme editor's rules when a page mounts `<wc-theme-editor>`** (`@getvitops/utils`; `css`/`tailwind` formats, **all formats** of the CSS it protects). The editor renders its markup at runtime and its bundle was never scanned, so its `.ed-*` rules were purged: group titles lost their layout and every icon painted as a solid square. The bundle is scanned only when a built page contains the element; a page without it is purged as before. **Migration:** none; rebuild.
- **The `data-dismissed` state is on the CSS-purge safelist** (`@getvitops/utils`), so the purge keeps `.logo--tooltip`'s Escape-dismiss rule.
- **The `docs:e2e` specs run against the unpurged stylesheet** (repo only; nothing ships). Four specs inject elements at runtime and failed only because the purge had dropped those rules.

## 9.0.0-alpha.15 (+ `@getvitops/emdash` 2.0.0-alpha.16, `@getvitops/create` 0.9.0-alpha.12) — alpha channel

Prerelease on the `alpha` dist-tag; not on `latest`. `@getvitops/config` and `@getvitops/vite` carry **no consumer-facing change** beyond the `fixed` version bump. Two defaults change for existing sites (on-demand component loading and CSS purge, below); both have a one-line opt-out. Migrations are listed against the entries that need them.

**Added**

- **Web components load on demand** (`@getvitops/core`, `astro`, `emdash`, `generator`; **all formats**). Each `<wc-*>` element is its own module under `elements/<tag>.js`, and a new `loader.js` imports only the tags a page uses, plus their `static dependencies`. A page with one Lit element downloads about 11KB gzipped instead of about 38KB. `<Head />` loads `loader.js` by default; `vitops({ componentLoading: 'eager' })` (Astro) and `vitops_emdash({ elements: 'eager' })` keep the single `elements.js`. Bricks is unchanged and still enqueues `elements.js`. **Migration:** only if you import `@getvitops/core`'s `polyfills/*` chunk folder directly, which is now `chunks/`. A site's own `wc-*` tags are ignored by the loader, so load them yourself.
- **Unused CSS is purged from Astro builds, on by default** (`@getvitops/astro`, `utils`; `css`/`tailwind` formats, `bricks` skipped). The integration scans prerendered HTML and the component bundles and writes a purged sheet under a new hashed name; on-demand routes keep the full sheet. **Migration:** opt out with `css: { purge: false }` or `VITOPS_PURGE_CSS=0`; delete any site-local PurgeCSS step. `@getvitops/utils` gains a `./purge` entry.
- **`vitops audit --record`** (`@getvitops/cli`). Opt-in: on a passing run it writes `site.legal.accessibilityStatement.testedOn` and adds `automated` to `testing`. It never sets `conformance`.
- **`window.vitopsAds.ready`** (`@getvitops/astro`). A promise that resolves once the Google tag has defined `gtag`, so a conversion-on-load script can await it instead of polling.
- **Legal routes and a default cookie-notice link** (`@getvitops/generator`, `astro`). `LEGAL_PATHS` maps each document to `/privacy`, `/terms`, `/cookies`, `/accessibility`; `<CookieConsent>` links `/cookies` by default on a config-driven site. **Migration:** if your notice lives elsewhere, set `consent: { policyUrl }`.
- **`Entrance` (`reveal`) field on the Cards, Steps and Stats blocks** (`@getvitops/emdash`). Unset renders as before.

**Fixed**

- **Block images become responsive AVIF** (`@getvitops/astro`, `emdash`; **all formats**). Astro's `site` is now derived from config so prerendered pages stop seeing `localhost`, Gallery, Carousel and Section backdrop images are transformed, and an untransformed block image logs a warning.
- **`.animate-view` no longer leaves a tall element partly faded** (`@getvitops/core`, `generator`; **all formats**). The window is capped at 30vh / 45vh from the leading edge; short elements are unchanged.
- **`<wc-color-scheme-toggle>` no longer shifts the page when it upgrades** (`@getvitops/core`, `generator`; **all formats**). Its box is reserved until the element is defined; CLS on the scaffolded mobile home page goes from 0.21 to 0.
- **Composed animation journeys are emitted by the `tailwind` format** (`@getvitops/generator`; **tailwind only**). `fade-slide-journey` and friends were `css`/`bricks` only.
- **Small upstream fixes** (`@getvitops/core`, `generator`, `astro`, `cli`; mostly **all formats**). `.section__body` no longer overflows, the footer no longer scrolls sideways on a phone, a toned `.form-block` reads as a card, `html` paints a ground colour, dark-only sites ignore a stored `light` choice, `colors.tint` is accepted in a theme, and the tailwind `.rhythm` gap includes `.form-block`, `.callout` and `.logos-block` (**tailwind only**).
- **The privacy policy names the United States as SendFox's operator jurisdiction** (`@getvitops/generator`). Regenerate legal documents to pick it up. Zoho Bigin and Campaigns stay unset on purpose: Zoho's policy names the whole group as joint controllers.
- **The EmDash starter's sitemap lists the homepage as `/`, not `/home`** (`@getvitops/emdash`, `create`).

## 9.0.0-alpha.14 (+ `@getvitops/emdash` 2.0.0-alpha.15) — alpha channel

Prerelease on the `alpha` dist-tag; not on `latest`. `@getvitops/config`, `utils`, `cli`, `vite`, `astro` and `emdash` carry **no consumer-facing change** beyond the `fixed` version bump. No migrations.

**Fixed**

- **`<wc-range>` output no longer overlaps the dual-thumb track** (`@getvitops/core`, `generator`; **all formats**). `.range--dual` is a grid: track and inputs share row 1, the `<output>` sits beneath.
- **`<wc-entries projection>` column nav** no longer scrolls the chosen column under the sticky row titles (`@getvitops/core`; JS only).
- **`.rhythm` on a `<p>`** no longer turns the paragraph's own links into blocks (`@getvitops/core`, `generator`; **all formats**).
- **Tooltips** appear next to their trigger (`anchor(end)`, not the invalid `anchor(block-end)`) and no longer dim the page with the popover scrim (`@getvitops/core`; **all formats**).

## 9.0.0-alpha.13 (+ `@getvitops/emdash` 2.0.0-alpha.14, `@getvitops/create` 0.9.0-alpha.11, `@getvitops/skills` 0.1.0-alpha.6) — alpha channel

Prerelease on the `alpha` dist-tag; not on `latest`. `@getvitops/vite` carries **no consumer-facing change** beyond the `fixed` version bump, and `@getvitops/config` and `@getvitops/utils` carry none beyond the `site.campaigns` schema and the new `utils/campaigns` subpath listed below.

**Breaking**

- **The default config file is `vitops.json`, not `site.json`** (`@getvitops/generator`, `cli`, `emdash`, `create`, `skills`). The file holds the design system and the organization as well as the site, and the first two serve more than websites, so it is named for the toolchain. Its shape is unchanged and it is still recognised by shape (a top-level `designSystem` key), so a file you named something else keeps working. There is no fallback to the old name. **Migration:** `git mv site.json vitops.json`, then update every import or `input` that names `./site.json` (`astro.config.mjs`, `vite.config.ts`, `package.json` scripts). The CLI commands, `vitops emdash` and the reusable `site-deploy-emdash.yml` print that `git mv` line when they find a `site.json` that is a config and no `vitops.json`. `vitops lint --fix` does not rename files, so that message is the migration path. A client repo on the reusable workflow should rename the file in the same commit that picks up this release. The EmDash design-system editor now commits to `vitops.json`. New exports: `CONFIG_FILENAME` (Worker-safe, from `@getvitops/generator/config`) and `legacyConfigHint()` (Node-only). No CSS change.

**Added**

- **`site.campaigns`: email-list signups through Zoho Campaigns or SendFox** (`@getvitops/generator`, `config`, `cli`, `astro`, `emdash`, `utils`). It sits beside `site.crm` because a signup wants a stream of messages and carries different consent from an enquiry. A visitor is subscribed only when the opt-in field is ticked (the `marketing` cookie category is not the gate), a failed subscribe never fails the request, and with `site.crm` also set the contact records the opt-in as a fact. `<ContactForm>` and `vitops_form` take `subscribeList`, `subscribeLabel` and `subscribeOnly`; the legal documents raise the CASL paragraph and name the processor; `vitops campaigns check` verifies the configured list ids against the live account. HubSpot and Jobber providers are not shipped yet. No existing config or saved form needs migration. No CSS change.
- **`vitops_hero` options** (`@getvitops/core`, `emdash`; **all formats**): Text alignment, Width (edge to edge, or page width with a rounded image) and Second button style. Defaults reproduce the previous look, and the text column and image no longer carry inline styles.
- **`.split-responsive`** (`@getvitops/core`, **all formats**) stacks a `.split` below `md` with no utility class, so a block can ask for it in every format. `split-1-1` exists as a ratio, and `vitops lint` flags a `split-<a>-<b>` class that does not exist.
- **`vitops_gallery` Thumbnail size** (`@getvitops/core`, `emdash`; **all formats**), and a one-image gallery fills its column.
- **`vitops_cards` Tags** (`@getvitops/emdash`): one per line, rendered as `.tag` badges. The checklist becomes `list list--divided list--check`, so `<li>` gains `class="list__item"`, and card rows collapse to two then one column on narrow screens.
- **`vitops_entries` links** (`@getvitops/astro`, `emdash`): a value that is exactly `[label](url)` renders as a link; `<Entries>` pairs take an optional `href`.
- **`<VitopsContent components={…}>`** (`@getvitops/emdash`) forwards `<PortableText>`'s `components` to the text runs and to the blocks inside every band. `themeAttrs(theme, className?)` takes the element's own classes and returns one merged `class` (a second literal `class` was silently dropped by the browser).

**Changed**

- **`<SiteFooter>` owns its page track** (`@getvitops/astro`, `cli`, `create`, `core`; **all formats**). It renders an inner `.sitefooter__inner.centered` row (`width="content"`, the default; `width="full"` runs edge to edge). **Migration:** run `vitops lint --fix`; the new `SiteFooter.centered` error removes the `centered` class from `<SiteFooter class="centered">`. A site that styled `.sitefooter` as the flex container should retarget `.sitefooter__inner`. The lint summary now says "layout errors" for layout findings.

**Fixed**

- **Fixes from the vitops.ca build** (`@getvitops/core`, **all formats**): a bare link in `.section__body` is sized to its label instead of stretching; `.subgrid` and `.pricing-grid` use `minmax(0, 1fr)` tracks so wide content cannot overflow on mobile; `.rhythm` gives `.form-block`, `.callout` and `.logos-block` the block gap; and a `<select>` without `appearance: base-select` drops the native arrow so it no longer shows two chevrons.

## 9.0.0-alpha.12 (+ `@getvitops/emdash` 2.0.0-alpha.13) — alpha channel

Prerelease on the `alpha` dist-tag; not on `latest`. Two CSS fixes found reviewing two sites on alpha.11. `@getvitops/emdash` carries **no consumer-facing change** (it only follows the toolchain version). `@getvitops/config`, `generator`, `utils`, `cli`, `vite` and `astro` carry no consumer-facing change beyond the `fixed` bump. `@getvitops/create` and `@getvitops/skills` are unchanged.

**Fixed**

- **A call to action on a solid tone was painted in the band's own colour** (`@getvitops/core`, **all formats**): a "Get a Quote" button on a dark band nearly vanished. It now inverts: the tone's `on-solid` as the fill and its `solid` as the label, with a hover that mixes the two. On a tint it is unchanged.
- **Blocks inside a tab panel ran together** (`@getvitops/core`, **all formats**): panel text written as paragraphs, a quote and a link had no space between blocks. Panels are spaced like `.rhythm` (the `<section>` before upgrade and `.tabs__panel` after).

## 9.0.0-alpha.11 (+ `@getvitops/emdash` 2.0.0-alpha.12, `@getvitops/create` 0.9.0-alpha.10, `@getvitops/skills` 0.1.0-alpha.5) — alpha channel

Prerelease on the `alpha` dist-tag; not on `latest`. `@getvitops/config`, `generator`, `utils` and `vite` carry **no consumer-facing change** beyond the `fixed` version bump.

**Breaking**

- **`<main>` is a landmark, not a layout: remove `centered` from it** (`@getvitops/cli`, `@getvitops/create`, `@getvitops/emdash`). With `<main class="centered">` every section, band and hero was a grid item in the reading-width track, so a tone or backdrop stopped at the text column. Bands now own their width. **Migration:** run `vitops lint --fix`. `vitops lint` now reports `<main class="centered …">` as an **error** in any `.astro`/`.html`/`.tsx`/`.vue`/`.svelte` file, and `--fix` removes the `centered` token (other classes stay). It cannot wrap hand-written page content, which is a per-page decision: give that content its own `<div class="centered">`. Content rendered through `<VitopsContent>` needs nothing.
  - `@getvitops/emdash`: `<VitopsContent>` wraps each run of plain blocks (before, between or after bands) in `<div class="centered rhythm">`.
  - `@getvitops/create`: both templates render `<main id="main">`; their pages put `centered` on the page content. Existing sites keep their layout until `--fix` is run.
  - `@getvitops/core` (**all formats**): the `.centered > .section { grid-column: fullbleed }` rule added in alpha.10 is removed. A layout that still has `<main class="centered">` holds its sections to the reading width again until migrated.
  - `@getvitops/skills`: `vitops-emdash-pages` explains the rule.

## `@getvitops/emdash` 2.0.0-alpha.11 — alpha channel

Prerelease on the `alpha` dist-tag. Only `@getvitops/emdash` changes; the `fixed` toolchain group stays at 9.0.0-alpha.10, which is the version it needs (peer `@getvitops/astro >=9.0.0-alpha.6`).

**Fixed**

- **A split `vitops_hero` is an equal two-column split with a capped image** (`clamp(22rem, 60vh, 38rem)`, cropped to fill). alpha.10 made it full-bleed but kept a 1:2 split, so a portrait photo made the hero several screens tall. A hero without an image, or single-column, is unchanged.

## 9.0.0-alpha.10 (+ `@getvitops/emdash` 2.0.0-alpha.10) — alpha channel

Prerelease on the `alpha` dist-tag; not on `latest`. Fixes found upgrading two sites onto alpha.9 (a landscaping site and a signage site). `@getvitops/create` and `@getvitops/skills` are unchanged and stay at 0.9.0-alpha.9 and 0.1.0-alpha.4. `@getvitops/config`, `utils`, `vite` and `cli` carry **no consumer-facing change** beyond the `fixed` version bump, except the `vitops emdash check-seed` and `form-template` fix below.

**Fixed**

- **A `.section` directly under a `.centered` parent now spans the viewport** (`@getvitops/core`, **all formats**). The emdash template's `<main class="centered">` held every band to the reading width, so tones and backdrops stopped at the text column. The section takes the full-bleed track; its own inner `.centered` still lays out the content.
- **A split `vitops_hero` with an image is full-bleed** (`@getvitops/emdash`): text column centered and padded, image filling its half. A hero without an image, or single-column, is unchanged.
- **A `cta` item in `<SiteNav>` keeps the button's text colour, padding and radius** (`@getvitops/core`, **all formats**). The link's inherited colour used to win: dark text on a dark button.
- **A `.cta` or `.btn` directly in a section body is sized to its label** (`@getvitops/core`, **all formats**) instead of stretching across the grid.
- **`vitops_tabs` panels take rich text** (`@getvitops/emdash`): paragraphs, `- ` lists, `[text](url)` and `**bold**`, like an accordion body.
- **Scroll-driven animations ran nowhere in Chromium from the published CSS** (`@getvitops/core`, **all formats**): lightningcss merged `animation-timeline` into the `animation` shorthand, which Chromium drops whole. The 12 affected declarations (`.text-reveal`, `.scroll-size`, steps, parallax, scroll progress, `.stack`, `.horizontal-scroll`, carousel) are longhands now; a guard test fails if a bundle regresses.
- **`vitops emdash check-seed` and `form-template` failed with "not installed"** (`@getvitops/cli`) when `@getvitops/emdash` was present: it is ESM-only and `require.resolve` cannot find it.

## 9.0.0-alpha.9 (+ `@getvitops/emdash` 2.0.0-alpha.9, `@getvitops/create` 0.9.0-alpha.9, `@getvitops/skills` 0.1.0-alpha.4) — alpha channel

Prerelease on the `alpha` dist-tag; not on `latest`. A site coming from 8.x also needs the earlier `9.0.0-alpha.*` entries below, which hold the rest of the 9.0 cycle (contrast contract, scroll-aware chrome, the config form, EmDash environments).

The release candidate for 9.0: Astro 7.4 is the floor, `tailwind` is the default format, and the EmDash block set covers section bands, FAQ and review markup, locations and rich accordion bodies. Tested against the first sites onboarded onto the toolchain.

**Breaking**

- **The `astro` peer floor is `>=7.4`** (`@getvitops/astro`, `@getvitops/emdash`; was `>=7`). The integration is built and tested only against 7.4+. Migration: a site pinned below 7.4 raises `astro` to `^7.4.13`; a caret range already resolves there.
- **The default output format is `tailwind`, not `bricks`** (`@getvitops/generator`, `@getvitops/cli`). `generate({ input })`, `vitops generate` and `vitops lint` with no format now target Tailwind. The Astro integration and `@getvitops/vite` already defaulted to it. Migration: a Bricks/WordPress pipeline that relied on the implicit default passes `--format bricks`. The `bricks` format itself is unchanged and is now labelled **not actively maintained**: it keeps building but gets no new patterns until it is rebuilt on the tailwind/css foundation.
- **Behaviour change:** `vitops({ analytics })` and the consent categories now default from the site config (`@getvitops/astro`). A provider named in `site.analytics` now loads its tag even when `vitops()` omits `analytics`, so the cookie notice and the page agree; to keep one out, remove it from `site.analytics`. An object `consent` option no longer discards `site.legal.cookieConsent.categories`. Migration: delete the copied `analytics` option and any `consent: { categories }` that only worked around the replacement.

**Added**

- **EmDash blocks** (`@getvitops/emdash`; no CSS change unless noted):
  - `vitops_band` and `<VitopsContent>`: full-width sections inside a Portable Text field. A band is a marker that opens a section around the blocks after it; render the field with `<VitopsContent value={content} />` where you used `<PortableText>`. Both scaffolded pages now do.
  - A **backdrop image** on `vitops_section` and `vitops_band`, darkened by the tone's solid so text contrast stays the tone's guarantee. CSS in **all formats** (`@getvitops/core`). The section block type moves to version 2; version 1 is kept, so existing databases stay valid.
  - `vitops_testimonial` (quote, attribution, stars) and `vitops_location` (one `organization.locations` entry with `LocalBusiness` JSON-LD, served through a new `virtual:getvitops/organization` module from `vitops()`).
  - `vitops_accordion` can emit `FAQPage` JSON-LD and `vitops_testimonial` can emit `Review` JSON-LD. Both are **off by default**: Google shows FAQ rich results only for government and health sites and ignores reviews a business writes about itself.
  - Accordion and details bodies take lists and `**bold**` as well as paragraphs and links, rendered as elements, never as HTML. `**bold**` now also works wherever a block reads `[text](url)` links.
  - `vitops emdash check-seed [seed.json]` checks every `vitops_*` block in a seed (unknown types, misspelled fields with a suggestion, bad select values, empty rows), which EmDash's own `validateSeed` does not.
- **`<ContactForm />`** (`@getvitops/astro`) is a no-JS contact form that posts to `createConversionRoute()` and keeps clear of the route's reserved field names (a field named `phone` is dropped; a filled `website`/`honeypot` is answered as success and delivers nothing). It is also what `vitops_form` renders. The pure decisions are in `@getvitops/utils/contact-form`. Migration: none required; a hand-written `api/contact.ts` and form can be replaced.
- **`<SiteFooter>` and `<Masthead>` read `organization`**: the logo, and a contact column with address, phone, email, hours and profile links. A footer gutter (`--sitefooter-gutter`) and logo hooks arrive with them. CSS in **all formats**; a site with its own `brand` slot keeps its markup.
- **`vitops report`** (`@getvitops/cli`) drafts a redacted issue for the toolchain's public tracker, and a triage bot labels what arrives. It files nothing without a person's confirmation. The `vitops-report-issue` skill (`@getvitops/skills`) teaches the sequence.
- **`vitops:tag`** (`@getvitops/core`, `@getvitops/astro`): the consent runtime announces each gated tag it activates, and a Google Ads conversion that happens before the tag has loaded is queued and sent instead of dropped. `consent.js` grows by about 100 bytes gzipped, all formats.

**Fixed**

- `<Breadcrumbs>` accepts the `<nav>`'s HTML attributes in its types (types only).
- Consent revoke deletes cookies with an `expires` date as well as `max-age=0`; no change on a real page, and it ends an intermittent failure in the DOM tests (all formats).
- `vitops_embed` accepts the classic `maps.google.com/maps?...&output=embed` address.
- The "`<EmDashHead>` emits the same tags" warning fires only when `vitops({ seo })` is passed explicitly.
- The EmDash template ignores `src/styles/design-manifest.json`, and its `promote.yml` grants the permissions the reusable promote workflow needs. Existing sites add `contents: write` and `pull-requests: write` to the `promote` job.

**Templates and tooling**

- Both templates move to **Vite+ 1.7** (`vite-plus ^1.7.0` and `vite: npm:@voidzero-dev/vite-plus-core@^8.3.8000`, which must move together) and to current ranges for `astro ^7.4.13`, `wrangler`, `playwright`, `emdash`, `@astrojs/cloudflare`, `@astrojs/react` and Tailwind. `@cloudflare/workers-types` moves from 4.x to 5.x together with `wrangler`. The repo's own catalog moved to the same levels, including `zod` 4.6.7. TypeScript 7 is not yet the template floor: `astro check` does not support it before TypeScript 7.1.
- `vitops-emdash-pages` now says how to choose a section's width and layout, and the `vitops-consent` and `vitops-emdash-contact-form` skills describe the new behaviour.

`@getvitops/vite`, `@getvitops/config`: no consumer-facing change. Per-package detail ships in each package's `CHANGELOG.md`.

## 9.0.0-alpha.8 (+ `@getvitops/emdash` 2.0.0-alpha.8, `@getvitops/create` 0.9.0-alpha.8) — alpha channel

Scroll-aware chrome, sitemaps that work on EmDash sites, and responsive AVIF block images. Prerelease on the `alpha` dist-tag; not on `latest`.

**Breaking**

- **`site.chrome.masthead` scroll flags are replaced by `states`** (css/bricks/tailwind, all formats). `behavior`, `surface: "transparent-until-scrolled"` and `elevation.onScroll` are gone; `resolveMasthead` throws naming each move. `behavior: "reveal-on-scroll"` → `states.atStart.hidden: true`; `"hide-on-scroll"` → `states.scrollingToEnd.hidden: true`; `transparent-until-scrolled` → the settled `surface` plus `states.atStart.surface: "transparent"`; `elevation.onScroll` → `states.atStart.elevation: false`. The old `.masthead--*-on-scroll` classes remain as aliases for hand-written markup.
  **Added**

- `.scroll-edges` / `<ScrollEdges>`, `<BackToTop>` / `site.chrome.backToTop`, `<ScrollCue>`, `<Toc>`, and a scrollspy polyfill (`scroll-target-group`) for engines without `:target-current` (all formats).
- `<SiteFooter>` renders a "Powered by Vitops" credit by default; `credit={false}` removes it.
- **EmDash sitemaps:** with `emdash()` registered, `vitops({ sitemap })` writes a git-dated `public/pages-sitemap.xml` for `src/pages` routes (nothing when there are none). `seo.indexing.sitemapUrl` accepts a list, `search notify` discovers and submits every sitemap present, and `vitops robots` emits one `Sitemap:` line each. CI needs `fetch-depth: 0`; the shared deploy workflow does this.
- `@getvitops/emdash`: `vitops_hero` (split) and `vitops_imageCompare` take media-picker images, and those plus `vitops_cards` take an optional image shape that turns on a responsive AVIF `srcset`. Existing content is unchanged.

`@getvitops/vite`, `@getvitops/utils`, `@getvitops/config`, `@getvitops/cli`: no consumer-facing change beyond the above. Per-package detail ships in each package's `CHANGELOG.md`.

## 9.0.0-alpha.7 (+ `@getvitops/emdash` 2.0.0-alpha.7, `@getvitops/create` 0.9.0-alpha.7) — alpha channel

Accessibility fixes from a web-standards audit (batches A–E), plus `<Tooltip>` and `<wc-notifications>` / `<Notifications>`. Prerelease on the `alpha` dist-tag.

**Breaking**

- `<Drawer>` always renders a close button and the dialog is named.
- Form errors are announced through one page-level region; `<wc-field>` no longer puts `aria-live` on its error node.
- `<SiteNav>` desktop submenus no longer open on `:focus-within`; the caret disclosure is the keyboard path.
- `<wc-copy>` fires `copy-success`, not `copy`.

**Fixed:** `<wc-entries>` enhanced-state stylesheet restored; `<wc-carousel>` Pause sticks; elements survive a DOM move; `<wc-turnstile>` no longer traps the form when its script is blocked; popover open-state rules work under the polyfill; RTL slide direction, dialog `dvh`, dark-mode and reduced-motion fixes. Full lists, with the formats each reaches, are in `@getvitops/core`'s `CHANGELOG.md`.

## 9.0.0-alpha.6 (+ `@getvitops/emdash` 2.0.0-alpha.6, `@getvitops/create` 0.9.0-alpha.6, `@getvitops/skills` 0.1.0-alpha.3) — alpha channel

A WCAG 2-only contrast contract, a high-contrast layer and accessibility statement, the config form (fields, stepper, rows, colour picker, live validation and a live preview in the browser), location and service pages, EmDash environments, and a set of foundational elements (tabs, breadcrumbs, combobox, format, range). Major because the contrast contract changed.

### Breaking

- **The contrast contract is the WCAG 2 contrast ratio and nothing else; APCA is removed** (`@getvitops/generator`, `@getvitops/utils`). Text, including `text-<role>-muted`, must reach **4.5:1**, icons and a surface role's `border-<role>-bold` **3:1**, and `text-on-<role>` **4.5:1** on its solid. **A site with no `site.accessibility.level` now fails the build on a ratio miss** (only an explicit `A` or `none` downgrades it to a warning). Migration: fix the palette, or set `level` and record why in `acceptedRisk`. `colors.roles.<role>.acknowledgeContrast` is now in ratio points, not Lc, and `vitops lint --fix` cannot convert it: re-measure and set a new value. `contrastLc()` is removed from `@getvitops/utils/color`; use `contrastRatio()`. Token values move: surface roles' light `text-muted` goes from step 700 to 800, and the starter config pins `solid: 700` on `info` and `danger`. Affects **all formats** (emitted token values; layers and class names unchanged).
- **`<wc-multi-field>` is renamed `<wc-multifield>`** and is now a light-DOM, Lit-free element in `elements.js` (it keeps `min`, `max`, `protect-defaults`, Clear, the label attributes and the `multi-field-*` events). Migration: rename the tag; the Bricks element key is renamed to match.
- **The Temporal polyfill is opt-in.** `polyfills.js` no longer loads `temporal-polyfill` for engines without `Temporal`, since nothing in core reads it. A site whose own scripts call `Temporal` adds `vitops({ polyfills: { enable: ['temporal'] } })`. The same option's `disable` leaves any other feature-detected polyfill out.

### Added

- **Accessibility:** `site.accessibility` (`standard`, `level`, `acceptedRisk`); a **high-contrast layer** (`prefers-contrast: more`, `data-contrast="more"`, `.contrast-toggle`) with `<ContrastToggle />` / `<wc-contrast-toggle>` and `<Head contrast />` (CSS and tailwind formats; `site.accessibility.contrastToggle`, with a second axe pass in `vitops audit`); a generated **accessibility statement**, the fourth legal document (`vitops legal --doc accessibility`); `<Head textScale />`; forced-colors outlines on floating surfaces. New `vitops-compliance`, `vitops-accessibility` and `vitops-privacy` skills (AODA headcount rules, CASL, PIPEDA, Law 25, GDPR).
- **The config form**, which edits a `site.json`: `@getvitops/config/forms` (fields, projections, steps, validator, form codec, `mergeOwned`), `@getvitops/utils/forms` (a renderer producing a complete no-JS form), `<wc-field>`, `<wc-config-form>` (live validation, `merged(base)`), `<wc-stepper>` and `.stepper`/`<StepperNav>`, `<wc-multifield>` (add/remove rows, fieldset rows in `<details>`), `<wc-color-field>` (the OKLCH picker, fetched on first open), and the brand step (palette seeds, roles, fonts, shadows, layout). **`<wc-config-preview>` / `<ConfigPreview>`** regenerate the token layers in the browser (`@getvitops/generator/preview`) and show an edit on the page before anything is built. `/configure` on the docs site is the working example. The generator is now split into a pure `build.ts` (no `node:*`) and the Node-side `generate.ts`; `generate()` output is unchanged.
- **Every element states its no-JS standing** with a `@fallback full|partial|none` docblock tag, surfaced in the components reference.
- **Foundational elements:** `<Breadcrumbs>`, `<wc-tabs>`, `<wc-combobox>`, `<wc-format>` and `<wc-range>`, each with a real fallback and an Astro wrapper; `vitops_tabs` and `vitops_tree` blocks.
- **Location and service pages:** `<LocationPage>` and `<ServicePage>` turn an `organization.locations` / `services` entry into a page with the right JSON-LD.
- **EmDash environments:** promotion rehearses on a throwaway copy of production, and syncing production into dev no longer wipes dev (`vitops emdash db`, `schema apply`).
- `vitops({ polyfills })` and the `@fallback` column are described above; the Google Business Profile API approval is a step in `SETUP.html`; scaffolded sites format `.astro` files with Oxfmt.

### Fixed

- `vitops emdash prepare-db` on a clean runner: it created `.vitops/` after writing its log and relied on `astro dev` detaching by itself (Astro 7 does that only when it detects an AI agent), so it ran in the foreground until a 5-minute timeout.
- `<wc-image-compare position>` was ignored on first render; `<wc-copy>` announces its result through a live region; `<wc-entries>` clones cells instead of copying `innerHTML`; `interpolate-size` is set once, page-wide, in the animation engine; a form field is marked required only when everything above it is; a config form's save no longer resurrects a removed row or a cleared value.
- `vitops-compliance`'s skill frontmatter was invalid YAML, so the skill was skipped on sync.

Removed with no consumer impact: the unregistered, unshipped `WCIconPicker` and `WCTypography`. `@getvitops/vite` — no consumer-facing change in this package.

## 8.3.0-alpha.5 (+ `@getvitops/emdash` 2.0.0-alpha.5, `@getvitops/create` 0.9.0-alpha.5, `@getvitops/skills` 0.1.0-alpha.2) — alpha channel

Site chrome, call-tracking numbers, a leaner scaffold `AGENTS.md`, and a plainer release cooldown in the templates.

### Breaking

- **`@getvitops/skills`: skills are renamed by scope.** `custom-blocks` → `vitops-emdash-pages`, `content-and-deploys` → `vitops-emdash-content-and-deploys`, `contact-form` → `vitops-emdash-contact-form`, `csp` → `vitops-csp`, `see-the-page` → `vitops-see-the-page`, `ads` → `vitops-ads`. The `vitops-` and `emdash-` prefixes are reserved for toolkit skills. Migration: `vp install` relinks; in `.gitignore` replace the per-skill `.agents/skills/<name>` and `.claude/skills/<name>` lines with `.agents/skills/vitops-*`, `.agents/skills/emdash-*` and the same two under `.claude/skills/`. A site's own skill must not use those prefixes. `vitops agents sync` now lists (and links) `emdash-*` skills only when `emdash` is a dependency.
- **Scaffolded `AGENTS.md` is much shorter** (EmDash 212 → ~70 lines, static 141 → ~50); the removed guidance lives in skills (`vitops-emdash-pages` is new, `vitops-consent` is split out of `vitops-design-system`). Existing sites keep their own file; the managed block at the top is rewritten by `vitops agents sync` (no version stamp, summaries cut at a clause, `vp exec vitops docs`).
- **Templates: the 3-day release cooldown has no third-party exemptions.** `vite-plus`, `vite` (the `vite-plus-core` alias) are `^1.5.1` (the fix for a critical security bug in 1.5.0) and `emdash`, `@emdash-cms/cloudflare` are `^1.4.0`, instead of `latest` behind an exemption; only `@getvitops/*` is exempt. The old setup failed `vp create` with `ERR_PNPM_NO_MATURE_MATCHING_VERSION` whenever vite-plus had just pinned a fresh `@oxc-project/*`. Migration: reduce `minimumReleaseAgeExclude` to `'@getvitops/*'`, set the `catalog` and `package.json` entries to those ranges.

### Added

- **`site.chrome`** (`@getvitops/config`): `masthead` (position, behaviour, surface, tone, layout, width, elevation, fluid `height` and `inset`) and `nav` (`compact`, `drawerSide`, breakpoints, depths), read by the new `<Masthead>` and by `<SiteNav>` (`compact="dropdown"`, `drawerSide`, `megaDepth`, `megaPanel`). `@getvitops/emdash` adds `VitopsMegaPanel` (mega panel column from the widget area `mega-<slug>`). Scroll effects are `scroll-state()` container queries that only subtract from a solid, visible bar, so browsers without them (Firefox today) show that bar. CSS: **all formats**. The EmDash template renders through `<Masthead>`.
- **Call tracking numbers:** `site.ads.google.callTracking` (Google website call conversions) and `site.tracking.phoneNumbers` (per-platform numbers); the `tel:` beacon records which number was shown. `vitops ads check` checks the provider against the privacy-policy processors. New `vitops-ads` skill.
- **`playwright-cli`** is how agents look at rendered pages: both templates add `playwright`, run `playwright cli install --skills` on `prepare`, and deny browser MCP servers; new `vitops-see-the-page` skill.

### Fixed

- Docs: `site.ads.google.conversionLabel` and `vitops ads` state the Google Ads category each conversion action needs (`call` → Phone call lead, `email` → Contact, `form` → Submit lead form).

`@getvitops/vite` — no consumer-facing change in this package.

## 8.3.0-alpha.4 (+ `@getvitops/emdash` 2.0.0-alpha.4, `@getvitops/create` 0.9.0-alpha.4, `@getvitops/skills` 0.1.0-alpha.1) — alpha channel

Fixes from the vitops.ca build against alpha.3.

### Breaking

- **`.tone` no longer paints a background.** It sets colour variables; `.tone--tint` (surfaces) or `.tone--solid` paints. The emdash blocks add `tone--tint` where they are surfaces (callout, panel/hero cards, toned section, hero, nav, reviews, `theme`), so block users change nothing; **hand-written markup that relied on `.tone` painting needs `tone--tint`**. css/bricks/tailwind.
- `vitops_section`'s new fields are snake_case (`cta_label`, `cta_href`, `secondary_label`, `secondary_href`); a block type's slugs cannot be camelCase.
- `.custom-select` is `display: block` (was `inline-block`).
- The templates' `button` pattern is now the `btn` affordance; the filled tier is `.cta`.

### Added

- **Scaffold patterns:** `cta`, `link`, `details`, `steps` in `patterns.items`; a `ui-accent` role. `.cta` previously had no CSS in a scaffold.
- **`vitops_section` as the page opener:** CTAs, `*accent*` heading runs, `stack: rhythm`; a plain section now spaces head from body.
- **`.rhythm` block gap** (`--rhythm-block`, `--rhythm-block-action`), bare child links blockified, `rhythm-flex` utility.
- **Tone:** `colors.tint` (solid-derived tint, opt-in), per-card `theme`, `roles.<r>.acknowledgeContrast`.
- **Steps:** outlined marker, `steps--cards`, `steps--animated`, `steps` config pattern. Logos kicker/note/link; pricing `yearly`/`note`; `<SiteFooter>` `brand` slot; accordion chevron.
- **`vitops emdash form-template`**; `checkboxes` accepted in `site.templates`; `prepare-db` validates `site.json`, logs to `.vitops/prepare-db.log` and fails fast; `check-prerender` warns on sitemap URLs with no page and skips `vitops/**`.

### Fixed

- `<wc-counter>` no longer counts `"1 in 6"`-style figures down from zero; select no longer shows two chevrons; carousel hint contrast; `vitops audit` waits for CSS transitions before axe (ten false contrast failures); template `info`/`danger` solids at step 700 (WCAG 4.5:1).

Known gaps are in `TODO.md`: ~150 pattern transitions run at page load (a colour flash), and `text-on-<role>` is held to APCA Lc 60, below WCAG AA.

## 8.3.0-alpha.3 (+ `@getvitops/emdash` 2.0.0-alpha.3, `@getvitops/create` 0.9.0-alpha.3) — alpha channel

**`vitops agents sync`**: the managed `AGENTS.md` block is now a short fenced block at the **top** of the file
(config, "prefer the framework's classes", and links to the skills linked from installed `@getvitops/*`
packages, each with a one-line "use when"), replaced in place on later runs and leaving the rest of the file
alone. It also links the skills of an installed `@getvitops/skills`. The templates run it from `prepare` and
ship the block. **No consumer-facing change in the other packages** beyond the version.

## 8.3.0-alpha.2 (+ `@getvitops/emdash` 2.0.0-alpha.2, `@getvitops/create` 0.9.0-alpha.2, new `@getvitops/skills` 0.1.0-alpha.0) — alpha channel

Prerelease on the `alpha` dist-tag; not on `latest`. Per-package detail is in each package's CHANGELOG.

**Breaking (`@getvitops/emdash`): every block type is now `vitops_<name>`** (`vitops_cards`, `vitops_hero`, …;
was `vitops.<name>`). EmDash validates a block type slug as `[a-z][a-z0-9_]*`, so `vitops_section` could never
be dotted and there were two styles. Rename `_type` values in stored content and `seed/seed.json`, `components`
keys in `<PortableText>`, and `blocks.include/exclude` entries. `vt_*` types are a site's own.

Added:

- **`@getvitops/skills`**: agent skills (`custom-blocks`, `content-and-deploys`, `contact-form`, `csp`) linked into
  a project by `skills experimental_sync` (the templates run it on `prepare`), so they update with the package.
- **`theme` on every block**, on `<VitopsWidgetArea>` and via `themeAttrs()`: a site colour role, tinted or
  filled, with the generator's computed readable text. The generator emits `--color-<hue>-<step>-on` for hue
  fills.
- Per-item `tone`/`color` on cards, stats, steps and hero cards; hero card eyebrow and button; `vitops_logos`
  text entries; hero/section heading level `h1`/`p`; a "tick any number" form field; `formTemplateFromBlock()`.
- `SiteFooter` columns; `draft`/`hidden` menu items and `<SiteNav>` `actions` slot; size hooks
  (`--steps-title-size`, `--stats-figure-size`, `--card-title-size`).
- `vitops emdash build`, and `check-prerender` checks: dropped blocks (fails), dead links, `<h1>` count, form
  delivery and privacy inventory (warn; `--strict` fails).

Fixed: a circular import that emptied the plugin block map in static builds (blocks inside a section were silently
dropped); counter figure shown twice without `.sr-only`; empty content widgets rendering their title; the
template's sitemap listing `/pages/<slug>`; `.gitignore` swallowing hand-written `src/styles/` files.

Migration for existing sites: set the `pages` collection `urlPattern` to `/{slug}` in the admin (the seed applies
once); replace `astro build && vitops emdash check-prerender` with `vitops emdash build`; add
`@getvitops/skills` and `skills`, and set `prepare` to `vp config && skills experimental_sync -y -a claude-code --no-frozen-lockfile`.

## `@getvitops/create` 0.8.2 — 2026-11-04

Template documentation only. The EmDash template's README and `AGENTS.md` now give the per-project
skills install as `npx skills add emdash-cms/skills --skill '*' -y`: the CLI writes to `.agents/skills/`
and symlinks into `.claude/skills/`, so every agent sees the same files. (0.8.0/0.8.1 named
`-a claude-code`, which copies into `.claude/skills/` only.) **No consumer-facing change in any other
package** — the toolchain stays at 8.2.0 and `@getvitops/emdash` at 1.0.0.

## 8.2.0 (+ `@getvitops/emdash` 1.0.0, `@getvitops/create` 0.8.1, new `@getvitops/config` 8.2.0) — 2026-11-04

The first non-prerelease since 8.1.0. **It includes everything in the 8.2.0-alpha.0 notes below**
(the alpha never reached `latest`), plus the work since: EmDash blocks as a real tier, a security
and accessibility pass, `site.seo` as one source, and the scaffold changes. `@getvitops/core`,
`generator`, `utils`, `cli`, `vite`, `astro` and the new `config` share this version.

`@getvitops/emdash` jumps 0.3.10 → **1.0.0** (it now needs `emdash`/`@emdash-cms/cloudflare` `^1.4`
and peers on `@getvitops/astro` / `@getvitops/core` `>=8.2.0`). `@getvitops/create` 0.7.0 → 0.8.1.

### Breaking

- **EmDash 1.x and Vite+ 1.x only** (`@getvitops/emdash`). Peers are `emdash` /
  `@emdash-cms/cloudflare` `>=1.0.0 <2`; a site on EmDash 0.x must upgrade EmDash first.
- **Config validation rejects unknown keys** — carried from the alpha notes below; a typo'd field now
  fails `vitops validate`.
- **`site.seo`'s dead fields are removed** (nothing read them, so a config using them was already
  ineffective): `descriptionTemplate` → `defaultDescription`; `openGraph.siteName|title|description`
  and `twitter.title|description|image` → set per page on `<Seo />`, or use the site-wide fields
  below. `openGraph.type` is now `website | article | profile`. A config still carrying one fails
  validation with an unrecognised-key error.

### Added

- **`@getvitops/config`** — the `site.crm` / `ads` / `reviews` / `seo` / `searchConsole` /
  `notifications` / `tracking` / `security` / `deployment` schemas as a leaf package, so the provider
  code in `@getvitops/utils` imports its own config types instead of hand-copied mirrors. The
  generator re-exports every moved name; no import path changes. First published in this release.
- **`site.seo` is the single source of `<Seo />` defaults.** It gains `siteName` (falls back to
  `organization.name`), `defaultTitle`, `defaultDescription`, `openGraph.localeAlternates` and a
  structured `openGraph.image`; text fields are localisable; the environment's `robots` wins, the
  same fact `vitops robots` and `search notify` read. `vitops({ seo })` still works as an override.
  New export: `resolveSeoDefaults()`.
- **EmDash blocks are a tier of the component manifest** (`TIERS[].emdash`) with new `vitops.hero`,
  `cards`, `gallery`, `accordion`, `marquee` blocks alongside the originals, and
  **`vitops docs blocks`** prints every block and field for agents.
- **`@getvitops/utils/url` — `safeHref()`**, a Worker-safe scheme allowlist, and `@getvitops/utils/content`
  (`t()`), both Worker-safe subpaths.
- **Scaffolds:** `public/_headers` security baseline (static assets only — Worker-rendered EmDash
  pages are not covered), dev refreshed from prod (content lives in production), magic-link sign-in,
  a 3-day release cooldown, a pinned Astro 7.4 and `.node-version`, and `pnpm@12.16.1`.
  Documents installing the EmDash agent skills per project.

### Fixed

- **Security.** JSON-LD can no longer break out of its `<script>` tag (all 24 `schemas/*.astro`);
  editor-supplied `href`s in EmDash blocks and `nodesToHtml` attributes are scheme-checked; the
  conversion route validates beacon `call`/`email` values.
- **Accessibility.** `<wc-marquee>` gets a pause control (WCAG 2.2.2) and pauses on focus;
  `<wc-consent>` moves and restores focus; `<wc-image-compare>` regions are labelled;
  `<wc-entries>` column nav is no longer `aria-hidden`; reduced-motion is honoured by smooth
  scrolling. Pattern CSS reaches **all formats**.
- `@getvitops/utils/notify` is Worker-safe again (the Google Ads offline upload no longer pulls
  `node:crypto` in), and a CI formatting drift traced to a stale hoisted `oxfmt`.

No consumer-facing change in `@getvitops/vite` beyond the fixed-group version bump.

## 8.2.0-alpha.0 (+ `@getvitops/emdash` 1.0.0-alpha.0, `@getvitops/create` 0.8.0-alpha.0) — 2026-09-30

**Published on the `alpha` npm dist-tag, not `latest`** — this bundles a large amount of work
that accumulated since 8.1.0 without a release in between (EmDash 1.0/Vite+ 1.0 realignment,
the vNext plans/entitlements + A/B-experiments + conversion-tracking work, and more). Install
explicitly (`@getvitops/astro@alpha`, etc.) to pick this up; `latest` is untouched. Expect a
real, non-prerelease version once this has been exercised by at least one downstream consumer.

### Breaking

- **Config validation now rejects unknown keys instead of silently stripping them.** Every
  object in `ConfigSchema` switched from `z.object` to `z.strictObject`, matching what the
  published JSON Schema always asserted but the runtime validator never enforced. A typo'd
  field now fails `validateConfig()`/`vitops validate` with an `unrecognized_keys` error
  instead of silently doing nothing.
- **New `site.plan` entitlement gate.** An existing config using `site.abTesting.enabled`,
  any `environments.*.variant`, an enabled `site.experiments` entry, or
  `site.tracking.enabled` now needs a matching `site.plan.addons` entry (`ab_testing` and/or
  `server_side_tracking`), or `validateConfig` rejects it. Add
  `site.plan: { key: '<your-plan>', addons: [...] }`.

### Added

- **`site.plan`/`PLAN_CAPABILITIES`** — commercial plan/add-on entitlements, gating which
  capability fields a config may turn on (see Breaking above).
- **`site.experiments` + `vitopsAbTesting()`** (`@getvitops/astro/middleware`, the first Astro
  middleware this toolchain ships) — runtime, per-visitor A/B content experiments for a page
  that must stay at one URL, distinct from `site.abTesting`'s existing build-time variant
  merge. `<Analytics />` gained a matching reporting hook for Plausible/Matomo/GA4.
- **`site.ads.<platform>.conversionLabel` widened to a per-action map**
  (`{ call?, email?, form? }`, bare string still means `call`) — a call, an email click and a
  form submission (via the new `vitopsFormConversion()` client helper) now report as distinct
  Google Ads conversion actions instead of sharing one. Also fixes a rate-limit bypass in
  `createConversionRoute()` (the key used to trust the client's raw `event` field).
- **`site.notifications.actionUrl`** — an optional `{clickId}`-templated link rendered as an
  "Actions" section in the conversion-notification email.
- **`mailto:` link click tracking**, alongside the existing `tel:` tracking — both now also
  fire a Google Ads conversion when a `conversionLabel` is configured.
- **`site.crm`** — push form submissions into HubSpot, Zoho Bigin, or Jobber server-side,
  hung off the same `createConversionRoute()` every conversion already reaches.
- **`vitops email setup|check`** — connects `site.notifications.email.from` to whether its
  sending domain is actually onboarded, instead of failing silently in production.
- **`toNotifyContext(config)`/`toCrmConfig(config)`/`resolveOrganizationName(config, locale?)`**
  (`@getvitops/astro/routes`) — build `createConversionRoute()`'s options straight from a
  resolved `Config` instead of hand-writing them.
- **The EmDash design-system-editor plugin** (`@getvitops/emdash`, part of its 1.0.0 bump) —
  live-editing a site's design system from inside EmDash's admin.
- A build warning when `site.locales`/`site.defaultLocale` disagree with `astro.config.mjs`'s
  own `i18n` block.

### Fixed

- **`<Icon />` no longer 500s a Cloudflare Workers SSR page.** It statically imported from
  `@getvitops/generator`'s root entry, which reaches lightningcss — a native binary Workers
  can't `require()`. Fixed via a new Worker-safe `@getvitops/generator/icons-sprite` subpath.
- `PLAN_CAPABILITIES.ab_testing.gates` now also checks `site.experiments` (it previously
  missed the newer runtime mechanism entirely).
- A stale `tracking.ts` cookie-parsing bug (truncated at the first `=`, never URL-decoded).

No consumer-facing change in `@getvitops/vite`; bumped only because it shares the fixed
version group.

## 8.0.1 — 2026-08-28

One consumer-facing change, riding on 8.0.0's heels while it still has no adopters: the
`--site` → `--input` CLI flag rename that 8.0.0's own notes said was "deferred rather than
spending a major bump on a rename with no other breaking change riding along." That reasoning
no longer applies once a major has already shipped, so it lands now as a patch instead of
waiting for the next one.

Only `@getvitops/cli` carries a real change here; `core`, `generator`, `utils`, `vite` and
`astro` are bumped because the six share one version — **no consumer-facing change in this
package** beyond the fixed-group version bump.

### Fixed

- **`vitops icons`'s `--site` flag is renamed to `--input`**, matching `legal`/`robots`/`reviews`
  and every other `Config`-anchored command. Same default (`./site.json`), same short flag
  (`-i`); only the long name changes. Migration: replace `vitops icons --site <path>` with
  `vitops icons --input <path>` (or `-i`).

## 8.0.0 — 2026-08-28

A lightbox rebuild, GBP reviews, and a schema.org builders subpath move landing together — the
subpath move is what forced this release to major, since the six packages release as one
version; `vitops icons`'s own `--site` → `--input` rename was deliberately deferred out of this
release for exactly that reason (see 8.0.1 above, where it landed instead).

Only `@getvitops/core`, `generator`, `utils` and `astro` carry consumer-facing change here.
`@getvitops/cli` and `vite` ship with **no consumer-facing change in this release** — they are
bumped because the six share one version.

### Breaking

- **The lightbox is rebuilt on one `<dialog>` wrapping the existing carousel** (`css`/`bricks`
  and `tailwind` formats — `.lightbox-dialog`'s markup contract changed), fixing a flicker on
  prev/next and a stutter on open. `<Gallery />` now emits ONE `<dialog class="lightbox-dialog">`
  per gallery instead of one dialog per image; `.gallery__trigger` is a plain
  `<a href="#slide-id">`, not a `command="show-modal"` button. `.lightbox-dialog__content` /
  `__image` / `__nav` / `__nav-button` / `__caption` are gone — the dialog's child is
  `.lightbox-dialog__track` (a `.carousel`), reusing its prev/next, dots, arrow keys and swipe
  rather than reimplementing them. `<wc-gallery>` fires the same `gallery-open`/`gallery-change`
  event shapes. Migration: a consumer using `<Gallery />` needs no changes; anyone who
  hand-authored `.lightbox-dialog` markup must move to the new single-dialog-wrapping-a-carousel
  shape (see `patterns.astro`'s "Gallery, hand-authored" demo).
- **schema.org JSON-LD graph builders moved to `@getvitops/utils/schema`** (`utils` only).
  `articleGraph`, `breadcrumbGraph`, `faqGraph`, `itemListGraph`, `localBusinessGraph` and
  `organizationGraph` are no longer exported from the bare `@getvitops/utils` entry point —
  import them from `@getvitops/utils/schema` instead. The bare entry point pulls in
  `sharp`/`png-to-ico` for favicon generation, which a server-rendered page must not carry into
  its Worker bundle when it renders a schema component under `output: 'server'`.
  `@getvitops/astro`'s own schema components already import from the new subpath, so a consumer
  using only those needs no change.

### Added

- **Google Business Profile reviews: fetch, cache, render** (`vitops reviews`, `site.reviews`,
  `@getvitops/utils/reviews`, `<ReviewCard>`, `<Marquee>`, the `.review` pattern in `css`/`bricks`
  and `tailwind`). No breaking change; see AGENTS.md's "Google reviews" section before enabling
  `schema` (JSON-LD) — it defaults off because Google's structured-data policy treats a business
  marking up reviews of itself as ineligible for review rich results.

### Fixed

- Repo-wide simplification pass: de-boilerplate the CLI, dedupe shared cache/plan primitives in
  `@getvitops/utils`, drop dead code, tighten dependency hygiene. No breaking changes.
  `@getvitops/core`'s 12 runtime deps moved from `dependencies` to `devDependencies` (they were
  already bundled into `dist/elements.js`/`dist/polyfills.js`/`dist/deferred.js`, so a consumer
  was installing them twice for nothing — no change to what ships). Deleted `old-css-lib/` (59
  files, superseded by `packages/core/css/`) and a dead, silently-diverged Astro module
  (`packages/astro/src/scripts/deferred.ts`).

## 7.0.0 — 2026-08-11

A gallery/lightbox split, `<wc-tree>` gaining real keyboard navigation, and a backlog of
smaller features (`<wc-counter>`, `itemListGraph()`, GBP location fields, an `ADC`/`gcloud`
login path for `vitops search`) all landing in one release.

Only `@getvitops/core`, `generator`, `utils` and `astro` carry consumer-facing change here.
`@getvitops/cli` and `vite` ship with **no consumer-facing change in this release** — they are
bumped because the six share one version.

### Breaking

- **`.lightbox` (the thumbnail grid) is now `.gallery`** (all formats), so it composes with the
  dialog it opens (`.lightbox-dialog`, unchanged) instead of sharing its name. Not reachable by
  `vitops lint --fix` (that renames colour tokens, not classes) — migrate by hand: `.lightbox` →
  `.gallery`, `.lightbox__item` → `.gallery__item`, `.lightbox__thumb` → `.gallery__thumb`.
  `<wc-gallery>` (`@getvitops/core/elements`) and `<Gallery />` (`@getvitops/astro`) are new,
  adding prev/next, arrow keys, swipe, an announced counter, and a thumbnail →
  full-image `startViewTransition` morph on top of a zero-JS native `<dialog>` fallback.
  `<Carousel />`'s `CarouselSlide.src` also now accepts `ImageMetadata`, purely additively.
- **`<wc-tree>` now unwraps every branch's `<details>`/`<summary>`** into a plain, JS-owned
  structure with real `role="tree"`/`role="treeitem"` semantics and roving-tabindex keyboard
  navigation (arrow keys, Home/End, type-ahead), replacing native tab-through-everything. The
  no-JS fallback is unaffected — still native nested `<details>`. Two things break for a
  consumer that reached into the enhanced DOM: a captured `<details>`/`<summary>` reference
  (`tree-toggle` replaces it) and tab-order expectations (arrow keys replace tabbing between
  rows). `patterns/tree.css` gains `.tree__summary` (all formats); visually unchanged.
- **`radii.pill` / `--br-pill` is gone** (`css`/`bricks` only — tailwind never emitted it and
  already ships its own). `999px` is a shape, not a config-editable design decision, so it's now
  the `rounded-full` utility (plus a new `rounded-none`), matching Tailwind's naming. A consumer
  overriding `--br-pill` directly should override the specific hook instead — `--br-switch-track`,
  `--br-count` or `--br-badge-indicator` — each of which already existed and now falls back
  straight to the literal. `.badge` is unaffected; it already resolved to `999px` and still does,
  now through its own override. Not reachable by `vitops lint --fix`.

### Added

- **`vitops search` now works from a `gcloud` login** (Application Default Credentials), not just
  the explicit `VITOPS_GOOGLE_*` vars — removes the footgun where a self-created OAuth client sits
  in _Testing_ status and Google expires its refresh token after 7 days. Needs a new
  **`site.google.project`** field (required for a user credential, refused for a service account)
  so API usage attributes to the right Cloud project per site; an ADC credential missing it is now
  refused before any request, naming the file and the project gcloud recorded for it.
- **`<wc-counter>`** — animates a number from a start value to the value already in its own
  fallback text, on intersection, formatted through `Intl.NumberFormat` so a grouped `1,284` never
  animates through ungrouped intermediates. CSS drives the interpolation and easing curve
  (`data-easing` maps onto the real `animation.css` tokens) so nothing duplicates them in JS.
  `patterns/counter.css` (all formats); `<Counter />` in `@getvitops/astro`.
- **`itemListGraph()`** (`@getvitops/utils`) — a pure schema.org `ItemList` JSON-LD builder,
  extracted from `<Carousel />`'s inline object literal so any consumer can build a valid
  `ItemList` for content outside the six Google carousel rich-result types. `<Carousel />`'s
  `CarouselItem['type']` now accepts any string as a result — additive, existing callers unaffected.
- **Four new `organization.locations.<slug>` fields** — `hoursSpecial`, `photos`, `sameAs` (the
  location's own listing URLs) and `listings` (external ids keyed by platform: `google`/`bing`/
  `apple`) — what GBP, Bing Places and Apple Business Connect actually need, surfaced through the
  new `localBusinessGraph()` builder (`@getvitops/utils`, a sibling of `organizationGraph()` and
  friends). `<LocalBusiness />`'s prop type is now that builder's options type, not a local
  interface that had drifted from it.

### Fixed

- **`<wc-carousel>`'s dot-nav arrow keys now follow writing direction** — previously index-based
  and backwards in RTL. Two fast arrow presses no longer land on the same dot twice.
- **An `ADC` file in `GOOGLE_APPLICATION_CREDENTIALS` no longer hard-exits** `vitops search` —
  that variable carries both service-account and gcloud-login credentials, and only the former was
  handled; it's now discriminated on `type`, the field Google's own libraries switch on.
- **`@getvitops/core`'s build now minifies the CSS/HTML inside its Lit `css`/`html` template
  literals**, which a JS minifier can't see through — `elements.js` previously shipped that markup
  and styling byte-for-byte unminified. No behaviour change, smaller bundle.

## 6.0.0 — 2026-08-08

The carousel, reworked so that it actually works outside Chromium.

Only `@getvitops/core`, `generator` and `astro` changed. `utils`, `cli` and `vite` carry **no
consumer-facing change** — they are bumped because the six share one version. `@getvitops/emdash`
0.3.6 rewires its carousel block onto the new Astro component and raises its `@getvitops/astro`
peer to `>=6.0.0`.

`::scroll-button()`, `::scroll-marker` and `::scroll-marker-group` are still Chromium-only — not
Baseline, Safari landing, Firefox flagged — and the pattern was written as though they were
universal. In Firefox that meant a carousel with no arrows, no dots, and (because `.carousel` set
`scrollbar-width: none`) nothing at all telling the visitor the strip scrolled. There is no usable
polyfill: the only candidate is the spec author's `flackr/carousel` prototype, which is unpublished,
targets the superseded syntax (`::scroll-left-button`, `:checked`) and only re-parses inline
`<style>` elements, so it would never see a linked stylesheet.

So the framework stops assuming, and states which branch is live **in the stylesheet**: one
`@supports` sets `--carousel-native-nav: 1`, and `<wc-carousel>` reads that custom property back
rather than re-running `CSS.supports`. The condition is therefore written once. It also answers the
better question — not "does this engine know the pseudo-element" but "did my stylesheet's native
branch apply" — so a page that loads `elements.js` without the framework CSS gets working controls
instead of none.

### Breaking

- **`.carousel` is now a shell; `.carousel__track` is the scroller** (all formats). The hint and the
  fallback controls need somewhere that isn't the scrollport, and the shell lets them be
  `position: absolute` against it — replacing `position: fixed` + `anchor-name`/`position-area`,
  which pinned the autoplay button to a **viewport corner** in any engine without anchor
  positioning (the oddbird polyfill supports neither `position-area` nor pseudo-element anchors, so
  it never rescued it). Migration: wrap the slides in `<ul class="carousel__track">`. The 5.x
  single-element form still has a CSS path (`:not(:has(> .carousel__track))`) and the element
  promotes it at runtime, but it is deprecated — it has nowhere to put the hint, and author CSS
  matching `.carousel > .slide` breaks once the element promotes.
- **Looping is opt-in: `<wc-carousel loop>`.** It was unconditional. Cloning triples the markup,
  duplicates every image element and makes the scrollbar report 3× the real content, which is a bad
  default for the majority of carousels that never wanted an infinite strip. `autoplay` implies
  `loop`. Migration: add the attribute (or `loop` on `<Carousel />`).
- **`[part='autoplay']` → `.carousel__autoplay`**, aliased for one release. `part` only crosses a
  shadow boundary and this element is light DOM, so it was an arbitrary attribute selector wearing
  a platform name. The button is also appended to the shell now, not into the grid track where it
  formed a slide-width column.
- **The host role is `group`, not `region`.** `region` is a landmark, so a page with four carousels
  grew four landmark entries. `<Carousel landmark />` opts back in where the carousel really is a
  page-level landmark.
- **`carousel--auto-pages` degrades to a plain multicol strip** where `::column` is missing, rather
  than being emulated. Reimplementing column fragmentation in JS is a layout engine; the strip still
  scrolls and snaps.

Not reachable by `vitops lint --fix`: `.carousel` → `.carousel__track` is a structural change, not
a rename, so no token rewrite can express it. The migration is the wrapper element above.

### Changed

- **The scrollbar is visible by default** (`scrollbar-width: thin`, was `none`) and a
  "Scroll for more" hint renders above the strip. Both dim once the visitor scrolls — via a named
  scroll-progress timeline hoisted with `timeline-scope` where available, and a `data-scrolled`
  attribute the element sets otherwise. (Not `scroll-state()`: its queries match _descendants_ of
  the scroll container, and the hint is deliberately not one.) Opt out with
  `.carousel--no-scrollbar` and `hint={false}`. This is a visual change on every existing carousel.
- **`global.css` gains a narrow media reset** — `max-inline-size: 100%` on `img`/`svg`/`video`/
  `canvas`/`iframe`/`embed`/`object` and `block-size: auto` on `img`/`video`, both in `:where()` and
  in `vitops.base` so they lose to everything. Deliberately **without** `display: block` on `img`:
  that is the half of the classic reset that breaks inline images in prose, `.icon > img`, marquee
  logo runs and `.rhythm`'s sibling spacing.

### Added

- **`@getvitops/astro/components/Carousel.astro`** — the tier-3 wrapper, emitting semantic
  `<ul>`/`<li>`/`<figure>` markup, a focusable scroller, and the right per-slide image priorities:
  the first slide `eager`/`high` as the LCP candidate, the rest `lazy`/`low`/`async`.
  `loading="lazy"` is honoured for images clipped by a horizontal scroll container, so off-screen
  slides defer **with no JavaScript** — no `data-src` + IntersectionObserver to fail. The EmDash
  `vitops.carousel` block is now a thin adapter over it.
- **Real prev/next buttons and dot navigation** built by `<wc-carousel>` where the pseudo-elements
  are absent, carrying the classes `carousel.css` styles with the same declarations as the native
  path. A guard (`carousel-parity.test.ts`) asserts the two blocks stay identical — they cannot be
  one selector list, because a list containing an unparseable pseudo-element is dropped wholesale.
- `carousel--markers-below`, `carousel--no-scrollbar`, and `--carousel-slide-aspect` /
  `--carousel-media-fit` / `--carousel-button-size` / `--carousel-hint-*`.

### Fixed

_All formats._

- **`::scroll-button()` glyphs sat off-centre in their circles.** `global.css`'s reset is
  `*, *::before, *::after`, which does not reach a `::scroll-button()` — so the pseudo was
  `content-box` carrying Chrome's UA `padding: 1px 6px`, and `inline-size: 44px` + `aspect-ratio: 1`
  sized a 56×46 ellipse. `line-height: normal` let the glyph ride its own half-leading on top of
  that.
- **The button hover state was a no-op**, setting the same `--color-bg-surface-muted` the base rule
  set; the token migration had flattened two distinct oklch literals onto one variable.
- **Slide heights varied with each image's aspect ratio** — `carousel.css` had no `img` rule and
  `global.css` no media reset, so one portrait photo set the row height for a strip of landscapes.
- **Navigation was physical, not logical.** `::scroll-button(left|right)` and `scrollLeft`/
  `offsetLeft` arithmetic put "previous" on the wrong side in RTL and pointed the chevron the wrong
  way; `hasScrolled` never fired there at all, because `scrollLeft` is negative in an RTL scroller.
- **Cloned slides duplicated their `id`s**, and cloned images kept the LCP candidate's
  `eager`/`fetchpriority="high"`.
- **`scrollBy(clientWidth)` overshot** whenever `--carousel-slide-size` was not `100%`; stepping now
  scrolls a specific slide into view, which also honours `scroll-padding-inline` and snap alignment.
- `index.html`'s carousel demo set `--carousel-columns: 3` without `carousel--auto-pages`, so it did
  nothing.

## 5.0.0 — 2026-08-08

Two themes. **Dangling token references and contradictory config are now build failures** rather
than things that resolve to nothing in the browser. And **the framework states which layout
patterns are foundational, and reports it when you reach past them** — from repeated downstream
reports that sites were inventing a `.wrap` class instead of using `.centered`, and that
`.subgrid` was going essentially unused.

Read the Breaking section if you have a config with hand-written `var(--…)` references, or CSS
that absolutely positions inside a `.subgrid-card`.

### Breaking

- **`validate()` resolves every `var(--…)` a config authors** — in `patterns.defaults` / `radii` /
  `groups` / `items.*.{base,overrides,states}`, `typography.roles` and `shadows` — against the
  tokens that config actually emits, and a reference to a token that does not exist now fails the
  build. One downstream config shipped a `.cta` whose `color` fell back to `inherit` on a brand
  fill (unreadable text on every filled button), and two of its four dead references had been dead
  for several releases with nothing reporting them. Anchored to the namespaces the generator owns
  (`--color-*`, `--shadow-*`, `--z-tier-*`, `--surface-glass`, `--overlay`); a reference carrying a
  fallback is never flagged. **`vitops lint --fix` is the migration** — it rewrites pre-1.0
  colour-grammar references in a single pass, because several of those renames rotate and applying
  them sequentially compounds them.
- **A genuine contradiction between `site.*` config and `vitops({ … })` options fails the build**,
  naming both sides. These were two hand-synced declarations of the same fact with nothing
  comparing them, so a site could ship a cookie notice naming categories its banner never offered.
  An absent option is not a contradiction — it takes the config's value.
- **A surface-shaped role declared chromatic now warns**, and `--surface-glass` / `--overlay` /
  `.glass` are no longer emitted when `surface` is chromatic (they read `--color-bg-surface`, which
  a chromatic role does not emit, so they pointed at nothing). _(css/bricks; the tailwind format
  emits its own equivalents from `@theme`.)_
- **`.subgrid-card` now sets `position: relative`**, so a `stretched-link` inside it needs no extra
  class. If you were absolutely positioning a descendant of a `.subgrid-card` against an ancestor
  _outside_ the card, it now resolves against the card — move the positioning context explicitly.
  _(all formats.)_ Not reachable by `vitops lint --fix`: which ancestor you meant is not something
  the linter can know.
- **`<Subgrid />` renders its slot verbatim — author the `<li>` items yourself.**

  ```diff
    <Subgrid>
  -   <article class="card">…</article>
  +   <li class="card subgrid-card">…</li>
    </Subgrid>
  ```

  It used to parse the slotted HTML and rebuild each child as an `<li>`, carrying over only `class`
  and `style`. That existed solely because a `<ul>` may contain nothing else, and it cost more than
  it bought: the child's tag was discarded, `id`/`data-*`/`aria-*` were silently dropped, and `href`
  could not survive at all. Nothing is copied now, so nothing is lost. `as` picks the container
  (`ul` by default, `ol`, `div`) and all other props are forwarded — they were previously discarded,
  `role` included.

- **`<Cards />` no longer adds `class="card"` to slotted children**, since it no longer parses them —
  write the class on the item. It now emits `<wc-cards>` around a `<Subgrid>`, and like `<Tree />`
  **it emits its own element, so do not wrap it in `<wc-cards>` yourself.** Its previous
  `role="list"` was passed to `<Subgrid>` and silently discarded, so it never took effect.
- **`<Subgrid />` and `<Tree />` emit `role="list"`,** as does the Bricks `sitenav` element.
  `list-style: none` stops Safari + VoiceOver announcing a `<ul>` as a list, so every marker-less
  framework list was quietly losing the semantics its `<ul>` was chosen for. If you hand-write
  `.subgrid`, `.list`, `.facet-list`, `.nav-items`, `.collapse-menu` or `.tree` markup, add
  `role="list"` yourself — the framework cannot add it to markup it does not render, and each
  partial now says so at the `list-style` reset. _(Markup only; no CSS change.)_

### Added

- **A Foundations section at the top of the class reference**, stating six substitutions as
  _temptation → what to write instead_ (`wrap`/`max-width`+`auto` → `centered`; section padding →
  `region`; prose margins → `rhythm`; `repeat(n, …)` → `subgrid`; `repeat(auto-fit, …)` →
  `grid-auto`; `flex`+`gap` → `cluster`). **`.subgrid`, `.cluster`, `.region` and `.grid-auto` were
  absent from that reference entirely** — `vitops docs classes` is the doc an agent fetches to
  decide which class to apply, and the framework's answer for a set of cards was not in it, which
  is most of why it went unused. The same table now ships in the agent skill and in the
  `@getvitops/create` template's `AGENTS.md`, since a pointer to a doc only helps someone who
  already suspects there is something to look up. _(Documentation; no CSS change.)_
- **Two answers for "the whole card is a link", because one cannot exist.** `<li><a class="card">`
  is the shape that gets reached for, and it is wrong in a way that **renders fine** — the `<li>` is
  the grid item, so the anchor is an ordinary block inside it and the tranches within it never reach
  the parent's shared row lines, so the alignment `.subgrid` exists for silently does not happen.
  Putting the anchor in the grid's place (`<ul><a></ul>`) is invalid HTML, so there had been no
  correct shape to reach for.

  There are now two, and they trade against each other, because **no CSS-only technique can make a
  whole card clickable and leave its text selectable** — a transparent overlay necessarily receives
  the pointer-drag:

  | Want                                     | Use                                         |
  | ---------------------------------------- | ------------------------------------------- |
  | zero JS, whole card clickable            | `.stretched-link` — **text not selectable** |
  | selectable text **and** a clickable card | `<Cards>` / `<wc-cards>` — needs JS         |

  `.stretched-link` goes on a link inside the card; its `::after` covers the card. Ships with
  `.relative` for the bare-`.card` case and `.raised` for anything that must sit above the overlay.
  Never layer the two — the overlay wins, so selection is lost and the JS never runs; `vitops lint`
  reports the combination. _(all formats.)_

- **`<wc-cards>` — a new tier-2 element** (in `elements.js`, emitted by `<Cards>`). It adds no
  overlay and instead distinguishes a click from the end of a drag, so the card's text stays
  selectable. Its fallback is the card's own link, fully usable with no JS; it adds no `tabindex`
  and no `role`, so keyboard order and list semantics are untouched; and the pointer cursor is
  applied by the element, so the affordance never appears without the behaviour. It takes no `href`
  — it forwards to the card's real link, which also inherits `target`, `rel`, `download` and
  modifier-key handling rather than reimplementing them.
- **Three new `vitops lint` reuse rules and a markup pass.** The `.centered` rule previously fired
  only when the hand-written CSS already referenced `--width-measure` — precisely the author who was
  never going to hand-roll a container. It now also catches a page-scale `max-width` (≥ 48rem, or a
  `ch` reading measure) with auto margins, and a container-shaped class name (`wrap`, `wrapper`,
  `container`, `inner`, `shell`, …) with any width cap, reading the cap out of `min()` / `clamp()`.
  New rules report a hand-written `repeat()` grid as `.subgrid` / `.grid-auto`, a repeated card set
  laid out without either (a loop rendering a card, or three or more cards written out), the broken
  `<li><a class="card">` shape, and `.stretched-link` layered inside `<wc-cards>`. The markup pass is
  the only check that can see this drift at all — a card list built from utility classes contains no
  bad class and no hand-written CSS. All are `suggestion` severity and do not fail a build without
  `--strict`. They found five real instances in this repo's own docs site.
- **`vitops lint [files...]`** takes explicit paths instead of scanning `--src`, so it can be wired
  into a pre-commit hook — `vp`'s `staged` key appends the staged files to whatever it runs.
  Unreadable and non-source paths are skipped rather than fatal. The `@getvitops/create` emdash
  template now wires it with `--strict` and adds a `lint:design` script.
- **`--help` works on every subcommand.** `vitops lint --help` used to exit non-zero with
  `Unknown option '--help'`; it is now answered before dispatch, and a drift guard fails the build
  if a command has no documented options.
- **`@getvitops/astro/tracking`** re-exports `@getvitops/utils/tracking` (plus `TRACKING_ENDPOINT`),
  so the documented conversion flow works with one install — under strict pnpm, app code cannot
  resolve a transitive dependency, and the obvious workaround drags the integration's Node builtins
  toward a Worker bundle.
- **`sendEmail` takes `timeoutMs` (default 10s).** `binding.send()` had no deadline, so one hung
  attempt hung the request indefinitely. A timeout is retried like any other transient failure.

### Fixed

- **`packages/generator/src/docs.ts` contained a literal NUL byte** (`CODE_SLOT` written as the raw
  character rather than an escape), so libmagic classified it as `data` and grep/ripgrep treated the
  largest doc emitter in the repo as **binary and silently skipped it** — every search for a string
  in it returned nothing, with no error and nothing to notice.
- **`.raised` replaces the advice to use `.relative` above a `stretched-link` overlay**, which could
  not work: a positioned element at `z-index: auto` does not rise above an explicit `z-index`
  regardless of DOM order, so a second link or button in the card stayed underneath and unclickable.
  `.raised` sets both, against the same `--z-tier-raised` token the overlay now uses in place of a
  hard-coded `1`. _(all formats.)_
- **`createConversionRoute`'s example was broken on every supported Astro** — it read the binding off
  `locals.runtime.env`, removed in Astro v6, while the package peers on `>= 7`, and called a helper
  that does not exist. Now uses `import { env } from 'cloudflare:workers'`.
- **`/api/track` is exported as `TRACKING_ENDPOINT`**, and the build warns when tracking is on and
  no route answers it. It was a bare literal inside the inlined capture script: name the route
  anything else and every `tel:` beacon 404s with nothing erroring.
- **`require()` warns when the page has no `<wc-consent>`** — the demand can never be granted, so
  whatever waited on it never ran, silently.
- **`describeEvent` no longer reports "from Unknown"** for forms with no field literally named
  `name`; it falls back through `first_name`/`last_name`, `full_name`, then the email address.
- **`vitops search notify` warns when the sitemap's URLs aren't on the configured origin.** A route
  collision served a valid sitemap listing another site's pages and the run reported a healthy
  submission.
- **`vitops agents` no longer writes a path it guessed** — it finds the config by shape and
  interpolates the resolved path into every emitted command, rather than writing
  "tokens live in `design-system.json`" into a project whose tokens are in `company.json`.
- **`vitops search setup --dry` and `vitops ads setup --dry` run without credentials.** Both also
  now mention that the Cloudflare token needs `Zone:Read` alongside `Zone:DNS:Edit`.
- **`vitops legal` names the files it wrote and flags new ones**, and prints the review reminder on
  the stdout path, where it was missing entirely.
- **`vitops init` writes a versioned `$schema`** (`./node_modules/@getvitops/generator/schema.json`)
  instead of an unpinned unpkg URL that resolved to whatever was newest.
- **`favicon.backgroundColor` and `favicon.name` are described accurately**, and the
  missing-background warning now fires for a dark opaque mark, not only a transparent source.

### No consumer-facing change in this package

- **`@getvitops/vite`** — **no source changes at all** in 5.0.0; it is majored only because the
  toolchain shares one version. No code edit of yours is required. The generator changes it runs do
  still apply, so a config with a dangling `var(--…)` now fails your build through this plugin.
- **`@getvitops/utils`** — bumped by the `fixed` group, but not empty: it carries the `sendEmail`
  timeout and the indexing-origin warning above. No CSS moved and no code edit is required.
- **`@getvitops/emdash` 0.3.5** — a dependency bump to `@getvitops/utils@5.0.0` and nothing else.

### Also

- **Astro and Bricks are documented as the same tier**, having been published as tier 3 and
  **tier 4** in `vitops docs components`, the shipped agent skill and the docs site. Both are
  platform wrappers generating HTML from the classes and elements of tiers 1 and 2 — siblings
  chosen by platform, neither above the other, and no project uses both. The cause was a projection
  axis read as a hierarchy: `Tier` has four keys because there are four tables to render, and the
  number was derived from that key order, so the last key became "tier 4". The advice beside it
  inherited the error, saying to use "the highest-**numbered** tier your stack has". Which patterns
  each tier provides is unchanged. _(Documentation only.)_

## 4.1.0 — 2026-08-06

Ad platforms become something the toolchain can see: a `site.ads` block, a `vitops ads` command that
verifies your domains and emits the pixels, an `<Ads />` component, and a cookie notice that
discloses them. Plus a privacy-policy correction that separates **where** a provider stores
information from **whose law** can reach it — read that section if you have already published a
policy.

### Added

- **`site.ads` — the ad properties a site is linked to**, keyed by platform (`google`, `meta`,
  `linkedin`, `reddit`, `tiktok`, `microsoft`, `pinterest`, `snapchat`). Account id, tag id,
  domain-verification token, consent category. This is the gap the rest of the feature exists to
  close: a pixel pasted into a template was invisible to the toolchain — it set `_fbp` on a site
  whose generated cookie notice never mentioned it, whose consent gate never cleared it on revoke,
  and whose attribution (for LinkedIn and Pinterest) never captured the click ID at all.

  ```jsonc
  {
    "site": {
      "ads": {
        "meta": { "pixelId": "123456789", "domainVerification": "abc123" },
        "google": { "accountId": "123-456-7890", "pixelId": "AW-987654321" },
      },
    },
  }
  ```

- **`vitops ads setup`** ensures each platform's domain-verification DNS record, in Cloudflare via
  `CLOUDFLARE_API_TOKEN` — created only, never edited or deleted. Idempotent: a re-run of a linked
  property is all skips. `--dry` prints the plan; `--check` reports drift and exits non-zero.

  Only four platforms verify a domain at all — Meta, TikTok, Pinterest and Snapchat, by apex DNS
  TXT. **Google Ads, LinkedIn, Reddit and Microsoft Ads have none**: linking there is the tag and
  the account id, and the run says so rather than skipping in silence. No platform Marketing API is
  called — Meta's needs a system-user token, Google's an approved developer token with your own
  account on the line — so the final "Verify" click is surfaced as a reminder.

- **It prompts for the verification token.** The token does not exist until someone opens the
  platform UI, so the first run asks for it, naming the exact UI path, and writes it to your config.
  It is not a secret: it is published in DNS, and the platform fetching it back is the ownership
  proof — the same reasoning that puts the IndexNow key in the config. Prompting needs a TTY; with
  `--dry`, `--check`, `--no-prompt` or in CI you get a named error instead and the run never hangs.
  `--no-write` keeps the answer out of the file.

- **`vitops ads tags`** prints each pixel as an inert, consent-gated `<script>` — `type="text/plain"`
  with the library URL on `data-src`, so an undecided visitor's page issues no third-party request.
  For Bricks, WordPress, Eleventy: any stack without the Astro integration.

- **`vitops ads check`** reports what is invisible at runtime: a click ID the platform stamps that
  attribution does not capture, a pixel while `site.tracking` is off, a property with no tag id.

- **`<Ads />` in `@getvitops/astro`**, plus `environments.<env>.ads` (defaults to `analytics`, then
  true). A sibling of `<Analytics />` rather than part of it: ad properties come from the site
  config, state their own consent category (`marketing` unless said otherwise) rather than having
  one derived, and switch per environment separately — a preview deployment sending pageviews is
  survivable, one firing conversion pixels is not. Both components now render through a shared
  `<GatedTags />`, so the inert markup has one implementation.

- **`li_fat_id` (LinkedIn) and `epik` (Pinterest)** join the click-ID capture vocabulary.

### Fixed

- **A privacy policy no longer conflates storage with legal reach.** A processor carried one
  `country`, flat-deduped into a single sentence claiming both — and privacy law turns on the
  second: the OPC's concern is foreign _access_, not merely foreign storage. New `storage[]` (each
  entry optionally `scope`d) and `operatorCountry`; `country` still works as shorthand asserting
  both. Combining the shorthand with either explicit field is now rejected, because whether it
  narrows or adds are two readings making contradictory legal claims. A country in the policy's own
  jurisdiction is no longer a "transfer" — that is the incoherent _"outside of Canada, including
  Canada"_ fix. A processor with no location at all is now reported on stderr instead of vanishing
  from the disclosure in silence.

### Changes to text you may have already published

- **Adding `site.ads` changes your cookie notice.** Each configured pixel is now named with its
  cookies and its opt-out, derived from the same table that writes `data-consent-cookies` — so the
  notice and the revoke cannot disagree. Re-generate and re-read.
- **Cloudflare, Cloudflare Turnstile, Vercel and Netlify now assert operator jurisdiction and no
  storage.** They previously claimed "stored or processed in the United States", which is a claim
  about the wrong fact — Cloudflare is anycast, and Workers/R2 have residency controls the config
  cannot see. A site whose only foreign element is its host or Turnstile stops claiming foreign
  storage and discloses foreign legal reach instead. **If you pin a US region, say so**: declare a
  processor with `storage: [{ "country": "the United States" }]`.
- **A site running LinkedIn or Pinterest ads starts attributing conversions** it previously recorded
  as organic, because the click ID is captured now.
- Everything else renders identically. Google Analytics, Tag Manager, Clarity, Plausible, Matomo
  Cloud and any processor declared with `country` produce the same words as before.

### Migration

None required — `site.ads` is optional and `<Ads />` is opt-in. To adopt:

1. Add your ad accounts under `site.ads`.
2. `CLOUDFLARE_API_TOKEN=… npx vitops ads setup --dry`, then without `--dry` to create the records
   (it will prompt for any verification token you have not fetched yet).
3. Add `<Ads />` beside `<Analytics />` in your layout's `<head>`, or paste
   `npx vitops ads tags` into your template.
4. Re-generate your legal documents and re-read the cookie notice.

New exports: `AD_PROVIDERS` + the `SiteAdProperty`/`AdProvider` types from `@getvitops/generator`,
the whole `@getvitops/utils/ads` subpath, and `resolveAds` + the `GatedTag` type from
`@getvitops/astro`.

## 4.0.0 — 2026-08-05

Consent that only interrupts a visitor when something actually needs permission, Search Console
onboarding, a documented account of which tier provides each component, and a fix to three web
components that silently never enhanced on a client-side navigation. Read the **Breaking** list:
two element renames touch existing markup, the consent cookie is re-prompted once, and
`vitops indexing` is now `vitops search notify` with no alias.

### Breaking

- **Consent is now demand-driven.** The banner appears when something actually needs permission,
  not on every first visit. Enabling the gate used to interrupt every new visitor regardless of
  what the site did — including sites whose only analytics provider was cookieless, where there was
  genuinely nothing to consent to.

  Those are now two separate facts: the build decides what the banner _can_ ask (which rows the
  markup carries), the runtime decides what it _does_ ask. A gated tag registers its demand when it
  reaches its loading strategy, so an `idle` tag asks after `load` and an `interaction` tag asks
  only once the visitor acts.
  - **The cookie schema is v1 → v2.** A choice is now recorded per category as granted / declined /
    **not yet asked**. That third state is what lets a later demand ask about a category an earlier
    prompt never showed — accepting an analytics banner no longer silently declines preferences.
    Every stored v1 choice re-prompts once, because a v1 cookie asserted a definite answer for
    categories the visitor was never asked about.
  - **`ConsentApi`:** `needed()` now means "something demanded a category the visitor hasn't
    answered", not "there is no cookie yet" — a custom banner calling it stays hidden until
    something asks. `ConsentState.decided` is gone; use `decidedFor(state, category)` or
    `undecidedCategories(state)`. New: `require()`, `request()`, `demanded()`.
  - **If you gate anything yourself, call `require()`, not `granted()`.** `granted()` is a passive
    read: on a site where nothing else demands that category, it is never offered, never granted,
    and your write never happens — silently, forever. `require()` is what raises the banner.
  - **Theme-toggle persistence waits on `preferences`** when the site has a consent gate. The
    scheme still applies immediately; only the `localStorage` write waits. Sites without consent
    enabled are unaffected.

- **Every custom element now carries the `wc-` prefix**, and two renames affect existing markup:
  `<color-scheme-toggle>` → **`<wc-color-scheme-toggle>`**, and `<wc-multifield>` →
  **`<wc-multi-field>`** (3.0 shipped that inconsistency by accident). Update your templates.

  An unknown element name is not an error — the browser treats it as an inert
  `HTMLUnknownElement` — so a missed rename is a control that renders and never works, with
  nothing in the console. The Bricks element keys, custom properties and events are unchanged, so
  elements already placed on a Bricks page keep working.

- **`vitops indexing` → `vitops search notify`.** No alias; same flags, same behaviour. Update any
  CI or deploy scripts. It is grouped under `search` with the new `search setup`.

- **Two renamed exports in `@getvitops/utils`.** Both did the same job under the same name from
  different subpaths, which forced an alias at every call site: `indexing`'s `getAccessToken` →
  **`serviceAccountToken`**, `onboarding`'s → **`refreshTokenGrant`**. New
  `googleAccessToken(credential)` accepts either identity.

### Added

- **`vitops search setup`** onboards domains into Google Search Console as domain properties —
  otherwise a manual DNS-paste / wait / verify / add-property dance. Per domain in the new
  `site.searchConsole` block it ensures the apex verification TXT in Cloudflare, verifies ownership
  (DNS_TXT, retried with backoff while DNS propagates — still-unverified is reported **PENDING**,
  not failed), adds the `sc-domain:` property, and adds any `delegatedOwners`. Idempotent, with
  `--check` and `--dry`. DNS records are only ever created, never edited or deleted.

- **`vitops search notify` accepts either Google credential**, preferring the service account when
  both are set. The two halves of `vitops search` previously demanded two unrelated Google setups —
  five environment variables — when Search Console does not care which identity calls it.

- **`vitops docs components`** — which of the four tiers provides each pattern, and the call to
  write. The class reference listed pattern names and the elements reference listed Bricks
  controls, but nothing said that `tree` is also a web component _and_ an Astro component. The cost
  is silent: you hand-write markup a component already emits, or you wrap a component that already
  emits its own tag. The docs site projects the same manifest as four per-tier pages under
  **/components**.

- **`<wc-tree>`** — filter, expand/collapse all and hash deep-linking over a nested `<details>`
  tree. Deep-linking is the part worth knowing: a node inside a closed `<details>` has no layout
  box, so the browser's own fragment navigation finds nothing and silently stays at the top of the
  page; the element opens the target's ancestors first. `<Tree items={…} />` and its `TreeItem`
  type are new in `@getvitops/astro`, and emit the tag themselves — don't add your own wrapper.

- **`schemaTreeNodes()`** walks a JSON Schema into tree _data_, so agents get markdown and a site
  gets an accessible disclosure tree from one walk. The config reference is now one filterable page
  instead of two overlapping markdown ones.

- **Concept docs for four subsystems** — `vitops docs consent | tracking | search | legal`. Each
  documents rules that fail silently when broken: a gated tag given a live `src` fetches the third
  party anyway; a sitemap with no `<lastmod>` makes edited pages undetectable, so `search notify`
  looks healthy while resubmitting nothing; a stale IndexNow key file returns `202` and is then
  discarded.

### Fixed

- **`<wc-entries>`, `<wc-carousel>` and `<wc-marquee>` silently never enhanced when inserted
  dynamically.** All three parsed their slotted markup in `connectedCallback` and returned early
  when they found nothing — but an element upgraded _during_ insertion is connected **before its
  children exist** (measured: zero children on an `innerHTML` write). So on an Astro
  view-transition swap, a client-side navigation or a cloned template, the carousel never cloned
  its slides, the entries never built their table, and the marquee never took over from the
  CSS-only path. Nothing errored; the un-enhanced fallback just stayed on screen, which is why it
  went unnoticed. Initialisation now retries once the insertion completes, guarded so a retry
  can't double-apply.

- **`.tree` indent was 41px per level against a 24px design**, measured in a browser — three
  compounding leaks, each invisible in the CSS. A 9-deep tree spent 382px on indent and left its
  deepest label 162px wide; now 24px per level and 653px of label. The subtlest cause:
  `details.css` gives every non-summary child of a `<details>` an inline margin, and its selector
  takes `:is()` specificity under CSS nesting (**0-1-1**), so `.tree { margin: 0 }` at 0-1-0
  _lost_ to it. The indent is also fluid now, since a tree's depth is a property of the data.

- **Leaf rows now align with their branch siblings.** A branch spends a toggle column on its
  chevron before its label; a leaf has none, so every leaf label sat one full column (24px) inside
  its siblings and nothing at a given depth lined up.

- **Schema descriptions no longer eat their own wildcards.** `renderInlineMarkdown()` lifts code
  spans out before applying emphasis, which is load-bearing rather than tidy: `colors.utilities`
  describes its families as `` `bg-*` ``, `` `text-*` ``, `` `border-*` `` — literal asterisk
  wildcards. Run emphasis over the raw string and the `*` closing `bg-*` pairs with the one closing
  `text-*`, italicising the text between two unrelated utilities and eating both asterisks, leaving
  prose that names families which don't exist.

- **`config.md` claimed "only the wrapper is listed here" under `designSystem` and then emitted the
  entire token schema anyway** — `themes.<name>` _is_ a design system, so the walk descended into
  it. It now stops at the wrapper and delegates to the authoring reference as it always said it did.

- **`<wc-consent>` builds its own consent patch** rather than calling `acceptAll()`, so "Accept" on
  a preferences-only prompt no longer grants analytics the visitor was never shown.

## 3.0.0 — 2026-08-04

Navigation shells, a top-layer animation driver, and a run of fixes to things that had never
worked. Read the **Breaking** list before upgrading: two custom elements are renamed, and two
spacing/animation changes are visible on every existing site.

### Breaking

- **The site config is now a three-section `Config`: `designSystem`, `organization`, `site`.** The
  flat shape held the company and the deployment as peers, so no single noun described it and a
  second site sharing the same company had no way to say so. Now several sites can carry one
  `organization` and differ only in `site`.

  `designSystem` stays at the root — it is what tells a config apart from a bare
  `design-system.json`, so moving it would have turned a total discriminator into a guess. The
  fields already under `organization` stay put. Everything else moves:
  - → `site`: `defaultLocale`, `locales`, `domains`, `dns`, `cloudflare`, `environments`,
    `abTesting`, `fonts`, `tags`, `postTypes`, `galleries`, `testimonials`, `templates`,
    `navigation`, `seo`, `analytics`, `notifications`, `tracking`, `security`, `legal`, `icons`,
    `favicon`, `deployment`
  - → `organization`: `contact`, `primaryLocation`, `locations`, `services`, `links`

  **You don't have to apply that list by hand.** `vitops validate` recognises a pre-3.0 flat
  config and names every move; it short-circuits before the schema would bury you in a dozen
  `unrecognized_keys` errors, because a failure that says "unknown key: analytics" teaches nobody
  where it went.

  Renamed exports from `@getvitops/generator`: `SiteConfigSchema` → `ConfigSchema`, `SiteConfig` →
  `Config`, `validateSite` → `validateConfig`, `resolveSiteConfig` → `resolveConfig`,
  `isSiteConfig` → `isConfig`, `siteJsonSchema` → `configJsonSchema`, `SITE_SCHEMA_URL` →
  `CONFIG_SCHEMA_URL`, `SiteValidationResult` → `ConfigValidationResult`; `ResolvedInput.site` is
  now `ResolvedInput.config`. Added: `OrganizationConfig`, `SiteSection`.

  The published schema moves with them: `@getvitops/generator/site.schema.json` →
  `@getvitops/generator/config.schema.json`. Update the `$schema` key in your config.

  Option names are unchanged. `vitops({ site: { input } })`, the Vite plugin's `site` and
  `generate({ site })` all still point at the config file.

- **The Astro integration is now `vitops()`, not `getvitops()`.** It is a default export, so the
  name is yours to choose and nothing breaks on upgrade — but every example now reads
  `import vitops from '@getvitops/astro'`, matching the Vite plugin, which has always been `vitops`.
  The package scope (`@getvitops/*`) and the internal `virtual:getvitops/*` module ids are
  unchanged; neither is an import name.

  ```js
  import vitops from '@getvitops/astro';
  export default defineConfig({ integrations: [vitops({ css: { input: 'site.json' } })] });
  ```

- **`<copy-button>` → `<wc-copy>`, `<multi-field>` → `<wc-multifield>`.** Update your markup.
  Unchanged: the Bricks element keys (`vitops-copy-button`, `vitops-multi-field`), so elements
  already placed on a Bricks page keep working; the `--multi-field-*` custom properties; and the
  `multi-field-*` events.

- **`.rhythm` now gives every non-heading block heading-spacing before a heading.** The pairs used
  to enumerate the _other_ side (`p`, later `p, pre, blockquote, table, dl, ul, ol`), so a heading
  after anything not on that list fell through to paragraph-to-paragraph spacing. They are now
  defined by what a heading **is** — `h1`–`h6` plus the `font-display` / `font-title` /
  `font-heading` type roles — and inverted to `:not(<heading>) + <heading>`.

  This is the change most likely to be visible on an existing site: expect a little more space
  above headings that follow a code block, table, figure-like `<div>` or component. To keep the old
  spacing somewhere specific, set `--rhythm-p-h` on that container.

- **`<details>` animates open and closed** where `prefers-reduced-motion` allows. It was previously
  instant on purpose — the transition used to deadlock the disclosure _shut_, which is a content-loss
  bug rather than a missing animation. Re-verified on Chrome 149 with a real click. If you extend
  this pattern, keep **both** `block-size` and `content-visibility` in the transition list; dropping
  the latter reproduces the deadlock.

- **Drawers and dialogs animate on close.** Both drove their entry with `animation:` on `[open]`,
  which by construction plays once, so the close was instant. Both now use the top-layer driver.
  `nav.css`'s `.drawer-menu` timing moves from a hand-set 0.4s/0.7s to `--animation-duration` /
  `--custom-ease-out`.

- **`popover.css` no longer pins `[popover]:popover-open { opacity: 1 }`.** It never animated
  anything on its own, but at (0,1,0) and imported after `animation.css` it outranked
  `.transition`'s opacity and made every top-layer fade impossible. Removing it is what lets the
  driver work — do not re-add it.

### Fixed

- **`.sitenav--bp-sm` dropdowns could never open.** Its desktop block had drifted onto an older
  markup shape, selecting `.sitenav__disclosure > .sitenav__submenu` where the submenu is the
  disclosure's _sibling_. `md`/`lg`/`xl` were byte-identical and only `sm` had rotted — exactly the
  drift four hand-maintained parallel blocks invite. Now one shared block behind a style query,
  583 → 361 lines.

- **Hover dropdowns rendered off-screen.** A closed popover is not in the top layer but keeps the
  UA's `position: fixed`, and `.dropdown--show-on-hover` reset only `inset` — so the panel faded in
  around 3300px from its trigger, which reads as "hover does nothing". Now anchored to the trigger,
  and it follows on scroll. Same fix for `.split-link--show-on-hover`.

- **Horizontal overflow on narrow screens.** `.centered > *` floors at `min-inline-size: 0`; `body`
  gets `overflow-wrap: break-word`; `patterns/code.css` gains the `pre` rules it never had
  (`max-inline-size: 100%`, `overflow-x: auto`, `overscroll-behavior-x: contain`) and gives inline
  `<code>` `overflow-wrap: anywhere`.

  Worth knowing if you hit this class of bug: a scroll container does **not** zero its min-content
  contribution in Chrome. A single `<pre>` reported 797px of min-content inside a 390px viewport, and
  any ancestor sized under `fit-content` resolved to _that_ rather than the available width.

- **`.split-<a>-<b>` publishes `--_flex-direction: row`.** Only the `.flex-*` utilities did, so
  `class="split flex-col md-split-1-2"` left the variable reading `column` at every width — and
  `patterns/grouped.css` resolves its collapsed-border axis from a style query on it, so a nested
  `.grouped` collapsed on the wrong axis with nothing to indicate why.

- **`.toc-layout`** uses `minmax(0, 1fr)` rather than a bare `1fr`, whose automatic minimum is
  min-content.

### Added

- **A generated config authoring reference.** `vitops docs config` prints it; it ships as
  `config.md` in the OKF bundle and as _Config reference_ on the docs site. Every field of all three
  sections is rendered by walking the published JSON Schema — the same helper that renders the
  `design-system.json` reference — so it cannot document a field validation does not accept, and
  the two references cannot drift apart in presentation. Its `designSystem` section lists only the
  wrapper and links to the design-system reference rather than duplicating it.

  The docs site also picks up the icons concept doc, which the bundle has had but the site's page
  list never included.

- **`navshell` — a nav aside beside content, collapsing to a toggle and drawer.** Available as the
  `navshell` pattern and as `<NavShell>` / `<NavShellToggle>` from `@getvitops/astro`.

  It **nests**, which is the point: a site nav wrapping an on-this-page nav, each promoting at its
  own breakpoint. That works through a style query on an inherited flag rather than one copied block
  per breakpoint, and its content column is a container, so an inner shell measures the space it
  actually has instead of the viewport. The toggle can live outside the shell — in a site header,
  say — with `toggle="external"`.

- **`navbar`** — extracted from `nav.css`, where `.navbar` existed only as half of that file's
  drawer⇄navbar pair, plus `--start` / `--center` / `--end`, `__spacer` and `--sticky`
  (`.navbar-sticky` is aliased).

- **A top-layer animation driver.** `animation.css` gains the fourth driver alongside
  `animate-view` / `animate-scroll` / `animate-trigger` / `transition`, and every effect gains an
  `open-<fx>` state variant in all three formats. Overlays now state _where they start_ rather than
  owning a keyframe, so effects compose: `class="drawer drawer--right open-fade-in"` slides and
  fades. Applied at zero specificity with identity defaults, so a popover that sets no effect vars
  is unchanged.

- **One scrim.** `--scrim` / `--scrim-filter` and `.no-scrim` in `popover.css`, replacing 18
  `::backdrop` blocks across seven partials. `.drawer--modeless` is aliased to `.no-scrim`.

- **`<wc-marquee>`** — clones the content enough times to cover the track, so every gap matches
  including the seam. CSS alone cannot do this: it has to pad each copy to the track width, which
  puts the slack at the end of every copy. The CSS-only `.marquee` is unchanged and still works
  without the element; `--marquee-gap` is new.

- **`--width-nav`** joins `--width-measure` / `--width-breakout` / `--width-spotlight`.

- **`.skip-link`** in `patterns/anchor-link.css`, using a clip rather than the `-100vw` idiom,
  which overflows in RTL and ignores the scrollbar gutter.

### Notes

- **`patterns/nav.css` is legacy.** Its header promised a Lit nav component that was never written
  and is not planned — the house pattern is native (`popovertarget` + `[popover]`, `<details>`).
  Use `navbar`, `sitenav` or `navshell`. Removal is a later change.
- **`scroll-target.css`'s `.is-current` no longer claims to be a JS scroll-spy fallback.** There is
  no such code. `:target-current` is the only working highlight, which today means Chrome; set
  `.is-current` yourself if you need it sooner.
- `elements.js` gains one element (`wc-marquee`), so the shared bundle is slightly larger for every
  consumer. Shipping only the components a page uses is tracked in `TODO.md`.
- If you register a custom property, its `initial-value` must be computationally independent —
  `16rem` is not, so `@property` drops the whole rule silently. `navshell` uses an inline fallback.

## 2.1.0 — 2026-08-04

_Also: `@getvitops/emdash` 0.3.1._

Two new commands for the parts of shipping a site that were still hand-rolled per project: encoding
video, and telling search engines a deploy happened. Nothing breaks — both are additive, and neither
runs unless you configure it.

### Added

- **`vitops media` — raw video in, web-ready assets out.** Each source in a `raw/` directory becomes
  a **VP9/WebM**, an **H.264/MP4** fallback and a **JPG poster**, with the directory structure
  preserved so you can import them like any other asset and let your bundler content-hash them.

  ```sh
  vitops media --raw raw --out src/assets/processed
  ```

  Also an Astro integration option (`media: { raw, out }`, running in the same pass as your CSS), a
  Vite plugin option, and `processMedia()` from `@getvitops/utils/media`.

  **Runs are cached** on source content plus encode settings, in `.vitops/media-manifest.json` — a
  24 MB clip that took 88 seconds the first time takes 0.14 seconds the second. **Commit the outputs
  and the manifest:** a fresh CI clone has neither and would re-encode from scratch, and ffmpeg
  output isn't byte-reproducible across versions, so a CI re-encode would rewrite every video on any
  toolchain bump.

  `ffmpeg` is an external tool, not an npm dependency — install it yourself. The command fails
  without it rather than skipping, because a page referencing a video that was never encoded is
  broken, not degraded.

- **`vitops indexing` — the end-of-deploy Search Console visit, automated.** Reads `seo.indexing`
  from your site config, diffs your sitemap against the previous run, pings **IndexNow** with what
  changed, and re-submits your sitemap through the **Search Console API**. `--check` then inspects
  your `priorityUrls` and exits non-zero on a page Google hasn't indexed, so a scheduled CI job
  catches a page that quietly falls out of the index.

  ```sh
  vitops indexing --dry     # print the plan, make no requests
  vitops indexing           # submit
  vitops indexing --check   # a day or two later: did Google actually index them?
  ```

  **Know the ceiling.** Google exposes no API that requests indexing — the button in Search Console
  isn't available anywhere, URL Inspection is read-only, and the sitemap ping endpoint was removed
  in 2023. IndexNow reaches Bing, Yandex, Naver, Seznam and Yep; Google doesn't participate. So this
  automates every sanctioned step and then _verifies_ the outcome; it does not make Google re-index
  on demand, and nothing can. Google's Indexing API is deliberately not wired — it's scoped to job
  postings and livestreams, and using it for ordinary pages violates its terms.

  An environment whose `robots` policy says `noindex` is refused outright, so pointing this at
  staging can't publish it to a search engine. Persist `.vitops/` between runs (a CI cache), or
  every run submits everything.

- **`gitLastmod()` for real sitemap dates** (`@getvitops/astro`). `@astrojs/sitemap` emits no
  `<lastmod>`, which means a crawler is told your pages exist but never that one changed — and it's
  what lets `vitops indexing` submit a handful of URLs instead of all of them.

  ```js
  import vitops, { gitLastmod } from '@getvitops/astro';
  vitops({ sitemap: { serialize: await gitLastmod() } });
  ```

  It derives each date from the source file's last commit and leaves a page alone rather than
  guessing (dynamic routes, ambiguous slugs, shallow clones): an inaccurate `lastmod` is worse than
  none, because Google stops trusting the field site-wide. Needs `fetch-depth: 0` in CI.

- **New `@getvitops/utils` subpaths:** `./media` and `./indexing`. Separate entry points so
  importing the content helpers doesn't drag in an encoder or a network client.

### Fixed

- **Releases were broken since `apps/portal` was extracted.** The changesets `ignore` list still
  named `portal`, and changesets _errors_ rather than warning on an entry it can't resolve — so
  `changeset status`, `version` and `publish` all exited non-zero.

- **A peer-dependent no longer takes a spurious major bump.** `@getvitops/emdash` peers on
  `@getvitops/astro >=2.0.0`, and changesets bumps peer-dependents as major regardless of whether
  the new version actually leaves that range. An astro 2.0.0 → 2.1.0 minor was queuing emdash
  0.3.0 → **1.0.0**, announcing a breaking change that didn't exist. It now takes a major only when
  astro genuinely exits `>=2.0.0`, which is what the peer range was written to express.

## 2.0.0 — 2026-08-03

_Also: `@getvitops/emdash` 0.3.0, `@getvitops/create` 0.4.0._

**Three things that were quietly not working now work, and each one needed a breaking change to
fix.** Utilities never actually beat patterns; the framework assumed a border-box reset it didn't
ship; and the site config had nowhere to put a system-wide fact. Alongside them: an icon system with
one semantic vocabulary across icon sets, webfont loading through Astro's Fonts API, analytics with
a consent gate, and every config-taking surface now accepting the larger site config that embeds a
design system.

If you are upgrading a real site, read **Breaking** in full — two of the three change how existing
markup renders, and neither announces itself.

### Breaking

- **Cascade layers are assigned by what a rule _is_, not which file it lives in.** The three-layer
  order (`vitops.base → components → utilities`) has existed for a while and its entire purpose is
  to let `class="card bg-danger-muted"` work without `!important`. But layers were chosen per
  _partial_, and `layout.css` held both structural patterns and roughly three quarters of the
  framework's utilities — so `.m-*`, `.flex-*`, `.items-*`, `.justify-*`, `.text-*` and the split
  ratios were shelved _below_ the patterns they exist to override and silently did nothing.
  `utilities.css` had the mirror-image problem, holding the `.reveal` component family.

  Both are split, and a shared `LAYER_CONTRACT` asserts the classification across formats so the
  halves cannot drift. **Migration:** combinations like `class="table text-center"`,
  `class="banner items-start"` and `class="media items-center"` now take effect. If you wrote one,
  never noticed it did nothing, and preferred the old result — remove the utility. To keep a pattern
  winning, write the rule in your own stylesheet: unlayered CSS still beats all three layers.

  **Removed: the bare `<bp>-split` classes** (`sm-split` … `xl-split`). `@utility` cannot live in a
  cascade layer, so `@md:split` was impossible and the css/bricks counterpart went with it. Use
  `md-flex-row`, which says the same thing in every format.

- **The framework ships a border-box reset.** In `vitops.base`, so unlayered consumer CSS still
  wins, and the opt-out is one rule: `*, *::before, *::after { box-sizing: content-box }`. The
  `tailwind` format is unaffected — preflight already did this. The reason it stopped being
  optional: `.split`'s ratio is a flex basis, which sizes the border box, so under content-box a
  padded column came out wider than its sibling by exactly its padding. Stating the assumption once
  beats every pattern re-asserting it and the ones that forget being quietly wrong.

- **`designSystem` in a site config is now an object.** The map moves under `themes`, and
  `defaultTheme` + `defaultColorScheme` move inside it; `respectSystemPreference` is gone, since
  `defaultColorScheme: "system"` says the same thing and the incoherent combination is no longer
  expressible. Migration is automatic at runtime — all three spellings are accepted — but
  `site.schema.json` is published to a stable URL, so an editor pinned to `$schema` will flag the
  old shape.

  This is what made `<color-scheme-toggle>`'s **System** position work. It had always shipped three
  segments and one did nothing: it removes the theme attribute, and with no `prefers-color-scheme`
  block in the emitted CSS the page fell through to light on every machine. Opt in with
  `defaultColorScheme: "system"` (+303 B gzipped); it is opt-in because switching it on visibly
  flips an existing site dark for dark-OS visitors.

- **`@getvitops/emdash` now depends on the toolchain.** Its blocks render from the generated SVG
  sprite, so against an older toolchain `vitops.actionLink` rendered an **empty box** — no error,
  nothing to grep. It hard-depends on `@getvitops/utils` (the editor's icon list is now derived from
  `iconMap`, not copied) and peers on `@getvitops/astro` `>=2.0.0`. An unmet-peer warning on upgrade
  is this change working.

### Added

- **An icon system.** Icons are named by meaning and resolved per configured set — `menu` becomes
  `fa7-solid:bars`, `lucide:menu` or `ph:list` — so swapping sets is a config edit. A name
  containing `:` passes through untouched. Three delivery paths: `astro-icon`, `astro-iconset`, and
  a build-time **SVG sprite** (`icons.sprite`) for Bricks, EmDash and plain HTML — `<use href>`, no
  JS, no icon-API call. The `include` map that keeps an SSR bundle from shipping an entire icon set
  is derived by scanning your source, not hand-maintained.
- **`getvitops({ fonts })`** loads webfonts through Astro's Fonts API instead of hand-rolled tags,
  and `fonts` in `design-system.json` is now documented as what it always was: stacks only, loading
  nothing.
- **`<Analytics />` and a general-purpose consent gate.** GA4, Clarity, Matomo and Plausible, every
  tag off the critical path (`strategy` defaults to `'idle'`) and, when it sets cookies, only after
  consent. The gate is a sibling of analytics, not part of it — anything marked
  `data-consent="<category>"` waits on the same choice.
- **Any config-taking surface accepts a site config.** `generate()`, the Vite plugin, the Astro
  integration and every CLI command take a `design-system.json` **or** the larger `company.json`
  that embeds one, told apart by shape rather than filename. A site config also supplies the
  site-level facts — colour scheme, legal documents, icon sprite, fonts — so the path is declared
  once. New `theme` / `siteEnv` options select a theme and apply an A/B variant.
- **`vitops lint` catches reinvention**, not just typos: hand-written CSS that re-implements a
  framework primitive. Findings gained a severity, so an advisory rule can't break your CI on first
  run.
- `gap-*` utilities over the fluid space scale, `text-{wrap,nowrap,balance,pretty}`, `.split`
  stacking + `.split-reverse`, and `text-wrap` as a stated decision on every type role.

### Fixed

- **A filled CTA's text turned dark on hover.** `:where()` zeroes the element, but a pseudo appended
  outside it does not — so `:where(a, .link):hover` was 0-1-0, tied with `.cta-<role>`, and won on
  source order. Every `<a class="cta">` flipped to the link colour mid-hover.
- **JS and scroll-timeline detection moved into CSS**, so no-JS visitors stop getting invisible
  content, and animation families that never animated now do.
- **`validate()` rejects what the published JSON Schema already rejected** — it was lenient where
  the schema was strict, so a config could pass `vitops validate` and fail in an editor. `vitops
  validate` also routes on the file's shape: pointed at a site config it used to report one
  `unrecognized_keys` and nothing about the file's real contents.
- **A chroma-0 seed produces an actual neutral** instead of a pink one, and non-monotonic ramps are
  now rejected rather than silently producing a scale that doesn't darken.
- **Maskable favicons are composited opaque**, so they stop rendering as a logo in a black box.
- Three tailwind-only divergences: `container-name: body` was missing (so the TOC patterns were
  stuck narrow), `grid-auto` lost its list-margin reset, and **`.sticky` was being deleted outright**
  because its name collides with a Tailwind utility.
- **`@getvitops/create` templates track `latest`.** They pinned `@getvitops/astro: ^0.7.0` and
  scaffolded projects a full major behind through the whole 1.0 release; `vite`/`vite-plus` were
  `catalog:`, which cannot resolve outside this monorepo at all, so the scaffold succeeded and the
  first install in it failed.

## 1.0.0 — 2026-08-02

**The colour system is rebuilt.** Every colour token and utility class is renamed; this is the
breaking change the 1.0 is for. Alongside it: a fourth output format that emits an agent-facing
`DESIGN.md`, generated legal documents, and a base-typography binding that also fixes the theme
editor's dead Body controls.

### Breaking

- **Colour moves to a target-prefixed grammar over one shared lightness ladder.**
  `--color-<target>-<role>[-<variant>]`, target ∈ `bg` `text` `icon` `border`, and **the class
  name is the token name minus `--color-`**.

  What it replaces: two axes shared one namespace — functional _planes_ (`--<role>-bg-muted`) and
  appearance-relative _stops_ (`--color-<role>-muted`) — arbitrated by a "plane wins" rule. The
  result wasn't a scale. On the shipped palette `bg-ui-accent-x-muted` and `bg-ui-accent-muted`
  both resolved to step 100, bare `bg-ui-accent` was _lighter_ than both, and
  `--color-<role>-muted` was unreachable through any `bg-` class. With the target inside the
  token name there is nothing left to arbitrate.

  Ramps now sit on a fixed lightness ladder (50 → L 0.98 … 950 → L 0.21); only chroma and hue
  vary, so a step means the same lightness in every hue. Authored colours — a `seed`, an
  `anchors` entry, a `tones` value — are still pinned verbatim at their nearest step, the only
  steps allowed off the ladder, and warn past ~0.03 L.

  **Migration:** the full before/after table is in
  `node_modules/@getvitops/generator/CHANGELOG.md`. The two that catch people:
  `bg-<role>` on a chromatic role becomes `bg-<role>-x-muted` (a chromatic role has no bare
  background — say how loud you mean), and the **`surface` names rotate value-preservingly** —
  the page is now `bg-surface-muted`, the card is `bg-surface`. `vitops lint` reports role
  classes that no longer resolve, with suggestions derived from what the generator actually
  emits.

- **Contrast is enforced at build time, not only in tests.** Text ≥ APCA Lc 75 on its primary
  background, ≥ 60 on secondary planes, icons and surface boundaries ≥ 45, in both appearances.
  A violation now throws out of `generate` — a palette that used to build and read badly now
  fails loudly. `text-<role>-x-muted` (placeholder) and `-xx-muted` (disabled) are exempt.

- **Two `tones` claiming the same step is now an error** rather than one silently overwriting
  the other. Use the record form (`tones: { "600": "…", "700": "…" }`) to resolve it.

### Added

- **`--format design`** — a fourth format emitting one `DESIGN.md` and no CSS: the brief in
  [google-labs-code/design.md](https://github.com/google-labs-code/design.md) format, YAML token
  front matter plus a prose body. It's what you hand a coding agent or a Figma import that has
  never heard of the toolchain; `vitops docs` stays the richer reference for those who have it.
  Run it with `--out .` — the file conventionally sits at a repo root beside `AGENTS.md`.

  Role tokens are emitted as `{colors.<hue>-<step>}` references rather than flattened hexes, so
  the role → ramp lineage survives the export; flattening them is exactly what breaks dark mode
  downstream. `StylesheetFormat` (`Exclude<Format, 'design'>`) is new on the public API, and is
  what `@getvitops/astro`'s `css.format` and `vitops lint --format` now take — passing `design`
  where a stylesheet is expected is a type error rather than a missing-file build failure.

- **`vitops legal`** — privacy policy, terms of service and cookie notice rendered from a site
  config, as markdown, an HTML fragment or EmDash Portable Text. The documents are _derived_:
  the analytics vendor they name is the one whose ID you set, the personal information they list
  is what your forms collect. A provider swap updates the policy on the next build. Delivered
  per stack — the CLI anywhere, `dist/legal/*.html` plus a `[vitops_legal]` shortcode on
  Bricks, a content collection on Astro. **It is not legal advice, and it is only as true as
  your config**; every document opens with a review banner saying so.

- **`typography.headings` can bind base page typography to a type role** — map `"body"` to your
  prose role and the generator emits `body { font-family: var(--body-ff, …); … }`, so prose
  inherits the role instead of a hand-written `body { line-height: … }` block each consumer had
  to author. If you keep such a block, drop the properties the role now owns: restating them
  shadows the role's tokens, and unlayered CSS wins.

- **`icon-<role>`** — a non-text colour tier, so a glyph can run more vivid than text. `icon`
  joins `bg`/`text`/`border` as a default utility family. Plus `--color-border-focus`, the
  focus-ring tone.

- **A pattern's fill can be undone.** `background`/`background-color` join `BASE_HOOK`, so
  `.card` emits `background: var(--bg-card, …)` and a flat border-only card is
  `style="--bg-card: transparent; --ds-card: none"` rather than an inline override. The `css`
  and `bricks` formats also gain `bg-transparent` / `bg-inherit` (Tailwind ships both itself).

- **`<Seo />`** for non-EmDash Astro sites — `<title>`, description, canonical, Open Graph,
  Twitter cards, robots, `article:*`, `hreflang`, verification tokens. Site defaults in the
  integration, per-page overrides as props. It owns `<title>` and the description meta, so
  remove yours when you adopt it. On an EmDash site use `<EmDashHead>` instead.

- **An opt-in `sitemap` option** on the Astro integration, registering `@astrojs/sitemap` (an
  optional peer) and linking the result from `<Head />`. It needs the `site` config option and
  lists prerendered routes only. On EmDash, leave it off — EmDash serves its own.

- **An optional `meta` key** (`{ name, description }`) in `design-system.json`, supplying the
  brand name and Overview paragraph to `DESIGN.md`. No other format reads it.

### Fixed

- **Theme-editor typography edits that previewed live and vanished on save.** The design
  manifest's `reverseIndex` only mapped hooks a role explicitly declared, while the editor
  renders a control for every hook — so editing `--body-ls` or `--body-tt` on a role that
  omitted it updated the page and then silently dropped out of the `design-system.json` patch.
  Every hook of every role is now indexed, and pattern backgrounds (`--bg-card`, `--bg-btn`,
  `--bg-status`) are tunable in the browser alongside their geometry.

- **`validate()` warns when a shadow value can't survive `drop-shadow()`.** A `--shadow-<name>`
  token feeds both `box-shadow` and `filter: drop-shadow(…)`. A spread radius, a second layer or
  `inset` invalidates the whole filter, so `.drop-shadow-<name>` rendered nothing while the token
  still looked correct everywhere it was authored.

- **The `virtual:getvitops/head` type declaration** was missing the `editor` field `<Head />`
  already reads — a type error in consumer projects that don't set `skipLibCheck`.

- **`validateSite` rejects a privacy policy with no contact or `domains.canonical`**, both of
  which are interpolated into sentences that would otherwise render blank.

### Docs

Every Astro example now binds the integration as `vitops` (`import vitops from
'@getvitops/astro'`). The default export is unchanged — configs binding it as `getvitops` keep
working. The generator and CLI reference pages now document the `design` format, and the
scaffolded `emdash` template moves onto the new colour tokens.

## 0.9.0 — 2026-07-31

**Format parity.** The three outputs had quietly drifted apart — the same markup meant different
things depending on which one you built. Most of this release is closing that, plus the dead
references and unrendered components the investigation turned up. Prompted by a report from a
14-page consumer site built on the `tailwind` format.

One change can surprise you: **the `css`/`bricks` bundle is now layered**, so your own CSS
overrides the framework by default. If you ship a reset, read the migration under _Changed_.

### Added

- **`vitops lint`** — reports framework classes in your source that resolve to nothing. An
  unknown utility class is indistinguishable from a working one: nothing errors, the element
  just never gets the style. Format-aware (`md-flex-row` is real in `css`/`bricks` and inert in
  `tailwind`), and it only judges classes anchored to your own config — a palette hue, a role, a
  type role, a shadow — so it stays silent on Tailwind's utilities and your own class names.

  ```
  vitops lint --format tailwind --src src
  ```

- **`validate()` warns when a required role is missing.** `colors.roles` is an open map, but the
  shipped component CSS references `brand-primary`, `danger`, `neutral`, `surface`, `ui-primary`
  and `warning` with no fallback. Omitting one leaves those components uncoloured, silently.

- **`<wc-theme-editor>` no longer dims the page it is editing**, so you can judge colour changes
  against the real design rather than through a scrim.

### Changed

- **The `css`/`bricks` bundle now ships cascade layers.** Previously every colour utility was
  emitted before every pattern and both sat at `0-1-0`, so the pattern won on source order:
  `class="card bg-danger-muted"` left the card on `--surface-bg` here while tinting it correctly
  in `tailwind`. The bundle now emits
  `@layer vitops.base, vitops.components, vitops.utilities;`, so a utility overrides a pattern in
  every format. No rule changed — 1482 rules before, 1482 after — only precedence.

  **What this changes for you:** unlayered CSS beats every cascade layer regardless of
  specificity, so your own stylesheet, an Astro scoped `<style>`, or a Bricks-authored class now
  overrides the framework with no `!important`. That is the intended override story.

  **Migration, only if you ship a reset.** An unlayered reset will now beat the framework
  component rules it used to lose to — a bare `p { margin: 0 }` defeats `.rhythm`. Put it in a
  layer and declare the order **before** the stylesheet loads:

  ```html
  <style>
    @layer my.reset, vitops.base, vitops.components, vitops.utilities;
  </style>
  <link rel="stylesheet" href="/styles.css" />
  ```

  Declaring it _after_ the link makes `my.reset` a new name introduced later — which sorts last,
  i.e. highest priority — and the reset wins anyway. This repo's `index.html` shows the change.

  The `tailwind` format is byte-identical: its utilities are `@utility` definitions, which
  Tailwind already layers correctly and which are what make `hover:`/`@md:` variants work.

  Known gap: `layout.css` mixes structural rules with utilities in one partial, so it sits in
  `vitops.components` whole and its utility half (`.m-*`, `.flex`, `.split-*`) still can't
  override a pattern.

### Fixed

- **The `tailwind` format was missing 87 role colour classes.** `bg-<role>-x-muted`,
  `bg-<role>-bold`, `bg-<role>-x-bold`, `text-<role>-bold`, `text-<role>-x-bold` and
  `border-<role>-{muted,x-muted,x-bold}` existed in the `css`/`bricks` outputs and silently did
  nothing in `tailwind`. No test built the tailwind format, so nothing caught it. All three
  formats now render from one emitter and a parity test holds them to the same vocabulary,
  permitting only four documented differences. **No class changes meaning; `css`/`bricks` output
  is unchanged.**
- **`colors.utilities` is now honoured in the `tailwind` format** (it was hardcoded to
  bg/text/border). For raw hue scales it stays a floor rather than a ceiling — those are
  `@theme` colours and Tailwind derives every colour family from them on demand.
- **The `tailwind` format stripped component container queries.** The pass that drops the
  framework's pre-expanded `md-*` utilities matched every `@container (min-width: …)` block,
  including component behaviour — so `.sitenav--bp-{sm,md,lg,xl}` were removed and the nav
  never left its mobile layout.
- **`vitops init` and `vp create` scaffolded broken configs.** Both still referenced
  `--color-surface-xl` / `--color-surface-xxl`, aliases from the named-step scale removed in
  0.6, giving a `card` with no background and an invalid default border. The EmDash template
  also carried the `patterns.radii.card` collision that `validate()` warns about.
- **`.text-reveal` rendered invisible text.** Its gradient read two custom properties with no
  defaults; when they were unset the `var()` substitution failed, `background` became invalid at
  computed-value time, and the paired `color: transparent` left nothing to see.
- **`.bordered` silently fell back to `currentColor`** through a reference to a token the
  generator never emitted.
- **`vitops docs` / `vitops agents` now surface config warnings** (on stderr, so piping `docs`
  is unaffected). They discarded them, unlike `generate` and `validate`.
- **Contrast is checked against every background plane** a role emits (`bg`, `bg-muted`,
  `bg-bold`), not only `bg` — body text on a `card` was previously unguaranteed.
- **`Subgrid` and `Cards` rendered as unstyled lists, in every format.** They drew their geometry
  with Tailwind utilities that no framework CSS layer defines, so under `css`/`bricks` they had
  no layout at all — and under `tailwind` too, because **Tailwind v4 is JIT and does not scan
  `node_modules`**: a class only a shipped component references is never generated. Cards laid
  out at `grid-row: auto` — visually plausible, quietly wrong. Now drawn with framework CSS.
- **`<details>` disclosures never opened.** The `.details` pattern animated `block-size` from a
  collapsed state that `<details>` itself controls, so the content stayed at zero height.
- **`tailwindcss` and `@tailwindcss/vite` are optional peer dependencies of `@getvitops/astro`,
  not dependencies.** Installing the integration no longer pulls Tailwind into projects using
  the `css` or `bricks` format.

### Docs

- **Raw scale classes are frozen and do not remap in dark mode** — now stated, with a migration
  table to the role equivalents. The dark-mode guarantee only ever covered functional role
  tokens, and nothing said so; a consumer site hardcoded `data-brx-theme="dark"` and filled up
  with latent light-mode bugs.
- **Roles are extensible over a required core** — the schema description and class reference
  read as a closed enumeration, which is why that consumer forked their own colour layer instead
  of adding a role.
- **`md:` vs `@md:` vs `md-` in the tailwind format** — `@md:` uses the framework's breakpoints,
  `md:` works but uses Tailwind's (which differ: `sm:` is 40rem, `@sm:` is 30rem), `md-` is
  silently inert. Plus: registering `--container-*` also re-points Tailwind's `max-w-*` scale.
- The `css`/`bricks` bundles carry a `/*!` banner pointing at `npx vitops docs classes`. The
  previous plain comment was stripped by the minifier and never reached the file.

## 0.8.0 — 2026-07-27

One new feature — a live theme editor — plus repairs to things shipped in 0.7.0 that didn't work
outside this repo.

### Added

- **`<wc-theme-editor>` — tune the whole design system in the browser, with no rebuild.** Palette,
  semantic roles, type roles, spacing, layout, pattern geometry, radii and shadows, layered as
  `:root` custom-property overrides and exportable as CSS or as a `design-system.json` patch. On a
  dev server running `@getvitops/vite`, **Save to source** writes the patch back through
  validate → write → regenerate; on a static build the probe fails and the button isn't rendered.

  It ships as a **separate, opt-in bundle** — `@getvitops/core/editor`, ~13 kB, no Lit — and is
  never registered in `elements.js`, so a page that doesn't ask for it pays nothing. Enable with
  `getvitops({ editor: true })`.

  This is a deliberate exception to the framework's rule that web components must progressively
  enhance accessible no-JS markup: it's _tooling_, not a page pattern, and a live editor has no
  no-JS fallback to enhance. It's quarantined rather than excused — don't read it as precedent for
  behaviour JS in a `<wc-*>` element.

- **`validate()` returns `warnings: string[]`** for configs that parse and generate but won't behave
  as authored, and `vitops validate` prints them. First case: a `patterns.radii` key named after a
  pattern collides on `--br-<name>` (the example config hits this with `radii.card`).

### Breaking

- **`body { margin: 0 }` is now part of the framework.** The UA's 8px margin offset every
  full-bleed surface — sticky headers and `bg-*` bands rendered inset, with a sliver of canvas
  around them, because the framework owns page gutters through `.centered`'s `--gutter`. This is
  the _only_ UA reset the framework makes; it still deliberately ships no general reset (no global
  `box-sizing` change), which would silently reflow existing layouts. **Migration:** drop any
  `body { margin: 0 }` you added to compensate; add your own padding if you relied on the inset.

- **`.cta` defaults to the `ui-primary` role instead of `brand-primary`.** The three tiers of one
  interaction family had split colour lineage — `:where(button, .btn)` and `:where(a, .link)`
  resolved to `ui-primary` while `.cta` alone used `brand-primary`, so the focus ring changed
  colour depending on which tier you tabbed onto. **Migration:** none if the two roles share a hue
  (true of the example config). If they differ and you want the old colour, use the new
  `.cta-brand-primary` variant — `brand-primary` was added to `cta.roles`, so a brand-coloured CTA
  is reachable rather than unavailable.

### Fixed

- **Dark mode worked only under Bricks.** The dark block was emitted under
  `:root[data-brx-theme="dark"]` alone — Bricks' own attribute, which nothing else sets — while the
  shipped `<color-scheme-toggle>` writes `data-theme`. Clicking "Dark" changed an attribute no rule
  matched. Both are now matched. ("System" still resolves to light; there is deliberately no
  `prefers-color-scheme` block, since adding one would flip every existing site dark for dark-OS
  users.)
- **The colour scheme now persists across navigations**, via `localStorage`, and `<Head />` applies
  it before first paint so pages don't render light and flip. Previously the choice was per-page
  state and the toggle even cleared it on unmount.
- **`@getvitops/emdash@0.2.1` reported version `0.2.0`** from its plugin descriptor — a
  hand-maintained literal that `changeset version` doesn't touch. It's now derived from
  package.json, and `vp run release` runs the test suite that catches this before publishing.
- **`generateIconInclude()` is reachable.** The semantic icon mapping (declare names + sets, get
  the build-time `include` map) lived in a package path that was never exported, so nothing could
  call it. It moved to `@getvitops/utils`, which `@getvitops/astro` re-exports. Unresolvable
  semantic names now throw at build time naming every offender, where they were skipped silently.
- **`design-manifest.json` reverse-index paths.** Numeric colour steps mapped to the hue's `seed`
  (which regenerates the whole ramp, collapsing every step onto one path); they now map to
  `anchors.<n>`. `--br-<name>` resolved to `patterns.radii.<name>` even when a pattern owned the
  variable.
- **`@getvitops/create`'s emdash template** pinned `@getvitops/astro: ^0.4.0`, a range that stopped
  resolving when astro joined the fixed group at 0.7.0.

## 0.7.0 — 2026-07-27

### Breaking

- **A bare `<button>` is no longer a filled brand-primary button.** Actions now split into two tiers
  named by intent: **`.cta`** is _persuasion_ (filled, bolder, roomier, lifts on hover) and bare
  `<button>` / **`.btn`** is _affordance_ — it signals only that something is interactive, with no
  fill, no `font-weight: 600` and no shadow.

  **Migration:** add `class="cta"` to any button that should stay prominent — submit buttons, hero
  actions, anything driving a conversion. Dialog closes, toolbar buttons, icon buttons and toggles
  should keep the new default. To restore the old look globally, point `patterns.items.btn` in your
  `design-system.json` back at the previous filled base.

  **Why:** `<button>` the element means "interactive control", not "primary action" — and a CTA is
  usually an `<a>`, because it navigates. Making the CTA a _class_ is what finally lets it go on a
  link. The framework was also fighting its old default: fourteen component partials existed partly
  to undo the fill.

- **`chip` is retired as vocabulary.** The two small-label patterns now split by behaviour, not size:
  **`badge`** is a _static_ label (status, count, category), **`tag`** is an _editable and/or
  dismissable_ one (e.g. entries in a filter list).

  **Migration:** `.chip-list` → `.tag-list`. Its `__chip` / `__chip-remove` sub-parts are removed —
  replace `<span class="chip-list__chip">x <button class="chip-list__chip-remove">` with `<span
  class="tag">x <button class="tag__remove">`, since a tag list is a list of tags. Items change
  appearance: `.tag` is outlined where the old chip was filled with `--color-surface-muted`. Tokens
  `--*-chip-list` → `--*-tag-list`; the redundant `radii.chip` primitive is gone (use `--br-tag`).

- **The small-label pattern group is renamed `tag` → `label`**, so group tokens are now
  `--{p,br,b,ds,fs}-label`. **Migration:** if you set any `--*-tag` expecting the _group_ value,
  switch to `--*-label`. **Why:** the `tag` pattern and the `tag` group compiled to the same
  variables, so the pattern's override hook shadowed the group token and its `-group` alias was
  unreachable. `--*-tag` is now free as the `tag` pattern's own hook.

- **`@getvitops/astro` jumps 0.4.2 → 0.7.0.** It now shares the toolchain version instead of tracking
  its own line. **The number changed; the package did not** — 0.7.0 is the direct successor to 0.4.2,
  with no API change implied by the jump.

  **Migration:** update the version range, nothing else. Install `@getvitops/astro` at the same
  version as your `@getvitops/cli` / `@getvitops/generator`.

  **Why:** astro depends on core, generator, utils _and_ vite, and was already being bumped on every
  single toolchain release by its dependency updates — so its separate version line cost the same
  churn while making "which astro works with cli 0.6?" a question you had to answer yourself. Now the
  versions match by construction.

### Added

- **`.cta`** — the persuasion tier, with `.cta-{success,danger,warning,info}` role variants. A class,
  so it works on any element.
- **`:where(button, .btn)`** and **`:where(a, .link)`** — a pattern may now set both `element` and
  `class`, emitting one zero-specificity rule. The element gets the styling with no class needed, the
  class carries it to any other tag, and any explicit class overrides it without `!important`.
- **`fill: true|false`** on a pattern — states whether states and role variants drive
  `background-color` (plus `on-solid` text) or `color`, instead of inferring it from the pattern's
  name and base declarations. Existing configs are unaffected; the old inference is the fallback.
- Every published package now ships its `CHANGELOG.md` in the npm tarball, so per-package history is
  readable at `node_modules/@getvitops/<pkg>/CHANGELOG.md` (and on unpkg/jsdelivr) without needing
  repository access.
- This file: curated, toolchain-level release notes covering all packages at once.

### Fixed

- Role variants on element patterns were emitted at specificity 0-1-1 (`button.danger`), outranking
  any plain class. They now emit as `:where(button, .btn).danger, .btn-danger` — both at class
  specificity, and reachable from a non-`<button>` host.
- Pattern geometry now resolves through the group alias layer (`--br-btn-group: var(--br-control)`)
  instead of hard-coding `var(--br-control, …)` into each rule, so the whole cascade — `--p-btn` →
  `--p-btn-group` → `--p-control` → `--p-default` — is live custom properties you can inspect and
  edit in the browser. Applies to `btn`, `cta`, `badge`, `tag`, `card` and `status`. Computed values
  are unchanged.
- The `link` pattern declared `default_role: "brand-primary"` while hard-coding a `ui-primary` base
  colour, so hovering shifted hue instead of intensifying. Its `default_role` is now `ui-primary`.
- `@getvitops/astro`'s `FormRenderer` defaulted its submit button to `class="btn btn-primary"` — a
  class that never existed and a role that is not emitted. It now defaults to `.cta`.
- The Tailwind bundle is no longer assembled during `css` / `bricks` builds, where it was computed
  and discarded (it also read every framework partial off disk).
