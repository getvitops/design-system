# @getvitops/skills

## 0.1.0-alpha.10

### Minor Changes

- 7a845cc: **Agent guidance now matches the site's stack, and `vitops docs` answers lookups.** No CSS change; all formats unaffected.

  `@getvitops/cli`:

  - **The `AGENTS.md` block holds the two-rung rule instead of a skill list.** For an EmDash site: (1) the pattern's `vitops_*` block, tweaked through `theme`, `className` (existing classes) and `style` (defined CSS variables only); (2) an HTML block of framework classes and `wc-*` elements, only for a bespoke design no block can express. A plain Astro site gets the Astro-component wording and never mentions blocks. The stack is read from `package.json` (`--stack emdash|astro|other` overrides it). Agent harnesses find the skills in `.agents/skills/` and `.claude/skills/` themselves, so the list is gone. Run `vitops agents sync` (the scaffolds' `prepare` does) to rewrite the block.
  - **`vitops agents sync` links the `skills/` folder of every installed `@getvitops/*` package** and removes links into `node_modules/@getvitops/` whose target is gone, so a skill that moved or was renamed does not leave a dead link.
  - **New lookups:** `vitops docs pattern [name]` prints what a pattern is, its block or component, its HTML and the CSS variables it reads; with no name, one line per pattern. `vitops docs tokens [prefix]` lists every CSS variable the site's design system defines, with its value. `vitops docs classes|config|blocks <name>` print only the matching section. `docs` takes `--json`.
  - **The `consent`, `tracking`, `search` and `legal` topics open with a pointer to the skill that now holds their guidance.** The content is unchanged in 9.x; the topics are removed in 10.0.0.
  - **The `elements` topic (Bricks) is hidden** unless you pass `--stack bricks`.
  - **`SETUP.html` and `vitops setup` are held to one SOP definition** (`sop.ts`), so a step added to one without the other fails the build.

  `@getvitops/generator`: exports `TIER_LADDER` and `type Stack`, the one source of the two rungs per stack.

  `@getvitops/emdash`: **ships the EmDash skills**, so only a site with the plugin gets them, versioned with the blocks they describe. They are renamed, and the two page skills are merged:

  | Was (`@getvitops/skills`)    | Now (`@getvitops/emdash`)              |
  | ---------------------------- | -------------------------------------- |
  | `emdash-building-pages`      | `vitops-emdash-pages`                  |
  | `emdash-custom-blocks`       | `vitops-emdash-pages/custom-blocks.md` |
  | `emdash-contact-form`        | `vitops-emdash-contact-form`           |
  | `emdash-content-and-deploys` | `vitops-emdash-content-and-deploys`    |

  `@getvitops/skills`: the four `emdash-*` skills move to `@getvitops/emdash` (above). New: `vitops-design-system`, now stack-neutral (layout, tokens and the lookups; its EmDash material moved to `vitops-emdash-pages`, legal to `vitops-privacy`, search to the new `vitops-search`). `@getvitops/cli` keeps a copy until 10.0.0.

  `@getvitops/create`: the templates gitignore only `vitops-*` skill links (the old `emdash-*` rule also hid EmDash's own `emdash-cli` skill), their `AGENTS.md` blocks carry the new rule, and SETUP.html gains a `campaigns` step and uses `crm setup`. **Migration for an existing site:** delete the `emdash-*` lines from `.gitignore`, then run `vp install` (or `vitops agents sync`) to relink the renamed skills and rewrite the block.

### Patch Changes

- 7a845cc: **Template, skill and message fixes.** No CSS change; all formats unaffected.

  **Fixed**

  - **The static template's `init:hosting` and `setup` scripts failed.** They passed `--no-dev-resources`, a flag `vitops setup hosting` never accepted. They now pass `--no-resources`. **Migration for a static site scaffolded earlier:** replace `--no-dev-resources` with `--no-resources` in `package.json`.
  - **The Claude Code web session hook installed Node 24, but the templates pin Node `^26`.** The hook now installs Node 26. **Migration:** in `.claude/hooks/session-start.sh`, replace `24` with `26` in the `nvm install`, `nvm alias default` and `nvm which` lines.
  - **`emdash-content-and-deploys` described the old `dev → main` model.** It now describes production-first sites (git `main`, an optional stage site refreshed from production) and says the same rules apply with `dev` in place of `stage` on older sites.
  - **Skills no longer point at files that exist only in the toolkit repo.** The accessibility, compliance, privacy, contact-form and ads skills now point at `vitops docs config <path>`, `vitops legal` or the toolkit's end-to-end suite.
  - **The design-system skill's editor ladder was numbered "(0), (2)".** It now states the two rungs: the pattern's block, tweaked through its escape hatches, then an HTML block for a bespoke design.
  - **`vitops emdash` error messages named a removed script** (`vpr prepare-local-db`). They now name `vitops emdash prepare-db`.
  - **The `vitops agents` block cut a skill summary at a `.` inside a filename** (`middleware.ts`).
  - **`site.deployment.repo`'s description pointed at a removed AGENTS.md section.**
  - The `@getvitops/skills` README now lists `vitops-consent`.

  No consumer-facing change in `@getvitops/config` beyond the corrected field description.

## 0.1.0-alpha.9

### Patch Changes

- 0d58335: **`@getvitops/cli`: `vitops setup turnstile --rotate-secret`.** An existing widget's secret cannot be read back, so a stage worker added after the widget had no `VITOPS_TURNSTILE_SECRET` and its contact form failed closed, while `vitops setup stage` claimed `setup turnstile` would write it. `--rotate-secret` rotates the widget's secret with Cloudflare's two-hour grace period (the old secret keeps working, so production never stops verifying) and writes the new value to every site worker, production and stage. Without the flag nothing changes: an existing widget keeps its secret, and the plan now has a `secret` row saying so. Cloudflare allows one rotation every two hours. `setup stage` now points at `--rotate-secret`.

  **`@getvitops/cli`: an account-owned bootstrap token works.** `VITOPS_CF_BOOTSTRAP_TOKEN` may now be an account-owned token (Account > Account API Tokens > Edit) as well as a user-owned one (User > API Tokens > Edit). Cloudflare refuses an account-owned token on the user endpoints (9109 "Valid user-level authentication not found"); minting now falls back to `/accounts/<id>/tokens` when `CLOUDFLARE_ACCOUNT_ID` is set, and says to set it when it is not.

  **`@getvitops/cli`: `setup turnstile --dry` no longer crashes on a stale token.** A dry run mints no session, so it reads with `CLOUDFLARE_API_TOKEN` alone. An account it cannot read is now a blocked row in the plan (exit 1) instead of an error, and when a bootstrap token is set the message says a real run would mint its own token and not use the stale one.

  **`@getvitops/utils`:** `rotateWidgetSecret()` in `./turnstile`; `listPermissionGroups()` takes `{ accountId }` and returns the `bootstrap` (token and endpoint base) that `mintToken()`/`revokeToken()` now accept; `TurnstilePlan` has a `secret` step and `TurnstileState` an `unreadable` reason. Existing calls with a bare token string behave as before.

  **`@getvitops/create`:** `SETUP.html` documents both bootstrap token kinds and `--rotate-secret` for a stage added later. **`@getvitops/skills`:** the contact-form skill names the same fix. No pattern CSS changes (no format affected).

## 0.1.0-alpha.8

### Minor Changes

- 7def6c9: **`vitops ads setup` and `vitops ads lint` now explain server-side reporting.** For a property with `reporting: "server"` they name the Worker secrets the site's `/api/track` route reads and what to do on the platform side (Google: a `datamanager`-scoped refresh token and an imported-conversions action; Meta: a Conversions API token and the Test events code). `lint` now fails `reporting: "server"` on a platform that cannot report from the server (anything but Google and Meta).

  `@getvitops/utils/ads`: `AdPlatform.server` (`ServerReportingSpec`) and `serverReportingSteps()`. `@getvitops/skills`: the `vitops-ads` skill gains a `server-reporting.md` topic.

  CLI and docs only; no CSS, so no format is affected. Other fixed-group packages: no consumer-facing change.

- eb59ed1: **Added the `vitops-ux-laws` skill: the Laws of UX as a reference for judging a design.** An agent loads it when asked whether a design is good or usable, when a decision has no answer in the design system, or when asked for a deliberately unconventional design and it wants to know what that costs users. It is not a step in ordinary styling work and never sends an agent back to re-question a framework pattern. A departure from a law is reported as a trade-off, never enforced. `laws.md` lists all thirty laws with what each applies to and which toolkit pattern already embodies it.

  - `DESIGN.md` (the `design` format only) gains one line in its Do's and Don'ts pointing at lawsofux.com.
  - `vitops-design-system` (shipped in `@getvitops/cli`) gains one line pointing at the skill.

  No CSS change in any format. No consumer-facing change in `@getvitops/core`, `@getvitops/config`, `@getvitops/utils`, `@getvitops/vite` or `@getvitops/astro`.

### Patch Changes

- 2a2cd07: **Legal pages are generated by the platform on EmDash, and each carries a review state an admin can clear.** (No CSS change; all formats unaffected.)

  **`@getvitops/emdash`.** New `vitopsEmdash({ legal: true })` (or `legal: { config }`). It adds a **Legal pages** admin page and a dashboard widget listing every document enabled in `site.legal` with its status: _not reviewed_, _reviewed {date}_ or _changed since review_. **Mark reviewed** (admin only, `plugins:manage`) stores a SHA-256 of the document body, so editing the config so the text differs takes the mark off again, and the server refuses a review of text that changed after the reviewer opened it. New in `@getvitops/emdash/astro`: `resolveLegalDoc(config, slug)`, `<LegalPage document={…}>` and `LEGAL_TAG`. The page shows a warning notice until reviewed, then a quiet "Last reviewed {date}" line, and carries `data-legal-review="pending|changed|reviewed"`. `designSavePurge()` now also purges the `legal` tag when a document is marked reviewed.

  **`@getvitops/generator`.** New Worker-safe subpath `@getvitops/generator/legal` (`renderBody`, `renderBodyNodes`, `enabledDocs`, `LEGAL_PATHS`, the review-notice constants). Consistency fixes that change generated text, in every format that writes legal documents: **the terms and the cookie notice used to print the privacy policy's date**, so a terms page could say it was updated when only the policy had been. Each document now prints its own (`site.legal.termsOfService.lastUpdated`; new `site.legal.cookieConsent.lastUpdated`), a document without one prints none, and all four use one long format (`November 12, 2026`, not `2026-11-12`). Contact emails and provider privacy URLs are now links in all four documents. **Migration:** none required; set `site.legal.cookieConsent.lastUpdated` to date the cookie notice.

  **`@getvitops/utils`.** `@getvitops/utils/content` also exports `nodesToHtml`, so Worker code can render a content tree without the parse5-backed barrel. `vitops audit` reports each page's `data-legal-review` (a warning, never a failure); new `legalReviewFromHtml`.

  **`@getvitops/cli`.** `vitops setup domain --check` fetches the site's enabled legal pages and warns about any that are not reviewed.

  **`@getvitops/create`. Breaking for new scaffolds only.** The emdash template no longer seeds placeholder `/privacy`, `/terms` and `/cookies` pages: `[...slug].astro` renders them from `site.legal` (an EmDash page at the same slug still wins), `vitops.json` enables all four documents with a placeholder contact email and canonical domain, and `footer-legal` gains `/accessibility`. **Migration for an existing site:** none required; to adopt, delete the seeded pages, enable the documents in `site.legal`, pass `legal: true` to `vitopsEmdash()` and add the `resolveLegalDoc` fallback from the template's `[...slug].astro`.

  **`@getvitops/skills`.** The `emdash-content-and-deploys` and `vitops-privacy` skills describe the generated legal pages and the review state instead of the paste step.

  No consumer-facing change in `@getvitops/core`, `@getvitops/vite`, `@getvitops/astro` and `@getvitops/config` beyond the fixed-group version bump.

- 94f2457: **Callout and stats sizes are named fields instead of CSS in the `style` box.** `vitops_callout` gains **Text width** (`comfortable`, `narrow`) and **Heading size** (`large`, `medium`); `vitops_stats` gains **Figure size** (`large`, `medium`) and **Widest a single card may grow** (`narrow`, `medium`). Each maps to the custom property the pattern already read (`--callout-text-measure`, `--callout-title-size`, `--stats-figure-size`, `--stats-max-inline-size`), so the rendered CSS is the same as the old recipe. A `style` value still wins over them. The `emdash-building-pages` recipes now point at the fields.

  No pattern CSS changed, so no format is affected.

- 7259dad: `emdash-building-pages` warns that an API or MCP update replaces a whole `portableText` or repeater field, so sending only the changed section deletes the rest of the page, and gives the read-modify-check-write procedure.

## 0.1.0-alpha.7

### Minor Changes

- 23f7c67: **Existing blocks got the options the vitops.ca site review kept needing, plus one new block, `vitops_flow`.** Every default keeps today's output.

  **`@getvitops/core` (pattern CSS, all formats; `css`/`bricks`/`tailwind` alike)**

  - **Stats:** `.stats--inline` puts the figure beside its label and delta; `--stats-max-inline-size` keeps a lone stat card from stretching.
  - **Callout:** `--callout-text-measure` (text width, centred under `--center`) and `--callout-title-size`, so a page no longer sets `--title-fs`, which also resized any section title in the same section.
  - **Section:** `.region--attach-close` / `.region--attach-flush` close the gap between a section and the one above it (the section above trims its own bottom padding through `:has()`, so nothing overlaps; an engine without `:has()` keeps the larger gap), and `.section--align-title` starts a split section's body level with the heading, by grid placement.
  - **List:** `.list--marker` with `--list-marker` (a CSS string such as `"–"`) and `--list-marker-color`, for a glyph marker without a modifier per glyph.
  - **Steps:** `.steps--grid` (cards in columns, `--steps-cols`, no connector; the connector drawn between side-by-side cards was the "grey bar" seen with `steps--animated`) and `.steps--compact` (small markers, dividers).
  - **Pricing** stacks to one column below 40rem of container width. **Cards:** a card's tags no longer stretch into tall ovals. **Accordion:** `--details-marker-color`. **Table:** EmDash's native `.emdash-table` follows the site's surface and border tokens instead of light fallback colours.
  - **New `.flow` pattern** (`patterns/flow.css`, about 0.5 KB gzipped): boxed steps joined by a labelled connector line, wrapping onto new lines by itself (no container query); `flow--column` forces a column with down arrows.

  **`@getvitops/emdash`**

  - **`vitops_section` is now block-type version 3** (adds `attach` and `split_align`; v1 and v2 stay as shipped). Re-seeding or `apply-block-types` adds the two fields; existing sections render as before. `sub` now renders `*accent*` like the heading did, so a lead-in that contained literal asterisks now shows an accent.
  - **`vitops_cards`:** the title element can be `p` or `span` as well as `h2`–`h6` (a label that must stay out of the outline); per-card `eyebrow`; per-card checklist `marker`; a body with blank lines renders as paragraphs (a single paragraph keeps its one `<p>`).
  - **`vitops_stats`:** `layout` (`stacked` | `inline`). **`vitops_steps`:** `layout: grid`, `variant` (`plain` | `cards`), `size` (`default` | `compact`), `fill` (`none` | `scroll`, the existing `steps--animated`, now reachable without `className`).
  - **New `vitops_flow` block:** steps with optional connector labels, `direction` (`auto` | `column`), tone.

  **`@getvitops/generator`:** a `flow` entry in `TIERS`. **`@getvitops/create`:** the emdash template's seed carries `vitops_section` v3. **`@getvitops/skills`:** `emdash-building-pages` gains `recipes.md` (block options and scoped-CSS recipes for status rows, mock window frames and multi-column flows), and `emdash-custom-blocks` states the bar for a new block.

  No consumer-facing change in `@getvitops/astro`, `@getvitops/config`, `@getvitops/utils`, `@getvitops/cli` or `@getvitops/vite`.

- c78bcbe: **An editor's changes are live on the next request: pages render on demand and are cached at the edge, and the HTML block can use the whole framework.** (No CSS change; all formats unaffected.)

  **`@getvitops/emdash`**

  - **Visible change: the HTML block is rendered by Vitops.** `blockComponents` now includes `htmlBlock`, which EmDash merges over its own renderer. An existing **inline** block gets a wider allowlist and now renders its `css` field; **isolated** blocks (a sandboxed iframe) are unchanged. New in an inline block: every shipped `wc-*` element (not admin tooling), inline `svg`, `button` / `details` / `summary` / `dialog`, `aria-*`, `role`, `hidden`, `lang`, `popover`, `command` / `commandfor` / `popovertarget`, and `style=""` limited to custom properties. Still never `<script>`, `on*`, `form`/`input`, `foreignObject` or SVG `animate`/`set`. The CSS is emitted as one unscoped `<style>` after the markup (prefix selectors with a section `anchor`); a CSS field containing `url(`, `image-set(`, `src(`, `@import`, `@font-face`, `@namespace`, a `\` escape or `<` is **dropped whole** and logged. EmDash's admin preview uses its own smaller allowlist, so `wc-*` and `svg` do not preview in the editor.
  - **Decision recorded: anyone who can edit content may write HTML-block CSS**, as in EmDash. It is unscoped on purpose, so a content editor can restyle any element on a page. The roadmap's open question (admin-only HTML blocks) stays open; restrict the block in the admin if that is too wide.
  - **`vitopsHosting()` returns `cache` and `routeRules`** (`cacheCloudflare()` on Workers, `memoryCache()` on Node; lifetimes for `/`, `/[...slug]`, `/landings/[slug]`). Pass them to `defineConfig`. Astro's route cache is experimental.
  - **New in `@getvitops/emdash/astro`:** `setPageCache(Astro, cacheHint)` (tags a page, plus a `design` tag, and is a no-op when caching is off), `designSavePurge()` (middleware: invalidates the `design` tag after a design-system save, because a plugin route has no cache handle), `DESIGN_TAG`, `DESIGN_SAVE_PATH`, and **`rootAttrs`** (the `anchor` / `className` / `style` / `theme` helper, `(value, own, ownStyle?)`).
  - **`VitopsWidgetArea` tags its page** with the area's cache tag, which EmDash already purges on every widget save, so a widget edit shows on the next request. The design-system override is now `html:root{…}`, so an editor's value beats a token the site restates in its own `:root`.
  - New dependency `sanitize-html`; new peer `@emdash-cms/admin >=1.5.0 <2` (EmDash's own dependency, now declared because the package imports its allowlist).

  **`@getvitops/astro` (no CSS change)**

  - New `@getvitops/astro/middleware` export `vitopsHeaders(file)`: re-applies a Cloudflare `_headers` file's `/*` rules to responses the Worker renders (skipping `/_emdash/*`). `_headers` reaches static assets only, so an on-demand site would otherwise lose its security headers.
  - New `vitopsPreloadElements()` middleware: the integration adds `modulepreload` hints for `wc-*` elements only to **prerendered** HTML at build time, so an on-demand page would load an element as loader, element, Lit. This applies the same transform to rendered HTML on a cache miss (a cached page pays once). It fetches `/vitops/elements/manifest.json` once per isolate and leaves the page untouched on any failure.

  **`@getvitops/create` (templates; existing scaffolded sites are not changed)**

  - **emdash: public pages render on demand and are cached.** `index.astro`, `[...slug].astro`, `landings/[slug].astro` and `404.astro` no longer prerender; each content route passes its EmDash `cacheHint` to `setPageCache` and rewrites a missing slug to `/404`. `astro.config.mjs` passes `cache` / `routeRules` from `vitopsHosting()` and sets `toolbar: 'client'` (the cache key ignores cookies, so a server-injected editor toolbar would come and go with whoever primed the cache). `src/middleware.ts` applies `public/_headers` to rendered pages and mounts `designSavePurge()`.
  - **Removed:** `scripts/pull-content.mjs`, the `pull-content` and `prepare-local-db` scripts, `prepare-db` in `deploy`/`deploy:dev`, and the `repository_dispatch` (`emdash-publish`) trigger in `deploy-prod.yml`. A publish needs no deploy. **Migration for an existing site:** delete the `prerender` exports and `getStaticPaths`, add `cache` / `routeRules` / `toolbar` and `src/middleware.ts`, and drop the scripts and the dispatch trigger. The reusable workflows now run `pull-content` and `prepare-local-db` only when the site defines them, so an un-migrated site keeps deploying.
  - `vp run verify:e2e` serves the built Worker with `astro preview` instead of `dist/client` statically. Edge-cache behaviour (`cf-cache-status`, purge on publish) is not exercised there; check a deployed `-dev` worker.

  **`@getvitops/cli`**: `vitops emdash build` runs `check-prerender` only when the build wrote pages (an on-demand site writes none, and the check used to fail with "no .html files"). The form-field cross-check that lived in `check-prerender` therefore does not run on an on-demand site. `prepare-db` and `check-prerender` remain for a site that still prerenders a route. Help text updated.

  **`@getvitops/skills`**: `emdash-custom-blocks` is now "Decide how to build a section without blocking the editor", with a ladder (token override, compose, HTML block / widget area, site code, upstream a missing _primitive_ only) and a "don't get blocked" rule. `emdash-content-and-deploys` is rewritten for on-demand rendering and tag-based purging, and `vitops-csp`, `emdash-building-pages`, `emdash-contact-form` and the README drop "prerendered, an edit shows after the next deploy".

  **`@getvitops/generator`**: docs text only (the `widget-area` row in `vitops docs components`).

  No consumer-facing change in `@getvitops/core`, `@getvitops/utils`, `@getvitops/vite` or `@getvitops/config`.

## 0.1.0-alpha.6

### Patch Changes

- 20662f7: **Breaking: the default config file is now `vitops.json`, not `site.json`** (`@getvitops/generator`, `@getvitops/cli`, `@getvitops/emdash`, `@getvitops/create`, `@getvitops/skills`). The file holds the design system and the organization as well as the site, and the first two serve more than websites, so it is named for the toolchain. Nothing about its shape changed, and it is still recognised by shape (a top-level `designSystem` key), so a file you named something else keeps working. There is no fallback to the old name.

  Migration: `git mv site.json vitops.json`, then update every import or `input` that names `./site.json` (`astro.config.mjs`, `vite.config.ts`, `package.json` scripts, `wrangler.jsonc` comments). A command that cannot find the config now says this when it sees a `site.json` that is a config and no `vitops.json`: the CLI commands, `vitops emdash` and the site deploy workflow all print the `git mv` line. `vitops lint --fix` does not rename files, so that message is the migration path. A client repo on the reusable `site-deploy-emdash.yml` should rename the file in the same commit that picks up this release.

  - `@getvitops/generator`: exports `CONFIG_FILENAME` (`'vitops.json'`, Worker-safe, from `@getvitops/generator/config`) and `legacyConfigHint()` (Node-only). `vitops docs` and the generated reference name `vitops.json`.
  - `@getvitops/cli`: `-i/--input` defaults, `init --site`, the `--site` flag of `emdash form-template`/`check-prerender`, `report`, `audit` and `setup` all use `vitops.json`; config discovery no longer lists `site.json`; help text updated.
  - `@getvitops/emdash`: the design-system editor's git sync commits to `vitops.json`.
  - `@getvitops/create`: both templates ship `vitops.json` and import it by that name. Existing sites are unchanged until they rename.
  - `@getvitops/skills`: the agent skills name `vitops.json` and say older sites used `site.json`.
  - No consumer-facing change in `@getvitops/core`, `@getvitops/utils`, `@getvitops/vite` or `@getvitops/astro` beyond comments and the `fixed` bump. No CSS change in any format.

## 0.1.0-alpha.5

### Patch Changes

- fcc4a30: **`<main>` is a landmark, not a layout: remove `centered` from it.** With `<main class="centered">` every section, band and hero inside is a grid item in the reading-width track, so a tone or backdrop stops at the text column and each block had to opt out. Bands now own their width.

  **Breaking, with a migration (`@getvitops/cli`).** `vitops lint` reports `<main class="centered …">` as an error in any `.astro`/`.html`/`.tsx`/`.vue`/`.svelte` file, and `vitops lint --fix` removes the `centered` token (other classes stay). Then wrap hand-written page content in `<div class="centered">`; the fix cannot do that for you, because it is a per-page decision. Content rendered through `<VitopsContent>` needs nothing.

  - `@getvitops/emdash`: `<VitopsContent>` wraps each run of plain blocks (before, between or after bands) in `<div class="centered rhythm">`. A split hero in such a run still goes edge to edge.
  - `@getvitops/create`: both templates' layouts render `<main id="main">`; their pages put `centered` on the page content instead. Existing sites keep their layout until `vitops lint --fix` is run.
  - `@getvitops/core` (all formats): the `.centered > .section { grid-column: fullbleed }` rule added in alpha.10 is removed. It only compensated for a `.centered` `<main>`, which is now the thing `vitops lint --fix` removes. A layout that still has `<main class="centered">` holds its sections to the reading width again until migrated.
  - `@getvitops/skills`: `emdash-building-pages` explains the rule.

## 0.1.0-alpha.4

### Minor Changes

- c66ac13: **Downstream agents can report toolchain issues, and a bot triages them.**

  - **`@getvitops/cli`: new `vitops report`** drafts an issue against the toolchain's public tracker. It adds the installed `@getvitops/*` versions and detected platform, redacts the site config's organization name, domains, environment URLs and contact details plus generic secrets (tokens, emails, home paths, IPs), and prints the draft, what it redacted and a prefilled new-issue URL. It files nothing by default; `--submit` files it after a TTY confirmation (`--yes` skips that and is for an agent whose user has approved the draft), and `--search` lists possible duplicates first. Needs `gh` only for `--search` and `--submit`.
  - **`@getvitops/skills`: new `vitops-report-issue` skill** says when to report, when not to, and the draft → show the person → file-on-yes sequence. Existing sites: `vp install` links it; nothing to change.

  No consumer-facing change in the other packages of the fixed group. Repo-side (not shipped): issue forms under `.github/ISSUE_TEMPLATE/` and a read-only triage workflow, `.github/workflows/issue-triage.yml`.

### Patch Changes

- fcbef9e: **`vitops({ analytics })` and the consent categories now default from the site config, so they are no longer copied by hand.**

  - **`analytics`:** the providers in `site.analytics` (`googleAnalyticsId`, `clarityId`, `plausibleDomain`, `matomo`) are the tags `<Analytics />` loads. The cookie notice already disclosed providers from that block; the tag now comes from the same place, so the two cannot drift. The option still adds a provider, overrides one, or sets `strategy`, and wins per provider; a provider given only in the option still warns that the notice will not disclose it. `googleTagManagerId` has no `<Analytics />` provider and is unchanged.
  - **`consent`:** an object option used to replace `site.legal.cookieConsent.categories` outright, so `consent: { policyUrl }` silently dropped the categories the notice named and the banner fell back to a default that always offers `preferences` (vitops-website's config carries a paragraph warning about exactly this). The option's `categories`, when given, still wins; anything else in the object now leaves the config's list in place.

  **Behaviour change:** a site whose `site.analytics` names a provider but whose `vitops()` call omitted `analytics` now loads that tag (before, the notice named a provider nothing loaded). A cookie-setting provider with the consent gate off warns, as before. To keep a provider out of the page, remove it from `site.analytics`. **Migration:** a site that copied the provider out of its config (`analytics: { clarity: config.site.analytics.clarityId }`) can delete the option; one that passed `consent: { categories }` only to dodge the replacement can drop it. Other fixed-group packages: no consumer-facing change.

- 29f5aca: **New: `<ContactForm />`**, a contact / enquiry form for a page written in code. `<ContactForm />` renders name, email, phone and message; `fields={[{ label, type, required, name, options }]}` replaces them. It is a real `<form method="post">` that works with no JavaScript and posts to `createConversionRoute()` (`/api/track`), with the honeypot the route recognises, the `_next` return path, both result notices (revealed by the URL fragment after a no-JS submit) and `<wc-turnstile>` when `site.security.turnstile.siteKey` is set (`turnstileSiteKey` overrides it, `null` turns it off). A slot takes a heading and intro.

  Use it instead of a hand-written form. The route reserves four names, and a form that trips one fails silently: an input named `phone` is dropped (it is the `tel:` click payload), so the number never reaches the notification or CRM; a filled `website` / `honeypot` / `_honeypot` makes the route answer success and deliver nothing. `<ContactForm />` submits a phone as `tel` and keeps every field clear of the reserved names. It is also what the `vitops_form` block renders, so a form in code and one in the CMS cannot differ.

  **Migration:** none required. A site with its own `api/contact.ts` and `<form>` (jblsigns, vitops-website) can replace both with `<ContactForm />` and `createConversionRoute()`; the `emdash-contact-form` skill and the `forms` entry of the components reference say how. Affects the Astro component and the generated components reference; no CSS changes in any format. Other fixed-group packages: no consumer-facing change.

- 283cab8: `emdash-building-pages` now says how to choose a section's width and layout: `measure` and `stack` suit running text and are the defaults, and a top-level section of a marketing page often reads better wider or with a layout such as `split` or `center`, so consider that first.

## 0.1.0-alpha.3

### Minor Changes

- 8b823d5: Added `vitops-compliance` (intake and routing), `vitops-accessibility` (everyday practice plus AODA, federal, Quebec, other-province and EU topic files) and `vitops-privacy` (CASL, PIPEDA, Quebec Law 25, other provinces, GDPR). Law topic files carry `verified:` and `sources:` frontmatter and the skills tell an agent to re-check the primary source before relying on a legal fact (always when over 180 days old). They inform and never enforce: a lower target a client accepts is recorded in `site.accessibility`.

### Patch Changes

- b0bf72e: `vitops-accessibility` and `vitops-compliance` guidance only; no generator or CSS change. Adds how AODA counts employees (contract workers count, independent contractors do not), what 20 and 50 Ontario employees each trigger (compliance report every three years, with the current deadline of 2026-12-31; WCAG 2.0 AA for public websites at 50), and a high-contrast section (`prefers-contrast`, `forced-colors`, the G174 toggle). WCAG 2 AA ratios are stated as the standard, with APCA described as no longer on the W3C standards track. The skills say plainly that the generator still checks APCA and has no `prefers-contrast` layer or contrast toggle yet.
- 19f9a53: **Added a generated accessibility statement, the fourth legal document.** `vitops legal --doc accessibility` (and `generateLegal`, `dist/legal/accessibility-statement.html`, `[vitops_legal doc="accessibility"]`) renders it from `site.legal.accessibilityStatement` plus `site.accessibility` (standard, level, `contrastToggle`). It replaces filling in the agency's AODA template by hand.

  - **It asserts only what the config declares.** No conformance sentence without `conformance` **and** `testedOn`; `conformance: "full"` cannot sit beside `limitations` (a `validateConfig` error); AODA wording needs `law: "aoda"`; the "tested with" lists appear only when `testedWith` is set (otherwise the text says what the site is built for, never what was tested); `site.accessibility.acceptedRisk` is internal and is never printed. Statute thresholds are not encoded: the headcount tiers are the facts `mandatory`, `policies` and `policiesOnRequest`, mapped in the new `accessibility-statement.md` skill topic.
  - **Fields:** `enabled`, `url`, `lastUpdated`, `law`, `mandatory`, `conformance`, `testedOn`, `testing`, `auditor`, `limitations`, `testedWith`, `formats`, `supports`, `inPerson`, `responseDays`, `contact` (an `organization.locations` key or an inline contact, falling back to the organization), `feedbackUrl`, `feedbackOwner`, `policies`, `policiesOnRequest`, `reviewCadence`. `validateConfig` also requires a reachable contact, rejects a generic policy title ("click here"), and requires `level` of at least AA when `mandatory`; `vitops legal` warns when email is the only contact channel.
  - **Written to the WCAG 2.1 Level AAA content criteria** (plain language at grade 9 or below, abbreviations and unusual words explained where first used, link text that names its destination, one `h1` and ordered `h2` sections, no tables). `accessibility-statement.content.test.ts` enforces that over every combination of optional sections, and a new `accessibility-statement` e2e project renders it through the docs site's CSS and runs axe including the AAA tag in the high-contrast appearance, plus line length, line height, 200% text, reflow and target size. Paint and layout are the site's: the skill lists what the page must do (footer link, `<ContrastToggle />`, `lang`, a 44px target for a stand-alone link).
  - **The legal markdown subset gained `[text](url)` links**, made safe at the output (`safeHref`; Portable Text gets a link annotation). Images and tables are still rejected.

  **Migration:** none for existing sites. `TEMPLATES[jurisdiction]` gains an `accessibility` entry and `LegalDoc`/`DOC_ORDER`/`DOC_SLUGS` gain `accessibility`, so code that exhaustively handles `LegalDoc` needs the new member. English only: French for all four documents is a TODO (`TODO.md`, with the Paraglide assessment), so a `qc` site gets an English statement until then.

  Affects all formats equally (no CSS or token change). No consumer-facing change in `@getvitops/config`, `@getvitops/core`, `@getvitops/utils`, `@getvitops/vite` or `@getvitops/astro`.

- 6763587: **EmDash environments: promotion rehearses on a throwaway copy of production, and syncing prod into dev no longer wipes dev.** Dev is a long-lived staging site (collections and fields are developed there, and content is edited there), but the old `refresh-dev` dropped every table in it, weekly if scheduled, and a promote and a staging session could overwrite each other. Three databases now have one job each: prod (content truth), dev (staging, never wiped blind) and `<db>-rehearse-<run id>` (a copy of prod, one promote run).

  ### Added
  - **`vitops emdash db copy|snapshot|guard-dev|mark-synced|rehearsal|rewrite-config`** (`@getvitops/cli`, over `@getvitops/utils/hosting`). The copy is a four-file dump, so it works on a database with a search index (the old `wrangler d1 export` failed on any FTS5 table), and it stops before the first write if D1 would reject a statement as too big. A target must be named `*-dev` or `*-rehearse-<digits>` and may never be production's id.
  - **`vitops emdash schema diff|apply|export`** (`@getvitops/utils/emdash-schema`). Replays one instance's collections and fields onto another over the REST API with the full field definition (options, validation, widget), additions only. A field defined differently, a target-only item and a block type are reported, never changed. `diff --check` exits 1 on drift. Tokens: `EMDASH_TOKEN_FROM`, `EMDASH_TOKEN_TO`, `EMDASH_TOKEN`.
  - **`site-sync-dev.yml`** (reusable): refuses when dev content changed since the last sync (`force` discards it; the first run needs it), snapshots dev to an artifact, captures dev's schema, resets dev from prod, redeploys so core migrations run, replays dev's schema, and stamps a sync marker. `mode: report` only reports drift.
  - **`site-promote.yml` `rehearse: true`**: builds dev's code, copies prod into a throwaway database, runs `emdash migrate` against it, puts a dev-vs-prod schema diff in the PR body, and deletes the database. It never touches the dev site.
  - **`site-deploy-emdash.yml` `schema-from-url` / `schema-to-url`** (production only, off by default): applies the additive schema diff after the migrations and before the deploy, behind the `production` approval.

  ### Breaking
  - **`@getvitops/create`: the emdash template's `refresh-dev.yml` and `scripts/refresh-dev.mjs` are replaced by `sync-dev.yml`.** The weekly run now only _reports_ drift and never resets dev. `promote.yml` rehearses by default (`rehearse` input, opt out per run). Existing sites keep their own workflow files. Migration: bump `@getvitops/cli` first (the workflows call `vitops emdash db|schema`), copy `sync-dev.yml` and `promote.yml` from the template, delete `refresh-dev.yml` and `scripts/refresh-dev.mjs`, and add the repo secrets `EMDASH_TOKEN_DEV` and `EMDASH_TOKEN_PROD` (admin → Settings → API Tokens) and the dev and production URLs in those two files. Without the tokens a sync resets dev without replaying its schema (`skip-schema: true` says so) and promote shows no schema diff.
  - **`site-refresh-dev.yml` is now a deprecated alias** for the guarded sync (`skip-schema: true`). Its first run refuses until `force: true`, because a dev site with no sync marker can't be told from work in progress.

  Not built: deploying a Worker Preview during rehearsal and replaying the schema there (it needs per-site preview infrastructure the templates don't carry), replaying block types, and a content merge. Untested here: the GitHub Actions workflows themselves (no `actionlint` or runner available; YAML parses and the planners, executors and template wiring are unit-tested), and `emdash migrate --status` output parsing for the fingerprint. Verify with the checklist in AGENTS.md's CI/CD section before moving the `v1` tag.

  Formats: no CSS changed, so none are affected. `@getvitops/core`, `generator`, `vite`, `astro`, `config` and `skills` — no consumer-facing change in these packages.

- e12086a: **Added a high-contrast layer and a toggle for it.** WCAG 2 AA is the floor; this is the route above it, and the G174 route for a brand palette that cannot reach it.

  - **A third appearance axis (css and tailwind formats; Bricks supplies its own colour tokens, so there is nothing to re-point there).** `generate()` now emits a layer that answers `@media (prefers-contrast: more)`, `:root[data-contrast="more"]` and the `.contrast-toggle` checkbox. It is not a `themes` entry: like dark mode it re-points the role tokens, so it composes with light, dark and the OS-preference block. Text walks to 7:1, borders collapse onto the icon token, solids walk until `text-on-<role>` clears 7:1, and `--surface-glass` becomes opaque. `data-contrast="standard"` opts a visitor out of the media query. The layer itself must clear the baseline bars (4.5:1 text, 3:1 non-text) or `generate` fails; missing 7:1 only warns.
  - **`site.accessibility.contrastToggle: true`** declares that the site ships the toggle. A baseline contrast miss then **warns instead of failing**, but only for a role whose high-contrast layer conforms. Default `false`.
  - **`<ContrastToggle />`** (`@getvitops/astro/components/ContrastToggle.astro`) emits `<wc-contrast-toggle>` around a plain `<label class="contrast-toggle"><input type="checkbox">`. The checkbox works with no JavaScript; the element adds starting checked under `prefers-contrast: more` and remembering the choice behind the `preferences` consent category. `core/css/global.css` also gives the layer a 3px outline and drops `backdrop-filter`.
  - **`<Head contrast />`** restores a remembered choice before first paint. Opt-in, and a separate inline script from the colour-scheme one on purpose: changing that script would change its hash and break the dark-mode bootstrap on every site that pins it in a CSP. A site with a hash-pinned policy adds `inline: { contrast: true }` to `contentSecurityPolicy()`.

  - **`vitops audit` runs a second axe pass when `contrastToggle` is set** (`@getvitops/utils/audit`, the CLI): with `data-contrast="more"` on `<html>`. A contrast violation that clears is reported as "conforming only with the high-contrast layer on" and does not fail the page; a page with **no `.contrast-toggle`** fails (`toggle-missing`), and a contrast violation that survives the layer fails, because the layer is then not a conforming alternative.
  - **Two pattern fixes the audit found.** `code` filled itself with a _border_ token (`border-neutral`), which the high-contrast layer turned dark under dark text (2.07:1); it now uses `bg-neutral-x-muted` (a slightly lighter chip in every format). `.comment__date` faded its text with `opacity: 0.7` (3.9:1); it now uses `text-neutral-muted`. **All formats.**
  - **Forced-colors sweep.** Floating surfaces (`dialog.dialog`, `.drawer`, `.tooltip`, `.notification`, `.consent`, `.combobox__listbox`, any open `[popover]`) get a 1px system-colour `outline` under `forced-colors: active`, so one that rests on a `box-shadow` (a consumer's `b: none`, or a bare popover) no longer vanishes. The `.switch` track and thumb get system colours, since the muted track and white thumb flattened to the same canvas and the thumb's shadow was dropped. **All formats.**

  Pattern CSS (`contrast-toggle.css`) reaches **all formats**; the token layer it switches reaches **css and tailwind only**, so the toggle is inert under `bricks`.

  No consumer-facing change in `@getvitops/vite`.

- 2cee5c3: **Agents in scaffolded sites now run playwright-cli as `vp exec playwright cli <cmd>`.** The upstream playwright-cli skill writes `playwright-cli <cmd>` (a global binary that is not installed) and the `see-the-page` skill said `pnpm exec`, which the scaffold's own AGENTS.md bans, so agents concluded Playwright was missing and reached for `vp dlx`, which fetches a second unpinned Playwright. `see-the-page` now states the invocation explicitly, and gains a "Comparing against a mockup" section: mockups are built without the toolkit, so compare them with matched screenshots rather than snapshots (snapshot stays for text parity and for pages of the same site).

  Existing sites: in `.claude/settings.json`, replace the `Bash(pnpm exec playwright cli:*)` and `Bash(npx --no-install playwright cli:*)` allow entries with `Bash(vp exec playwright cli:*)`.

- 94752ba: Fix `vitops-compliance`'s frontmatter: an unquoted `: ` in its description was invalid YAML, so `skills experimental_sync` skipped the skill with only a warning. Not CSS; no format affected.
- 1f1a3dd: **The generator's contrast contract is now the WCAG 2 contrast ratio and nothing else. APCA is removed.** APCA is perceptually better but is no longer on the W3C standards track, so no law (AODA is WCAG 2.0 AA) or conformance claim is tested with it. Two things were wrong with the old arrangement: a palette could pass APCA and miss 4.5:1, and the ratio only failed the build when `site.accessibility.level` was `AA` or `AAA`.

  **Breaking:**

  - **Bars.** Text, including `text-<role>-muted` on every plane of its role, must reach **4.5:1**; icons and a surface role's `border-<role>-bold` **3:1**; `text-on-<role>` **4.5:1** on its solid. There is no separate "secondary text" tier any more.
  - **Unset is AA.** A site with no `site.accessibility` (or no `level`) now **fails the build** on a ratio miss. Only an explicit `level: 'A'` or `'none'` downgrades it to a warning. **Migration:** fix the palette, or set `level` and record why in `acceptedRisk`.
  - **`colors.roles.<role>.acknowledgeContrast` is now in ratio points, not Lc.** `1` used to mean one Lc point; it now means 1.0 of ratio (e.g. `0.1` excuses 4.4:1 against 4.5:1). `vitops lint --fix` cannot convert it, because the two scales have no fixed mapping: re-measure the pairing and set a new value.
  - **`contrastLc()` is removed from `@getvitops/utils/color`.** Use `contrastRatio()`. `pickOn()` now picks the near-white or near-black with the higher ratio, so a mid-tone solid can choose a different `text-on-<role>` than before.
  - **Token changes that follow from the ratio.** Surface roles' light `text-muted` moved from step 700 to 800 (it sat at about 4.4:1 on the `bg-x-muted` well in some hues). The starter config from `defaultConfig()`/`vitops init` sets `solid: 700` on `info` and `danger` (their step 600 was 4.35:1 and 4.40:1 under white text), and this repo's example `neutral` role does the same. A config that pins a role's solid at a step under 4.5:1 will now fail `generate`.
  - `validateColorContract()` (the EmDash editor's save gate) now honours each role's `solid` option and judges the same ratio contract as a build.

  **Affects all formats** (css, bricks, tailwind): the step changes alter emitted token values; the layers and class vocabulary are unchanged.

  No consumer-facing change in `@getvitops/cli`, `@getvitops/core`, `@getvitops/vite` or `@getvitops/astro`. `@getvitops/config` only updates the `site.accessibility.level` description. `@getvitops/skills` updates `vitops-accessibility` to describe the new behaviour.

## 0.1.0-alpha.2

### Minor Changes

- 6b5ea17: **Leaner scaffolded `AGENTS.md`, and skills named by scope.** The EmDash template's `AGENTS.md` went from 212 to about 70 lines and the static one from 141 to about 50: only always-true rules stay (source of truth, generated CSS, branches, `vp`/`vpr`, where to look), and task-specific guidance moved into skills loaded when the task matches.

  - **Breaking, `@getvitops/skills`: skills are renamed by scope.** `custom-blocks` → `emdash-custom-blocks`, `content-and-deploys` → `emdash-content-and-deploys`, `contact-form` → `emdash-contact-form`, `csp` → `vitops-csp`, `see-the-page` → `vitops-see-the-page`, `ads` → `vitops-ads`. `emdash-*` skills only apply to an EmDash site; `vitops-*` apply anywhere, and both prefixes are reserved for toolkit skills. New: `emdash-building-pages` (blocks, nesting, page opener, widget areas, escape hatches, layout primitives, `site.chrome`) and `vitops-consent` (split out of `vitops-design-system`, whose description and body now cover styling and tokens only). Existing sites: run `vp install` so `skills experimental_sync` relinks, and replace the per-skill `.agents/skills/<name>` / `.claude/skills/<name>` lines in `.gitignore` with `.agents/skills/vitops-*`, `.agents/skills/emdash-*` and the same two under `.claude/skills/`. A site's own skill must not use those prefixes.
  - **`vitops agents sync`:** the block lists only skills that apply (a project without `emdash` in its dependencies gets no `emdash-*` ones, and they are not linked), summaries are cut at a clause rather than with an ellipsis, the pointer says `vp exec vitops docs`, and the version stamp is gone so the file no longer changes on every CLI bump.
  - **`@getvitops/create`:** both templates ship the trimmed `AGENTS.md`; the project-naming steps moved into the `setup` skill and EmDash 1.x behaviours, legal-page replacement and the audit prerequisites into `emdash-content-and-deploys`. Existing sites: nothing to change beyond the skill rename; delete the sections you no longer need.

- bb61a35: **Call tracking numbers: show an ad visitor a number that attributes the phone call.** Two additive config blocks, no CSS, no breaking change — all formats unaffected.

  - **`site.ads.google.callTracking`** — Google Ads _website call conversions_. `{ label, number, cache? }` makes the consent-gated Google tag fetch a Google forwarding number (Canada supported) and swap it in for visitors who arrived from a Google ad. Google replaces text only, so the capture script also rewrites the matching `tel:` href. Needs `pixelId` and `site.tracking.enabled`; rejected on any other platform (only Google can put a number on the website — Microsoft's exist only inside the ad, in the US/UK/AU).
  - **`site.tracking.phoneNumbers`** — per-platform numbers for every other platform: the real `number`, `sources` keyed by `site.ads` platform (plus `default-paid`), and an informational `provider`. You provision the numbers with a call-tracking service (Twilio, CallRail, …). The landing URL decides first, then the `_ac` cookie, so a visitor who declines `marketing` sees a tracking number on the landing page only. An organic visitor is never swapped, and the server-rendered HTML always carries the real number.
  - The `tel:` tap beacon now carries which number was shown (`phoneSource`), and the conversion notification says so.
  - `vitops ads lint` flags a call-tracking provider that is not in `site.legal.privacyPolicy.processors`, and notes that `callTracking` plus `conversionLabel.call` can count one call twice (make one secondary in Google Ads).
  - `@getvitops/utils/tracking` exports the pure `selectPhoneNumber()` and helpers; the capture script mirrors it and `tracking.test.ts` pins the two.
  - `@getvitops/skills` gains a **`vitops-ads`** skill (overview plus a `call-tracking.md` topic). The templates gitignore synced skills by prefix (`vitops-*`, `emdash-*`), so it needs no `.gitignore` line of its own.

  `@getvitops/core`, `@getvitops/vite` and `@getvitops/emdash` — no consumer-facing change in these packages.

- 7069f93: **Agents now look at rendered pages with `playwright-cli`.** Both templates add `playwright` as a devDependency, run `playwright cli install --skills` from `prepare` (writing the upstream command reference to `.claude/skills/playwright-cli/`), ship `.playwright/cli.config.json`, allow `pnpm exec playwright cli`, and deny `mcp__claude-in-chrome__*` and `mcp__playwright__*` in `.claude/settings.json`. `@getvitops/skills` adds a short `see-the-page` skill (serve first, snapshot before screenshot, dark mode, mobile, no-JS) that defers to the upstream one. Existing sites: add `playwright` as a devDependency, extend `prepare`, and copy the settings. `vitops audit` now needs only `@axe-core/playwright lighthouse` added.

## 0.1.0-alpha.1

### Patch Changes

- 322dd6a: Tooling fixes from the vitops.ca build (findings 14, 23, 24, 25).

  - **`vitops emdash form-template --from <seed.json | export.json> [--name contact] [--site site.json] [--dry]`** copies a `vitops_form` block into `site.templates` with the renderer's own field resolver, so the generated privacy policy and `check-prerender` know what the form collects. A re-run is a no-op, and the result is validated before it is written.
  - `site.templates` form fields accept `checkboxes` (the block's spelling), and the template union now discriminates on `type`, so a bad entry is reported at its path instead of as a bare "Invalid input".
  - **`prepare-db` fails fast and says why.** It validates `site.json` before starting the dev server, writes the server's output to `.vitops/prepare-db.log`, stops waiting as soon as the log shows an error, and prints the log's tail on failure, instead of waiting out a five-minute timeout with nothing to read.
  - **`check-prerender`** skips the toolkit's own assets under `vitops/` (no more "0 h1" for the theme-editor page) and warns when the sitemap lists URLs the build produced no page for (a collection with no `urlPattern` is listed as `/<collection>/<slug>` while the site serves `/<slug>`).
  - The emdash template ignores the duplicate `pnpm-@getvitops+skills-*` links `skills experimental_sync` leaves beside each skill; the `content-and-deploys` skill explains the sitemap warning.

## 0.1.0-alpha.0

### Minor Changes

- 0a47856: New package `@getvitops/skills`: agent skills for sites built with the toolchain (`custom-blocks`, `content-and-deploys`, `contact-form`, `csp`). The emdash template depends on it and runs `skills experimental_sync` on `prepare`, which links them into `.agents/skills/` and `.claude/skills/`, so they update with `vp update` instead of being copied at scaffold time. Existing sites: `vp add @getvitops/skills && vp add -D skills`, set `prepare` to `vp config && skills experimental_sync -y -a claude-code --no-frozen-lockfile`, gitignore the four linked names, and delete the site's own copies of those four skills (the sync never replaces a directory it did not create).

  The emdash template's `AGENTS.md` is shortened to the always-relevant rules. Deploy and content mechanics (where each kind of data is the truth, prerendering, publish-triggered rebuilds, refreshing dev), the contact form, and the CSP move into those skills. Corrects the nesting guidance: a block type with a `portableText` field (such as `vitops_section`) holds other blocks, while `vitops_*` Portable Text blocks do not. Adds guidance for agents to record reusable toolkit gaps in `UPSTREAM.md`. The generated stylesheet is no longer described as always `tailwind.css`.
