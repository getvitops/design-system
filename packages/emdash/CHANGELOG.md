# @getvitops/emdash

## 2.0.0-alpha.23

### Minor Changes

- 8d5c6d9: **The Tabs block has a "Tab style" setting**: "Underlined" (the default, and what every existing block keeps) or "Joined buttons", which renders `<Tabs variant="segmented">`, the joined button bar built from `.group` and `.bordered`. Any other stored value falls back to underlined.

  **Peer ranges raised:** `@getvitops/astro` and `@getvitops/core` are now `>=9.0.0-alpha.21`, the release that adds `<Tabs variant>` and the segmented `<wc-tabs>`. Against an older toolchain the setting would be silently ignored, so the mismatch is an install-time warning instead. Migration: update the toolchain packages together (they are versioned as one).

### Patch Changes

- 8f95e50: **`--top-offset` is now the one variable for "how much of the viewport's top is covered".** A sticky or fixed `.masthead` sets it to its height plus inset, and everything that has to clear the bar reads it: the page's `scroll-padding` (anchor jumps, focused elements), the navshell's sticky asides, `.toc-sidebar`, `.sticky-sidebar`, `.sticky-nav` and the scrollspy. All formats: css, bricks and tailwind inline the same partials, and the tailwind output now carries the `scroll-padding` rule too (see Fixed).

  **Breaking**

  - **`--header-offset` is gone.** It was a second name for the same value, and only `.block-anchor` and the scrollspy read it. **Migration:** a page that set `--header-offset` by hand for a non-masthead header sets `--top-offset` instead; a page with a sticky or fixed `.masthead` needs nothing, since the masthead sets `--top-offset` itself. `vitops lint --fix` does not rewrite this: it detects `var(--…)` references, and the usual use here is a declaration.

  **Fixed**

  - **Tailwind only: anchors and focused elements clear a pinned masthead.** The tailwind output never carried `global.css`'s `html { scroll-padding-block-start: var(--top-offset) }`, so on a Tailwind site (the EmDash template's default) only an EmDash block anchor cleared the bar, through `.block-anchor`'s fallback margin. The rule is now emitted in Tailwind's `@layer base`, so every anchor jump and keyboard-focused element lands below the masthead.
  - **An EmDash block anchor no longer lands twice the masthead's height down the page.** `.block-anchor` added `--header-offset` (default `5rem`) as `scroll-margin` on top of the `scroll-padding` that already cleared the bar. It now adds only `--block-anchor-offset` (default `0px`), a hook for extra room.
  - **`.sticky-sidebar` and `.sticky-nav` stick below a pinned masthead instead of under it.** Their defaults now start from `--top-offset`; an explicit `--sticky-sidebar-offset` / `--sticky-nav-offset` still wins.

  **Added**

  - **`--navshell-sticky-gap`** (default `1rem`): the space between `--top-offset` and the navshell's pinned aside at width, kept clear of the viewport's bottom edge as well. It replaces the internal `--_navshell-stick`.

  `@getvitops/emdash`: docs-only (the `.block-anchor` comment and the pages skill now name `--top-offset`). No consumer-facing change in this package.

- Updated dependencies [dbcd381]
- Updated dependencies [053dad7]
- Updated dependencies [d2fd5ce]
- Updated dependencies [d2fd5ce]
- Updated dependencies [8f95e50]
  - @getvitops/utils@9.0.0-alpha.21
  - @getvitops/generator@9.0.0-alpha.21

## 2.0.0-alpha.22

### Patch Changes

- @getvitops/generator@9.0.0-alpha.20
- @getvitops/utils@9.0.0-alpha.20

## 2.0.0-alpha.21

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

- cef8d14: Three gaps found by running page-building prompts through an agent against a scaffolded site.

  - **Pricing says which plan is recommended (astro, emdash, core: all formats).** A featured plan was only styled differently, so nothing told a screen-reader or colour-blind visitor which plan was recommended. A featured plan's heading now carries a screen-reader-only "(recommended)" (translated). Plans also take an optional `badge` ("Most popular"), shown above the name as a `.badge` in a new `.pricing-card__badge`; with a badge, the hidden text is dropped. `vitops_pricing` gains a **Badge** field per plan, empty by default: no plan shows a badge until an editor writes one.
  - **`.media--reverse` and `.media--stack` (core: all formats).** `--reverse` puts the figure at the inline end (alternate it for a zig-zag list). `--stack` drops the body below the figure when both do not fit, with no breakpoint (`--media-body-min`, default 20rem). Together, the figure still sits on top once stacked.
  - **Placeholder images content can name (create).** The emdash template also ships its wireframe placeholders under `public/placeholder/`, so seed content and block image fields can use `/placeholder/wireframe-600x400.svg`. The `src/assets/placeholder/` copies stay, for templates to import. Existing sites can copy the folder in.

- 7a845cc: **Lint what an agent or editor writes against the design system.** No CSS change.

  `@getvitops/cli`:

  - **New `vitops emdash lint-content --file <json> | --url <url>`** checks saved content (an entry, a content export or a seed) for: a `className` the framework does not define, a `style` variable the design system does not read, a literal colour in `style`, an HTML block that builds a pattern which has a block, a field that is mostly HTML blocks, and an HTML block with a large stylesheet. Warn-only: it always exits 0. `--json` prints `{ ok, issues }`.
  - **`vitops lint` flags two more drifts, as suggestions** (they fail only under `--strict`): a `var(--name)` that neither the design system nor the site declares, and a literal colour (`#…`, `rgb()`, `oklch()`, …) in site CSS, a `<style>` block or a `style` attribute. Generated files are skipped. If your site runs `lint --strict`, replace literal colours with tokens (`vitops docs tokens color`) or mark a deliberate one with `/* vitops-lint-ignore */`.
  - **`vitops lint` reads Astro's `class:list={[…]}`** (its string literals), so a typo there is no longer invisible.
  - **`vitops lint` ends with a count of the escape hatches it saw** (style attributes, `<style>` blocks, site CSS files); `--json` carries it as `escapeHatches`.
  - **`vitops docs tokens` lists the space scale** (`--space-*`) and every other variable the stylesheet declares, not only those with a config path.

  `@getvitops/emdash`: exports `lintContent()`, the pure, Worker-safe check behind the command.

  `@getvitops/create`: the EmDash template ships `src/site.css` (imported from the layout), and its layout and post page use space tokens instead of literal sizes.

- 7a845cc: **Wrappers for the patterns that only had CSS: split link, dialog, status, tag, comments and a filtered list.**

  `@getvitops/astro`, new components (each needs no JS):

  - **`<SplitLink label href items />`**: the text is a real link (a landing page, a table of contents) and the caret beside it opens a dropdown of related links. The caret is a native `popovertarget` toggle, so Escape closes the panel and returns focus to the caret, a click outside closes it, and Tab / Shift+Tab move through its links. `area` sets the placement; slot your own panel content instead of `items` if you need it.
  - **`<Dialog id title trigger>`**: a trigger and a native modal `<dialog class="dialog">` with a title, a close button, a body and an optional `footer` slot, opened with Invoker Commands. "A form in a modal" is `<ContactForm>` inside it.
  - **`<Tag label role removeHref />`**: one editable/dismissable label. Its remove control is a link to the URL without the tag, so it works with no JS.
  - **`<Comments comments heading />`**: a `.comment-thread` from plain data; map EmDash's `getComments()` onto it in a post template. The body is escaped text, never HTML.
  - **`<FilteredList items />`**: a searchable list filtered on the server from `?q=` by a GET form, so it works with no JS and the filtered view can be linked. Needs an on-demand page.
  - **`<Badges kind="status">`**: a row of states, each a coloured dot (`role`: `success`, `danger`, `warning`, `info`) before its label.

  `@getvitops/emdash`, new blocks: **`vitops_splitLink`** (a link with a dropdown of links) and **`vitops_dialog`** (a button that opens a modal with text and, optionally, the site's contact form). `vitops_badges` gains a **Status** style, where the tone picks the dot's role. The block `style` field's example is now a token (`--tone-bg: var(--color-bg-surface-muted)`), not a hex colour.

  `@getvitops/core` (all formats): a new `.status` rule lays out a dot and its label, and the split-link caret turns while its panel is open. `deferred.js` closes a split-link panel when keyboard focus leaves the group (Escape, light dismiss and the tab order are native and work without it).

  `@getvitops/generator`: every TIERS pattern now names its EmDash block or says why it has none (`emdashExempt`), and layout primitives carry an `html` snippet for an HTML block, which `vitops docs pattern` prints and a test holds to the HTML block's sanitizer.

### Patch Changes

- 7a845cc: **Block text fields no longer pre-fill English.** Nine fields saved an English default into every new block, so a French site's editor got "Send" or "Read more" and the site locale's word never appeared. They now start empty, and an empty field renders the locale's word (`ui(locale, …)`); each field's label names the default, e.g. "Button text (default: Send)". Blocks already saved keep the text they stored.

  | Block                 | Field                       | Was pre-filled with                 |
  | --------------------- | --------------------------- | ----------------------------------- |
  | `vitops_copyButton`   | `label`                     | Copy                                |
  | `vitops_carousel`     | `label`                     | Carousel                            |
  | `vitops_gallery`      | `label`                     | Gallery                             |
  | `vitops_cards` (card) | `linkLabel`                 | Read more                           |
  | `vitops_hero` (card)  | `linkLabel`                 | Learn more                          |
  | `vitops_logos`        | `label`                     | Partners                            |
  | `vitops_form`         | `submitLabel`               | Send                                |
  | `vitops_form`         | `successMessage`            | Thanks. Your message has been sent. |
  | `vitops_reviews`      | `label`                     | Customer reviews                    |
  | `vitops_imageCompare` | `beforeLabel`, `afterLabel` | Before, After                       |

  **Fixed:** a cleared Copy button label rendered an empty button, and a cleared image-compare label an empty switch, because their fallback applied only to a missing value, not an empty one.

- 7a845cc: **`vitops` commands are noun-first, and every command is declared once in a registry.** No CSS change; all formats unaffected.

  `@getvitops/cli`:

  - **Each onboarding tool is its own command group with the same two verbs.** `<tool> setup` creates what is missing (idempotent, takes `--dry`); `<tool> check` is read-only and exits 1 on drift. The tools: `repo`, `hosting`, `stage`, `turnstile`, `email`, `crm`, `campaigns`, `search`, `ads`, `domain`. `vitops setup` (was `setup all`) runs every `<tool> setup` in order under one Cloudflare session, skips a tool whose block is not in `vitops.json`, and with `--check` runs every `<tool> check`. It takes `--json` and prints `{ ok, steps, deferred, issues }`.
  - **Renamed, with the old spelling kept as an alias until 10.0.0.** Using an alias prints one deprecation line naming the new spelling. `setup repo|hosting|stage|domain|turnstile` → `<tool> setup`; `setup email` → `email setup --write-from`; `setup crm` → `crm setup`; `setup campaigns` → `campaigns setup`; `setup search` → `search setup`; `setup ads` → `ads setup`; `setup all` → `setup`; `ads lint` → `ads check` (`ads lint` itself stays, as the lint half); `emdash db guard-dev` / `guard-stage` → `emdash db guard [--target stage]` (no warning for these two, because the pinned `@v1` workflows call them). `favicon --input` → `favicon --source` (the old flag still parses). Not reachable by `vitops lint --fix`: these are commands in scripts, not classes or tokens. Update a site's `package.json` scripts with the table above; the scaffolded templates already use the new spellings.
  - **`crm setup` and `campaigns setup` now connect first when needed.** Each runs `connect --check`, runs `connect` if the Worker lacks the secrets, then creates the missing HubSpot properties or contact groups/folders. `campaigns setup` replaces `setup all`'s separate connect and list steps.
  - **`crm check` and `campaigns check` check the Worker's secrets as well as the live fields or lists.** A part with no credential to run with now reports "not checked" and passes, as `crm connect --check` and `email check` already did, instead of failing. `ads check` is the lint plus the verification-record drift check.
  - **Strict, consistent parsing.** Flags are zod/mini schemas: a closed list (`--provider`, `--format`, `--target`, …) rejects a bad value with `[INVALID_ARGUMENT] --provider: expected one of …`; an unknown command prints `[UNKNOWN_COMMAND]`. `emdash` subcommands used to ignore unknown flags; they now reject them. `--dry-run` is accepted wherever `--dry` is. `--site-env` falls back to `VITOPS_SITE_ENV` on every command that reads a site config.
  - **Help is generated.** `vitops --help` lists commands by area (CI plumbing appears with `--all`); `vitops <group>` lists its subcommands; `--help --json` prints the same as data for agents. `validate --json` and `lint --json` print `{ ok, issues }`.
  - **`--format bricks` prints a deprecation warning.** Bricks gets fixes only until it is removed in 10.0.0.

  `@getvitops/create`: the templates' `setup`, `init:github`, `init:hosting` and `init:stage` scripts use the new spellings, as do SETUP.html and the `setup` skill.

  `@getvitops/emdash`: comment-only references updated. No consumer-facing change in this package.

- c89d420: Dependency refresh. **No pattern CSS changes and no colour changes (no format affected):** the generated CSS and tokens are byte-identical before and after, for both the css and tailwind formats.

  - **`@getvitops/core`**: the bundled CSS anchor positioning polyfill moves to `@oddbird/css-anchor-positioning` 0.10.2. It is loaded only on browsers without native anchor positioning, and now also handles constructed stylesheets, shadow roots and fixed-position elements. The web components' inline styles are minified by cssnano 10, which writes the same rules shorter (`#0000` for `transparent`, merged selectors and shorthands).
  - **`@getvitops/utils`**: colour maths moves to `colorjs.io` 0.7 (from 0.5), and `sharp`, `postcss` and `postcss-selector-parser` move to their latest minor or patch releases. A colour with no hue still maps to hue 0, as before.
  - **`@getvitops/generator`**: `@iconify/utils` 3.1.8.
  - **`@getvitops/emdash`**: `sanitize-html` 2.18.

  No code changes are needed in a site.

- 7a845cc: **`<wc-image-compare>` no longer shifts the page when it upgrades.** Its no-JS fallback stacked the two images, twice the height of the slider, so the content below jumped when the element registered (0.06 of the layout shift on the toolchain's own audit page).

  - **Core (all formats):** `splitter.css` adds `.image-compare__switch`. Put a `<div class="image-compare__switch" role="radiogroup" aria-label="…">` holding two labelled radios (`value="before"`, `value="after"`, one shared unique `name`) after the slotted images, and without JS the images share one frame while the radios choose which is visible. The switch is unslotted, so the upgraded element never renders it. Markup without a switch keeps the stacked fallback unchanged. An engine without `:has()` keeps the stacked fallback too, with the switch hidden.
  - **EmDash:** `vitops_imageCompare` renders the switch, labelled with its before/after label fields (see `block-locale-defaults` for those fields' new empty defaults).
  - **Astro:** a new `compareShow` UI string (en "Show", fr "Afficher") names the switch's radio group.

- Updated dependencies [7a845cc]
- Updated dependencies [c89d420]
- Updated dependencies [7a845cc]
  - @getvitops/generator@9.0.0-alpha.19
  - @getvitops/utils@9.0.0-alpha.19

## 2.0.0-alpha.20

### Patch Changes

- 758f132: **Fixed: `vitopsHosting()` route rules no longer cache EmDash's admin and API.** Astro matches route rules by URL path, so the `/[...slug]` rule (one day) also covered `/_emdash/...`. EmDash's sign-in redirect has no `private, no-store`, so an anonymous visit to `/_emdash/admin/device` cached its 302 to the login page, and every editor, signed in or not, was sent there: `emdash login` could never be approved. A new `'/_emdash/[...path]': { maxAge: 0 }` rule outranks the catch-all. A site that spreads `routeRules` gets it on upgrade; one that set its own copy of the rule can drop it.

## 2.0.0-alpha.19

### Minor Changes

- cb470af: Each generated legal page now has its own meta description. Before this, the privacy policy, terms, cookie notice and accessibility statement all fell back to the site tagline, so SEO audits flagged them as duplicate meta descriptions.

  The description is resolved in three layers. The most specific one that is set wins:

  1. **EmDash admin.** Each document and language on the Legal pages admin screen has a meta description field, with a character count. It is stored in the plugin's settings under `legalMeta`. Leave the field empty, or click **Use default**, to fall back to the next layer.
  2. **`vitops.json`.** Set `site.legal.<privacyPolicy|termsOfService|cookieConsent|accessibilityStatement>.description`. The value is a `Localizable`: a string for every language, or `{ en, fr }`. A map that is missing a language uses the generated default for that language, not the English text. `vitops validate` warns when a description is over 160 characters.
  3. **Generated default.** A hand-written English and French sentence for each document that names the business. It is exposed as `legalDescription()` and `LEGAL_DESCRIPTIONS` from `@getvitops/generator` and `@getvitops/generator/legal`.

  The description is metadata, not document text. It is not part of the review hash, so changing it never marks a reviewed document as unreviewed. `LegalDocument` and `LegalDocState` gain `description` and `defaultDescription`, and `legalState()`, `legalStates()` and `legalDocument()` take an optional meta record (`LegalMetaRecords`, under the new `LEGAL_META_KEY`).

  `@getvitops/emdash/astro` exports a new `entryDescription(data)` helper. It returns an entry's SEO-panel description, or else its `excerpt`. EmDash's page context never reads the SEO panel itself, so a route has to pass the description through.

  The emdash template now passes a description on every route: pages, the home page, landings and posts use the SEO panel, and generated legal pages use their own description.

  **Upgrading an existing EmDash site:** templates are copied when a site is scaffolded, so make these changes by hand:

  - In `src/pages/[...slug].astro`, import `entryDescription`, then pass `description={page ? entryDescription(page.data) : legal?.description}` to `<Layout>`.
  - In `index.astro`, `landings/[slug].astro` and `posts/[slug].astro`, pass `entryDescription(…data)` to `<Layout>`. On the home page, fall back to the title.

  No pattern CSS changes.

### Patch Changes

- Updated dependencies [cb470af]
- Updated dependencies [25b889c]
- Updated dependencies [0d58335]
- Updated dependencies [0e6609c]
  - @getvitops/generator@9.0.0-alpha.18
  - @getvitops/utils@9.0.0-alpha.18

## 2.0.0-alpha.18

### Minor Changes

- 8c53113: Server-rendered components now write their default visitor-facing text in the page's language, English or Canadian French: the cookie banner, contact form labels and messages, navigation and breadcrumb labels, footer headings and opening hours, carousel and gallery labels, the review card, and the EmDash blocks (banner, cards, carousel, embed consent notice, hero, logos, nav, reviews, testimonial and others). The language is Astro's `currentLocale` when i18n routing is on, else `site.defaultLocale`, else English. A French-only site therefore gets French defaults with no routing.

  English pages render the same as before. Every prop, label and CMS field that set a string still overrides the default. Opening hours in French go through `Intl` ("lun.–ven.", "9 h 00"). `LegalPage` notices and the review date follow the page language; the legal document text itself is still English until the French templates land.

  New subpath `@getvitops/astro/ui-strings` (`ui()`, `pageLocale()`, `uiEn`, `uiFr`). The French wording has not been reviewed by a translator: have a fluent reader check it before a French launch.

- a8e565f: A comparison table: options as columns, features as rows.

  **`@getvitops/astro`:** new `<ComparisonTable columns={[corner, …options]} rows={[{ label, cells }]} />` (`@getvitops/astro/components/ComparisonTable.astro`):

  - Features are row headers (`<th scope="row">`).
  - A yes/no cell (`yes`, `✓`, `oui`, `no`, `-`, `non`) becomes a decorative mark with "Included" / "Not included" (French: "Inclus" / "Non inclus") read to screen readers.
  - `highlight={n}` emphasises one option and names it "recommended" for screen readers.
  - `bordered` and `striped` use the existing table variants.
  - It sits in a `.table-wrapper`, so a wide table scrolls sideways.

  **`@getvitops/emdash`:** new `vitops_comparison` block. The column headings are one per line, and each row's values are separated by `|`.

  **`@getvitops/core`** (CSS, all formats):

  - `.table--comparison` centres the option columns.
  - `[data-highlight]` tints a column (`--table-highlight-bg`).
  - `.table__mark--yes` / `--no` style the marks (`--table-yes-color`).
  - A row header (`<th>` in `<tbody>`) now gets the same padding and row line as the cells beside it. Before, it had none.

- 3251c89: New `vitopsEmdash({ editorMode: 'client' })` hides the `className` and `style` fields from every block, the site's own `blocks.extra` included, so a client editing their own site cannot type raw classes or CSS that break the layout or contrast. `theme`, `anchor` and the tone fields stay. Values saved before the switch still render. The default, `'developer'`, changes nothing. Also exported: `DEVELOPER_ONLY_FIELDS`, `forClient()`, type `EditorMode`.
- 963a2a9: Pages in more than one language:

  - `loadEntry()` now asks EmDash for the page's language (`Astro.currentLocale`) explicitly. On a catch-all route, EmDash's request context did not carry it, so every language got the default language's entry.
  - `loadEntry()` returns `fallbackLocale` when the page's language had no published translation and the default language's entry was served instead.
  - New `entrySlug(Astro, slug, defaultLocale)` strips the language prefix from a catch-all route's slug. `/fr` alone reads as that language's home page.
  - New `entryTranslations(collection, id, { defaultLocale })` lists where an entry's published translations live, for a language switcher.
  - A legal document from `resolveLegalDoc()` now carries `translations`: its path in each language the site publishes it in.

  A one-language site is unchanged.

- d1db458: Legal pages in every language the site publishes. On a site whose `site.locales` includes English and French, each enabled document is served in both: the default language at its usual route (`/privacy`), the other prefixed (`/fr/confidentialite`). A French-default site serves French at `/confidentialite` and still answers at `/privacy`. Each language is reviewed on its own in **Legal pages**, which now shows one card per document per language. Existing reviews keep their key and stay valid; a French copy is stored as `privacy:fr`. The legal route's `POST` takes an optional `locale`. `LegalPage` writes its notices in the document's language and marks a document in another language than the page with `lang`. `resolveLegalDoc()` needs no change: it now finds the document and its language from the slug, and the returned document carries `locale` and `key`.
- e3dcd13: **A durable lead log: `site.notifications.persist` keeps each form submission, with its consent evidence, in the site database.** The notification email was the only proof of a submission or a CASL opt-in. An email can be deleted, filtered or bounced, and an access or erasure request (PIPEDA, Quebec Law 25) had nothing to search. The email stays the alert; the record is now a row you can look up by email address.

  **Added**

  - `site.notifications.persist` (`{ retentionDays? }`, default 730). Present means on; an empty object takes the defaults. Off unless set, so existing sites change nothing.
  - `@getvitops/utils/notify`: `planPersist`, `buildLeadRecord`, `deliverToLeadStore`, `describeLeadResult`, `DEFAULT_RETENTION_DAYS`, and the `LeadRecord` / `LeadStore` types. `LeadStore` is one method wide (`put(id, record)`), the same as EmDash's `StorageCollection.put`, so a plugin collection satisfies it directly.
  - `@getvitops/astro/routes`: `createConversionRoute({ leads: { config, store } })`. Written after the CRM, campaign and ad uploads so the record carries what each did, and before the email so the email states the outcome. A failed write never fails the request. Not attempted for `tel:` / `mailto:` beacons, which have no submitter.
  - `@getvitops/emdash/leads`: `createLeadStore()` and the collection constants. The plugin now declares a `leads` storage collection (indexed on `at`, `retainUntil` and `email`). It reuses EmDash's own `_plugin_storage` table, so there is no migration to run.
  - The emdash template's `/api/track` wires it when `site.notifications.persist` is set.

  **What a record holds.** The submitted fields; name, email and phone; the page; IP and user agent; the visitor's `marketing` choice at submission (`granted`, `declined` or `unasked`); for an email-list opt-in, the lists, time, IP and page; UTM fields; and each delivery's outcome. Click ids are kept by **name only** (`gclid` present), never by value: a value identifies a visit to an ad platform and the record has no use for it.

  **Retention.** Every record carries `retainUntil`. Expired records are deleted (up to 50 at a time) after each new submission is saved, **and when the Leads page opens** (up to 1,000), so a site that has stopped receiving submissions is still cleared as long as someone opens the page. A site with no new submissions and an admin nobody opens keeps its last expired rows: there is no scheduler, because whether EmDash's `cron` hook runs for a plugin registered through the Astro integration is unverified.

  **The Leads admin page** (`vitopsEmdash({ leads: true })`, administrators only):

  - Newest first, 25 to a page, each row showing the fields, the visitor's `marketing` choice, the list opt-in evidence, and a **"not delivered to crm"** flag for a lead a CRM never received.
  - **Search by email**, and **download CSV**. Filtered to one address, the CSV is the answer to an access request. Cells that start with `=`, `+`, `-` or `@` are prefixed with a quote so a submitted field cannot run as a spreadsheet formula. An export is capped at 5,000 records and says so when it is.
  - **Delete** one submission, or **erase everything for an address** (an erasure request). Both ask first. The page says what erasure does not reach: the copy in your CRM, an email-list tool, and notification emails already sent.
  - The template turns it on with `leads: Boolean(config.site?.notifications?.persist)`, so a site that keeps no leads has no empty page.

  **Fixed:** `@getvitops/emdash/leads` is built into `dist/` (a second `pack` entry) rather than shipped as source. `files` publishes only `dist`, `src/astro` and `src/admin`, so a source export would have resolved in this repository and been missing from a published install.

  **The privacy policy states the retention period for you.** When `site.notifications.persist` is set, the generated privacy policy (both `ca` and `qc`) adds "Details you send us through a form on this website are kept in our records for 2 years and then deleted", with the period read from `retentionDays` so it cannot drift from what the store enforces. Whole years are written only for an exact multiple of 365; anything else is exact days (180 days reads "180 days", not "6 months"). The sentence is part of the text a reviewer approved, so changing `retentionDays` un-reviews the policy. The default (730) is now owned by `@getvitops/config` (`DEFAULT_LEAD_RETENTION_DAYS` in `./providers`) and read by both the store and the policy.

  - `vitops validate` warns (`leadLogWarnings`) when the lead log is on and `site.legal.privacyPolicy` is not enabled, so nothing tells visitors how long submissions are kept, and when `privacyPolicy.retention` and `persist` both state a period, since the policy publishes both. Warnings never fail the run.
  - No change to a site that does not set `persist`.

  Server route and config only; no CSS, so no format is affected. `@getvitops/core` and `@getvitops/vite`: no consumer-facing change in these packages. The privacy-policy change is `all formats` in effect (generated text, not CSS).

- 2a2cd07: **Legal pages are generated by the platform on EmDash, and each carries a review state an admin can clear.** (No CSS change; all formats unaffected.)

  **`@getvitops/emdash`.** New `vitopsEmdash({ legal: true })` (or `legal: { config }`). It adds a **Legal pages** admin page and a dashboard widget listing every document enabled in `site.legal` with its status: _not reviewed_, _reviewed {date}_ or _changed since review_. **Mark reviewed** (admin only, `plugins:manage`) stores a SHA-256 of the document body, so editing the config so the text differs takes the mark off again, and the server refuses a review of text that changed after the reviewer opened it. New in `@getvitops/emdash/astro`: `resolveLegalDoc(config, slug)`, `<LegalPage document={…}>` and `LEGAL_TAG`. The page shows a warning notice until reviewed, then a quiet "Last reviewed {date}" line, and carries `data-legal-review="pending|changed|reviewed"`. `designSavePurge()` now also purges the `legal` tag when a document is marked reviewed.

  **`@getvitops/generator`.** New Worker-safe subpath `@getvitops/generator/legal` (`renderBody`, `renderBodyNodes`, `enabledDocs`, `LEGAL_PATHS`, the review-notice constants). Consistency fixes that change generated text, in every format that writes legal documents: **the terms and the cookie notice used to print the privacy policy's date**, so a terms page could say it was updated when only the policy had been. Each document now prints its own (`site.legal.termsOfService.lastUpdated`; new `site.legal.cookieConsent.lastUpdated`), a document without one prints none, and all four use one long format (`November 12, 2026`, not `2026-11-12`). Contact emails and provider privacy URLs are now links in all four documents. **Migration:** none required; set `site.legal.cookieConsent.lastUpdated` to date the cookie notice.

  **`@getvitops/utils`.** `@getvitops/utils/content` also exports `nodesToHtml`, so Worker code can render a content tree without the parse5-backed barrel. `vitops audit` reports each page's `data-legal-review` (a warning, never a failure); new `legalReviewFromHtml`.

  **`@getvitops/cli`.** `vitops setup domain --check` fetches the site's enabled legal pages and warns about any that are not reviewed.

  **`@getvitops/create`. Breaking for new scaffolds only.** The emdash template no longer seeds placeholder `/privacy`, `/terms` and `/cookies` pages: `[...slug].astro` renders them from `site.legal` (an EmDash page at the same slug still wins), `vitops.json` enables all four documents with a placeholder contact email and canonical domain, and `footer-legal` gains `/accessibility`. **Migration for an existing site:** none required; to adopt, delete the seeded pages, enable the documents in `site.legal`, pass `legal: true` to `vitopsEmdash()` and add the `resolveLegalDoc` fallback from the template's `[...slug].astro`.

  **`@getvitops/skills`.** The `emdash-content-and-deploys` and `vitops-privacy` skills describe the generated legal pages and the review state instead of the paste step.

  No consumer-facing change in `@getvitops/core`, `@getvitops/vite`, `@getvitops/astro` and `@getvitops/config` beyond the fixed-group version bump.

- 173ce4d: Text an editor wrote now gets body-sized headings and list markers.

  **`@getvitops/core`** (CSS, all formats): new `.longform` pattern for the wrapper of a post body or any Portable Text field.

  - A direct `h2` child takes a section-heading size (`--longform-h2-size`, default `--text-2xl`) instead of the page-title size of the `title` role.
  - A list with no class gets its markers back (`disc`, `decimal`, nested `circle`), which Tailwind's preflight removes in the tailwind format.
  - A block inside the wrapper (cards, steps, a nav) keeps its own type and lists.

  **`@getvitops/emdash`:**

  - `<VitopsContent>` adds `.longform` to each plain run of blocks, so a page body's `h2` is smaller than before. Pass `longform={false}` to keep the old sizes.
  - The generated legal pages carry `.longform` too.

- 94f2457: **Callout and stats sizes are named fields instead of CSS in the `style` box.** `vitops_callout` gains **Text width** (`comfortable`, `narrow`) and **Heading size** (`large`, `medium`); `vitops_stats` gains **Figure size** (`large`, `medium`) and **Widest a single card may grow** (`narrow`, `medium`). Each maps to the custom property the pattern already read (`--callout-text-measure`, `--callout-title-size`, `--stats-figure-size`, `--stats-max-inline-size`), so the rendered CSS is the same as the old recipe. A `style` value still wins over them. The `emdash-building-pages` recipes now point at the fields.

  No pattern CSS changed, so no format is affected.

- 89f9699: A sub-navigation bar.

  **`@getvitops/emdash`:**

  - `vitops_nav` gains the layout "Sub-navigation bar": the block's heading becomes the section name inside a `<nav class="subnav">`, followed by the menu's top-level links in a row.
  - A new "last link at the far end" toggle pushes a call to action to the right.
  - On a bilingual site, `vitops_nav` now reads the page's language copy of its menu, falling back to the default language's.

  **`@getvitops/core`** (CSS, all formats):

  - New `.subnav` and `.subnav--end`.
  - Fix: `.navlist` items no longer take `.rhythm`'s `li + li` top margin. In an inline navlist inside a rhythm flow, every link after the first used to sit a few pixels lower.

- e273a2d: **The palette-colour field is now a select of the site's own hues.** Every block that offered a free-text "Palette colour instead" box (the block tone pair and each repeated item's tone) now offers a select listing each palette hue and its steps (`amber`, `amber 300`, …), read from the design system the plugin is given. A typo can no longer produce a colour that silently renders as nothing.

  - The values are the same strings the renderer always read, so content saved from the old text field keeps rendering unchanged.
  - New plugin route `palette/list`, and a `palette` option on `vitopsEmdash()` for a site that wants to state the list itself. Without either (no `designSystemEditor.config`), the select offers only `None`.

  Admin and plugin only; no CSS, so no format is affected.

- fc2d4cc: A list of recent posts.

  **`@getvitops/astro`:** new `<PostList posts={[{ title, href, excerpt, date, eyebrow, image }]} />` (`@getvitops/astro/components/PostList.astro`). It renders cards on the subgrid card pattern, so titles, excerpts and dates line up across a row. Each title is a heading at `level` (default 3) wrapping the link. A date becomes a `<time datetime>` labelled in the page's language. Pass an `image` component (EmDash's `Image`, `astro:assets`) to render each image through it; otherwise a plain `<img>` is used. `postDate()` and `postRows()` are exported from `@getvitops/astro/components/posts.ts`.

  **`@getvitops/emdash`:** new `vitops_posts` block. It lists the newest published entries of a collection (default `posts`), optionally from one category, in the page's language. It links each card through the collection's URL pattern, and tags the page's cache with the collection, so publishing a post refreshes the pages that list it.

  No CSS change: the cards use the existing `.subgrid-card` pattern.

- c0b7eff: Posts with a page of their own.

  **`@getvitops/emdash`:**

  - `loadPosts(Astro, { collection, category, limit, eyebrow })` is the query behind `vitops_posts`, exported for an archive route. It returns `<PostList>` summaries in the page's language and tags the page's cache.
  - `postDetails(entry.data)` gives a post's dates, credited names and categories, plus the `articleMeta` that `createPublicPageContext()` takes. `<EmDashHead>`'s `BlogPosting` then carries `datePublished`, `dateModified` and `author`.
  - `entryTranslations()` takes `urlPattern` for a collection not served at `/<slug>`.

  **`@getvitops/astro`:** new `posts`, `noPosts`, `byline` and `updated` strings, in English and French.

  **`@getvitops/create`:** the EmDash template has a `posts` collection, a `category` taxonomy and a sample post.

  - A post is served at `/posts/<slug>`, with its category, title, excerpt, bylines, date and featured image.
  - The archive is at `/posts`.
  - On a bilingual site, both are also served at `/fr/posts/…`.
  - `Layout.astro` takes `pageType` and `articleMeta`.

  To add posts to an existing site, copy `src/pages/[...lang]/posts/` and `src/layouts/Layout.astro` from a fresh scaffold. Then create the collection and taxonomy in the admin.

- 6d0d02c: `vitops_section` has a `flat` layout. It renders the band (tone, backdrop, spacing, attach) with no `.centered` column and no `.section__inner`, so a hero or cards in its body are not wrapped twice. The head, if there is one, stays in the reading column, and `width` and `stack` have no effect.

  No CSS change. The EmDash template's seed lists the new option. A site applies the new option list by adding `flat` to the section's Layout field in the admin, or by reseeding its block types.

- f38e60a: A timeline, as a variant of steps.

  **`@getvitops/core`** (CSS, all formats):

  - `.steps--timeline` replaces the numbered disc with a dot (`--steps-dot-size`, default 0.875rem). The dot sits on the date's line, or above it with `.steps--row`.
  - `.steps__date` styles a date at the top of a step's body.
  - Both compose with `--row`, `--cards` and `--animated`.

  **`@getvitops/emdash`:**

  - `vitops_steps` (now labelled "Steps or timeline") gains a Marker select (Numbers or Dots) and an optional Date on each step.
  - A date typed as `2019`, `2024-03` or `2024-03-15` renders as `<time datetime>`. Any other date is shown as written.
  - Existing blocks render as before.

- fa8f355: Questions answered by picking tags.

  **`@getvitops/core`** (CSS, all formats): new `.tag-select` pattern, for a `<fieldset>` of real checkboxes or radios drawn as outlined tags (`.tag-select__options`, `.tag-select__option`).

  - It submits like the group it is and needs no JavaScript.
  - A chosen tag shows a tick as well as a colour, and the tick survives forced colours.
  - In a browser without `:has()`, the native box stays visible beside each label.
  - Custom properties: `--tag-select-gap`, `--tag-select-radius`, `--tag-select-border-color`, `--tag-select-checked-bg`, `--tag-select-checked-color` and `--tag-select-checked-border-color`.

  **`@getvitops/astro`:**

  - New `<TagSelect legend name options multiple selected required help />` (`@getvitops/astro/components/TagSelect.astro`). It uses checkboxes by default; with `multiple={false}` it uses radios.
  - `<ContactForm>` draws a `radio` or `checkboxes` row with `look: 'tags'` as tags.

  **`@getvitops/utils`:** `resolveFields()` keeps a row's `look: 'tags'` for radio and checkboxes groups.

  **`@getvitops/emdash`:** `vitops_form` rows have a "Show choices as" field (Tick boxes or Tags).

- 2a2cd07: **A global `[hidden]` rule, form notices that survive vertical rhythm, card icons, an entry-page helper and a way to say "this lint finding is deliberate".**

  **`@getvitops/core`: `[hidden]` always hides (css/bricks formats only; tailwind already had it from preflight).** `global.css` now carries `[hidden]:where(:not([hidden='until-found'])) { display: none !important }` in `vitops.base`. Important declarations invert layer order, so no component `display` can override it. The per-pattern patches for the same bug are deleted from `consent.css`, `banner.css` and `stepper.css`; `hidden="until-found"` still works. `tree.css` keeps its own rule (it animates block-size). **Migration:** none; delete any `[hidden]{display:none}` you added beside a framework component. New `.card__icon` (`--card-icon-size`, `--card-icon-color`), all formats.

  **`@getvitops/astro`.** `<ContactForm>` renders its `#form-sent` / `#form-error` notices after `</form>`, so `.rhythm` spacing on the form no longer inserts a gap above a hidden notice and the page does not jump when one appears. No change to the ids or the `role` attributes.

  **`@getvitops/emdash`.** `vitops_cards` rows gain an `icon` field (a sprite icon name, picked from the same list as other icon fields) rendered above the eyebrow and title. New `loadEntry(Astro, collection, slug)` and `loadEntryPage(Astro, collection, slug, { notFound })` in `@getvitops/emdash/astro`: query, response tagging and the 404 rewrite in the one order that works (the cache hint is set before a miss, so publishing a missing entry purges its cached 404). The scaffold's routes use them. **Migration:** none; hand-written routes keep working.

  **Forms: a `radio` field kind, and a tone makes a card.** `<ContactForm>` and the `vitops_form` block accept `type: radio` (the editor's "Choose one (buttons)"): a fieldset of radios sharing one name, `required` applied to the group, with a dot indicator (`.custom-check__indicator--dot`, new in `forms.css`, all formats). A radio group with no options degrades to text, like a select. The privacy-policy template (`formTemplateFromBlock`) reports it as a select. `vitops_form` with any `tone` set (including `neutral`) now carries `tone tone--tint`, so it takes the card's padding and edge; before, `neutral` painted nothing and the card look never applied. A form with no tone stays the bare stack. **Migration:** a site that patched padding onto `.form-block.tone` can drop the patch.

  **Robots, deploys and the cutover.** On an EmDash site `vitops()` no longer writes `public/robots.txt` (EmDash serves its own, following each database's `staging` setting) and warns when one exists, because a static file is served before any route and pins one answer into both the production and stage workers. `vitops setup domain --check` now fetches `/robots.txt` and the home page and warns when the config, the file and the robots meta disagree, and lists the zone's `A`/`AAAA`/`CNAME` records at the target hostname with which to delete at cutover and which (`MX`, `TXT`) to keep. It only reads DNS, and says "zone not in this account yet" rather than failing when the zone has not arrived. `site-deploy-emdash.yml` gains a preflight before the migration step: with `EMDASH_TARGET_FINGERPRINT` empty it fails up front with the exact `gh variable set` command and the fingerprint the inspect step found. New in `@getvitops/utils`: `robotsDisagreements`, `listHostRecords`, `planHostConflicts`.

  **`@getvitops/generator` and `@getvitops/cli`: `vitops lint` exemptions.** `vitops-lint-ignore` in any comment (`<!-- -->`, `/* */`, `//`) skips findings on that line and the next; `vitops-lint-ignore-file` skips the file; new optional `site.lint.ignore` (file globs) and `site.lint.allowClasses` (class names the site defines itself) in the config. Until now only a CSS rule could be exempted, so a deliberate exception meant turning the linter off. Exemptions are honoured under `--strict`; whether suggestions fail CI stays a choice the site makes.

  No consumer-facing change in `@getvitops/vite` and `@getvitops/config` beyond the fixed-group version bump.

### Patch Changes

- e697b15: `@getvitops/astro` adds `<Accordion>`, `<Testimonial>` and `<TextBody>`, the markup the `vitops_accordion`, `vitops_testimonial` and rich-body blocks render, so a hand-written Astro page gets the same output. `inline-text.ts` now also exports `bodyBlocks()` and `bodyPlainText()`. No CSS change.

  `@getvitops/emdash`: those blocks are now thin adapters over the new components. The rendered markup is unchanged.

- 648d787: New `<Callout heading level primary={{ label, href }} secondary={{ label, href }} center>Body</Callout>` (`@getvitops/astro/components/Callout.astro`), the `.callout` call-to-action band for any Astro site. Pass colour as tone classes and `--tone-*` properties on `class` and `style`.

  `vitops_callout` now renders through it. Its markup does not change.

- 2e30a04: `@getvitops/astro` adds `<Hero>`, `<Flow>`, `<Embed>` and `<ActionLink>`, the markup the `vitops_hero`, `vitops_flow`, `vitops_embed` and `vitops_actionLink` blocks render, so a hand-written Astro page gets the same output. `<Hero>` takes its image in a `media` slot. `<Embed>` keeps the consent gate: the iframe never gets a live `src`, and `resolveEmbed()` (now exported from `@getvitops/astro/components/embed.ts`) refuses any address outside the provider's own hosts. `inline-text.ts` also exports `accentRuns()`. No CSS change.

  `@getvitops/emdash`: those four blocks are now thin adapters over the new components. The markup is the same apart from the order of classes and inline styles on the root element. `blocks/embed.ts` re-exports `resolveEmbed` from its new home.

- 96384ce: Two more `@getvitops/astro` components that the EmDash blocks already rendered:

  - `<Logos logos={[{ name, image, href, nameDisplay }]} label grayscale height layout rowFrom kicker note link />` (`@getvitops/astro/components/Logos.astro`): a still row of partner marks on `.logos`.
  - `<Banner message tone dismissible />` (`@getvitops/astro/components/Banner.astro`): a `.banner` announcement. When dismissible, it is wrapped in `<wc-dismissable>` with a close button.

  `vitops_logos` and `vitops_banner` now render through them, and their markup does not change.

- 68e6c0d: Two more `@getvitops/astro` components that the EmDash blocks already rendered:

  - `<Pricing plans={[{ name, price, period, yearly, note, features, cta: { label, href }, featured }]} />` (`@getvitops/astro/components/Pricing.astro`): plan cards on the `.pricing-grid` subgrid.
  - `<Badges items={[{ label, icon, href, class, style }]} kind="badge|tag" />` (`@getvitops/astro/components/Badges.astro`): a `.cluster` row of labels, each with its own tone.

  `vitops_pricing` and `vitops_badges` now render through them, and their markup does not change. `<InlineText>` is listed under the `link` pattern in `vitops docs components`.

- 426a34b: Two more `@getvitops/astro` components that the EmDash blocks already rendered:

  - `<Steps steps={[{ title, text, date }]} level layout cards timeline compact animated />` (`@getvitops/astro/components/Steps.astro`): the `.steps` sequence or timeline. Not `<Stepper>`, which is a form shown one step at a time.
  - `<InlineText text="See the [guide](/guide), **today**." />` (`@getvitops/astro/components/InlineText.astro`): inline text with safe links and bold, and no `set:html`. `linkRuns()` comes with it, from `@getvitops/astro/components/inline-text.ts`.

  `vitops_steps` now renders through `<Steps>`, and the block renderers' inline text through `<InlineText>`. The classes on a `vitops_steps` list are the same, but the tone and reveal classes now come after the pattern's modifiers.

- 192f15b: **The design-system editor's git sync no longer targets a `dev` branch a prod-first site doesn't have.** With no `site.deployment.branch`, the sync committed to `dev`, which only exists on the older `dev → main` flow, so every client edit on a prod-first site warned "sync failed". It now commits to `dev` when `site.environments.dev` exists and to `main` otherwise; an explicit `site.deployment.branch` still wins. Only a worker built for `production` commits now: `designSystemEditor` takes a `siteEnv` (the scaffold passes `VITOPS_SITE_ENV`), and a stage worker keeps an edit live there with a warning instead of pushing a rehearsal edit to `main`. A site scaffolded earlier passes no `siteEnv` and behaves as before. (`@getvitops/emdash` and the `site.deployment.branch` description in `@getvitops/config`; no CSS change. No consumer-facing change in core, generator, utils, cli, vite or astro, which are bumped only by the fixed group.)

  **`loadEntry` and `loadEntryPage` now type `entry.data` per collection.** Both resolved the collection to `string`, which made `entry.data` `unknown`, so a scaffolded route reading `page.data.title` failed `astro check`. They are generic over the collection name again, as a direct `getEmDashEntry('pages', …)` call is.

  **`generate()` no longer rewrites an output file whose content is unchanged.** A dev server watches the output directory, and rewriting every legal document on startup fired change events that made Astro's dev server restart mid-startup, which on some runs left `vitops emdash prepare-db` waiting until its timeout. (`@getvitops/generator`; no CSS change.)

- Updated dependencies [e3dcd13]
- Updated dependencies [7def6c9]
- Updated dependencies [f25e0dc]
- Updated dependencies [192f15b]
- Updated dependencies [e571dc9]
- Updated dependencies [e3dcd13]
- Updated dependencies [02c7ff3]
- Updated dependencies [a84f3a3]
- Updated dependencies [2a2cd07]
- Updated dependencies [bcf7698]
- Updated dependencies [2a2cd07]
- Updated dependencies [c72c73e]
- Updated dependencies [e6116e3]
- Updated dependencies [12cadc6]
- Updated dependencies [2eb1466]
- Updated dependencies [2a2cd07]
- Updated dependencies [c626507]
- Updated dependencies [fa8f355]
- Updated dependencies [2a2cd07]
- Updated dependencies [2a2cd07]
- Updated dependencies [eb59ed1]
- Updated dependencies [fe2b2ec]
  - @getvitops/utils@9.0.0-alpha.17
  - @getvitops/generator@9.0.0-alpha.17

## 2.0.0-alpha.17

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

- e34884e: **Added the `.logo` primitive: one brand mark, an image and a name.** Placement-agnostic, so it works in a `.logos` row, a marquee, a banner, a tile or a footer.

  - **CSS (`patterns/logo.css`, all formats):** `.logo` > `.logo__mark` + `.logo__name`. Stacked by default; `.logo--row`, `.logo--overlay` (name z-stacked on the mark), `.logo--name-first` (visual order only, DOM order never changes), `.logo--fill` (a wordmark takes its parent's width) and `.logo--tooltip` (name revealed on hover or focus; Escape dismisses it through `deferred.js`). A responsive row is the existing `sm-`/`md-`/`lg-flex-row` utility, so it follows the nearest container.
  - **`@getvitops/astro`:** `<Logo name image nameDisplay layout rowFrom nameFirst fill height href />`. `name` is always required; `nameDisplay` (`visible` | `hidden` | `tooltip`) decides where the accessible name comes from so it is never read twice (`hidden` is for wordmarks: the alt is the name).
  - **`@getvitops/emdash`:** new `vitops_logo` block. `vitops_logos` now renders each entry through `<Logo>` and gains a per-entry `nameDisplay` (default `hidden`, which is what image entries did before), a block-level name position and a responsive breakpoint.

  **Migration:** none. Existing `vitops_logos` content renders as before; bare `img` and `.logos__name` markup keeps working. The only markup change is that a linked entry's `<a>` now carries `class="logo"`.

  No consumer-facing change in `@getvitops/config`, `@getvitops/utils`, `@getvitops/cli` or `@getvitops/vite`.

### Patch Changes

- Updated dependencies [23f7c67]
- Updated dependencies [c78bcbe]
- Updated dependencies [e34884e]
  - @getvitops/generator@9.0.0-alpha.16
  - @getvitops/utils@9.0.0-alpha.16

## 2.0.0-alpha.16

### Minor Changes

- 7a20d23: Block images now reliably become responsive AVIF, and say so when they cannot.

  - `@getvitops/astro` sets Astro's `site` for builds when the project has none, from `EMDASH_SITE_URL`, then `site.environments.<env>.url`, then `site.domains.canonical` (production only). Placeholder hosts such as `example.com` are skipped. Before this, a prerendered page saw `localhost` as its origin, the image service handed the URL back unchanged, and the hero shipped as the full-size original with no `width` or `height`. It does not touch `emdash({ siteUrl })`, which is also the passkey origin. A project that sets `site` itself is unchanged. Affects all formats.
  - `@getvitops/emdash`: when a block image has a ratio but is not transformed, the build now logs one warning per origin and reason instead of falling back silently.
  - `@getvitops/emdash`: Gallery thumbnails (cropped to the block's `aspect`), Carousel slides (`srcset`, `sizes`, `width`, `height`, cropped to `aspect`) and Section backdrops (16:9) are now transformed. The Gallery dialog image keeps its own shape. Logos and Marquee still render plain `<img>`.

- 365ee24: **Added: an `Entrance` (`reveal`) field on the Cards, Steps and Stats blocks.** `.stagger` on a parent only sets an index on its children; each child still needs an effect and a driver (`fade-in slide-up animate-view`) to animate, and a block's `className` reaches only its root, so an editor could not stagger a card set without a site-local CSS shim. The new select (none / fade / slide / fade and slide) makes the block add `stagger` to its list and the effect plus `animate-view` to every item. Unset (the default) renders exactly as before.

  The classes are literal in the block source, so they reach a Tailwind build that scans `@getvitops/emdash`. They use the `fade-in` and `slide-up` effects the default design system ships: a site that renamed or removed them gets no animation (`vitops lint` flags unknown framework classes). **All formats**; no CSS change in `@getvitops/core`. No migration.

- 799c145: Web components now load on demand: a page downloads only the `<wc-*>` elements it uses.

  `elements.js` was one 95KB bundle that registered every element, so a page with a single `<wc-copy>` still downloaded the carousel, the tree and the combobox (Lighthouse: 70KB, 75%, unused on a typical home page). Each element is now its own module under `elements/<tag>.js`, and a new `loader.js` scans the page for undefined `wc-*` tags, imports those (plus each class's `static dependencies`, for example `wc-gallery` needs `wc-carousel`), and keeps watching for tags added later. Late upgrade is safe because the pre-upgrade state is the tier-2 no-JS fallback. A page with one Lit element downloads about 11KB gzipped instead of about 38KB. Prerendered pages also get `modulepreload` hints for the elements they use, so the loader, the element and Lit load in parallel.

  - **`@getvitops/astro`:** `<Head />` loads `loader.js` by default. `vitops({ componentLoading: 'eager' })` keeps the single `elements.js` (which now loads every element at once, with no observer). All formats.
  - **`@getvitops/emdash`:** `fragments` mode follows the same default; `vitops_emdash({ elements: 'eager' })` opts out.
  - **`@getvitops/generator` (Bricks):** unchanged behaviour. The theme still enqueues `elements.js`, a builder re-renders markup constantly, which is the hardest case for an observer. The generated `dist/` now carries `elements/` and `chunks/` beside it.
  - **`@getvitops/core`:** the shared-chunk folder `polyfills/` is renamed `chunks/` (it holds Lit and shared helpers, not polyfills). **Breaking only if you import `polyfills/*` directly**; nothing documented does. `@getvitops/core/elements` still resolves to the eager entry. `wc-consent`, `wc-stepper`, `wc-config-form`, `wc-color-field` and `wc-config-preview` keep their own entries and are not touched by the loader.
  - **Custom elements added by a site** (their own `wc-*` tags) are ignored by the loader, so they never 404; load them yourself.

- f7ea3eb: **Fixed: the EmDash starter's sitemap listed the homepage as `/home` and never `/`.** EmDash builds `/sitemap-pages.xml` from the collection's `urlPattern` (`/{slug}`) and has no home-entry concept, so a site that serves its `home` entry at `/` advertised a redirect and omitted the real URL.

  `@getvitops/emdash` adds a `./sitemap` export, `homeAwareSitemap({ collection, homeSlug })`, a route handler that runs EmDash's own per-collection sitemap and rewrites only the home entry's `<loc>` (and its `hreflang` alternates, with or without a locale prefix) to the site root. The `emdash` template ships it as `src/pages/sitemap-[collection].xml.ts`, which EmDash prefers over its built-in route; the `/home` → `/` redirect stays for old links. **Migration for existing sites:** add that one file (`export const GET = homeAwareSitemap();`, `prerender = false`). It wraps an `internal/` export of EmDash (a static import, so a Worker bundle includes it), pinned by a test; EmDash has no per-entry URL override upstream yet.

  `@getvitops/generator`, `@getvitops/astro` and the rest of the toolchain: no consumer-facing change.

### Patch Changes

- Updated dependencies [0e2f557]
- Updated dependencies [73a332c]
- Updated dependencies [799c145]
- Updated dependencies [658840d]
- Updated dependencies [4db2855]
- Updated dependencies [aa33777]
- Updated dependencies [3772d96]
- Updated dependencies [8d379d2]
  - @getvitops/generator@9.0.0-alpha.15
  - @getvitops/utils@9.0.0-alpha.15

## 2.0.0-alpha.15

### Patch Changes

- Updated dependencies [41792ee]
- Updated dependencies [be2cf77]
- Updated dependencies [be2cf77]
  - @getvitops/generator@9.0.0-alpha.14
  - @getvitops/utils@9.0.0-alpha.14

## 2.0.0-alpha.14

### Minor Changes

- 9b6f819: `vitops_cards` panels gain a **Tags** field (one per line, rendered as `.tag` badges) and render the checklist as a ticked `list list--divided list--check`. Cards and hero option cards now emit `subgrid-responsive`, so rows collapse to two then one column on narrow screens. Existing content is unchanged apart from the checklist markup (`<li>` becomes `<li class="list__item">`) and the responsive collapse. Needs `@getvitops/core` with `.list--check`. Cards also size their row tracks to their busiest card (`--subgrid-card-rows`), so an image, tags and a checklist no longer overflow into the button row.
- 95367bf: Added: `site.campaigns`, email-list signups (waitlist, blog updates, reports) subscribed through **Zoho Campaigns** or **SendFox**. It sits beside `site.crm` rather than inside it: an enquiry wants a reply, a signup wants a stream of messages, and the two carry different consent.

  - `site.campaigns` takes a `provider`, named `lists` (`{ label, zohoCampaigns: { listKey } | sendfox: { listId } }`), and optional `consentField` (default `subscribe`), `listField` (default `list`) and `mirrorToCrm` (default `true`). `validateConfig` requires the provider's block and per-list id. Zoho Campaigns accepts `com`, `eu`, `in`, `com.au` and `jp` data centres; there is no Canadian one because Zoho documents no Canadian Campaigns host.
  - `createConversionRoute()` takes a `campaigns: { config, credentials }` option (`toCampaignsConfig(config)` adapts it). A visitor is subscribed only when the opt-in field is ticked; the `marketing` cookie category is not the gate. Credentials come from `locals`: `VITOPS_ZOHO_CAMPAIGNS_CLIENT_ID` / `_CLIENT_SECRET` / `_REFRESH_TOKEN`, or `VITOPS_SENDFOX_TOKEN`. A failed subscribe never fails the request, and the opt-in time, page and IP go into the notification email's Delivery section as the consent record.
  - When `site.crm` is also configured, the CRM contact records the opt-in as a fact ("Opted in to: Waitlist (2026-11-26)") in Bigin's Description or Jobber's note, never as subscription state. Set `mirrorToCrm: false` for clients who already sync their CRM to the campaign tool; a signup-only form then skips the CRM write. The fact is not rendered for a HubSpot CRM yet.
  - New Worker-safe subpath `@getvitops/utils/campaigns` (`planCampaigns`, `deliverToCampaigns`, `describeCampaignsResult`).
  - Legal documents: a configured, enabled `site.campaigns` raises the CASL paragraph without needing a newsletter-named form field, and names Zoho Campaigns or SendFox as a processor. Their operator and storage jurisdiction are left unset pending verification.

  - Forms: `<ContactForm>` and the EmDash `vitops_form` block take an optional email-list opt-in (`subscribeList`, `subscribeLabel`, `subscribeOnly`). By default it is an unticked "Email me updates" checkbox plus a hidden list key; `subscribeOnly` makes a dedicated signup whose button is the opt-in, with a visible consent statement. An author's own field named `subscribe` or `list` is renamed (`subscribe_2`) rather than shadowed. `formTemplateFromBlock` adds the checkbox to the generated `site.templates` entry so the privacy policy describes it. The sample form now uses it instead of a bare `newsletter` checkbox, which was never wired to anything.
  - CLI: `vitops campaigns check` fetches the account's live lists and exits non-zero when a configured `listKey`/`listId` does not exist. It needs `VITOPS_ZOHO_CAMPAIGNS_CLIENT_ID` / `_CLIENT_SECRET` / `_REFRESH_TOKEN` (a token with `ZohoCampaigns.contact.READ`) or `VITOPS_SENDFOX_TOKEN`. SendFox's API needs a paid plan and answers 402 on the Free plan.

  Formats: `@getvitops/astro` (route, `<ContactForm>`), `@getvitops/emdash` (block), `@getvitops/generator` (config, legal), `@getvitops/config` (schema) and `@getvitops/cli` only; no CSS changed, so no format output differs. Not yet shipped: HubSpot and Jobber providers. No existing config or saved form needs migration.

  No consumer-facing change in `@getvitops/core` or `@getvitops/vite`.

- b8535eb: `vitops_gallery` gains a **Thumbnail size** field (small, medium, large), and a gallery with a single image fills its column instead of showing one 150px thumbnail (`.gallery:has(> li:only-child)`). The block's `style` field still wins. CSS: **all formats**.
- b8535eb: `vitops_hero` (split layout) gains **Text alignment** (centered or left), **Width** (edge to edge, or page width with a rounded image) and **Second button style** (text link or outlined button). Defaults reproduce the previous look. The text column and image no longer carry inline styles: `.hero__text` and `.hero__media` (with `--hero-justify`, `--hero-text-align`, `--hero-media-h`, `--hero-media-radius`) in `section.css`, so a site can restyle them without `!important`. CSS: **all formats**.
- b8535eb: `themeAttrs(theme, className?)` takes the element's own classes as a second argument and returns one merged `class`. Spreading it next to a literal `class` emits two `class` attributes, and the browser keeps only the first, so the backdrop silently disappeared. The building-pages skill and the docblock show the merged form. Existing one-argument calls are unchanged.
- b8535eb: `<VitopsContent components={…}>` takes `<PortableText>`'s `components` prop and forwards it to the text runs and to the blocks inside every band, so a site can override a block (`{ type: { vitops_hero: MyHero } }`) without losing the band support.

### Patch Changes

- 20662f7: **Breaking: the default config file is now `vitops.json`, not `site.json`** (`@getvitops/generator`, `@getvitops/cli`, `@getvitops/emdash`, `@getvitops/create`, `@getvitops/skills`). The file holds the design system and the organization as well as the site, and the first two serve more than websites, so it is named for the toolchain. Nothing about its shape changed, and it is still recognised by shape (a top-level `designSystem` key), so a file you named something else keeps working. There is no fallback to the old name.

  Migration: `git mv site.json vitops.json`, then update every import or `input` that names `./site.json` (`astro.config.mjs`, `vite.config.ts`, `package.json` scripts, `wrangler.jsonc` comments). A command that cannot find the config now says this when it sees a `site.json` that is a config and no `vitops.json`: the CLI commands, `vitops emdash` and the site deploy workflow all print the `git mv` line. `vitops lint --fix` does not rename files, so that message is the migration path. A client repo on the reusable `site-deploy-emdash.yml` should rename the file in the same commit that picks up this release.

  - `@getvitops/generator`: exports `CONFIG_FILENAME` (`'vitops.json'`, Worker-safe, from `@getvitops/generator/config`) and `legacyConfigHint()` (Node-only). `vitops docs` and the generated reference name `vitops.json`.
  - `@getvitops/cli`: `-i/--input` defaults, `init --site`, the `--site` flag of `emdash form-template`/`check-prerender`, `report`, `audit` and `setup` all use `vitops.json`; config discovery no longer lists `site.json`; help text updated.
  - `@getvitops/emdash`: the design-system editor's git sync commits to `vitops.json`.
  - `@getvitops/create`: both templates ship `vitops.json` and import it by that name. Existing sites are unchanged until they rename.
  - `@getvitops/skills`: the agent skills name `vitops.json` and say older sites used `site.json`.
  - No consumer-facing change in `@getvitops/core`, `@getvitops/utils`, `@getvitops/vite` or `@getvitops/astro` beyond comments and the `fixed` bump. No CSS change in any format.

- b8535eb: `vitops_entries` values that are exactly `[label](url)` render as links (`tel:`, `mailto:`, pages) instead of raw Markdown, and other values show their text with the markup flattened. `<Entries>` pairs take an optional `href`.
- b8535eb: `.split-responsive` stacks a `.split` below `md` (48rem of the nearest container) with no utility class, so a block or any markup can ask for it in every format. A block cannot emit `md-split-1-2` (css/bricks only) or `@md:split-1-2` (Tailwind scans source, and a block's output is not source). `split-1-1` now exists as a ratio, with its breakpoint forms, and `vitops lint` flags a `split-<a>-<b>` class the framework does not define (`@md:split-1-1` used to lint clean and do nothing). The hero's split layout emits `split split-responsive`, so it no longer squeezes into a narrow column on a phone. CSS: **all formats**.
- Updated dependencies [20662f7]
- Updated dependencies [95367bf]
- Updated dependencies [b8535eb]
- Updated dependencies [9b6f819]
  - @getvitops/generator@9.0.0-alpha.13
  - @getvitops/utils@9.0.0-alpha.13

## 2.0.0-alpha.13

### Patch Changes

- @getvitops/generator@9.0.0-alpha.12
- @getvitops/utils@9.0.0-alpha.12

## 2.0.0-alpha.12

### Minor Changes

- fcc4a30: **`<main>` is a landmark, not a layout: remove `centered` from it.** With `<main class="centered">` every section, band and hero inside is a grid item in the reading-width track, so a tone or backdrop stops at the text column and each block had to opt out. Bands now own their width.

  **Breaking, with a migration (`@getvitops/cli`).** `vitops lint` reports `<main class="centered …">` as an error in any `.astro`/`.html`/`.tsx`/`.vue`/`.svelte` file, and `vitops lint --fix` removes the `centered` token (other classes stay). Then wrap hand-written page content in `<div class="centered">`; the fix cannot do that for you, because it is a per-page decision. Content rendered through `<VitopsContent>` needs nothing.

  - `@getvitops/emdash`: `<VitopsContent>` wraps each run of plain blocks (before, between or after bands) in `<div class="centered rhythm">`. A split hero in such a run still goes edge to edge.
  - `@getvitops/create`: both templates' layouts render `<main id="main">`; their pages put `centered` on the page content instead. Existing sites keep their layout until `vitops lint --fix` is run.
  - `@getvitops/core` (all formats): the `.centered > .section { grid-column: fullbleed }` rule added in alpha.10 is removed. It only compensated for a `.centered` `<main>`, which is now the thing `vitops lint --fix` removes. A layout that still has `<main class="centered">` holds its sections to the reading width again until migrated.
  - `@getvitops/skills`: `emdash-building-pages` explains the rule.

### Patch Changes

- @getvitops/generator@9.0.0-alpha.11
- @getvitops/utils@9.0.0-alpha.11

## 2.0.0-alpha.11

### Patch Changes

- 6d497c0: A split `vitops_hero` is now an equal two-column split with the image capped in height (`clamp(22rem, 60vh, 38rem)`, cropped to fill), instead of a 1:2 split whose tall image dominated the page.

## 2.0.0-alpha.10

### Patch Changes

- cd9e1b4: `vitops_hero` with the `split` layout and an image now spans the viewport edge to edge (`fullbleed`), with the text column centered and padded and the image filling its half, instead of sitting inside the reading column. A hero without an image, or in the single-column layout, is unchanged.
- 03ba4a1: `vitops_tabs` panel text now takes everything an accordion body does: paragraphs separated by a blank line, `- ` lists, `[text](url)` links and `**bold**`. Plain-text panels render as before.
- Updated dependencies [3b78c4f]
  - @getvitops/generator@9.0.0-alpha.10
  - @getvitops/utils@9.0.0-alpha.10

## 2.0.0-alpha.9

### Minor Changes

- 029546a: `vitops_accordion` can emit `FAQPage` JSON-LD from its items, and its bodies render `[text](url)` links.

  The new "Mark up as FAQ" toggle is off by default: Google shows FAQ rich results only for government and health sites, so marking up every accordion would claim something most sites cannot use. When on, each summary becomes a `Question` and the body (links flattened to text) its `Answer`. Bodies previously rendered links as literal text. Reaches the EmDash block renderer only; no CSS change.

- 0da5f42: **Breaking: the `astro` peer floor is now `>=7.4` (was `>=7`).** The templates, this repo's catalog and every site onboarded so far already run Astro 7.4 or later, and the integration is built and tested only against it; the old range promised support for 7.0 through 7.3 that nothing exercised. **Migration:** a site pinned below 7.4 (`astro: ~7.1`, or a lockfile holding 7.1 to 7.3 under an exact range) raises `astro` to `^7.4.13`; a site on a caret range already resolves to 7.4 or later and changes nothing. The Astro 5 and 6 shims are already gone, so there is no code to remove. Other fixed-group packages: no consumer-facing change.
- 1e2c49f: Add the `vitops_band` block and `<VitopsContent>`, so a Portable Text page can have full-width tinted sections.

  `vitops_section` only works in a `blocks` field, because a Portable Text block cannot hold other blocks. `vitops_band` is a marker instead: it opens a section (kicker, heading, lead-in, buttons, layout, width, tone or theme) and every block after it, up to the next band, goes inside. Render the field with `<VitopsContent value={content} />` from `@getvitops/emdash/astro` where you used `<PortableText>`; content with no band renders exactly as before, and without `<VitopsContent>` a marker renders only its own heading. Both scaffolded pages now use it. The generator's `section` pattern lists the new block. Reaches the EmDash renderer only; no CSS change.

- 6a63172: Add `vitops emdash check-seed [seed.json]`, which checks the `vitops_*` blocks inside a seed.

  EmDash's `validateSeed` knows the collections but not this plugin's blocks, so a misspelled field (`primaryLabl`) or an unknown block type passed it and then rendered nothing. The command walks every content entry, including section bodies, and reports unknown block types, unknown or misspelled fields (with a suggestion), select values outside their options and rows with no content. Unknown types and fields are errors and exit 1; a select value or a gallery image with an empty `src` is a warning, because a seed written before the photos exist leaves those empty on purpose. The checker is `checkSeedBlocks()` from `@getvitops/emdash`, built from the same block definitions the renderers use. No CSS change.

- 8329394: Add the `vitops_location` block: one of the site's `organization.locations` (address, phone, email, hours, photos) with its `LocalBusiness` JSON-LD.

  It is a thin adapter over `<LocationPage>`, so a hand-built location page and the block cannot differ, and a blank key renders the first location. The data comes from a new `virtual:getvitops/organization` module that the `vitops()` integration serves from `site.json` (only `organization.locations` and the default locale; empty when there is no config). `<LocationPage>` now passes extra HTML attributes and `class` through to its `<article>`, which is how the block applies its anchor, class and style. The `location-pages` entry in the tier manifest lists the block. Reaches the EmDash renderer and Astro integration only; no CSS change.

- 7ef719e: `vitops_accordion` and `vitops_details` bodies take lists and bold, not just paragraphs and links.

  In the body field, a blank line starts a paragraph, lines starting `- ` make a bullet list, lines starting `1.` make a numbered list, and `**bold**` and `[text](url)` work inside any of them. Everything is rendered as elements, never as HTML, so editor text cannot inject markup. `**bold**` now also works anywhere a block already read `[text](url)` links (cards, hero cards, callouts). A body that contained literal `**` text will now show it as bold; unbalanced stars stay literal. When an accordion's FAQ markup is on, a list answer is flattened into the `Answer` text. Reaches the EmDash renderer only; no CSS change.

- 4c149cf: `vitops_section` and `vitops_band` take a backdrop image: a decorative photo behind the whole band.

  The image sits behind the heading and content (`.section--backdrop` with a `.section__backdrop` image) and is darkened by the tone's solid colour at `--section-scrim-strength` (default 60%; black with no tone). The text uses that solid's computed foreground (white with no tone), so readable contrast comes from the tone and not from the photo. The image is always decorative (empty `alt`); an image that carries meaning belongs in the band's body. CSS: all formats (css, bricks and tailwind). The section block type moves to version 2 to add the field; version 1 is kept as shipped, so existing databases stay valid, and the scaffolded seed carries both versions.

- d2c8dff: Add the `vitops_testimonial` block: a customer quote with attribution and optional stars, on the `.pull-quote` pattern.

  Its `Review` JSON-LD is opt-in (a toggle, off by default) and needs the stars and the name of the business reviewed, because Google ignores reviews a business writes about itself and the markup must match what the page shows. The `pull-quote` entry in the generator's tier manifest lists the new block. Reaches the EmDash renderer only; no CSS change.

### Patch Changes

- 200a4a7: **New: `@getvitops/utils/contact-form`**, the pure decisions behind a form that posts to `createConversionRoute()` (which fields become controls, and under what submitted names: a field labelled "Phone" submits as `tel`, because the route drops a field named `phone`, its tel-click payload, and a filled `website`/`honeypot`/`_honeypot` makes it answer success and deliver nothing). Worker-safe, and it exports `DEFAULT_CONTACT_ROWS` (name, email, phone, message). It moved out of `@getvitops/emdash`'s `vitops_form` block so `<ContactForm>` and the block share one implementation. **`@getvitops/emdash`:** no behaviour change; the block and `formTemplateFromBlock` now import it from utils (a hard dependency already). Other fixed-group packages: no consumer-facing change.
- 7b463e5: **Four small fixes from the first migration of an existing site (wilsonlandscaping.ca).**

  - **`@getvitops/create` (emdash template):** `_gitignore` now ignores `src/styles/design-manifest.json`. The tailwind format has emitted it beside `tailwind.css` since the editor manifest change, and it showed up as untracked in every new site. The static template already ignores all of `src/styles/`.
  - **`@getvitops/astro`:** the "emdash() is registered, and its `<EmDashHead>` emits the same tags" warning fires only when `vitops({ seo })` is passed explicitly. It used to fire on config-derived defaults too, but `site.seo` also feeds indexing and robots, so any site with a configured environment `robots` or a `site.seo` block was warned about a `<Seo />` it never rendered. The message now says how to silence it (drop the `seo` option).
  - **`@getvitops/emdash`:** `vitops_embed`'s map provider accepts the classic `https://maps.google.com/maps?q=…&output=embed` address, the form Google's own embed snippet produced for years, so a migrated page's iframe URL is no longer rejected silently. It is accepted on an explicit `output=embed` and a google.com host only; the same URL without it, and any other host, are still refused. The README's tested-against note moves to `emdash@1.5.x`.
  - **`@getvitops/core`:** a comment on the carousel's `::column` rules records why lightningcss warns about them on every build (it does not know the pseudo-element, through 1.33) and that the warning is harmless; `@supports selector(::column)` does not silence it. No CSS change in any format.

  **Migration:** none. Other fixed-group packages: no consumer-facing change.

- Updated dependencies [1e2c49f]
- Updated dependencies [65c30b1]
- Updated dependencies [e4262a8]
- Updated dependencies [29f5aca]
- Updated dependencies [200a4a7]
- Updated dependencies [2406333]
- Updated dependencies [8329394]
- Updated dependencies [4c149cf]
- Updated dependencies [d2c8dff]
  - @getvitops/generator@9.0.0-alpha.9
  - @getvitops/utils@9.0.0-alpha.9

## 2.0.0-alpha.8

### Minor Changes

- d09d9b5: **Image blocks can serve a responsive AVIF `srcset`, and their image fields are now media pickers.** `vitops_hero` (split layout) and `vitops_imageCompare` pick their image from the media library instead of asking for a URL, and those two plus `vitops_cards` gain an optional **image shape** field (`16:9`, `1200x800`, `1.5`). With a shape stated, the block renders `srcset`/`sizes`/`width`/`height` in AVIF (eight widths, 640–1920) through Astro's image endpoint, which EmDash wraps so the resize happens at request time through the Cloudflare `IMAGES` binding. No build re-encodes the images, so CI has nothing to cache for CMS media. With no shape stated the block renders the same plain `<img>` as before: **existing content is unchanged and nothing needs migrating.**

  - **Needs the site's URL when `astro build` runs.** EmDash only authorizes the site origin for image transforms when it knows it at build time; without it the block falls back to the plain `<img>` (nothing breaks, nothing is optimized). `site-deploy-emdash.yml` now reads it from `site.json` (`site.environments.dev.url` for the dev deploy, `site.environments.production.url` for prod) and sets `EMDASH_SITE_URL` for the build. A build outside that workflow sets `EMDASH_SITE_URL` itself.
  - **Cost:** Cloudflare bills each unique source image × width once per month (5,000 free). AVIF only, so one format per width; up to eight widths per image.
  - **AVIF only is deliberate:** a browser without AVIF (~3%) shows a broken image rather than a degraded one. See `TODO(support)` in `BlockImage.astro`.
  - `vitops_cards` keeps a URL field for its image: the `@emdash-cms/blocks` types in EmDash 1.4.0 allow only text, number, select and toggle sub-fields in a repeater, so a media picker there waits for a newer EmDash (its docs describe one). The shape field works with a pasted URL.
  - Not changed: `vitops_logos`, `vitops_marquee`, `vitops_gallery` and `vitops_carousel` still take URLs and render plain `<img>`.
  - `@getvitops/create`: the emdash template declares the `IMAGES` binding explicitly in `wrangler.jsonc` (a missing binding silently serves full-size originals), and `@getvitops/emdash`'s `vitopsHosting()` states `imageService: 'cloudflare-binding'` instead of inheriting the adapter default. Formats reached: n/a (no pattern CSS).

- c38ce48: Scroll-aware chrome (new CSS: all formats).

  - **Scroll states (BREAKING for `site.chrome.masthead`).** `masthead.states` describes the bar as a partial look per scroll state — `atStart`, `atEnd`, `scrollingToEnd`, `scrollingToStart`, later wins — with `layout`, `height`, `inset`, `surface`, `elevation` (or `false`) and `hidden`, and every change animates. That makes a full-width banner at the top that floats once scrolled, a bar hidden until first scroll (a hero fills the viewport), and hide-on-scroll all the same feature. A state that hides the bar at the start, or changes size or layout, implies `position: fixed`; the bar never hides while focused or a menu is open; Firefox (no `scroll-state()`) keeps the settled look. The vocabulary is shared (`SCROLL_STATES` / `scrollStateQuery()` from `@getvitops/config`; the custom-property hooks are `--<pattern>-<state>-<prop>`), and the page container is now named `page`.
    - **Migration** (`resolveMasthead` throws naming each): `behavior: "reveal-on-scroll"` → `states.atStart.hidden: true`; `behavior: "hide-on-scroll"` → `states.scrollingToEnd.hidden: true`; `surface: "transparent-until-scrolled"` → the settled `surface` plus `states.atStart.surface: "transparent"`; `elevation.onScroll` → `states.atStart.elevation: false`. The old `.masthead--hide-on-scroll` / `--transparent-until-scrolled` / `--shadow-on-scroll` / `--border-on-scroll` classes remain in the CSS as aliases for hand-written markup; `<Masthead>` no longer emits them.
  - **`.scroll-edges`, `<ScrollEdges>`** (new `scroll-edges.css`): a horizontal strip that fades at an edge while there is more to scroll that way, using the same `at-start` / `at-end` states on the inline axis. Both fades show where `scroll-state()` is unsupported.
  - **`<BackToTop>`, `site.chrome.backToTop`** (rendered by `<SiteFooter config={site}>`) and **`<ScrollCue>`** (`.back-to-top`, `.scroll-cue`, new `scroll-button.css`). Plain `#anchor` links; hidden by `scroll-state()` queries, always shown where unsupported.
  - **`<Toc headings>`** and a scrollspy fallback: `polyfills.js` now loads a small IntersectionObserver (`scroll-target-group` polyfill) that sets `.is-current` and `aria-current="location"` where `:target-current` is missing. New polyfill name `scroll-target-group` is valid in `vitops({ polyfills: { disable } })`.
  - **`vitops_hero`** gains `scrollCue` and `scrollCueLabel` fields.

### Patch Changes

- Updated dependencies [c66bda9]
- Updated dependencies [0414685]
- Updated dependencies [c38ce48]
  - @getvitops/utils@9.0.0-alpha.8
  - @getvitops/generator@9.0.0-alpha.8

## 2.0.0-alpha.7

### Patch Changes

- caf4f5f: **Performance and security-header fixes from a web-standards audit, batch D.** Checked in a real browser against a deliberately held-open `load` event.

  **Breaking**

  - **`<Carousel>` and `<Gallery>` no longer boost their first image by default.** Both set `loading="eager"` and `fetchpriority="high"` on the first image, and `fetchpriority="low"` on the rest, unconditionally. Priority is zero-sum, so a gallery near the foot of a page competed with the real Largest Contentful Paint image for nothing. New `priority` prop, default `false`: with it off every image is `loading="lazy"` with no priority hint (a horizontal scroll container honours `lazy` with no JavaScript); with it on, the first image is eager and high priority. **Migration:** a hero carousel or gallery that is the page's LCP element passes `priority`. Every other use needs no change and gets faster.

  **Fixed**

  - **`.animate-trigger` no longer waits for `window.load`.** It is `opacity: 0` and paused until `deferred.js` adds `.is-active`, and that happened only after every image and font on the page had loaded, so an above-the-fold trigger stayed invisible that whole time and delayed LCP. The observer now starts when the script runs; an `IntersectionObserver` is asynchronous and forces no layout, so the reflow reason for waiting did not apply. The row-stagger and track-width work, which does read layout, stays on `load`. All formats.
  - **The EmDash `vitops_hero` image** (eager, and the likely LCP element) now carries `fetchpriority="high"`.
  - **Scaffolded `public/_headers`** (both templates) gains `Strict-Transport-Security: max-age=31536000` and `Cross-Origin-Opener-Policy: same-origin-allow-popups`. HSTS deliberately omits `includeSubDomains` and `preload`: those commit every subdomain to HTTPS and are hard to take back, so that is the site owner's decision. The comment that said allowing a third-party tag's origin was enough to enforce the CSP was wrong for inline tag bodies (gtag's config, Matomo's `_paq`, Clarity's loader): the consent gate re-creates those as new scripts and each needs its own `'sha256-…'`. It now says so.

  **Not changed, and why:** `<Head />` still preloads `polyfills.js` rather than `elements.js` and its chunks. Preloading the chunks would couple `<Head />` to the bundle's internal chunk names, and nothing here measured a gain. Hashing the gate's inline tag bodies automatically would need the integration to hand the policy the resolved tags, which is a design of its own; the scaffolds stay Report-Only, which is what shows the values to add.

  Affects the browser bundle and components in all formats; no CSS change. Other fixed-group packages: no consumer-facing change.

- 16a63d0: **Right-to-left, dark-mode, tooltip and form fixes from a web-standards audit, batch E.** Checked in a real browser where the behaviour is visible (RTL slide direction, tooltip hover, focus and Escape).

  **Breaking**

  - **`<wc-copy>` fires `copy-success`, not `copy`.** A bubbling `CustomEvent` named `copy` ran every page-level clipboard listener with an event that has no `clipboardData`. The detail is now `{ value }` and carries the copied text even when it came from the slot rather than a `value` attribute. **Migration:** rename `addEventListener('copy', …)` on a `<wc-copy>` to `'copy-success'`. There is no `vitops lint --fix` rule, because the event name lives in consumer JavaScript, not in a class or token.
  - **`<wc-combobox>` keeps an author's `autocomplete`.** It used to overwrite it with `off`. It now sets `off` only when the attribute is absent. **Migration:** none for a combobox that never set one; one that did gets what it asked for.
  - **`aria-orientation` on `<wc-image-compare>` and `<wc-split-panel>` is the orientation of the separator line, not the direction it slides.** A handle that slides left and right is a vertical separator, so the default now says `vertical` (it said `horizontal`). Anything keyed on the old value, such as an e2e selector, needs the flip.
  - **`@getvitops/astro`'s `<Head />` loads `deferred.js` as `type="module"`** instead of a classic `defer` script, so its top-level declarations no longer share a global scope with other scripts on the page. **Migration:** none for `<Head />` users. A hand-written `<script defer src=".../deferred.js">` should become `<script type="module" …>`.

  **Added**

  - **Tooltips respond to hover and keyboard focus, and Escape closes them** (WCAG 1.4.13). The comment above the pattern said `deferred.ts` did this; that code was gone, so a tooltip opened only on click. `js/tooltip.ts` (in `deferred.js`) now opens a `popover="manual"` `.tooltip` on hover and on `:focus-visible`, keeps it open while the pointer is on the tooltip itself (it no longer sets `pointer-events: none`), and gives each trigger its own anchor name plus `role="tooltip"` and `aria-describedby`. The `popovertarget` click toggle remains the no-JS fallback. `TODO(support)`: move to `interestfor` and `popover="hint"` once `interestfor` meets the support threshold in AGENTS.md (Chromium-only today). Marking the tooltip `popover="manual"` rather than a bare `popover` is the one markup change. Browser bundle, all formats; the CSS change is all formats.
  - **`<wc-color-scheme-toggle>` labels are overridable** with `group-label`, `system-label`, `light-label` and `dark-label` (English defaults), for a non-English page.
  - **`<Field group>`** renders a `<fieldset>` with the label as its `<legend>` for a radio or checkbox group, linked by `aria-describedby` to its help text and a server-rendered error when the field has an `id`.
  - **Scaffolded layouts** (both templates) gain a skip link and an `id` on `<main>`, and take `<html lang>` from the first locale in `site.json` instead of a hard-coded `en`.
  - **`<Details>`** now renders its `items` as a link list when the `content` slot is empty. It declared a required `items` prop and never used it; the prop is optional now.

  **Fixed**

  - **RTL slide direction.** Panels pinned to the inline end slid in from the physical right in an RTL page, because a `translate` does not flip with logical insets. `animation.css` defines `--dir-sign` (`1` or `-1`, following `dir` on any element, so a nested `dir="ltr"` island is handled) and the site nav, nav, drawer, tag and notification translates multiply by it. Progress-bar `transform-origin` is logical. css/bricks and tailwind (patterns are inlined in all formats).
  - **Dialogs:** `dvh` instead of `vh` so a tall dialog is not hidden behind a phone's address bar, `overscroll-behavior: contain`, and the page behind a modal no longer scrolls. `.sticky` sidebars use `dvh` too. All formats.
  - **Dark mode:** the badge indicator used the danger text colour (pale in dark mode) behind white text; it now uses the solid and its computed foreground, which the build contrast-checks in both appearances. Table stripes and hover tint the text colour instead of black, and a sticky header has an opaque background. All formats.
  - **Motion:** `.status-dot--pulse` only animates under `prefers-reduced-motion: no-preference`, and so does the cross-document `@view-transition`. The `::view-transition-children(*)` rule that followed it was not a real pseudo-element and set nothing; it is removed. The scroll progress bar is hidden where `animation-timeline` is unsupported rather than stuck at zero.
  - **`<wc-dismissable>`'s countdown pauses** while the pointer is over it or keyboard focus is inside, and resumes with the time that was left (WCAG 2.2.1).
  - **`<wc-combobox>`'s active option** has an outline as well as a background, so it is visible in forced colors.
  - **`.table--bordered` has a rounded frame and draws each seam once.** `border-radius` did nothing under `border-collapse: collapse`. The table is now `separate`, draws the outer frame itself, and each cell draws only the lines between cells, with `overflow: clip` rounding the corners without breaking `.table--sticky-header`. Checked for `colspan`, `rowspan`, a two-row header, `<colgroup>` and `<tfoot>` at three device pixel ratios. The visible change is slightly different corner rendering, and a consumer rule that borders `td`/`th` on all sides will double the lines again. All formats.
  - **`.tone--solid` sets `color-scheme` from its fill.** Native form controls and scrollbars inside a dark fill were drawn for the page's scheme, so a light-scheme input sat on a dark solid. The generator now emits `--color-<hue>-<step>-scheme` and `--color-scheme-<role>` (`dark` or `light`, read off the foreground it already picked, so the two cannot disagree, and mode-stable like the solid). `resolveTone()` in `@getvitops/emdash` passes it as `--tone-solid-scheme`, and `tone.css` applies it; unset, nothing changes. These are plain `:root` properties, outside the role-token grammar, so no utility classes appear. All formats; the tailwind output carries the properties too.
  - **`<wc-range>`:** when both thumbs sit together near the end, the lower one is raised so the pair can be dragged apart again. They were stuck.

  **Packages.** `@getvitops/generator` carries the new scheme tokens, the refreshed asset snapshot and the tooltip line in the component manifest; `@getvitops/emdash` carries the `resolveTone()` change. Other fixed-group packages: no consumer-facing change in this package.

- Updated dependencies [7d5efa0]
- Updated dependencies [d34ac50]
- Updated dependencies [16a63d0]
  - @getvitops/generator@9.0.0-alpha.7
  - @getvitops/utils@9.0.0-alpha.7

## 2.0.0-alpha.6

### Minor Changes

- a95a4fc: **Added: tabs, breadcrumbs, combobox, format and range.** Each is tier 1 or a tier-2 element whose fallback is real and complete, and each has an Astro wrapper.

  - **`<Breadcrumbs>`** (CSS + Astro, no JS): `<nav aria-label="Breadcrumb" class="breadcrumbs"><ol>`, the last item `aria-current="page"` and never a link, and the `BreadcrumbList` JSON-LD from the same items (`schema={false}` to omit). CSS: **all formats**.
  - **`<Tabs>` / `<wc-tabs>`**: headed `<section>`s that are all readable with no JS; with it, a WAI-ARIA tablist (arrows on the axis `orientation` names, Home/End, automatic activation, wrapping), URL-fragment deep links including to something inside a panel, `hash` to write the fragment, `tabs-change`. The heading it turns into a tab label is hidden so the name isn't announced twice. EmDash: new `vitops_tabs` block. CSS: **all formats**. This replaces the "generated pattern only" `tabs` entry: the `tabs` config pattern still supplies the `panel` group tokens, now consumed by `patterns/tabs.css`.
  - **`<Combobox>` / `<wc-combobox>`**: `<input list>` + `<datalist>` with no JS; with it, an ARIA 1.2 combobox (`aria-activedescendant`, Down/Up wrap, Enter chooses without submitting, Escape closes then clears, a live result count). A value that matches no option is kept: it suggests, it does not constrain. Replaces the CSS-only shell; `combobox.css` now opens on `:not([hidden])` so Escape can close it. CSS: **all formats**.
  - **`<Format>` / `<wc-format>`**: a real `<time datetime>` / `<data value>` with the text already in it; with JS, a locale-aware relative time, date, number, percentage or currency read from the machine value, kept current at the next minute/hour boundary and paused while the tab is hidden. Anything it can't format is left as written. No CSS.
  - **`<Range>` / `<wc-range>`**: one or two native range inputs (two submit as two fields) with no JS; with it, one track, thumbs that can't cross, the filled span and an `<output>`. A single slider needs no element: `forms.css` already themes `input[type='range']`. CSS: **all formats**.

  `elements.js` grows from 28.1 KB to 31.8 KB gzipped for these four elements; the size budget moves to 33 KB.

  **Fixed:** `<wc-image-compare position="25">` was ignored on first render (see the earlier entry).

  **Not built:** dialog and a `role="menu"` dropdown. A dropdown is the native Popover API plus anchor positioning (`.dropdown--show-on-hover` for hover), which is how it is built today, so nothing was added.

  `@getvitops/utils`, `cli`, `vite`, `config` and `create` — no consumer-facing change in these packages.

- d380b78: **Added: the `vitops_tree` block, and landing pages in the emdash template.**

  - **`vitops_tree`** (`@getvitops/emdash`): an expandable outline for a file tree, a site map or nested sections. Block fields can't nest, so the editor types an indented outline (one node per line, indent to nest, `| badge` for a chip) and the block builds the `<Tree />` from it. Only plain label, badge and a derived id reach the tree: it never sets `descriptionHtml`, which `<Tree />` renders as raw HTML, so markup typed into the outline is shown as text. Capped at 500 nodes and six levels. The `tree` manifest entry no longer carries an `emdashExempt` reason.
  - **Landing pages** (`@getvitops/create`, emdash template): new scaffolds ship a `landings` collection whose `layout` is a `blocks` field of `vitops_section`, the `vitops_section` block type in `seed/seed.json`, and `src/pages/landings/[slug].astro` (prerendered, like `pages`). Create a landing in the admin and stack sections, each holding any Vitops block. No sample landing is seeded. `templates.test.ts` fails if the seeded block type drifts from `vitopsBlockTypes()`.

  ### Migration

  A seed is applied once, at a site's first boot, so an existing site gets none of this automatically. Either run `vitops emdash schema apply --from <a site that has it> --to <your site>` for the collection, add `...vitopsBlockTypes()` to the seed's `blockTypes` (a new environment only), or add the collection by hand with `emdash schema create landings` and a `blocks` field allowing `vitops_section`, and copy `src/pages/landings/[slug].astro`. Block types are not replayed by `schema apply` (they are reported); add `vitops_section` from the admin or the seed.

  `@getvitops/generator`, `core`, `astro`, `utils`, `cli`, `vite` and `config` — no consumer-facing change in these packages. No CSS changed, so no format is affected.

### Patch Changes

- Updated dependencies [19f9a53]
- Updated dependencies [8b823d5]
- Updated dependencies [a95a4fc]
- Updated dependencies [dbc4dda]
- Updated dependencies [3a5aa13]
- Updated dependencies [333880e]
- Updated dependencies [237a9fd]
- Updated dependencies [0a3a01f]
- Updated dependencies [0b7e7f1]
- Updated dependencies [d380b78]
- Updated dependencies [0b7e7f1]
- Updated dependencies [6763587]
- Updated dependencies [8d00032]
- Updated dependencies [a5754c1]
- Updated dependencies [1e5edfc]
- Updated dependencies [37ea039]
- Updated dependencies [0b7e7f1]
- Updated dependencies [e12086a]
- Updated dependencies [0b7e7f1]
- Updated dependencies [0e525b8]
- Updated dependencies [a9d00c9]
- Updated dependencies [0b7e7f1]
- Updated dependencies [50ea0f6]
- Updated dependencies [82774d1]
- Updated dependencies [0f5c3cc]
- Updated dependencies [fdbec9c]
- Updated dependencies [798a04a]
- Updated dependencies [53683a2]
- Updated dependencies [1f1a3dd]
  - @getvitops/generator@9.0.0-alpha.6
  - @getvitops/utils@9.0.0-alpha.6
  - @getvitops/core@9.0.0-alpha.6
  - @getvitops/astro@9.0.0-alpha.6

## 2.0.0-alpha.5

### Minor Changes

- 4d94c8b: **Added: `site.chrome` — a configurable masthead and nav behaviour.** Non-breaking.

  - `site.chrome.masthead` (new `@getvitops/config` schema): `position` (`static|sticky|fixed`), `behavior` (`always|hide-on-scroll`), `surface` (`solid|glass|transparent|transparent-until-scrolled`), `tone` (a `colors.roles` key), `layout` (`full|inset|floating`), `width`, `elevation` (`shadow`, `border`, `onScroll`), `height` and `inset`. `height` and `inset` take fluid lengths (`calc()`, `clamp()`, `min()`, `max()`, with `cqi`/`vw`/… units), checked against a closed grammar because they are written into CSS. `validateConfig` rejects a `tone` or `shadow` the design system does not define (only when the default theme states them directly, not via `extends`).
  - `site.chrome.nav`: `compact` (`drawer|dropdown`), `drawerSide`, `breakpoint`/`mobileBreakpoint`/`megaBreakpoint`, `depth`, `megaDepth`.
  - `<Masthead config={site}>` (`@getvitops/astro`, slots `brand`/default/`actions`) and `resolveMasthead()` / `resolveNavOptions()`. A prop overrides one field per layout. The key is `chrome`/`masthead` on purpose: `<header>` is valid in any section and `banner` already means the announcement bar and the landmark role.
  - `<SiteNav>` gains `compact="dropdown"` (a columnar panel anchored under the toggle), `drawerSide` (previously hardcoded to the end edge in Astro), `megaDepth` and `megaPanel`. `.sitenav--mega` now styles second-level items as column headings and has an optional featured column.
  - `@getvitops/emdash`: `VitopsMegaPanel` fills that column from the widget area `mega-<item url slug>` (or a `mega-area:<name>` class on the menu item). No area means no column.
  - `@getvitops/create` (emdash template): the layout renders through `<Masthead>`; `site.json` ships a sticky glass masthead with a shadow once scrolled. The hand-written `.navbar { block-size: 64px }` is gone (use `masthead.height`).
  - CSS (`patterns/masthead.css`, `patterns/sitenav.css`): **all formats**, including tailwind, where the patterns are inlined into `@layer components`. Hide-on-scroll and the `*-on-scroll` states are `scroll-state()` container queries that only subtract from a settled (solid, elevated, visible) bar, so a browser without them (Firefox today) shows that bar rather than a transparent one. A sticky or fixed masthead sets `--header-offset` / `--top-offset` so anchors land below it.
  - `@getvitops/generator`: new `TIERS.masthead`; `TIERS.sitenav` documents the new props.

### Patch Changes

- Updated dependencies [785b8b3]
- Updated dependencies [bb61a35]
- Updated dependencies [4d94c8b]
  - @getvitops/utils@8.3.0-alpha.5
  - @getvitops/generator@8.3.0-alpha.5

## 2.0.0-alpha.4

### Minor Changes

- 99e66a2: Fixes from the vitops.ca build (alpha.3 findings 1–5, 19, 29).

  - **Scaffold patterns.** Both templates now define `cta`, `link` and `details` in `patterns.items` (a `content` group too), and a `ui-accent` role. `.cta` had no CSS at all, so every hero, card and callout button rendered as plain text; a test now fails if a template omits a pattern the blocks emit. `vitops_accordion` renders a sprite chevron like `vitops_details`, and `details.css` styles an `.accordion` group (a divider and padded summaries from the `details` pattern tokens) — all formats.
  - **Tone paints only on surfaces.** `.tone` now sets colour variables and `border-color`; the background comes from `.tone--tint` (callout, panel card, hero card, toned section/hero/nav/reviews, `theme`) or `.tone--solid`. A steps, stats or form block with a tone is no longer turned into a band. `ResolvedTone` gains `surface` (`tone tone--tint`). **If you styled `.tone` directly,** add `tone--tint` where you want the background. A `.cta` inside a tinted or filled tone takes the tone's solid. all formats.
  - **`colors.tint: { mix: "8%" }`** derives the tint from the role's solid (`--tone-tint`) instead of its `muted` step, which turns brown for amber on a dark page. Off by default; not covered by the contrast contract.
  - **Per-card backdrop.** `vitops_cards` and `vitops_hero` rows take a `theme` (tint or fill of a site colour), so one card of a pair can be tinted.
  - **`colors.roles.<r>.acknowledgeContrast`**: a number of Lc a pairing may miss its APCA bar by and still only warn (e.g. pine's solid at Lc 59.5 against 60). A larger miss still fails.
  - **Select:** where `appearance: base-select` is supported the wrapper's own chevron is hidden, so a select no longer shows two arrows, and the wrapper and control fill the field (`.custom-select` is `display: block`; add `display: inline-block` if you used it inline). all formats.

- d64fb20: Layout and spacing fixes from the vitops.ca build (findings 6–9).

  - **`vitops_section` is the page opener.** New fields `cta_label`/`cta_href`/`secondary_label`/`secondary_href` (a `.cta` and a `.link` in the head), `*accent*` runs in the heading, and `stack: rhythm`, which puts `.rhythm` on `.section__inner` so head and body use the vertical-rhythm scale. With level 1 it replaces nesting a `vitops_hero` in a section, which rendered `section > .centered > … > section > .centered`. `vitops_hero` stays for a stand-alone hero with option cards. A plain (`stack: grid`) section also puts a gap between head and body now (`--section-gap`, default 2rem) instead of sitting flush. css/bricks/tailwind.
  - **`.rhythm` spaces blocks.** A card row (`wc-cards`, classed `ul`/`ol`), accordion, `details`, form, table, figure or `.section__body` directly under a `.rhythm` is `--rhythm-block` (2) apart, not a paragraph apart; a button row (`p.cluster`) is `--rhythm-block-action` (1.6). Classless lists stay prose and a form's own field spacing is unchanged. A bare `<a>` that is a direct child of `.rhythm` is now `display: block; inline-size: fit-content`, since an inline box ignored `margin-top` and sat flush under the paragraph above (`.cta` and `.btn` are unaffected). all formats.
  - **`rhythm-flex`** utility: an opt-in flex-column stack for the case the margin stack does not suit; margins apply to any child. all formats (`@utility` in tailwind).

- 322dd6a: Block fixes from the vitops.ca build (findings 11–13, 15, 17, 18, 21).

  - **Steps.** The marker is an outlined disc in the tone (number and ring in `--tone-solid`, falling back to `currentColor`), so a steps block with no tone no longer shows black discs with no number. Items keep `align-content: start` and no `.rhythm li + li` margin, so markers in a row line up. Two modifiers through the block's `className`: `steps--cards` (each step in a card) and `steps--animated` (the connector draws and the marker fills as each step scrolls in; static under reduced motion or without scroll-driven animations). `steps` is now a config pattern: `patterns.items.steps` in `site.json` owns the card geometry (`content` group tokens) and the marker size (`--steps-marker-size`, `--steps-line-width`); both templates and the reference config ship an entry. all formats.
  - **Stats.** `<wc-counter>` leaves a figure it cannot count as authored (`"1 in 6"`, `"24/7"`, `"—"`) instead of counting down from zero to a wrong value. `animate: false` on the block still turns the count-up off for a whole block.
  - **Logos.** `vitops_logos` takes an optional `kicker`, `note` and `linkLabel`/`linkHref`; with any of them set, the row is wrapped in `.logos-block`. The list keeps the block's attributes either way.
  - **Pricing.** Plans take `yearly` (a second price line) and `note` (under the plan name).
  - **`<SiteFooter>`** has a `brand` named slot, rendered as the first column (`.sitefooter__brand`) in the site's own markup.

### Patch Changes

- Updated dependencies [99e66a2]
- Updated dependencies [00a9d86]
- Updated dependencies [d64fb20]
- Updated dependencies [322dd6a]
- Updated dependencies [322dd6a]
  - @getvitops/generator@8.3.0-alpha.4
  - @getvitops/utils@8.3.0-alpha.4

## 2.0.0-alpha.3

### Patch Changes

- @getvitops/generator@8.3.0-alpha.3
- @getvitops/utils@8.3.0-alpha.3

## 2.0.0-alpha.2

### Major Changes

- 0a47856: **Breaking: every block type is now `vitops_<name>`** (`vitops_cards`, `vitops_hero`, `vitops_actionLink`, …), where the Portable Text blocks were `vitops.<name>` and the section block type was already `vitops_section`. EmDash validates a block type's slug as `[a-z][a-z0-9_]*`, so `vitops.section` was never possible and the toolkit had two styles for one kind of thing. Underscore is the one form valid everywhere, so it is now the only one.

  Migration: in stored content and in `seed/seed.json`, rename `_type` values from `vitops.<name>` to `vitops_<name>`; in `PortableText` `components`, rename the keys the same way; the `blocks: { include, exclude }` option takes full type names, so rename those too. `vt_*` names in a site are that site's own types and are unaffected. A search-and-replace of `vitops.(actionLink|imageCompare|copyButton|banner|details|carousel|gallery|cards|accordion|hero|marquee|logos|steps|stats|callout|entries|pricing|embed|form|reviews|nav|badges|widgetArea)` with `vitops_$1` covers it. `vitops emdash build` reports any block left on the old name as having no component.

### Minor Changes

- 0a47856: Build correctness and gaps from the second upstream round.

  - **`@getvitops/emdash`: fixes a circular import that emptied the plugin block map in the static build.** `Section.astro` and `WidgetArea.astro` imported `emdash/ui` statically, which imports `virtual:emdash/block-components`, which is `@getvitops/emdash/astro` again. Depending on import order, every `vitops_*` block inside a section body was dropped from prerendered pages with only a `PortableText [components.type] is missing …` warning. Both now import it lazily, and a test fails if any renderer imports `emdash/ui` statically. No code change needed in sites.
  - **`@getvitops/cli`: `vitops emdash build`** runs `astro build` and then `check-prerender`, and fails when the build reports a block type with no component (reported once per type). The template's `build`, `deploy` and `deploy:dev` scripts use it; existing sites replace `astro build && vitops emdash check-prerender` with `vitops emdash build`. `check-prerender` also warns (fails with `--strict`) on a page without exactly one `<h1>`.
  - **`@getvitops/emdash`: `vitops_hero` and `vitops_section` heading level** accepts `h1`–`h6` and `p` (a heading that is styled but not in the outline). The hero defaults to `h1`; set the level to `2` on a page whose layout already renders an `h1` (the template's seed does).
  - **`@getvitops/emdash`: `vitops_logos`** shows an entry's name as text (`.logos__name`) when it has no image. `@getvitops/core` adds the rule (all formats).
  - **`@getvitops/emdash`: an empty content widget** (no text, no blocks) no longer renders its title, and an area whose widgets are all empty renders nothing.
  - **`@getvitops/create`:** the template's `pages` collection gets `urlPattern: "/{slug}"` (the sitemap listed `/pages/<slug>`, which 404s; existing sites change it under Content Types), and `.gitignore` ignores only `src/styles/tailwind.css` and `tokens.json`, so site CSS kept in `src/styles/` is committed.
  - **`@getvitops/emdash`: per-item colour.** The rows of `vitops_cards`, `vitops_stats`, `vitops_steps` and the hero's `cards` take their own `tone` / `color` (blank inherits the block's), so one block can hold a pine item and an amber one. Hero cards also take an `eyebrow` and a button (`ctaLabel` / `ctaHref`; with a button the card is no longer a stretched link).
  - **`@getvitops/generator` / `@getvitops/emdash`: solid fills read.** The generator emits `--color-<hue>-<step>-on` for every step of every hue, the foreground for a fill at that step picked by the same APCA rule as `text-on-<role>` (css and tailwind formats, a plain `:root`, not `@theme`). A block fill chosen by `color` (hue and step) uses it instead of a fixed white..
  - **`@getvitops/core`: `.counter__value.sr-only`** hides itself, so a build that never emitted the `.sr-only` utility no longer shows a counting figure twice (all formats).
  - **`@getvitops/astro` / `@getvitops/core`: `SiteFooter` groups.** A top-level item of the `footer-sitemap` menu with children becomes a column (its label is the heading, its children the links, one level only); childless items stay in the flat list. Each column is a named `<nav>`.
  - **`@getvitops/astro`: planned links and header buttons.** A menu item with `draft` in its CSS classes stays in the menu but is not rendered (at every level, in the header and the footer). `<SiteNav>` has an `actions` slot for header buttons that are not menu items, and an item with `cta` in its CSS classes renders as a button.
  - **`@getvitops/cli`: `check-prerender` warnings** (fail with `--strict`): links to pages the build did not produce, a form with no delivery address (no `site.notifications.email`, location `email` or `site.crm`), and form fields missing from every `site.templates` form entry (the generated privacy policy reads those). It reads `./site.json`, or `--site=<path>`. `vitops setup … --dry-run` is accepted as `--dry`.
  - **`@getvitops/emdash` / `@getvitops/astro`: "tick any number" form field** (`vitops_form` field kind `checkboxes`): a fieldset of checkboxes sharing one name. The conversion route joins repeated values (`IT, Marketing`) instead of keeping the last. The "required" toggle is not applied to the group (HTML cannot require one of several).
  - **`@getvitops/core`: size hooks.** `.steps__title`, `.stats__figure` and `.card__title` read `--steps-title-size` (default one step below `heading`), `--stats-figure-size` and `--card-title-size`, set on the block through its `style` field. They set the `--heading-fs` / `--display-fs` properties the type-role utilities already read, so no extra class or prop is needed (all formats).
  - **`@getvitops/create`:** the template's `site.json` lists its contact form under `site.templates`, so the privacy policy inventory and the new check agree.
  - **`@getvitops/emdash`: `theme` on every block, on widget areas and on your own markup.** A `theme` select (`<role>` tinted, `<role>:solid` filled, populated from the site's roles by a new `themes/list` route) is a common field on every `vitops_*` block, applied to the block's own root with the role's computed readable text. `<VitopsWidgetArea theme="…">` takes the same, and `themeAttrs('surface')` gives `{ class, style }` for a layout `<body>`. `vitops_section`'s existing `theme` now goes through the same path.
  - **`@getvitops/cli` / `@getvitops/emdash`: pages with a dropped block fail the build.** `vitops_section` and widget areas emit an invisible `<template data-vitops-unrendered="…">` for any body block with no renderer, and `check-prerender` fails the page naming the types (nested bodies only; `vitops emdash build` also scans the build log, which covers top-level bodies). A regression test imports the plugin entry first with a mock of the real virtual module, so the old import cycle fails it.
  - **`@getvitops/emdash`: `formTemplateFromBlock(block)`** turns a saved `vitops_form` value into a `site.templates` form entry (names as submitted, a `checkboxes` field as a `checkbox` with options), to paste into `site.json` so the generated privacy policy lists what the form collects. The build cannot read the CMS database, so this is run by hand; `check-prerender` warns when fields are missing.
  - **`@getvitops/utils`: `hasFormDelivery`** (`@getvitops/utils/notify`): the one test for "has this form anywhere to go", used by `check-prerender`.
  - **`@getvitops/emdash`:** a `color` hue tint now flips with the colour scheme (`light-dark()`); hero option cards sit at `h2` under an `h1` hero; menu items also accept `hidden: true` (same as the `draft` class); `vitops docs blocks` documents `theme`, the per-row colours, the `--<role>-fs` type-size hook and the form checks.
  - **`@getvitops/create`:** the template redirects `/home` to `/`, and the guides use `vp exec` instead of `vpx`.

### Patch Changes

- 0a47856: New package `@getvitops/skills`: agent skills for sites built with the toolchain (`custom-blocks`, `content-and-deploys`, `contact-form`, `csp`). The emdash template depends on it and runs `skills experimental_sync` on `prepare`, which links them into `.agents/skills/` and `.claude/skills/`, so they update with `vp update` instead of being copied at scaffold time. Existing sites: `vp add @getvitops/skills && vp add -D skills`, set `prepare` to `vp config && skills experimental_sync -y -a claude-code --no-frozen-lockfile`, gitignore the four linked names, and delete the site's own copies of those four skills (the sync never replaces a directory it did not create).

  The emdash template's `AGENTS.md` is shortened to the always-relevant rules. Deploy and content mechanics (where each kind of data is the truth, prerendering, publish-triggered rebuilds, refreshing dev), the contact form, and the CSP move into those skills. Corrects the nesting guidance: a block type with a `portableText` field (such as `vitops_section`) holds other blocks, while `vitops_*` Portable Text blocks do not. Adds guidance for agents to record reusable toolkit gaps in `UPSTREAM.md`. The generated stylesheet is no longer described as always `tailwind.css`.

- Updated dependencies [0a47856]
- Updated dependencies [0a47856]
  - @getvitops/generator@8.3.0-alpha.2
  - @getvitops/utils@8.3.0-alpha.2

## 2.0.0-alpha.1

### Minor Changes

- 24c568b: Escape hatches on every block, a section theme, widget areas, a badges block, Tailwind scanning of package renderers, and a sturdier `vitops audit`.

  **@getvitops/emdash**

  - Every `vitops.*` block and `vitops_section` gains three fields: `anchor` (rendered as the `id`, so `#contact` works), `className` (`class_name` on the section type: block-type slugs are lowercase) and `style`. `style` takes CSS custom properties only (`--p-card: 2rem`); any other declaration, and any value containing `url(`, `@`, `{`, `}` or a backslash, is dropped. With the `tailwind` format a class typed in the CMS only works if the site already uses it. They are applied to the block's own outermost element (the grid `<ul>` for `vitops.cards`), never an extra wrapper, so a block's markup is the same whether or not an editor fills them in.
  - `vitops_section` gains a `theme` select: a role, or `<role>:solid`, with readable text chosen by the generator's contrast rules. It overrides `tone`/`color`/`solid`, which stay for existing content. Other site roles still go through `tone`.
  - New `vitops.badges` block (a row of `.badge` or `.tag` labels, each with an optional tone, icon and link) and `vitops.widgetArea` block, plus `<VitopsWidgetArea name level />` from `@getvitops/emdash/astro`. A widget area is content defined once under Widgets and shown wherever it is placed. An area cannot hold another area, and an area containing a `core:*` component widget is rendered by EmDash's own renderer.
  - Existing sites: re-run the block-type seed only on a new database; on an existing one add the `theme`, `anchor`, `className` and `style` fields to the `vitops_section` block type in the admin.

  **@getvitops/create**: the emdash template seeds `announcement` and `pre-footer` widget areas, renders them in `Layout.astro`, and documents when to use a Section, a block or a widget area. Sites scaffolded earlier add the two `<VitopsWidgetArea>` lines and the `widgetAreas` seed entries by hand.

  **@getvitops/generator / astro / vite** (`tailwind` format only): the Astro integration now adds `@source` lines for `@getvitops/astro` and `@getvitops/emdash`, because Tailwind v4 does not scan `node_modules`; utilities used only by their renderers (`font-display`, `font-caption`, `font-footnote`) were never emitted and the page silently rendered at body size. New `sources` option on `generate()` and the Vite plugin. A site's `src/package-classes.txt` workaround can be deleted. css and bricks: no change.

  **@getvitops/cli**: `vitops emdash check-prerender` now also warns when a page uses a type-role class (`font-display`, …) the built CSS has no rule for; `--strict` makes it fail. `vitops audit` checks for its optional packages and a Chromium binary before starting the preview server (so a failed run no longer leaves port 4398 busy), stops the server on Ctrl+C and termination, and takes its page list from the built sitemap, then the menus; the guessed defaults (`/privacy`, `/contact`, …) are used only when neither exists.

  **@getvitops/utils**: the audit helpers behind the above (`preflight`, `fetchSitemapPaths`, `sitemapLocs`, `pathsFromSitemapLocs`).

  **@getvitops/core** (all formats): new `.block-anchor` rule gives an anchored block `scroll-margin-top: var(--header-offset, 5rem)`; set `--header-offset` to a sticky header's height. New `widget-area.css` partial. No other consumer-facing change.

  The other fixed-group packages: no consumer-facing change beyond the above.

  **Also fixed in the emdash template** (`site.json`): it defined only the `display`, `heading` and `body` type roles while the blocks use `title`, `eyebrow`, `lead`, `caption` and `footnote`, so those rendered at body size with no rule behind them. The roles are added with the reference design system's specs. A site scaffolded earlier adds the same five entries under `designSystem.themes.default.typography.roles`; `vitops emdash check-prerender` now names any that are missing.

### Patch Changes

- Updated dependencies [24c568b]
  - @getvitops/generator@8.3.0-alpha.1
  - @getvitops/utils@8.3.0-alpha.1

## 2.0.0-alpha.0

### Minor Changes

- 161c7f3: A contact form that works end to end: `vitops setup turnstile`, `<wc-turnstile>`, the `vitops.form` EmDash block, and the route the emdash template ships to receive it.

  **CSS, all formats** (no existing class changes): `forms.css` gains `.form-notice--target:not(:target)` (a message revealed only when the URL fragment names it, which is how a prerendered page shows a no-JS form's result) and `:where(wc-turnstile) { display: block }`.

  **`@getvitops/core`:** new `<wc-turnstile sitekey="…">` in `elements.js`. It loads Cloudflare Turnstile on the first interaction with its form (no request to `challenges.cloudflare.com` for a visitor who only reads the page), holds an early submit until the token arrives, and leaves its slotted no-JS explanation in place until JS takes over. Turnstile is category `necessary`, so it is not behind the consent banner.

  **`@getvitops/utils` / `@getvitops/cli`:** new `@getvitops/utils/turnstile` and `vitops setup turnstile [--dry] [--check] [--no-write] [--no-secret]`. It plans from the site's hostnames, creates a managed widget unless one already covers them (an existing widget is adopted, never edited, rotated or deleted), writes the public key to `site.security.turnstile.siteKey`, and pipes the one-time secret to `wrangler secret put VITOPS_TURNSTILE_SECRET` without writing it to any file. Needs `CLOUDFLARE_API_TOKEN` with **Account > Turnstile > Edit** and `CLOUDFLARE_ACCOUNT_ID`.

  **`@getvitops/astro`:** `virtual:getvitops/head` gains `turnstileSiteKey` (read from `site.security.turnstile.siteKey`) so blocks can render the widget. No other change.

  **`@getvitops/generator`:** `TIERS` gains a `turnstile` entry (wc-turnstile, claimed by `vitops.form`); `wc-multi-field`'s `emdashExempt` reason is reworded now the form block exists.

  **`@getvitops/emdash`:** new `vitops.form` block: a field repeater (text, email, phone, long text, choose one, tick box), required flags, help text, success/error messages, optional Turnstile. It renders a semantic `<form method="post">` that works with no JavaScript, with a honeypot named per `createConversionRoute`'s defaults. A field named `phone` submits as `tel`, because the route reserves `phone` and `event`.

  **`@getvitops/create`:** the emdash template ships `src/pages/api/track.ts` (`prerender = false`, `createConversionRoute()`), a seeded contact form, and `challenges.cloudflare.com` in both templates' Report-Only CSP (`script-src`, `frame-src`). The route refuses a post with nowhere to deliver and fails closed when a site key exists without `VITOPS_TURNSTILE_SECRET`. SETUP.html gains the Turnstile step. Existing sites: copy the route and the CSP change, then run `vitops setup turnstile`.

- 1e36b83: Seven new blocks, a section block type, and a shared `tone`.

  **New Portable Text blocks:** `vitops.logos` (a still grid; `marquee` only scrolls), `vitops.steps`, `vitops.stats` (each figure is a `<Counter>`; a `tiles` style adds group, change and good/bad state), `vitops.callout` (a call-to-action band, not the dismissible `banner`), `vitops.entries` (wraps `<wc-entries>`), `vitops.pricing` (aligned plan cards) and `vitops.embed` (a video or map that loads only after consent: the iframe ships with no `src`, the address rides on `data-consent-src`, and a `title` is required).

  **New block TYPE `vitops_section`** (kicker, heading with a level, lead-in, tone, an optional heading-left `split` layout, and a Portable Text body that accepts every `vitops.*` block). It is a schema-level block type, not a Portable Text block, because Block Kit fields cannot hold rich text. Add `...vitopsBlockTypes()` to `seed.json`'s `blockTypes`, allow `vitops_section` on the collection's `blocks` field, and map it with `blockTypeComponents` from `@getvitops/emdash/astro` (`defineBlockComponents`).

  **Extended, non-breaking:** `vitops.hero` gains accent marks (`*words*` in the heading), a heading `level`, `tone`/`color` and an optional row of cards. `vitops.cards` gains a `panel` style (tone, checklist, button), a heading `level`, `tone`/`color`, and `[text](/url)` inline links in the body. **Cards fix:** the card title is now a real heading element (default `h3`, `font-heading`) instead of `<p class="font-heading">`; saved content is unchanged, but the markup and the page outline change. Set `level` to taste.

  **Shared `tone` + `color`** on every block that colours anything: a role from `site.json`, falling back through its semantic relatives to `neutral`, or a palette hue/step. Renderers emit `--tone-*` custom properties (never a class built from a value, which Tailwind cannot see). New option `vitopsEmdash({ tones })` (or the roles are read from `designSystemEditor.config`) fills each block's `tone` select with the site's own roles through a `tones/list` plugin route; with neither, the select offers the semantic names. `vitops.banner.tone` and `vitops.actionLink.role` keep their existing values.

  **Render tests:** `pnpm --filter @getvitops/emdash run test:render` renders the block adapters through Astro's container API in a separate vitest config.

- 175d16e: **Added: `vitops.reviews` and `vitops.nav` EmDash blocks.** Non-breaking.

  - **`vitops.reviews`** renders Google reviews from the committed `.vitops/reviews.json` cache (`vitops reviews`) as a grid, carousel or marquee of `<ReviewCard>`. Fields: location key, layout, columns, limit, lowest rating, order, featured ids, reviewer photos (off by default), tone/colour. Which reviews show is `selectReviews()`, the one shared decision. Review JSON-LD is not offered (Google treats self-marked-up reviews as ineligible for rich results). A new review reaches the page after `vitops reviews` is re-run, committed and the site rebuilt, not when an editor saves; with no cache file the block renders nothing (a note in `astro dev`).
  - **`vitops.nav`** renders a named EmDash menu inside page content (site map, section links, footer-style columns), never the header. Fields: menu (picked from the site's menus via a new `menus/list` plugin route, with `footer-sitemap`/`footer-legal`/`primary` as the static fallback), accessible name, visible heading and level, layout `list | inline | columns | sitenav`, depth 1-3, tone/colour. It is a `<nav>` with a name that is never `Primary`, `Site map` or `Legal` (the layout's landmarks), `aria-current="page"`, no runtime JS; a missing or empty menu renders nothing.
  - `@getvitops/astro`: **`virtual:getvitops/reviews`**, served by `vitops()`, is `.vitops/reviews.json` as a build-time import (an empty cache when absent or unreadable), because a Worker cannot read the file. `<ReviewCard>` now renders the review's source link (`.review__source`, `rel="nofollow noopener noreferrer"`), which the pattern already styled. **Fix:** `src/json-ld.ts` was missing from the published `files`, so any consumer importing `<ReviewCard>` (which composes `schemas/Review.astro`) failed to build with an unresolved import. `@getvitops/emdash` now needs this version of `@getvitops/astro` for the `vitops.reviews` block.
  - `@getvitops/utils`: new Worker-safe subpath **`@getvitops/utils/reviews/select`** (`selectReviews` and the review types, no `node:fs`). `selectReviews` now takes only the display fields (`featured`, `minRating`, `limit`, `sort`), so a caller with no configured `locationId` can use it; existing calls are unchanged.
  - `@getvitops/core`: new `.navlist` pattern in `patterns/sitenav.css` (`.navlist`, `__item`, `__link`, `__label`, `__sub`, `--inline`, `--columns`). **All formats** (css, bricks, tailwind). No existing class changes.
  - `@getvitops/generator`: `TIERS.review` lists `vitops.reviews` and `TIERS.sitenav` lists `vitops.nav` (and `.navlist`), so `vitops docs components` and the docsite show them.

- 06d6112: Fix the EmDash `/design-system` admin page erroring on a tailwind site. It fetches `/vitops/design-manifest.json`, which the `tailwind` format never emitted and the integration only mirrored under `editor: true` (which also loads `editor.js` on every public page).

  - **generator** (`tailwind` format only): `design-manifest.json` is now emitted alongside `tailwind.css`. No change to the CSS.
  - **astro**: new `vitops({ editorManifest: true })` writes everything an outside host needs into `public/vitops/` (`design-manifest.json`, `editor.js`, a standalone `editor.css`, and `design-system-editor.html`) without loading the editor on public pages. `editor: true` still loads it from `<Head />`.
  - **vite**: `editorManifestDir` also writes `vitops/editor.css`, from a throwaway `css`-format pass on tailwind sites.
  - **emdash**: the `/design-system` admin page was unstyled and overflowed the admin, because the editor borrows the framework CSS and the admin never loads it. It now embeds `/vitops/design-system-editor.html` in an iframe, so the design system can't leak into the admin's styles. **Requires `editorManifest: true`** in `vitops({ … })`.
  - **create**: the EmDash template sets `editorManifest: true`. Existing sites: add it to `vitops({ … })` in `astro.config.mjs`.

  No consumer-facing change in the other toolchain packages.

### Patch Changes

- Updated dependencies [efd4e72]
- Updated dependencies [93d2067]
- Updated dependencies [161c7f3]
- Updated dependencies [175d16e]
- Updated dependencies [83d6f3c]
- Updated dependencies [892b204]
- Updated dependencies [06d6112]
- Updated dependencies [6297337]
- Updated dependencies [224a731]
- Updated dependencies [55061e2]
- Updated dependencies [b47df4d]
  - @getvitops/astro@8.3.0-alpha.0
  - @getvitops/core@8.3.0-alpha.0
  - @getvitops/generator@8.3.0-alpha.0
  - @getvitops/utils@8.3.0-alpha.0

## 1.0.0

### Major Changes

- c3c1bcb: **New: the design-system editor, mounted inside the EmDash admin.** `vitopsEmdash({
  designSystemEditor: { config } })` (`config` is your `site.json`, e.g. `import config from
  './site.json' with { type: 'json' }`) adds a `/design-system` admin page mounting
  `<wc-theme-editor>` — the same live token editor `@getvitops/vite`'s dev server has always
  offered, now usable by the client directly, no dev server required. An edit is visible
  site-wide immediately (a runtime `:root` override, served via a new plugin API route and
  `page:fragments`) and — once `site.deployment.repo`/`branch` and a `VITOPS_GITHUB_TOKEN`
  secret are set (see the scaffold's `SETUP.html`) — auto-commits to your `dev` branch, so it
  reaches the git-tracked `site.json` through your repo's normal review path rather than
  becoming a second, unreviewed source of truth. Until that's configured, the live half still
  works; only the auto-commit half is skipped (and says so in the admin page). The save route
  runs the exact same accessibility (APCA contrast) gate `generate()` enforces at build time,
  synchronously, before persisting — nothing non-compliant ever goes live even momentarily.

  Requires `@astrojs/react` + `react` + `react-dom` (already scaffold dependencies, for
  EmDash's own admin) and `@getvitops/core` (added as a new scaffold dependency this release).
  Declares two new plugin capabilities when enabled: `network:request` (for the GitHub
  auto-commit) and `hooks.page-fragments:register` (for the live override) — reviewed once at
  plugin-install time.

  **Breaking for `@getvitops/emdash`**: `vitopsEmdash()`'s `hooks.page-fragments:register`
  capability is now also granted whenever `designSystemEditor` is set, independent of the
  existing `scripts: 'fragments'` option (which governs something unrelated — web-component
  script delivery). No change if you don't use `designSystemEditor`.

  Also new, supporting the above:

  - `@getvitops/generator`: `validateColorContract()` and `buildReverseIndex()` (both
    `/tokens` subpath, Worker-safe) — the monotonicity/contrast gate and the
    `design-manifest.json` reverse-index, each extracted from `generate()`'s `build()` into
    standalone, non-throwing functions. `patchToOverrideCss()` turns a design-system patch
    into the `:root` override `<style>` block. `designSystemPath`/`getAt`/`setAt`/
    `mergePatch`/`formatConfig` moved from `@getvitops/vite` into `@getvitops/generator/config`
    (re-exported from `@getvitops/vite` unchanged) — one "patch a config file's design-system
    subtree" implementation shared by the dev endpoint and the new plugin route. New
    `site.deployment.repo`/`branch` config fields.
  - `@getvitops/utils`: new `/git` subpath — `commitFile()`, a Worker-safe (fetch-only)
    wrapper over GitHub's Contents API.
  - `@getvitops/core`: `<wc-theme-editor>` gains a `save-endpoint` attribute (default
    unchanged — `/__vitops/design-system`) so the same element can target the new plugin
    route instead of the dev-only Vite endpoint.

- 0574388: Bump `emdash`/`@emdash-cms/cloudflare` peers to `>=1.0.0 <2` and `vite-plus` to `^1.0.0`, following
  both projects' GA releases.

  **Breaking for `@getvitops/emdash` consumers on EmDash 0.x**: the peer range no longer admits
  `emdash@0.31.x`/`@emdash-cms/cloudflare@0.31.x`. Upgrade `emdash` and `@emdash-cms/cloudflare` to
  `^1.0.1` first — nothing in `@getvitops/emdash`'s own plugin surface (`admin.portableTextBlocks`,
  the `hooks.page-fragments:register` capability, `definePlugin()`) changed against EmDash 1.0, so no
  code here needed to change, only the declared range.

  The `emdash` scaffold template (`vp create @getvitops:emdash`) picks up several fixes alongside
  the version bump:

  - `tailwindcss`/`@tailwindcss/vite` are now real dependencies — the template selected
    `css.format: 'tailwind'` without installing either, which threw on build.
  - `site.json` now sets `site.icons.sprite: true` plus the full `semantic` list the
    `vitops.actionLink` block's icon picker offers — previously its sprite icons pointed at a file
    the build never generated.
  - `astro.config.mjs` sets `migrations: { runtime: 'check', dev: 'auto' }`, and
    `site-deploy-emdash.yml` runs EmDash 1.0's documented `build → status → apply → deploy → check`
    migration sequence explicitly, rather than relying solely on first-request auto-migration. This
    needs a new GitHub Environment variable, `EMDASH_TARGET_FINGERPRINT` (one per environment),
    which only a human can set — run `emdash migrate --status` against the real deployed database,
    review the printed identity, then `gh variable set EMDASH_TARGET_FINGERPRINT --env <env> --body
    <value>`. Deploys fail clearly on the migration-apply step until it's set.
  - `lint.options.typeAware`/`typeCheck` in the template's own `vite.config.ts` are commented out,
    not deleted: vite-plus 1.0 only honours that option in a project's actual root config, and hard
    errors on it in a nested one (which this file is, sitting inside the `design-system` monorepo).
    Uncomment it once scaffolded into its own repo.

  No config schema changes. `@getvitops/generator` also switches from the `zod/mini` subpath import
  to the standalone `@zod/mini` package (zod 4.5+; same API) and fixes `validateConfig()` silently
  losing the offending key name on an `unrecognized_keys` error (e.g. a typo'd `site.ads` platform
  now names the bad key instead of reporting a bare "Invalid input").

  Also fixed: `vp check`'s `tsconfig-error` for `packages/create/templates/emdash/tsconfig.json`
  (`extends: "astro/tsconfigs/strict"`, unresolvable from inside this monorepo since the template
  has no `node_modules` of its own — a pre-existing, structural gap, newly surfaced as a hard error
  by oxlint 1.85's deeper config discovery, and blocking on every commit since this repo's pre-commit
  hook runs `vp check --fix`). Fixed with a new `scripts/link-template-deps.mjs`, wired as the root
  `postinstall` script: symlinks `astro`/`emdash`/`@emdash-cms/cloudflare` into the template's own
  `node_modules/` (resolved fresh from sibling packages that already depend on them for real, not a
  hardcoded `.pnpm` hash) and writes a minimal `astro:content` ambient shim at `.astro/types.d.ts`
  (the same path `astro sync` would generate for real). Both are gitignored and only ever exist
  inside this monorepo's copy of the template — a real scaffold installs its own real copies instead.
  Considered and rejected first: inlining astro's strict preset (drift risk against astro's own
  evolving default) and making the template a real pnpm workspace member (would change how its
  `@getvitops/*: "latest"` deps resolve locally, which `templates.test.ts` exists to protect).

  **Known gap, not fixed here**: `packages/astro/src/components/container.test.ts` (the
  `AstroContainer`-based render tests) fails to even load under vite-plus 1.0's Vite 8 — direct
  `.astro` imports in a Vitest file need the Astro Vite plugin registered, which nothing in this
  repo's test config actually does (Astro's own docs call for `getViteConfig()`, which doesn't
  compose with vite-plus's own `defineConfig`). A type-level shim
  (`packages/astro/src/components/astro-modules.d.ts`) fixes `vp check`'s type-aware pass, but the
  runtime `vp test` failure for this one file is still open.

### Minor Changes

- b3d9c07: `vitops docs blocks` prints every EmDash block type and its fields, so an agent can write valid Portable Text without reading the plugin source. It reads `@getvitops/emdash` from the project (and says so if it isn't installed); `@getvitops/emdash` exports `renderBlocksDoc()` for it.
- 2ef2d41: **Tested against EmDash 1.4.** `emdash` and `@emdash-cms/cloudflare` are now `^1.4.0` in the
  `emdash` template, and `@getvitops/emdash`'s peer ranges for both moved from `>=1.0.0 <2` to
  `>=1.3.0 <2` — **breaking for a site still on EmDash 1.0–1.2**: upgrade `emdash` and
  `@emdash-cms/cloudflare` together (EmDash warns at build when the two differ) before upgrading
  this package. 1.4 fixes a stored XSS in the visual-editing toolbar (an author's published content
  could run script for a signed-in editor), so an existing client site should take it promptly.

  - **`vitopsHosting()` coalesces D1 reads by default** — new `cloudflare.coalesce` option
    (default `true`, passed to `d1({ coalesce })`). With `session: 'auto'`, EmDash 1.3 stops
    preloading settings/menus/widgets for logged-out visitors unless reads are coalesced, so this
    restores one round trip instead of several. It is experimental upstream: a read and a write
    started together may run write-first, so `await` a read before a write that must not affect it.
    Set `coalesce: false` to opt out. No effect without a session.
  - **Template:** `AGENTS.md` gains an "EmDash 1.x behaviours" section (passkeys are bound to a
    hostname so use _Change domain_ at cutover; admin-authored HTML blocks run JS and conflict with
    Astro CSP; link by `entry.data.slug`, not `entry.id`; submit `/sitemap.xml`; clearing a stuck D1
    lock with `emdash migrate --take-over-lock`).
  - **Upstream behaviour changes to know about (no code change here):** `cacheHint.lastModified` is
    no longer auto-populated and pages lose the implicit `Cache-Control: no-cache`; collection
    sitemaps paginate at 2,000 entries; `entry.id` is always locale-prefixed on multilingual sites.

  No consumer-facing change in `@getvitops/core`, `@getvitops/generator`, `@getvitops/utils`,
  `@getvitops/cli` or `@getvitops/vite`. `@getvitops/astro` has one — see the scaffold changeset.

- 1a8231d: **EmDash blocks are now a tier of the component manifest, and there are four more of them.**

  `@getvitops/emdash` adds `vitops.gallery`, `vitops.cards`, `vitops.accordion` and `vitops.marquee`
  (each a thin adapter over the matching `@getvitops/astro` component), and `vitops.carousel` now edits
  its slides as a **Slides repeater** instead of two newline-separated fields. Blocks saved before this
  keep rendering: with no `slides`, the carousel still reads `images`/`alts`, and both legacy fields stay
  in the editor, labelled as legacy. The editor's field type now admits `repeater` and `media_picker`.

  - **New `blocks` plugin option** — `vitopsEmdash({ blocks: { include, exclude, extra } })`. `include` is
    an allowlist, `exclude` drops blocks, `extra` adds the site's own **editor** definitions (the site
    supplies their renderers via `<PortableText components={{ type }}>`, the same route that overrides a
    `vitops.*` renderer). An unknown name or a colliding `type` throws at plugin construction.
  - Link and image URLs in blocks with a scheme other than `http`, `https`, `mailto` or `tel` are
    dropped (see the security entry).

  `@getvitops/generator`: `TierEntry` gains an optional `emdash: string[]` (block `_type`s) and `Tier`
  gains `'emdash'`, so `tierPatterns('emdash')` projects it. **Breaking only for code that exhaustively
  switches on `Tier` or builds a `Record<Tier, …>`** — add an `emdash` case. The agent doc
  `vitops docs components` gains an "EmDash blocks" table and the docsite a `components/emdash` page. The
  guard that every block and every `emdash` entry agree lives in `@getvitops/emdash`'s `blocks.test.ts`,
  because the generator cannot import the plugin.

  `@getvitops/create`: the EmDash template's agent guidance explains the blocks, their limits (a block
  cannot contain blocks; `vitops.*` blocks do not render inside EmDash's built-in `columns`) and the
  `blocks` option.

  Formats reached: none — no CSS change. Other packages in the `fixed` group: No consumer-facing change
  in this package.

- 779d22e: Add a `vitops.hero` EmDash block (eyebrow, heading, text, two links, optional image; centered or split layout) built on the `.centered`/`.split` layout primitives. The EmDash template's home page now seeds one of each of hero, cards, accordion and marquee. `@getvitops/generator`: the `split` pattern lists the new block in `TIERS`.

### Patch Changes

- 734ab60: EmDash gallery and carousel blocks now derive their element id from the block's `_key`, so two blocks with the same label on one page no longer open each other's dialog. `<wc-entries>` column navigation now honours `prefers-reduced-motion`.
- 7f4f50e: `@getvitops/utils/url` exports `safeHref()` (a Worker-safe scheme allowlist: http, https, mailto, tel and relative), shared by the EmDash blocks and the Astro components. It now also guards the EmDash image-compare block, the review avatar and the cookie-notice policy link. `nodesToHtml`/`toHtml` throw on invalid tag or attribute names and on `on*` event-handler attributes, and drop `href`/`src`-style values that fail `safeHref`. EmDash cards link text now names the card for screen readers.
- e5bc937: **Security: JSON-LD can no longer break out of its `<script>` tag.** All 24 `schemas/*.astro`
  components inlined `JSON.stringify(jsonLd)` as-is, so a review, FAQ answer or forum post containing
  `</script><script>…` ran as script on the page. They now go through `jsonLdScript()`, which escapes
  `<`, `>`, `&`, U+2028 and U+2029 (still valid JSON — consumers and search engines parse the same
  document). Sites rendering any user-supplied text through a schema component should upgrade promptly.

  **`createConversionRoute()` hardening** — behaviour changes:

  - The body-size cap is now enforced on the stream itself, not only on `Content-Length`; a chunked
    request with no header is refused with 413 once it passes `maxBodyBytes`.
  - **Breaking for non-Cloudflare hosts:** `X-Forwarded-For` is no longer used as the rate-limit key by
    default, since off Cloudflare a client can set it freely and mint a new bucket per request. Pass
    `trustForwardedFor: true` when running behind a proxy that overwrites it. Without
    `CF-Connecting-IP` or that opt-in there is no IP and rate limiting is skipped. No change on
    Cloudflare Workers.

  `@getvitops/emdash`: the link/button block (`vitops.actionLink`) drops hrefs with a scheme other
  than `http`, `https`, `mailto` or `tel` (e.g. `javascript:`, `data:`) and renders nothing for them.

  Formats reached: none — no CSS change. Other packages in the `fixed` group: No consumer-facing
  change in this package.

- Updated dependencies [65a13cc]
- Updated dependencies [67e2088]
- Updated dependencies [89265af]
- Updated dependencies [0574388]
- Updated dependencies [c3c1bcb]
- Updated dependencies [0574388]
- Updated dependencies [1a8231d]
- Updated dependencies [779d22e]
- Updated dependencies [0574388]
- Updated dependencies [8d8aad7]
- Updated dependencies [0574388]
- Updated dependencies [1a3e811]
- Updated dependencies [0574388]
- Updated dependencies [dde3df3]
- Updated dependencies [d9f213b]
- Updated dependencies [7f4f50e]
- Updated dependencies [7fd5f8f]
- Updated dependencies [ceb8310]
  - @getvitops/generator@8.2.0
  - @getvitops/utils@8.2.0

## 1.0.0-alpha.0

### Major Changes

- c3c1bcb: **New: the design-system editor, mounted inside the EmDash admin.** `vitopsEmdash({
  designSystemEditor: { config } })` (`config` is your `site.json`, e.g. `import config from
  './site.json' with { type: 'json' }`) adds a `/design-system` admin page mounting
  `<wc-theme-editor>` — the same live token editor `@getvitops/vite`'s dev server has always
  offered, now usable by the client directly, no dev server required. An edit is visible
  site-wide immediately (a runtime `:root` override, served via a new plugin API route and
  `page:fragments`) and — once `site.deployment.repo`/`branch` and a `VITOPS_GITHUB_TOKEN`
  secret are set (see the scaffold's `SETUP.html`) — auto-commits to your `dev` branch, so it
  reaches the git-tracked `site.json` through your repo's normal review path rather than
  becoming a second, unreviewed source of truth. Until that's configured, the live half still
  works; only the auto-commit half is skipped (and says so in the admin page). The save route
  runs the exact same accessibility (APCA contrast) gate `generate()` enforces at build time,
  synchronously, before persisting — nothing non-compliant ever goes live even momentarily.

  Requires `@astrojs/react` + `react` + `react-dom` (already scaffold dependencies, for
  EmDash's own admin) and `@getvitops/core` (added as a new scaffold dependency this release).
  Declares two new plugin capabilities when enabled: `network:request` (for the GitHub
  auto-commit) and `hooks.page-fragments:register` (for the live override) — reviewed once at
  plugin-install time.

  **Breaking for `@getvitops/emdash`**: `vitopsEmdash()`'s `hooks.page-fragments:register`
  capability is now also granted whenever `designSystemEditor` is set, independent of the
  existing `scripts: 'fragments'` option (which governs something unrelated — web-component
  script delivery). No change if you don't use `designSystemEditor`.

  Also new, supporting the above:
  - `@getvitops/generator`: `validateColorContract()` and `buildReverseIndex()` (both
    `/tokens` subpath, Worker-safe) — the monotonicity/contrast gate and the
    `design-manifest.json` reverse-index, each extracted from `generate()`'s `build()` into
    standalone, non-throwing functions. `patchToOverrideCss()` turns a design-system patch
    into the `:root` override `<style>` block. `designSystemPath`/`getAt`/`setAt`/
    `mergePatch`/`formatConfig` moved from `@getvitops/vite` into `@getvitops/generator/config`
    (re-exported from `@getvitops/vite` unchanged) — one "patch a config file's design-system
    subtree" implementation shared by the dev endpoint and the new plugin route. New
    `site.deployment.repo`/`branch` config fields.
  - `@getvitops/utils`: new `/git` subpath — `commitFile()`, a Worker-safe (fetch-only)
    wrapper over GitHub's Contents API.
  - `@getvitops/core`: `<wc-theme-editor>` gains a `save-endpoint` attribute (default
    unchanged — `/__vitops/design-system`) so the same element can target the new plugin
    route instead of the dev-only Vite endpoint.

- 0574388: Bump `emdash`/`@emdash-cms/cloudflare` peers to `>=1.0.0 <2` and `vite-plus` to `^1.0.0`, following
  both projects' GA releases.

  **Breaking for `@getvitops/emdash` consumers on EmDash 0.x**: the peer range no longer admits
  `emdash@0.31.x`/`@emdash-cms/cloudflare@0.31.x`. Upgrade `emdash` and `@emdash-cms/cloudflare` to
  `^1.0.1` first — nothing in `@getvitops/emdash`'s own plugin surface (`admin.portableTextBlocks`,
  the `hooks.page-fragments:register` capability, `definePlugin()`) changed against EmDash 1.0, so no
  code here needed to change, only the declared range.

  The `emdash` scaffold template (`vp create @getvitops:emdash`) picks up several fixes alongside
  the version bump:
  - `tailwindcss`/`@tailwindcss/vite` are now real dependencies — the template selected
    `css.format: 'tailwind'` without installing either, which threw on build.
  - `site.json` now sets `site.icons.sprite: true` plus the full `semantic` list the
    `vitops.actionLink` block's icon picker offers — previously its sprite icons pointed at a file
    the build never generated.
  - `astro.config.mjs` sets `migrations: { runtime: 'check', dev: 'auto' }`, and
    `site-deploy-emdash.yml` runs EmDash 1.0's documented `build → status → apply → deploy → check`
    migration sequence explicitly, rather than relying solely on first-request auto-migration. This
    needs a new GitHub Environment variable, `EMDASH_TARGET_FINGERPRINT` (one per environment),
    which only a human can set — run `emdash migrate --status` against the real deployed database,
    review the printed identity, then `gh variable set EMDASH_TARGET_FINGERPRINT --env <env> --body
    <value>`. Deploys fail clearly on the migration-apply step until it's set.
  - `lint.options.typeAware`/`typeCheck` in the template's own `vite.config.ts` are commented out,
    not deleted: vite-plus 1.0 only honours that option in a project's actual root config, and hard
    errors on it in a nested one (which this file is, sitting inside the `design-system` monorepo).
    Uncomment it once scaffolded into its own repo.

  No config schema changes. `@getvitops/generator` also switches from the `zod/mini` subpath import
  to the standalone `@zod/mini` package (zod 4.5+; same API) and fixes `validateConfig()` silently
  losing the offending key name on an `unrecognized_keys` error (e.g. a typo'd `site.ads` platform
  now names the bad key instead of reporting a bare "Invalid input").

  Also fixed: `vp check`'s `tsconfig-error` for `packages/create/templates/emdash/tsconfig.json`
  (`extends: "astro/tsconfigs/strict"`, unresolvable from inside this monorepo since the template
  has no `node_modules` of its own — a pre-existing, structural gap, newly surfaced as a hard error
  by oxlint 1.85's deeper config discovery, and blocking on every commit since this repo's pre-commit
  hook runs `vp check --fix`). Fixed with a new `scripts/link-template-deps.mjs`, wired as the root
  `postinstall` script: symlinks `astro`/`emdash`/`@emdash-cms/cloudflare` into the template's own
  `node_modules/` (resolved fresh from sibling packages that already depend on them for real, not a
  hardcoded `.pnpm` hash) and writes a minimal `astro:content` ambient shim at `.astro/types.d.ts`
  (the same path `astro sync` would generate for real). Both are gitignored and only ever exist
  inside this monorepo's copy of the template — a real scaffold installs its own real copies instead.
  Considered and rejected first: inlining astro's strict preset (drift risk against astro's own
  evolving default) and making the template a real pnpm workspace member (would change how its
  `@getvitops/*: "latest"` deps resolve locally, which `templates.test.ts` exists to protect).

  **Known gap, not fixed here**: `packages/astro/src/components/container.test.ts` (the
  `AstroContainer`-based render tests) fails to even load under vite-plus 1.0's Vite 8 — direct
  `.astro` imports in a Vitest file need the Astro Vite plugin registered, which nothing in this
  repo's test config actually does (Astro's own docs call for `getViteConfig()`, which doesn't
  compose with vite-plus's own `defineConfig`). A type-level shim
  (`packages/astro/src/components/astro-modules.d.ts`) fixes `vp check`'s type-aware pass, but the
  runtime `vp test` failure for this one file is still open.

### Patch Changes

- Updated dependencies [65a13cc]
- Updated dependencies [67e2088]
- Updated dependencies [0574388]
- Updated dependencies [c3c1bcb]
- Updated dependencies [0574388]
- Updated dependencies [0574388]
- Updated dependencies [0574388]
- Updated dependencies [1a3e811]
- Updated dependencies [2a0a559]
- Updated dependencies [0574388]
- Updated dependencies [dde3df3]
- Updated dependencies [d9f213b]
- Updated dependencies [0f8c018]
- Updated dependencies [3bbb8c3]
  - @getvitops/generator@8.2.0-alpha.0
  - @getvitops/astro@8.2.0-alpha.0
  - @getvitops/utils@8.2.0-alpha.0
  - @getvitops/core@8.2.0-alpha.0

## 0.3.10

### Patch Changes

- Updated dependencies
  - @getvitops/utils@8.1.0

## 0.3.9

### Patch Changes

- @getvitops/utils@8.0.1

## 0.3.8

### Patch Changes

- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies [a84839b]
  - @getvitops/utils@8.0.0

## 0.3.7

### Patch Changes

- Updated dependencies [c0c092b]
- Updated dependencies
- Updated dependencies [2b50f9e]
  - @getvitops/utils@7.0.0

## 0.3.6

**The `vitops.carousel` block now renders `@getvitops/astro`'s `<Carousel />`** instead of emitting
`<wc-carousel>` markup of its own — one implementation, so the block cannot drift from the
component. Two new fields: **Loop** (a toggle; cloning the slides is opt-in now, and `autoplay`
implies it) and **Slide aspect ratio** (default `16 / 9`, which is what keeps slide heights equal
whatever each image's proportions are). Existing carousel blocks keep working; they simply stop
looping unless you tick Loop.

**The `@getvitops/astro` peer range is now `>=6.0.0`**, because `Carousel.astro` does not exist
before it. Upgrade the whole toolchain together — it ships as one version.

### Patch Changes

- @getvitops/utils@6.0.0

## 0.3.5

### Patch Changes

- Updated dependencies
  - @getvitops/utils@5.0.0

## 0.3.4

### Patch Changes

- Updated dependencies [2c890c0]
  - @getvitops/utils@4.1.0

## 0.3.3

### Patch Changes

- Updated dependencies [c6b99e7]
- Updated dependencies [f7bc0a0]
- Updated dependencies [ceed51f]
  - @getvitops/utils@4.0.0

## 0.3.2

### Patch Changes

- Updated dependencies [6e68ace]
  - @getvitops/utils@3.0.0

## 0.3.1

### Patch Changes

- Updated dependencies [20e518e]
- Updated dependencies [9bf975a]
  - @getvitops/utils@2.1.0

## 0.3.0

### Minor Changes

- 04a51d8: New `vitops.actionLink` block: a link or button with optional icons at either end.

  Editors get a label, URL, style (link / button / call-to-action), colour role, new-tab toggle, and
  searchable pickers for a start and end icon. Icons render from the generated SVG sprite, so the
  block needs no JavaScript, and they use the sprite's set-independent aliases — content authored in
  the CMS survives the site changing icon sets.

  Fields are flattened (`label`, `href`, … as siblings rather than a nested object) because Block Kit
  has no object-group element. The icon pickers are comboboxes over the semantic name list for the
  same reason: Block Kit's element union is closed, so a richer icon picker isn't mountable inside a
  block modal today.

- bf453b0: **Breaking:** this package now depends on the toolchain instead of pretending it doesn't.

  It shipped with no `@getvitops/*` dependency at all, on the reasoning that the independence let it
  version separately from the fixed toolchain group. That reasoning stopped being true when the blocks
  started rendering from the generated SVG sprite: `vitops.actionLink` emits
  `<use href="/vitops/icons.svg#icon-menu">`, and those ids only exist if the site's toolchain built
  the sprite with the matching semantic vocabulary. Installed against an older toolchain the block
  rendered an **empty box** — no install-time error, no console warning, nothing to grep for.

  Two changes make the coupling real:
  - **`@getvitops/utils` is a hard dependency**, and `SEMANTIC_ICON_OPTIONS` is now derived from its
    `iconMap` rather than generated into `src/icon-options.ts` by a script. The editor's icon list and
    the sprite's aliases are one source, so they cannot drift. `pnpm gen:icons` is gone; there is
    nothing left to regenerate.
  - **`@getvitops/astro` is a peer** (`>=2.0.0`). It is the integration that emits the sprite into
    `public/`, and it belongs to the site — a hard dependency would let a version mismatch install two
    copies of an Astro integration rather than telling you about it.

  **Migration:** install or upgrade `@getvitops/astro` (and the rest of the toolchain, which moves in
  lockstep) to `2.x` alongside this release. If your package manager reports an unmet peer on
  `@getvitops/astro`, that is this change working — it is the error that replaced the empty box.

### Patch Changes

- Updated dependencies [4756788]
- Updated dependencies [bf453b0]
- Updated dependencies [bf453b0]
- Updated dependencies [bf453b0]
- Updated dependencies [bf453b0]
- Updated dependencies [04a51d8]
- Updated dependencies [bf453b0]
- Updated dependencies [bf453b0]
- Updated dependencies [bf453b0]
- Updated dependencies [feae1a3]
- Updated dependencies [bf453b0]
  - @getvitops/astro@2.0.0
  - @getvitops/utils@2.0.0

## 0.2.3

### Patch Changes

- bb92a14: Docs: import the Astro integration as `vitops`, and document the fourth output format.

  Every example now reads `import vitops from '@getvitops/astro'` and calls `vitops({ … })`,
  including the scaffolded `emdash` template. The default export is unchanged, so this is a
  naming convention in the docs rather than an API change — existing configs that bind it as
  `getvitops` keep working.

  The `@getvitops/generator` and `@getvitops/cli` docs also describe the `design` format, which
  was shipped without a mention in either package's output table: `--format design` writes a
  single `DESIGN.md` and no CSS, so a run that composes it with a stylesheet wants its own
  `--out` (the brief conventionally sits at a repo root, the stylesheet does not).

## 0.2.2

### Patch Changes

- 3b37caa: Fix the plugin descriptor reporting a stale version.

  `@getvitops/emdash@0.2.1` shipped a descriptor whose `version` read `0.2.0`. The value was a
  hand-maintained literal carrying a "keep in sync with package.json" comment; `changeset version`
  bumps package.json and leaves such a literal alone, so the two drifted at release time. A test
  asserts they match, but the release chain built and published without running tests, so nothing
  caught it.

  It's now derived from package.json, which removes the failure mode rather than relying on
  remembering, and the `release` task runs the test suite before publishing.

## 0.2.1

### Patch Changes

- 44de07f: Shared toolchain version + changelogs that reach consumers.
  - **`@getvitops/astro` now shares the toolchain version** (`core`/`generator`/`utils`/`cli`/`vite`),
    so it moves from its own `0.4.x` line onto the group's. The number changes; the package does not —
    install it at the same version as `@getvitops/cli`. It was already being bumped on every toolchain
    release by its dependency updates, and it depends on core, generator, utils _and_ vite, so a
    separate version line cost the same churn while leaving the compatible pairing implicit. The
    lockstep is load-bearing: the generator ships a snapshot of core's CSS + web-component bundles
    while the Astro integration copies the _installed_ core's bundles, so mismatched versions can leave
    the CSS and the components disagreeing.

  - **Every package now ships its `CHANGELOG.md` in the published tarball.** npm does not include
    changelogs by default, so none of this history previously reached anyone who installed the
    packages. Per-package history now reads from `node_modules/@getvitops/<pkg>/CHANGELOG.md`;
    curated toolchain-level release notes live in the repo's root `CHANGELOG.md`.

## 0.2.0

### Minor Changes

- New `vitopsHosting()` export — the hosting seam for EmDash sites. Resolves
  the Astro adapter + EmDash database/storage for a target: `cloudflare`
  (default — `@astrojs/cloudflare`, D1 `DB`, R2 `MEDIA`) or `node`
  (`@astrojs/node` standalone, SQLite file, local uploads). Target precedence
  `HOSTING` env > `options.target` > cloudflare; adapter packages resolve
  lazily (install per target, missing ones fail with install instructions);
  `options.node.database/storage` accept full descriptors (postgres/s3) for
  production Node hosts.
