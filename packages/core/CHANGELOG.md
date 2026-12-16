# @getvitops/core

## 9.0.0-alpha.21

### Minor Changes

- 8d5c6d9: **Segmented tabs.** `<Tabs variant="segmented">` (or `tabs--segmented` on a hand-written `<wc-tabs class="tabs">`) draws the tab list as one joined button bar instead of underlined tabs. `<wc-tabs>` builds it from the existing grouping utilities: the list gets `.group-inline` (`.group-block` when `orientation="vertical"`) and each tab `.bordered`, so corners come from `--br-grouped` and shared borders collapse the same way as any other `.group`. The selected tab is filled (`--tabs-selected-bg`, default `--color-bg-brand-primary-muted`) and keeps the indicator bar; under forced colours it uses `SelectedItem` / `SelectedItemText`. New CSS in all formats (css, bricks, tailwind).

  Also fixed, all formats: vertical tab labels now start-align when the tab button is a centred flex box (the framework's bare-button base is one); `text-align` alone left them centred.

  EmDash's Tabs block gets a matching "Tab style" setting in `@getvitops/emdash`.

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

### Patch Changes

- a2f1077: The theme editor (`<wc-theme-editor>`) no longer lets typography, spacing, layout, pattern or shadow edits differ between light and dark: only colour is per-scheme. An edit made while previewing dark mode now applies to every scheme, as it would after saving to source. Overrides an earlier version stored in the browser for dark mode only are discarded on load. Editor bundle only; no generated CSS changes in any format.
- 8544f64: **Fixed (all formats)**

  - **The selected tab's indicator shows again in forced-colors mode.** With the segmented-tabs change, the underlined look's selected-tab rule outranked the forced-colors override, so in Windows High Contrast the selected tab's bottom border flattened to `CanvasText` like every other tab's. The selected tab was still underlined, but its `Highlight` border was gone. The override now uses the same selector and wins.

- 8d5c6d9: **`<wc-tabs>` layout fixes** (all formats: css, bricks and tailwind).

  - Inactive panels no longer push the selected one down. They are `hidden="until-found"`, which keeps the box in the flow, so each one's block padding stacked above the active panel; a hidden panel now has no padding.
  - The tab list no longer shows a vertical scrollbar. The rule under the tabs is now an inset `box-shadow` rather than a border the tabs overlapped with a negative margin; forced-colors mode gets a `CanvasText` border instead.
  - The keyboard focus ring on a tab is square, matching the indicator under it, instead of a rounded box on a straight bar.
  - A panel's first visible block no longer takes a rhythm gap after the heading that the upgrade hides.

  No markup or API change.

## 9.0.0-alpha.20

### Patch Changes

- 5a1892d: **`<wc-entries>`: the wide table no longer collapses code-only columns to one character (all formats).** Inline `<code>` uses `overflow-wrap: anywhere`, which shrinks its min-content to a single character, and the generated `.entries__table` sizes its columns from min-content: a column holding only code (the row titles, file paths) was squeezed to one character a line while a prose column took the room. In wide mode the row titles no longer wrap, every other column has a floor (`--entries-column-min`, default `6em`), and the wide projection scroller now scrolls instead of overflowing the page if the floors don't fit. No markup or config change needed.

## 9.0.0-alpha.19

### Minor Changes

- cef8d14: Three gaps found by running page-building prompts through an agent against a scaffolded site.

  - **Pricing says which plan is recommended (astro, emdash, core: all formats).** A featured plan was only styled differently, so nothing told a screen-reader or colour-blind visitor which plan was recommended. A featured plan's heading now carries a screen-reader-only "(recommended)" (translated). Plans also take an optional `badge` ("Most popular"), shown above the name as a `.badge` in a new `.pricing-card__badge`; with a badge, the hidden text is dropped. `vitops_pricing` gains a **Badge** field per plan, empty by default: no plan shows a badge until an editor writes one.
  - **`.media--reverse` and `.media--stack` (core: all formats).** `--reverse` puts the figure at the inline end (alternate it for a zig-zag list). `--stack` drops the body below the figure when both do not fit, with no breakpoint (`--media-body-min`, default 20rem). Together, the figure still sits on top once stacked.
  - **Placeholder images content can name (create).** The emdash template also ships its wireframe placeholders under `public/placeholder/`, so seed content and block image fields can use `/placeholder/wireframe-600x400.svg`. The `src/assets/placeholder/` copies stay, for templates to import. Existing sites can copy the folder in.

- 7a845cc: **`<wc-image-compare>` no longer shifts the page when it upgrades.** Its no-JS fallback stacked the two images, twice the height of the slider, so the content below jumped when the element registered (0.06 of the layout shift on the toolchain's own audit page).

  - **Core (all formats):** `splitter.css` adds `.image-compare__switch`. Put a `<div class="image-compare__switch" role="radiogroup" aria-label="…">` holding two labelled radios (`value="before"`, `value="after"`, one shared unique `name`) after the slotted images, and without JS the images share one frame while the radios choose which is visible. The switch is unslotted, so the upgraded element never renders it. Markup without a switch keeps the stacked fallback unchanged. An engine without `:has()` keeps the stacked fallback too, with the switch hidden.
  - **EmDash:** `vitops_imageCompare` renders the switch, labelled with its before/after label fields (see `block-locale-defaults` for those fields' new empty defaults).
  - **Astro:** a new `compareShow` UI string (en "Show", fr "Afficher") names the switch's radio group.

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

- 7a845cc: **Fixed: a looping or autoplaying `<wc-carousel>` no longer scrolls the page.** Positioning itself on its first real slide, autoplay, the fallback prev/next buttons and the dots used `scrollIntoView`, which scrolls every scrollable ancestor, the page included. A carousel partly below the fold pulled the window down on load (a 0.2 layout shift in the toolchain's own audit) and again on every autoplay tick. They now scroll the carousel's track and nothing else. Web components only: no CSS changed, so no stylesheet format is affected.
- 7a845cc: **`<wc-config-preview>` waits for the first edit.** It rendered once on page load, which downloaded the in-browser generator on every visit only to repeat the values the page already showed. It also made a refused first edit (a contrast failure, say) look applied, because a refusal keeps the last good CSS and that CSS was the page-load render's. It now renders on the first edit, as `<ConfigPreview>`'s docs already said. Web components only: no CSS changed.
- c89d420: Dependency refresh. **No pattern CSS changes and no colour changes (no format affected):** the generated CSS and tokens are byte-identical before and after, for both the css and tailwind formats.

  - **`@getvitops/core`**: the bundled CSS anchor positioning polyfill moves to `@oddbird/css-anchor-positioning` 0.10.2. It is loaded only on browsers without native anchor positioning, and now also handles constructed stylesheets, shadow roots and fixed-position elements. The web components' inline styles are minified by cssnano 10, which writes the same rules shorter (`#0000` for `transparent`, merged selectors and shorthands).
  - **`@getvitops/utils`**: colour maths moves to `colorjs.io` 0.7 (from 0.5), and `sharp`, `postcss` and `postcss-selector-parser` move to their latest minor or patch releases. A colour with no hue still maps to hue 0, as before.
  - **`@getvitops/generator`**: `@iconify/utils` 3.1.8.
  - **`@getvitops/emdash`**: `sanitize-html` 2.18.

  No code changes are needed in a site.

## 9.0.0-alpha.18

## 9.0.0-alpha.17

### Minor Changes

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

- f25e0dc: **`site.campaigns` can file a signup as a contact in the client's own address book, for clients with no campaign tool.** Three new providers: `google-contacts` (one contact group per list), `microsoft-365` (one contact folder per list, in one mailbox) and `zoho-contacts` (the standalone Zoho Contacts app; contact only, see below). Same opt-in gate and `lists` map as Zoho Campaigns and SendFox. One provider per site.

  **Added**

  - `site.campaigns.provider: "google-contacts" | "microsoft-365"`, with `lists.<key>.googleContacts.group` / `lists.<key>.microsoft365.folderId`, and a required `site.campaigns.microsoft365 = { tenantId, mailbox }` block for Microsoft 365. `validateConfig` names a missing block or id.
  - **They keep no unsubscribe state.** An address book has no unsubscribe, so honouring a request is by hand; the notification email says so on every signup.
  - `vitops campaigns connect` (sign-in or token, written to every worker as Worker secrets) and `vitops campaigns setup` (creates the group/folder behind each list with no id yet and records it; create-only). `vitops campaigns check` covers the new providers. `vitops setup all` gains `campaigns` and `campaign-lists` steps, skipped without `site.campaigns`.
  - The emdash template's `api/track.ts` now passes `site.campaigns` to `createConversionRoute()` — it was never wired, so a scaffolded site subscribed nobody. Existing sites need the same two edits (`campaignsCredentials()` and the `campaigns` option). The Astro integration now warns at build when `site.campaigns` is set and no route answers `/api/track`.
  - The privacy policy names Google Contacts / Microsoft 365 as processors when they are the provider.

  **Microsoft 365 needs a scoped app.** It uses app-only credentials, and `Contacts.ReadWrite` as an application permission reaches every mailbox in the tenant. Restrict the app registration to the one mailbox; `vitops campaigns connect` prints how.

  **Zoho Contacts does not group.** Zoho's public API accepts no category membership (probed live on a Canadian account), so each list's label is recorded in the contact's `notes` and the client groups by hand. `site.campaigns.zohoContacts = { dataCenter: "com" | "ca", book: "org" | "personal" }`; `book` has no default because `org` contacts are visible to every user in the Zoho organization. Only the `com` and `ca` data centres are accepted (other hosts unverified). Credentials: `VITOPS_ZOHO_CONTACTS_CLIENT_ID` / `_CLIENT_SECRET` / `_REFRESH_TOKEN`.

  **Not included:** Zoho Mail (its group API manages organization distribution lists, not contacts).

  No CSS changes. No consumer-facing change to `@getvitops/core`, `@getvitops/vite` (lockstep bump only).

- b4763a7: **Web components speak the page's language (English and Canadian French).** Every visitor-facing string a `<wc-*>` element writes or announces (button names, live-region announcements, status messages, the spam-check notices) now comes from one catalog keyed by message id, chosen by the nearest `lang` attribute and then `<html lang>`. A page in `fr` or `fr-CA` gets French; anything else gets English, exactly as before.

  - **English output is unchanged**, string for string.
  - **Author labels still win.** An attribute such as `copied-label`, `add-label` or `empty-text` overrides the catalog, as it always overrode the English default.
  - **The browser's language is not used.** A French page read in an English browser still speaks French, because the text around it is French.
  - `<wc-range>` formats its output in the page language instead of the browser's.
  - Other languages: `registerMessages('es', { … })` in `utils/i18n.ts` adds a catalog; missing keys fall back to English.

  The French wording has been reviewed by the toolkit, not a translator: a client launching in French should have a fluent reader check it.

  Affects the JS bundles only; no CSS, so no format is affected. Other fixed-group packages: no consumer-facing change.

- 173ce4d: Text an editor wrote now gets body-sized headings and list markers.

  **`@getvitops/core`** (CSS, all formats): new `.longform` pattern for the wrapper of a post body or any Portable Text field.

  - A direct `h2` child takes a section-heading size (`--longform-h2-size`, default `--text-2xl`) instead of the page-title size of the `title` role.
  - A list with no class gets its markers back (`disc`, `decimal`, nested `circle`), which Tailwind's preflight removes in the tailwind format.
  - A block inside the wrapper (cards, steps, a nav) keeps its own type and lists.

  **`@getvitops/emdash`:**

  - `<VitopsContent>` adds `.longform` to each plain run of blocks, so a page body's `h2` is smaller than before. Pass `longform={false}` to keep the old sizes.
  - The generated legal pages carry `.longform` too.

- 89f9699: A sub-navigation bar.

  **`@getvitops/emdash`:**

  - `vitops_nav` gains the layout "Sub-navigation bar": the block's heading becomes the section name inside a `<nav class="subnav">`, followed by the menu's top-level links in a row.
  - A new "last link at the far end" toggle pushes a call to action to the right.
  - On a bilingual site, `vitops_nav` now reads the page's language copy of its menu, falling back to the default language's.

  **`@getvitops/core`** (CSS, all formats):

  - New `.subnav` and `.subnav--end`.
  - Fix: `.navlist` items no longer take `.rhythm`'s `li + li` top margin. In an inline navlist inside a rhythm flow, every link after the first used to sit a few pixels lower.

- c626507: `<wc-color-scheme-toggle>` can be a dropdown, and can drop its text, so it fits a phone header.

  - **`variant`**: `group` (default, the segmented buttons as before), `menu` (a dropdown) or `auto` (dropdown while the nearest container is narrower than 30rem, the group above, the same hand-over `<SiteNav>` tiers use; move it with `display` on `::part(group)` / `::part(menu)`). The dropdown is a native `<select>` over an icon trigger, so phones get their own picker and keyboards get arrow keys. Chromium's picker also shows an icon per option; other engines show their plain native picker.
  - **`labels`**: `auto` (default, text from 400px as before), `visible` or `hidden` (icons only).
  - **Fixed:** below 400px the button text was `display: none`, which left the buttons with no accessible name. It is now visually hidden instead, so it still names the button; `labels="hidden"` also adds a `title`.
  - The pre-upgrade reserved box has a size for each form (`--color-scheme-toggle-reserve-inline` still overrides). All formats (the rule lives in `patterns/color-scheme-toggle.css`).
  - The Bricks element exposes both options, and the EmDash template header now uses `variant="auto"`.

  Defaults reproduce the previous output. No consumer-facing change in the other packages of the fixed group.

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

- 2a2cd07: **A form's spam check no longer promises a send the server will refuse.** The widget said "the form will be sent without it" when its check could not load, while the template's `/api/track` route required a token, so the visitor's submit was refused after being promised. (CSS: no change, all formats; the retry button reuses the existing `.link` class.)

  **`@getvitops/config` / `@getvitops/generator`.** New `site.security.turnstile.required` (default `true`): the single switch for whether a post with no valid token is refused.

  **`@getvitops/core`.** `<wc-turnstile>` takes `required`, `contact-phone` and `contact-email`. A required check that cannot load or errors keeps the submit held and says "The spam check could not load, so this form cannot be sent right now", with a **Try again** button and the phone and email as `tel:`/`mailto:` links (each validated before it becomes a link). Without `required` the previous behaviour stands: a failed check releases the submit and says so. `holdSubmit` gains a `required` state and `contactLinks` is new, both in `utils/turnstile`.

  **`@getvitops/astro`.** `<ContactForm>` renders `required` and the organization's phone and email (from `organization`, falling back to its primary location) from `virtual:getvitops/head`, which gains `turnstileRequired` and `turnstileContact`; a `turnstileRequired` prop overrides it per form. `site.security.turnstile.required: false` renders the widget without `required`.

  **`@getvitops/create`.** The EmDash template's `/api/track` route passes `site.security.turnstile.required ?? true` instead of a hard-coded `TURNSTILE_REQUIRED = true`, so the route and the form's message cannot disagree. To keep the old no-JS submit, set `site.security.turnstile.required` to `false` in `vitops.json` and delete nothing else.

  **`@getvitops/utils`, `@getvitops/cli`, `@getvitops/vite`.** No consumer-facing change in these packages.

- 2a2cd07: **A global `[hidden]` rule, form notices that survive vertical rhythm, card icons, an entry-page helper and a way to say "this lint finding is deliberate".**

  **`@getvitops/core`: `[hidden]` always hides (css/bricks formats only; tailwind already had it from preflight).** `global.css` now carries `[hidden]:where(:not([hidden='until-found'])) { display: none !important }` in `vitops.base`. Important declarations invert layer order, so no component `display` can override it. The per-pattern patches for the same bug are deleted from `consent.css`, `banner.css` and `stepper.css`; `hidden="until-found"` still works. `tree.css` keeps its own rule (it animates block-size). **Migration:** none; delete any `[hidden]{display:none}` you added beside a framework component. New `.card__icon` (`--card-icon-size`, `--card-icon-color`), all formats.

  **`@getvitops/astro`.** `<ContactForm>` renders its `#form-sent` / `#form-error` notices after `</form>`, so `.rhythm` spacing on the form no longer inserts a gap above a hidden notice and the page does not jump when one appears. No change to the ids or the `role` attributes.

  **`@getvitops/emdash`.** `vitops_cards` rows gain an `icon` field (a sprite icon name, picked from the same list as other icon fields) rendered above the eyebrow and title. New `loadEntry(Astro, collection, slug)` and `loadEntryPage(Astro, collection, slug, { notFound })` in `@getvitops/emdash/astro`: query, response tagging and the 404 rewrite in the one order that works (the cache hint is set before a miss, so publishing a missing entry purges its cached 404). The scaffold's routes use them. **Migration:** none; hand-written routes keep working.

  **Forms: a `radio` field kind, and a tone makes a card.** `<ContactForm>` and the `vitops_form` block accept `type: radio` (the editor's "Choose one (buttons)"): a fieldset of radios sharing one name, `required` applied to the group, with a dot indicator (`.custom-check__indicator--dot`, new in `forms.css`, all formats). A radio group with no options degrades to text, like a select. The privacy-policy template (`formTemplateFromBlock`) reports it as a select. `vitops_form` with any `tone` set (including `neutral`) now carries `tone tone--tint`, so it takes the card's padding and edge; before, `neutral` painted nothing and the card look never applied. A form with no tone stays the bare stack. **Migration:** a site that patched padding onto `.form-block.tone` can drop the patch.

  **Robots, deploys and the cutover.** On an EmDash site `vitops()` no longer writes `public/robots.txt` (EmDash serves its own, following each database's `staging` setting) and warns when one exists, because a static file is served before any route and pins one answer into both the production and stage workers. `vitops setup domain --check` now fetches `/robots.txt` and the home page and warns when the config, the file and the robots meta disagree, and lists the zone's `A`/`AAAA`/`CNAME` records at the target hostname with which to delete at cutover and which (`MX`, `TXT`) to keep. It only reads DNS, and says "zone not in this account yet" rather than failing when the zone has not arrived. `site-deploy-emdash.yml` gains a preflight before the migration step: with `EMDASH_TARGET_FINGERPRINT` empty it fails up front with the exact `gh variable set` command and the fingerprint the inspect step found. New in `@getvitops/utils`: `robotsDisagreements`, `listHostRecords`, `planHostConflicts`.

  **`@getvitops/generator` and `@getvitops/cli`: `vitops lint` exemptions.** `vitops-lint-ignore` in any comment (`<!-- -->`, `/* */`, `//`) skips findings on that line and the next; `vitops-lint-ignore-file` skips the file; new optional `site.lint.ignore` (file globs) and `site.lint.allowClasses` (class names the site defines itself) in the config. Until now only a CSS rule could be exempted, so a deliberate exception meant turning the linter off. Exemptions are honoured under `--strict`; whether suggestions fail CI stays a choice the site makes.

  No consumer-facing change in `@getvitops/vite` and `@getvitops/config` beyond the fixed-group version bump.

### Patch Changes

- e3dcd13: **Server-side Google Ads uploads now honour the visitor's `marketing` choice.** `createConversionRoute({ googleAdsOffline })` used to upload whenever a click id was on the `_ac` cookie. The decision to report is now one pure function, `planAdUpload`, and it reads the same `vitops_consent` cookie the banner wrote.

  **Behaviour change**

  - A visitor who **declined** `marketing` is never reported to Google Ads, even when a stale `_ac` cookie is still present. The notification email says so ("Not reported to Google Ads: the visitor declined marketing cookies."), so a client can tell why a paid lead is missing from the ad account.
  - A visitor who **granted** it, or was **never asked**, is reported as before. A site with no consent banner is unaffected: a click id on `_ac` already shows the capture script passed the site's own gate.
  - Every other skip (organic visit, no credentials in local dev, no `conversionActionId` for the event) stays quiet, as it was.

  **Added**

  - `@getvitops/utils/notify`: `planAdUpload()` with `AdUploadPlan`, `AdUploadPlanInput` and `AdUploadSkipKind`. It returns `{ enabled }` or `{ enabled: false, skip, skipKind }`, in the same shape as `planCrm` and `planNotifications`.
  - `@getvitops/utils/tracking`: `readMarketingConsent(cookieHeader)` (`'granted' | 'declined' | 'unasked'`), plus `CONSENT_COOKIE` and `CONSENT_COOKIE_VERSION`. It is Worker-safe and mirrors `@getvitops/core`'s consent store without importing the DOM runtime. An unreadable, tampered or future-version cookie reads as `unasked`, never as a grant.
  - `@getvitops/core`: a test pins the consent cookie name and version to the values the server reader expects. No runtime change.

  No new Google Ads API surface in this change: the API version and Enhanced Conversions are separate work.

  Affects the server route only; no CSS, so no format is affected. Other fixed-group packages: no consumer-facing change.

- 192f15b: **The design-system editor's git sync no longer targets a `dev` branch a prod-first site doesn't have.** With no `site.deployment.branch`, the sync committed to `dev`, which only exists on the older `dev → main` flow, so every client edit on a prod-first site warned "sync failed". It now commits to `dev` when `site.environments.dev` exists and to `main` otherwise; an explicit `site.deployment.branch` still wins. Only a worker built for `production` commits now: `designSystemEditor` takes a `siteEnv` (the scaffold passes `VITOPS_SITE_ENV`), and a stage worker keeps an edit live there with a warning instead of pushing a rehearsal edit to `main`. A site scaffolded earlier passes no `siteEnv` and behaves as before. (`@getvitops/emdash` and the `site.deployment.branch` description in `@getvitops/config`; no CSS change. No consumer-facing change in core, generator, utils, cli, vite or astro, which are bumped only by the fixed group.)

  **`loadEntry` and `loadEntryPage` now type `entry.data` per collection.** Both resolved the collection to `string`, which made `entry.data` `unknown`, so a scaffolded route reading `page.data.title` failed `astro check`. They are generic over the collection name again, as a direct `getEmDashEntry('pages', …)` call is.

  **`generate()` no longer rewrites an output file whose content is unchanged.** A dev server watches the output directory, and rewriting every legal document on startup fired change events that made Astro's dev server restart mid-startup, which on some runs left `vitops emdash prepare-db` waiting until its timeout. (`@getvitops/generator`; no CSS change.)

- 2a2cd07: **Legal pages are generated by the platform on EmDash, and each carries a review state an admin can clear.** (No CSS change; all formats unaffected.)

  **`@getvitops/emdash`.** New `vitopsEmdash({ legal: true })` (or `legal: { config }`). It adds a **Legal pages** admin page and a dashboard widget listing every document enabled in `site.legal` with its status: _not reviewed_, _reviewed {date}_ or _changed since review_. **Mark reviewed** (admin only, `plugins:manage`) stores a SHA-256 of the document body, so editing the config so the text differs takes the mark off again, and the server refuses a review of text that changed after the reviewer opened it. New in `@getvitops/emdash/astro`: `resolveLegalDoc(config, slug)`, `<LegalPage document={…}>` and `LEGAL_TAG`. The page shows a warning notice until reviewed, then a quiet "Last reviewed {date}" line, and carries `data-legal-review="pending|changed|reviewed"`. `designSavePurge()` now also purges the `legal` tag when a document is marked reviewed.

  **`@getvitops/generator`.** New Worker-safe subpath `@getvitops/generator/legal` (`renderBody`, `renderBodyNodes`, `enabledDocs`, `LEGAL_PATHS`, the review-notice constants). Consistency fixes that change generated text, in every format that writes legal documents: **the terms and the cookie notice used to print the privacy policy's date**, so a terms page could say it was updated when only the policy had been. Each document now prints its own (`site.legal.termsOfService.lastUpdated`; new `site.legal.cookieConsent.lastUpdated`), a document without one prints none, and all four use one long format (`November 12, 2026`, not `2026-11-12`). Contact emails and provider privacy URLs are now links in all four documents. **Migration:** none required; set `site.legal.cookieConsent.lastUpdated` to date the cookie notice.

  **`@getvitops/utils`.** `@getvitops/utils/content` also exports `nodesToHtml`, so Worker code can render a content tree without the parse5-backed barrel. `vitops audit` reports each page's `data-legal-review` (a warning, never a failure); new `legalReviewFromHtml`.

  **`@getvitops/cli`.** `vitops setup domain --check` fetches the site's enabled legal pages and warns about any that are not reviewed.

  **`@getvitops/create`. Breaking for new scaffolds only.** The emdash template no longer seeds placeholder `/privacy`, `/terms` and `/cookies` pages: `[...slug].astro` renders them from `site.legal` (an EmDash page at the same slug still wins), `vitops.json` enables all four documents with a placeholder contact email and canonical domain, and `footer-legal` gains `/accessibility`. **Migration for an existing site:** none required; to adopt, delete the seeded pages, enable the documents in `site.legal`, pass `legal: true` to `vitopsEmdash()` and add the `resolveLegalDoc` fallback from the template's `[...slug].astro`.

  **`@getvitops/skills`.** The `emdash-content-and-deploys` and `vitops-privacy` skills describe the generated legal pages and the review state instead of the paste step.

  No consumer-facing change in `@getvitops/core`, `@getvitops/vite`, `@getvitops/astro` and `@getvitops/config` beyond the fixed-group version bump.

- 2a2cd07: **Onboarding a site is one command, with credentials minted instead of pasted.** (No CSS change; all formats unaffected.)

  **`@getvitops/cli`.** Set `VITOPS_CF_BOOTSTRAP_TOKEN` to a Cloudflare token whose only permission is "API Tokens: Edit" and every command that writes to Cloudflare mints a one-hour token with every scope it needs, uses it as `CLOUDFLARE_API_TOKEN` (so `wrangler login` is no longer required) and revokes it when the run ends, including on a failed exit. `vitops setup hosting` uses the same token to mint the CI token (Workers, D1 and R2 edit, plus zone read, routes and email-sending read once the zone exists) and stores it as the `CLOUDFLARE_API_TOKEN` repo secret; `--refresh-token` mints it again after the zone arrives. Without a bootstrap token nothing changes: an existing `CLOUDFLARE_API_TOKEN` is used and the CI token step stays `blocked`, now naming both ways out. Repo secrets are passed to `gh` on stdin, not argv.

  `vitops setup all` now runs repo, hosting, Turnstile, sender email, CRM, search, ads and a domain check in one pass, each as its own process so one failure cannot stop the rest. A step that is waiting for something that arrives later (the client's zone joining the account, the first deploy) is the new **`deferred`** outcome: it never blocks, the run exits 0, the summary lists each with what releases it, and rerunning resumes. This matters when we take over a client whose site still lives on its domain. New: `vitops setup email`, `vitops setup crm`, and `vitops crm connect`.

  `vitops crm connect --provider bigin|jobber|hubspot` signs the client's CRM in (Zoho Bigin and Jobber through a browser redirect to `127.0.0.1:8976` against the agency's own OAuth app; HubSpot from a private-app token) and writes the credentials as Worker secrets to production and, when it exists, stage. `--check` reports which secrets each worker holds. The OAuth scopes in `CRM_SCOPES` have not been exercised against a live account; verify them when the agency apps are created.

  `vitops setup turnstile` writes the widget secret to every worker the site has, instead of only the one `wrangler` happened to target, and extends an existing widget that lacks a hostname (hostnames are only ever added) instead of telling you to edit it in the dashboard. `vitops email setup --write-from` proposes `noreply@send.<domain>` for a site with no sender, onboards it and writes `site.notifications.email.from`, which the template's magic-link sender now reads too. `setup domain` judges robots as the site will actually serve it, so a site still on its default host is no longer reported as indexable.

  **`@getvitops/utils`.** New in `./hosting`: `planToken`, `mintToken`, `revokeToken`, `listPermissionGroups` (Cloudflare token minting; a permission group Cloudflare no longer names that way is reported, not guessed), `putWorkerSecret(s)`, `listWorkerSecretNames`, `deferredSteps`, `patchEmailFrom`, `patchCrm`. `StepAction` gains `deferred` in the hosting and email planners; `findZoneForHost` reports `absent: true` for a zone that is simply not in the account. `./turnstile` gains `addWidgetDomains` and an `update` plan step. `./email` gains `proposeSender`. `ExecImpl` accepts an `input` for stdin.

  **`@getvitops/create`.** The EmDash template's `cloudflareEmail({ from })` reads `site.notifications.email.from` from `vitops.json`. `SETUP.html` and the `setup` skill describe the one-pass flow, minted tokens and the `deferred` outcome.

  **`@getvitops/generator`, `@getvitops/astro`, `@getvitops/core`, `@getvitops/vite`, `@getvitops/config`.** No consumer-facing change in these packages.

- 2a2cd07: **An EmDash site is now prod-first: one production worker from day one, an optional stage worker pulled from it, and no `dev` branch.** (No CSS change; all formats unaffected.)

  Existing sites keep working unchanged: the reusable workflows were only added to, `site-*-dev` workflows stay, and every change below is gated on a new field or on the new template.

  **`@getvitops/generator` / `@getvitops/utils` / `@getvitops/astro` (config).** `site.environments.<env>` gains `defaultUrl` (the worker's own `workers.dev` hostname) and `onDomain`. `url` is now documented as the **target** domain, which a site may name before it controls it. With `defaultUrl` set and `onDomain` not `true`, the environment is served from `defaultUrl`: canonical URLs, the sitemap line in `robots.txt`, `vitops search notify` and the image origin use it, and robots is forced to `noindex,nofollow`, so the new site never competes with the one it replaces. A config with no `defaultUrl` resolves to `url` exactly as before. New Worker-safe helpers in `@getvitops/utils/url`: `environmentOrigin`, `environmentRobots`, `isOnDefaultHost`.

  **`@getvitops/cli`.**

  - `vitops setup hosting` (prod-first) creates the production D1 and R2, pins the D1 `database_id` in `wrangler.jsonc` (what `emdash migrate` needs before the first deploy), and records the account's `workers.dev` hostname as `environments.production.defaultUrl`. It no longer sets `DEV_D1_ID`.
  - `vitops setup repo` pushes `main` only, makes it the default branch and creates an open `production` environment; `--require-approval` gates it on the admins. The static template and any project with `.github/workflows/deploy-dev.yml` keep the `dev → main` behaviour (detected from that file).
  - New `vitops setup stage`: creates `<name>-stage` D1 and R2, adds `environments.stage` (noindex), writes `deploy-stage.yml` and `sync-stage.yml`, creates the `stage` GitHub environment and `STAGE_D1_ID`, and copies production in only when it just created the empty database. Nothing existing is wiped.
  - New `vitops emdash wrangler --env stage` (replaces the template's `scripts/build-dev-wrangler.mjs`); it refuses without a stage database rather than binding production. `vitops emdash db copy|snapshot|guard-dev|mark-synced` take `--target stage` (`guard-stage` is an alias); `dev` stays the default so existing workflows are unchanged. The copy guard accepts `*-stage` beside `*-dev` and `*-rehearse-<digits>`.
  - `vitops setup turnstile` covers the production domain, `stage.<domain>` and both `workers.dev` hostnames up front, so the widget needs no edit at cutover.

  **`@getvitops/create`. Breaking for new scaffolds only.** The emdash template ships `ci.yml` and `deploy.yml` (push to `main`) instead of `deploy-dev`, `deploy-prod`, `promote`, `backmerge` and `sync-dev`; drops `scripts/build-dev-wrangler.mjs`, the `promote` skill and `deploy:dev`; adds `deploy:stage` and `init:stage`; declares `production` as its only environment; and builds with `siteEnv: process.env.VITOPS_SITE_ENV ?? 'production'`. **Migration for an existing site:** none required; to adopt prod-first, delete the dev workflows, run `vitops setup stage` if you want a stage worker, and pass `siteEnv` as above. `SETUP.html` describes both flows.

  **Reusable workflows.** `site-deploy-emdash.yml` takes `site-env` (`stage` builds with `VITOPS_SITE_ENV=stage`, writes the stage config and deploys it) and reads the image origin from `defaultUrl` while an environment is on its worker hostname. New `site-sync-stage.yml`.

  **Known gap, not changed here:** `site.deployment.branch` still defaults to `dev` for the design-system editor's commit-back; a prod-first site has no `dev` branch, so set it explicitly.

  No consumer-facing change in `@getvitops/core`, `@getvitops/vite` and `@getvitops/config` beyond the fixed-group version bump.

- eb59ed1: **Added the `vitops-ux-laws` skill: the Laws of UX as a reference for judging a design.** An agent loads it when asked whether a design is good or usable, when a decision has no answer in the design system, or when asked for a deliberately unconventional design and it wants to know what that costs users. It is not a step in ordinary styling work and never sends an agent back to re-question a framework pattern. A departure from a law is reported as a trade-off, never enforced. `laws.md` lists all thirty laws with what each applies to and which toolkit pattern already embodies it.

  - `DESIGN.md` (the `design` format only) gains one line in its Do's and Don'ts pointing at lawsofux.com.
  - `vitops-design-system` (shipped in `@getvitops/cli`) gains one line pointing at the skill.

  No CSS change in any format. No consumer-facing change in `@getvitops/core`, `@getvitops/config`, `@getvitops/utils`, `@getvitops/vite` or `@getvitops/astro`.

## 9.0.0-alpha.16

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

- e34884e: **Added the `.logo` primitive: one brand mark, an image and a name.** Placement-agnostic, so it works in a `.logos` row, a marquee, a banner, a tile or a footer.

  - **CSS (`patterns/logo.css`, all formats):** `.logo` > `.logo__mark` + `.logo__name`. Stacked by default; `.logo--row`, `.logo--overlay` (name z-stacked on the mark), `.logo--name-first` (visual order only, DOM order never changes), `.logo--fill` (a wordmark takes its parent's width) and `.logo--tooltip` (name revealed on hover or focus; Escape dismisses it through `deferred.js`). A responsive row is the existing `sm-`/`md-`/`lg-flex-row` utility, so it follows the nearest container.
  - **`@getvitops/astro`:** `<Logo name image nameDisplay layout rowFrom nameFirst fill height href />`. `name` is always required; `nameDisplay` (`visible` | `hidden` | `tooltip`) decides where the accessible name comes from so it is never read twice (`hidden` is for wordmarks: the alt is the name).
  - **`@getvitops/emdash`:** new `vitops_logo` block. `vitops_logos` now renders each entry through `<Logo>` and gains a per-entry `nameDisplay` (default `hidden`, which is what image entries did before), a block-level name position and a responsive breakpoint.

  **Migration:** none. Existing `vitops_logos` content renders as before; bare `img` and `.logos__name` markup keeps working. The only markup change is that a linked entry's `<a>` now carries `class="logo"`.

  No consumer-facing change in `@getvitops/config`, `@getvitops/utils`, `@getvitops/cli` or `@getvitops/vite`.

## 9.0.0-alpha.15

### Minor Changes

- 799c145: Web components now load on demand: a page downloads only the `<wc-*>` elements it uses.

  `elements.js` was one 95KB bundle that registered every element, so a page with a single `<wc-copy>` still downloaded the carousel, the tree and the combobox (Lighthouse: 70KB, 75%, unused on a typical home page). Each element is now its own module under `elements/<tag>.js`, and a new `loader.js` scans the page for undefined `wc-*` tags, imports those (plus each class's `static dependencies`, for example `wc-gallery` needs `wc-carousel`), and keeps watching for tags added later. Late upgrade is safe because the pre-upgrade state is the tier-2 no-JS fallback. A page with one Lit element downloads about 11KB gzipped instead of about 38KB. Prerendered pages also get `modulepreload` hints for the elements they use, so the loader, the element and Lit load in parallel.

  - **`@getvitops/astro`:** `<Head />` loads `loader.js` by default. `vitops({ componentLoading: 'eager' })` keeps the single `elements.js` (which now loads every element at once, with no observer). All formats.
  - **`@getvitops/emdash`:** `fragments` mode follows the same default; `vitops_emdash({ elements: 'eager' })` opts out.
  - **`@getvitops/generator` (Bricks):** unchanged behaviour. The theme still enqueues `elements.js`, a builder re-renders markup constantly, which is the hardest case for an observer. The generated `dist/` now carries `elements/` and `chunks/` beside it.
  - **`@getvitops/core`:** the shared-chunk folder `polyfills/` is renamed `chunks/` (it holds Lit and shared helpers, not polyfills). **Breaking only if you import `polyfills/*` directly**; nothing documented does. `@getvitops/core/elements` still resolves to the eager entry. `wc-consent`, `wc-stepper`, `wc-config-form`, `wc-color-field` and `wc-config-preview` keep their own entries and are not touched by the loader.
  - **Custom elements added by a site** (their own `wc-*` tags) are ignored by the loader, so they never 404; load them yourself.

### Patch Changes

- 0e2f557: `.animate-view` no longer leaves a tall element partly faded on the first screen (all formats).

  The default window is timed off the element's midpoint, so the taller the element, the later it finished. A 534px card row at the top of a 1280×720 page sat at 68% opacity until the page was scrolled, and axe reported its text at 2.9:1 (the scaffolded site's `/landings/showcase` failed its audit for this). The window's start and end are now capped at 30vh and 45vh from the element's leading edge (`--anim-start-cap`, `--anim-end-cap` to change them), so a tall element completes once a reasonable slice of it is on screen. An element shorter than about 40vh never reaches a cap and keeps its timing, so small cards and tiles are unchanged. Composed journeys (`*-journey`) keep the midpoint start.

- 73a332c: `<wc-color-scheme-toggle>` no longer shifts the page when it upgrades (all formats).

  The element is `display: none` until it upgrades and then renders a ~248px three-button group, which squeezed the brand and nav beside it and pushed everything below down: CLS 0.21 on the scaffolded site's mobile home page, from this alone. While scripting is enabled and the element is not yet defined, its box is now reserved (15.5rem by 2.3125rem, the English labels; `--color-scheme-toggle-reserve-inline` / `-block` resize it for other languages or styles). Without scripting nothing is reserved, so there is no permanent gap. On the scaffolded site CLS goes from 0.21 to 0.000 on `/`, `/contact`, `/privacy`, `/terms` and `/cookies`, and from 0.284 to 0.045 on `/blocks`.

- 8d379d2: Small fixes from two sites' upstream reports.

  - **`.section__body` no longer overflows (`css`/`bricks`/`tailwind`).** Its column track is `minmax(0, 1fr)` instead of an implicit `auto`, so one long word or an unshrinkable figure cannot push the body wider than the section.
  - **The footer no longer scrolls sideways on a phone (all formats).** `.sitefooter__inner.centered` has `column-gap: 0`; the inherited 1rem gap landed between the zero-width named tracks and pushed a 390px viewport to 454px.
  - **A themed form reads as a card (all formats).** `.form-block` with `tone--tint` or `tone--solid` gets padding, border and radius (`--form-block-padding` to override); an untoned form is unchanged.
  - **The page has a ground (all formats).** `html` paints `--color-bg-neutral` (fallback `Canvas`). Before, the ground was the browser's own, which differs per engine and which axe treats as white, so a correct dark site reported 1.2 to 1.7:1 contrast failures for light text on every page.
  - **Dark-only sites no longer apply a stored `light` choice (`@getvitops/astro`).** With `defaultColorScheme: "dark"` in the site config, `<Head />` omits the colour-scheme bootstrap. localStorage is per origin and Vitops projects share localhost ports, so a `light` saved by another site turned every untoned band white.
  - **`colors.tint` is accepted in a theme (`@getvitops/generator`).** The full colours schema already took it; the theme patch schema (which `designSystem.themes.<name>` is parsed with) did not, so `vitops validate` rejected the key that `vitops docs authoring` describes.
  - **The tailwind `.rhythm` block gap now includes `.form-block`, `.callout` and `.logos-block` (tailwind only).** `css`/`bricks` already had them; a parity test now keeps the two lists in step.
  - **`vitops lint` (`@getvitops/cli`):** `/* vitops-lint-ignore */` on the line above a CSS rule skips it, for reuse hints on elements a block renders and a site cannot give a class. `1fr 1fr` columns now suggest `split-1-1`, which exists. `--strict` help says it is a heavy CI default.

## 9.0.0-alpha.14

### Patch Changes

- cdd6256: **`<wc-entries projection>`: the column nav no longer scrolls the chosen column under the sticky row titles.** `WCEntries` now sets `--_entries-sticky-width` on the scroll wrapper from the sticky first column's width, so the existing `scroll-padding-inline-start` clears it. JS bundle only, all formats (no CSS output change). No consumer action needed.
- 41792ee: **`<wc-range>`: the `<output>` no longer overlaps the dual-thumb track.** `.range--dual` is now a grid: the track and both inputs share the first row and the `<output>` sits in the row beneath, instead of being clipped inside a fixed-height box with absolutely positioned inputs. Markup and JS unchanged. CSS change, all formats. No consumer action needed.
- be2cf77: `.rhythm` no longer turns a paragraph's own links into blocks when the class sits on a `<p>`. A bare `<a>` that is a direct child of a non-paragraph `.rhythm` is still `display: block; inline-size: fit-content`. all formats.
- be2cf77: Tooltips now appear next to their trigger and no longer dim the page. `inset-block-start: anchor(block-end)` is not a valid `anchor()` side, so the declaration was dropped and the tooltip rendered at the top-left of the viewport (off-screen on a scrolled page); it is now `anchor(end)`. The shared popover scrim (`::backdrop`) is also cleared for `.tooltip`, which is a hint, not a modal. all formats.

## 9.0.0-alpha.13

### Minor Changes

- b8535eb: `vitops_hero` (split layout) gains **Text alignment** (centered or left), **Width** (edge to edge, or page width with a rounded image) and **Second button style** (text link or outlined button). Defaults reproduce the previous look. The text column and image no longer carry inline styles: `.hero__text` and `.hero__media` (with `--hero-justify`, `--hero-text-align`, `--hero-media-h`, `--hero-media-radius`) in `section.css`, so a site can restyle them without `!important`. CSS: **all formats**.
- b8535eb: `.split-responsive` stacks a `.split` below `md` (48rem of the nearest container) with no utility class, so a block or any markup can ask for it in every format. A block cannot emit `md-split-1-2` (css/bricks only) or `@md:split-1-2` (Tailwind scans source, and a block's output is not source). `split-1-1` now exists as a ratio, with its breakpoint forms, and `vitops lint` flags a `split-<a>-<b>` class the framework does not define (`@md:split-1-1` used to lint clean and do nothing). The hero's split layout emits `split split-responsive`, so it no longer squeezes into a narrow column on a phone. CSS: **all formats**.

### Patch Changes

- 20662f7: **Breaking: the default config file is now `vitops.json`, not `site.json`** (`@getvitops/generator`, `@getvitops/cli`, `@getvitops/emdash`, `@getvitops/create`, `@getvitops/skills`). The file holds the design system and the organization as well as the site, and the first two serve more than websites, so it is named for the toolchain. Nothing about its shape changed, and it is still recognised by shape (a top-level `designSystem` key), so a file you named something else keeps working. There is no fallback to the old name.

  Migration: `git mv site.json vitops.json`, then update every import or `input` that names `./site.json` (`astro.config.mjs`, `vite.config.ts`, `package.json` scripts, `wrangler.jsonc` comments). A command that cannot find the config now says this when it sees a `site.json` that is a config and no `vitops.json`: the CLI commands, `vitops emdash` and the site deploy workflow all print the `git mv` line. `vitops lint --fix` does not rename files, so that message is the migration path. A client repo on the reusable `site-deploy-emdash.yml` should rename the file in the same commit that picks up this release.

  - `@getvitops/generator`: exports `CONFIG_FILENAME` (`'vitops.json'`, Worker-safe, from `@getvitops/generator/config`) and `legacyConfigHint()` (Node-only). `vitops docs` and the generated reference name `vitops.json`.
  - `@getvitops/cli`: `-i/--input` defaults, `init --site`, the `--site` flag of `emdash form-template`/`check-prerender`, `report`, `audit` and `setup` all use `vitops.json`; config discovery no longer lists `site.json`; help text updated.
  - `@getvitops/emdash`: the design-system editor's git sync commits to `vitops.json`.
  - `@getvitops/create`: both templates ship `vitops.json` and import it by that name. Existing sites are unchanged until they rename.
  - `@getvitops/skills`: the agent skills name `vitops.json` and say older sites used `site.json`.
  - No consumer-facing change in `@getvitops/core`, `@getvitops/utils`, `@getvitops/vite` or `@getvitops/astro` beyond comments and the `fixed` bump. No CSS change in any format.

- b8535eb: `<SiteFooter>` owns its page track. The footer now renders an inner `.sitefooter__inner.centered` row (`width="content"`, the default), so the gutters come from the page track like `<Masthead width="content">`; `width="full"` runs it edge to edge inside `--sitefooter-gutter`. The starter used to pass `class="centered"` to the footer, where `.sitefooter { display: flex }` cancelled it and left the footer against the viewport edge.

  **Migration:** run `vitops lint --fix`. The new `SiteFooter.centered` error finds `<SiteFooter class="centered">` and removes the token. A site that styled `.sitefooter` as the flex container should retarget `.sitefooter__inner`. The lint summary now reports layout findings as "layout errors" rather than "unresolvable classes". CSS: **all formats**.

- b8535eb: `vitops_gallery` gains a **Thumbnail size** field (small, medium, large), and a gallery with a single image fills its column instead of showing one 150px thumbnail (`.gallery:has(> li:only-child)`). The block's `style` field still wins. CSS: **all formats**.
- 9b6f819: Fixes from the vitops.ca build, none of which need a code edit in a consumer.

  - **Section body links** no longer stretch: a bare `<a>` in `.section__body` is sized to its label like a button. `.subgrid` and `.pricing-grid` use `minmax(0, 1fr)` tracks so wide content cannot overflow on mobile. (css/bricks/tailwind: all formats)
  - **`.rhythm`** gives `.form-block`, `.callout` and `.logos-block` the block gap. (all formats; the tailwind output carries the same selector list)
  - **`<select>`** without `appearance: base-select` drops the native arrow so it no longer shows two chevrons. (all formats)
  - **`<Masthead width="content">`** keeps its row on the page track (`.masthead__row:not(.centered)` is the only row forced to `block`). (all formats)
  - **`vitops_logos` text-only entries** size through `--heading-fs`, so they are no longer 45px. (all formats)
  - **`.btn` on an `<a>`** is no longer underlined: a pattern on the bare `a` element (`link`) is now emitted before the other element patterns, whatever order `patterns.items` is authored in, so `.btn` wins the tie. (generator; css/bricks/tailwind)
  - **`<SiteFooter>`** puts a space between the year and the name and moves the legal links onto the copyright row (`.sitefooter__base`). Sites that styled `.sitefooter__group--legal` inside `.sitefooter__nav` should retarget it. (astro)

  `@getvitops/core` also gains `.list--check` (a ticked, flush list) in `list.css`. No consumer-facing change in `@getvitops/cli`, `@getvitops/vite`, `@getvitops/utils` or `@getvitops/config` beyond the fixed-group bump.

## 9.0.0-alpha.12

### Patch Changes

- e3edde1: Blocks inside a `.tabs` panel are spaced like `.rhythm` spaces them (`> * + *`), for the `<section>` before upgrade and `.tabs__panel` after. Panel text written as several paragraphs, a quote and a link used to run together. Reaches all formats.
- 44e0d0f: A `.cta` inside a solid tone (`.tone--solid`) is no longer painted in the band's own colour. It used to take `--tone-solid` as its fill, so a button on a dark band nearly vanished (a "Get a Quote" on a brown band). It now inverts: `--tone-on-solid` as the fill and `--tone-solid` as the label, with a hover that mixes the two. Both are the tone's own computed pair, so the contrast guarantee holds. On a tint (`.tone--tint`) the button keeps `--tone-solid` / `--tone-on-solid`. Reaches all formats.

## 9.0.0-alpha.11

### Patch Changes

- fcc4a30: **`<main>` is a landmark, not a layout: remove `centered` from it.** With `<main class="centered">` every section, band and hero inside is a grid item in the reading-width track, so a tone or backdrop stops at the text column and each block had to opt out. Bands now own their width.

  **Breaking, with a migration (`@getvitops/cli`).** `vitops lint` reports `<main class="centered …">` as an error in any `.astro`/`.html`/`.tsx`/`.vue`/`.svelte` file, and `vitops lint --fix` removes the `centered` token (other classes stay). Then wrap hand-written page content in `<div class="centered">`; the fix cannot do that for you, because it is a per-page decision. Content rendered through `<VitopsContent>` needs nothing.

  - `@getvitops/emdash`: `<VitopsContent>` wraps each run of plain blocks (before, between or after bands) in `<div class="centered rhythm">`. A split hero in such a run still goes edge to edge.
  - `@getvitops/create`: both templates' layouts render `<main id="main">`; their pages put `centered` on the page content instead. Existing sites keep their layout until `vitops lint --fix` is run.
  - `@getvitops/core` (all formats): the `.centered > .section { grid-column: fullbleed }` rule added in alpha.10 is removed. It only compensated for a `.centered` `<main>`, which is now the thing `vitops lint --fix` removes. A layout that still has `<main class="centered">` holds its sections to the reading width again until migrated.
  - `@getvitops/skills`: `emdash-building-pages` explains the rule.

## 9.0.0-alpha.10

### Patch Changes

- 3b78c4f: **Fix: scroll-driven animations silently did nothing in Chromium.** lightningcss folds `animation: x linear both; animation-timeline: view()` into one `animation: linear both x view()` when it minifies, and Chromium does not accept a timeline inside the `animation` shorthand, so it dropped the whole declaration. The affected rules never ran: `.text-reveal`, `.scroll-size`, `.scroll-reveal`, the `.steps--animated` items, `.parallax__layer`, the scroll-progress bar, `.stack` cards, `.horizontal-scroll` and the carousel's hint and scrollbar dimming and offscreen-inert rules. They are now written as `animation-name`, `animation-timing-function`, `animation-fill-mode` and `animation-timeline` longhands, which lightningcss leaves alone. All formats (the partials are shared); the visible change is that those effects now run. A new test fails if any bundle carries a timeline inside an `animation:` shorthand. Other fixed-group packages: no consumer-facing change.
- 04d97e7: A `.cta` or `.btn` placed directly in a `.section` body is sized to its label (start-aligned, centered in `section--center`) instead of stretching across the grid. Reaches all formats.
- cd9e1b4: A `.section` that is a direct child of a `.centered` parent (the emdash template's `<main>`) now takes the full-bleed track, so its tone and backdrop span the viewport instead of stopping at the reading width. Its content is still laid out on its own inner `.centered` tracks. Reaches all formats.
- 1907f39: A `<SiteNav>` menu item with the `cta` class now keeps the button's text colour, padding and radius. The link's inherited colour used to win, giving dark text on the dark button. Reaches all formats.

## 9.0.0-alpha.9

### Minor Changes

- e4262a8: **`<SiteFooter>` and `<Masthead>` read `organization` from the site config, so a site no longer rewrites its logo and contact column by hand.** Pass `config={site}` (the same value `<Masthead>` already takes for `site.chrome`).

  - **`<SiteFooter>`**: the brand column shows `organization.logo` (linked home, `loading="lazy"`) when there is no `brand` slot, and a new **contact column** follows the menus: the postal address as an `<address>`, a `tel:` link built from the phone number, a `mailto:` link, the opening hours of one location (grouped to `Mon–Fri  8 am–5 pm`), and the public profile links (`organization.links`) in a labelled `<nav>`. A column only appears for facts the config states, so a config that states none renders the footer it did before. New props: `contact` and `logo` (both default true), `location` (which `organization.locations` key supplies the hours; default the one `organization.contact` names, else the first), and `contactLabel` / `hoursLabel` / `socialLabel`.
  - **`<Masthead>`**: with no `brand` slot it shows `organization.logo` as a link to `brandHref` (default `/`); `logo={false}` omits it. A logo link is named by the logo's `alt`, else the organization name, else "Home".
  - **Gutter.** `.sitefooter:not(.centered)` now has `padding-inline: var(--sitefooter-gutter, 1rem)`, matching the masthead's `width: full` row, so the logo and columns no longer sit flush against the viewport edge on a wide screen. A footer with `class="centered"` is unchanged (the track is its gutter). New hooks: `--sitefooter-gutter`, `--sitefooter-logo-h` (3rem), `--masthead-logo-h` (2rem).

  Every URL that reaches an `href` or `src` (the logo, the profile links) must be a same-site path or an http(s) URL; anything else (`javascript:`, `data:`, `//host`) is dropped. Affects css, bricks and tailwind alike (the partials are shared). **Migration:** none required; a site that fills the `brand` slot keeps its own markup. A site with a hand-built footer contact column can delete it. Other fixed-group packages: no consumer-facing change.

- 7da3eea: **A Google Ads conversion that happens before the Google tag has loaded is held and sent, not dropped.** `gtag` and the per-action `send_to` map are defined by the consent-gated bootstrap, so a `tel:`/`mailto:` tap or a `vitopsFormConversion(form)` call that arrived first (consent not given yet, or an `idle` tag not yet at its turn) used to find neither, skip silently, and, for the form, mark the form as converted so a retry could not recover it. The tracking script now queues the action and flushes it when the runtime announces the tag, so the wait is tied to consent instead of a polling deadline. Several taps on one action before the tag loads report once. jblsigns' `AdConversions.astro` poll-for-`gtag` loop is no longer needed.

  **New: `vitops:tag`.** `<wc-consent>`'s runtime dispatches a `vitops:tag` event on `document` each time it activates a gated tag, with `detail.category`. It is the "this tag has loaded" counterpart of `vitops:consent`; `TAG_EVENT` is exported from `@getvitops/core/consent` beside `CONSENT_EVENT`. `consent.js` grows by about 100 bytes gzipped (3177 of 3500 B budget). Affects all formats (the web-component and script bundles are the same in each). Other fixed-group packages: no consumer-facing change.

- 4c149cf: `vitops_section` and `vitops_band` take a backdrop image: a decorative photo behind the whole band.

  The image sits behind the heading and content (`.section--backdrop` with a `.section__backdrop` image) and is darkened by the tone's solid colour at `--section-scrim-strength` (default 60%; black with no tone). The text uses that solid's computed foreground (white with no tone), so readable contrast comes from the tone and not from the photo. The image is always decorative (empty `alt`); an image that carries meaning belongs in the band's body. CSS: all formats (css, bricks and tailwind). The section block type moves to version 2 to add the field; version 1 is kept as shipped, so existing databases stay valid, and the scaffolded seed carries both versions.

### Patch Changes

- b071515: **Consent revoke deletes cookies with an `expires` date as well as `max-age=0`.** Browsers treat the two the same, so there is no behaviour change on a real page. A DOM implementation that reads an expiry of "now" as not yet expired (happy-dom, which the `*.dom.test.ts` suites run on) kept a `_ga` cookie after a revoke on some runs, which made `WCConsent.dom.test.ts` fail intermittently. All formats (the consent bundle is the same in each). Other fixed-group packages: no consumer-facing change.
- 7b463e5: **Four small fixes from the first migration of an existing site (wilsonlandscaping.ca).**

  - **`@getvitops/create` (emdash template):** `_gitignore` now ignores `src/styles/design-manifest.json`. The tailwind format has emitted it beside `tailwind.css` since the editor manifest change, and it showed up as untracked in every new site. The static template already ignores all of `src/styles/`.
  - **`@getvitops/astro`:** the "emdash() is registered, and its `<EmDashHead>` emits the same tags" warning fires only when `vitops({ seo })` is passed explicitly. It used to fire on config-derived defaults too, but `site.seo` also feeds indexing and robots, so any site with a configured environment `robots` or a `site.seo` block was warned about a `<Seo />` it never rendered. The message now says how to silence it (drop the `seo` option).
  - **`@getvitops/emdash`:** `vitops_embed`'s map provider accepts the classic `https://maps.google.com/maps?q=…&output=embed` address, the form Google's own embed snippet produced for years, so a migrated page's iframe URL is no longer rejected silently. It is accepted on an explicit `output=embed` and a google.com host only; the same URL without it, and any other host, are still refused. The README's tested-against note moves to `emdash@1.5.x`.
  - **`@getvitops/core`:** a comment on the carousel's `::column` rules records why lightningcss warns about them on every build (it does not know the pseudo-element, through 1.33) and that the warning is harmless; `@supports selector(::column)` does not silence it. No CSS change in any format.

  **Migration:** none. Other fixed-group packages: no consumer-facing change.

## 9.0.0-alpha.8

### Minor Changes

- 0414685: `<SiteFooter>` now renders a "Powered by Vitops" link to https://vitops.ca after the copyright line, on by default. Pass `credit={false}` to remove it; a white-label config option will drive this later. If you hand-write a footer, add the attribution yourself.

  Pattern CSS (`sitenav.css`): new `.sitefooter__base` row wrapping `.sitefooter__copy` and `.sitefooter__credit`. Reaches css/bricks and tailwind formats (all formats).

  `<wc-format>` / `<Format>` gain `fields` (show only `year`, `month`, `day`, `weekday`, `hour`, `minute`; replaces `date-style`/`time-style`) and `now` (format the current date instead of the `datetime`, which is updated to match). `<SiteFooter>` uses them for its copyright year, so a prerendered page shows the visitor's current year with JS and the build year without.

- c38ce48: Scroll-aware chrome (new CSS: all formats).

  - **Scroll states (BREAKING for `site.chrome.masthead`).** `masthead.states` describes the bar as a partial look per scroll state — `atStart`, `atEnd`, `scrollingToEnd`, `scrollingToStart`, later wins — with `layout`, `height`, `inset`, `surface`, `elevation` (or `false`) and `hidden`, and every change animates. That makes a full-width banner at the top that floats once scrolled, a bar hidden until first scroll (a hero fills the viewport), and hide-on-scroll all the same feature. A state that hides the bar at the start, or changes size or layout, implies `position: fixed`; the bar never hides while focused or a menu is open; Firefox (no `scroll-state()`) keeps the settled look. The vocabulary is shared (`SCROLL_STATES` / `scrollStateQuery()` from `@getvitops/config`; the custom-property hooks are `--<pattern>-<state>-<prop>`), and the page container is now named `page`.
    - **Migration** (`resolveMasthead` throws naming each): `behavior: "reveal-on-scroll"` → `states.atStart.hidden: true`; `behavior: "hide-on-scroll"` → `states.scrollingToEnd.hidden: true`; `surface: "transparent-until-scrolled"` → the settled `surface` plus `states.atStart.surface: "transparent"`; `elevation.onScroll` → `states.atStart.elevation: false`. The old `.masthead--hide-on-scroll` / `--transparent-until-scrolled` / `--shadow-on-scroll` / `--border-on-scroll` classes remain in the CSS as aliases for hand-written markup; `<Masthead>` no longer emits them.
  - **`.scroll-edges`, `<ScrollEdges>`** (new `scroll-edges.css`): a horizontal strip that fades at an edge while there is more to scroll that way, using the same `at-start` / `at-end` states on the inline axis. Both fades show where `scroll-state()` is unsupported.
  - **`<BackToTop>`, `site.chrome.backToTop`** (rendered by `<SiteFooter config={site}>`) and **`<ScrollCue>`** (`.back-to-top`, `.scroll-cue`, new `scroll-button.css`). Plain `#anchor` links; hidden by `scroll-state()` queries, always shown where unsupported.
  - **`<Toc headings>`** and a scrollspy fallback: `polyfills.js` now loads a small IntersectionObserver (`scroll-target-group` polyfill) that sets `.is-current` and `aria-current="location"` where `:target-current` is missing. New polyfill name `scroll-target-group` is valid in `vitops({ polyfills: { disable } })`.
  - **`vitops_hero`** gains `scrollCue` and `scrollCueLabel` fields.

## 9.0.0-alpha.7

### Minor Changes

- e154fee: **Accessibility fixes from a web-standards audit, batch A: overlays, form feedback, nav, icons, tabs.** Each was checked in a real browser (the new `a11y` Playwright project) as well as in happy-dom.

  **Breaking**

  - **`<Drawer>` always renders a close button, and the dialog is now named.** A modal with no visible close control strands a touch user on an engine without `closedby` (no Esc key, no light dismiss), and an unnamed dialog is announced as just "dialog". New props: `label` (the dialog's accessible name, defaulting to the trigger's label), `closeLabel` (default "Close") and `closeButton` (default `true`). **Migration:** a drawer whose slotted content already has its own `<button command="close" commandfor="…">` passes `closeButton={false}` to avoid two; every other drawer gains the button with no change. `.drawer__close` is new CSS (css/bricks/tailwind: all formats).
  - **Form errors are announced through one page-level region, not per-field live regions.** `<wc-field>` no longer puts `aria-live` on its error node (a server-rendered one is removed on upgrade); an error that appears when the visitor leaves a field is spoken once, 500 ms later, through a single polite region shared by the page. **Migration:** CSS or tests that targeted `.field__error[aria-live]` should not; assistive-tech behaviour is otherwise a strict improvement. `aria-invalid` is now `"false"` until an error shows, instead of absent.
  - **`<SiteNav>` desktop submenus no longer open on `:focus-within`.** Tabbing past a top-level link used to pop its submenu open and put every submenu link in the Tab order. The caret disclosure (Enter or Space) is the keyboard path; hover still previews. All formats (the tailwind format inlines the same partial).

  **Fixed**

  - `<wc-field>` and `<wc-config-form>` reported an error for a required field the visitor only tabbed past, re-announced the same message on every keystroke (the field cleared it and the host re-set it within one event), and announced every invalid field at once after a failed submit. They now wait for an edit, leave an unchanged message untouched, and the host asks the field to announce on blur. `setError` ignores a message it already has. New `WCField.announceError()`.
  - `<wc-stepper>`: Enter that confirms an IME composition (Japanese, Chinese, Korean) no longer advances a step. A step's "complete" / "needs attention" state is real text (`.stepper__state`, with `complete-label` / `invalid-label` and `<StepperNav completeLabel invalidLabel>`), not only a CSS glyph.
  - `<wc-tabs>`: the tablist takes a name (`label`, `aria-label` or `aria-labelledby` on the element, or `<Tabs label>`), and inactive panels are `hidden="until-found"` so find-in-page reaches them and brings the matching tab forward.
  - Mask icons (`.icon-mask`, link and external-link icons, the multifield delete button, the `<wc-copy>` icon) are painted with `forced-color-adjust: none` under forced-colors; they were Canvas on Canvas, so icon-only controls vanished in Windows High Contrast.
  - `scroll-padding-block-start` and `scrollbar-gutter` no longer sit inside `prefers-reduced-motion: no-preference`, so visitors who ask for less motion no longer land under a sticky masthead. Smooth scrolling still waits for `no-preference`. css and bricks only: they live in `global.css`, which the tailwind format replaces with its own base layer.
  - Informational dimming below `opacity: 0.7` (the site nav empty state, carousel markers, dialog, notification and combobox close icons) is raised to 0.7, the measured floor for 4.5:1 text contrast on the shipped palette. A test (`css-opacity-floor.test.ts`) keeps it there, with a named exemption list for disabled, decorative and transient states.

  Affects all formats except where a bullet says css and bricks only (CSS in css, bricks and tailwind alike; the web-component bundle in all formats). Other fixed-group packages: no consumer-facing change.

- 7d5efa0: **Accessibility fixes from a web-standards audit, batch B: component lifecycle.** Each was checked in a real browser (the `a11y` Playwright project), including moving the element in the DOM, which disconnects and reconnects it without re-rendering.

  **Fixed**

  - **`<wc-entries>` has its enhanced-state stylesheet back.** `patterns/entries.css` was lost in the move to `@getvitops/core` (it lived in `old-css-lib/`), so an upgraded element showed the stacked pairs _and_ the generated table at every width and the breakpoint did nothing. Restored and modernised: the `<dl>` is visually hidden (never `display: none`, so it stays in the accessibility tree) while the table is on screen, the column buttons are a real touch target, and the old `@apply sr-only` (which only ever worked under Tailwind) is plain declarations. All formats. The copies of each `<dd>` in the table now drop their `id`s and take any link or control out of the tab order, because the table is `aria-hidden` and focus on something a screen reader cannot announce is a trap.
  - **`<wc-carousel>` Pause now sticks.** Hover, focus and the Pause button shared one flag, so pressing Pause while the pointer was over the carousel was undone the moment it left. The visitor's choice is now separate from transient holds, which are keyboard focus (not a mouse click's), pointer, being scrolled out of view, and a hidden tab. Holds no longer flip the button's label under the pointer, and the button no longer sets `aria-pressed` on top of a label that already changes between "Pause" and "Play" (which announced a pressed "Play").
  - **Elements broke after a DOM move** (a view-transition swap, a client router, a reorder): `<wc-image-compare>` and `<wc-split-panel>` handles stopped responding to pointer and keyboard (`DragController` kept a stale handle reference), `<wc-marquee>` lost its Pause button and its resize observer (WCAG 2.2.2), `<wc-format>` stopped refreshing relative times, and `<wc-tree>` left nodes hidden behind a filter field that had been rebuilt empty.
  - **`<wc-turnstile>` no longer traps the form when its script is blocked** (an ad blocker, a CSP, no network). It used to cancel every submit for ever, so a visitor with JavaScript could not send the form at all while one without could. A failed check now says so, releases a submit it was holding, and lets the form post token-less exactly as it does with no JS; `createConversionRoute`'s `turnstile.required` decides what that means. Its status line is a live region that exists, empty, from upgrade, instead of one un-hidden as its text is set.

  Docs site: `.docs-prose table { display: block }` is now `table:not([class])`, because that unlayered rule was beating the framework's layered `display: none` on the entries table.

  Affects all formats (CSS in css, bricks and tailwind alike; the web-component bundle in all formats). **Migration:** none. A consumer that styled `wc-entries` themselves should check it against the restored `patterns/entries.css`. Other fixed-group packages: no consumer-facing change.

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

- a0be5d9: Add `<wc-notifications>` and `<Notifications>`: the one labelled, top-layer region a page's notifications stack in. `element.show({ message, title?, tone?, duration?, actions? })`, or `document.dispatchEvent(new CustomEvent('vitops:notify', { detail }))` from anywhere, builds a `.notification`. They persist until closed unless a `duration` is set; a countdown pauses while the pointer is over a notification or focus is inside it; they are announced through `ariaNotify()` where the browser has it and the page's shared live region otherwise; they never take focus; a modal dialog holds them back until it closes; closing the one with focus hands focus to a neighbour. The fallback is the slot: a server-rendered `<div class="notification" role="status">` is an inline message with no JS and is adopted into the stack on upgrade (`data-duration` to dismiss it). `.notification[data-tone]` styles `info`, `success`, `warning` and `danger` from each role's own tint, and the exit animation is skipped under `prefers-reduced-motion`. `announce()` in `utils/announcer.ts` takes a `delay` so a notification speaks at once while form fields keep their 500 ms. CSS (`notification.css`): all formats. `elements.js` grows; its size budget moves up. Other fixed-group packages: no consumer-facing change.
- 2bd8ecb: Add `<Tooltip>` (`@getvitops/astro/components/Tooltip.astro`) and a toggletip. `<Tooltip id label>text</Tooltip>` emits a `.tooltip-trigger` button and its `[popover="manual"].tooltip` as siblings; `deferred.js` already opens it on hover and keyboard focus and closes it on Escape, so the component is markup only, and with no JS the trigger's `popovertarget` is a click toggle. `<Tooltip toggle>` is a "?" button for more than a phrase and for touch and screen-reader users: a `popover="auto"` with `.tooltip--toggle`, opened by hover, focus or click, pinned open once clicked until Escape or a click outside, and reporting `aria-expanded` (not `aria-describedby`) on its trigger. `js/tooltip.ts` gains the toggletip handling and `tooltip.dom.test.ts`. CSS (`tooltip.css`, `.tooltip--toggle` wraps its text): all formats. Other fixed-group packages: no consumer-facing change.

### Patch Changes

- d34ac50: **Popover open-state rules now work in engines that load the Popover polyfill.** An engine without `:popover-open` (Safari below 17, Firefox below 125, the engines `polyfills.js` exists for) drops any rule whose selector contains it, or the whole selector list. The polyfill cannot define the pseudo-class; it marks an open popover with the class `.\:popover-open` instead, so every open-state rule was lost there: the narrow site-nav drawer opened and stayed at `opacity: 0`, and the same went for the dropdown, consent banner, tooltip, split-link panel, drawer and the `open-<fx>` animation variants. All 22 occurrences across the partials, and the generated `open-<fx>` classes, are now `:is(:popover-open, .\:popover-open)` (same specificity, and `:is()` parses forgivingly so the unknown half is dropped on its own). `css-popover-pairing.test.ts` fails on a bare `:popover-open` in any partial.

  Also: the Invoker Commands polyfill is now feature-detected with `commandForElement` on `HTMLButtonElement.prototype`, the property the polyfill and the platform guidance test, instead of `command`.

  Affects all formats (CSS in css, bricks and tailwind alike; the generated `open-<fx>` classes in all three). No markup or class changes; nothing to migrate. Other fixed-group packages: no consumer-facing change.

- caf4f5f: **Performance and security-header fixes from a web-standards audit, batch D.** Checked in a real browser against a deliberately held-open `load` event.

  **Breaking**

  - **`<Carousel>` and `<Gallery>` no longer boost their first image by default.** Both set `loading="eager"` and `fetchpriority="high"` on the first image, and `fetchpriority="low"` on the rest, unconditionally. Priority is zero-sum, so a gallery near the foot of a page competed with the real Largest Contentful Paint image for nothing. New `priority` prop, default `false`: with it off every image is `loading="lazy"` with no priority hint (a horizontal scroll container honours `lazy` with no JavaScript); with it on, the first image is eager and high priority. **Migration:** a hero carousel or gallery that is the page's LCP element passes `priority`. Every other use needs no change and gets faster.

  **Fixed**

  - **`.animate-trigger` no longer waits for `window.load`.** It is `opacity: 0` and paused until `deferred.js` adds `.is-active`, and that happened only after every image and font on the page had loaded, so an above-the-fold trigger stayed invisible that whole time and delayed LCP. The observer now starts when the script runs; an `IntersectionObserver` is asynchronous and forces no layout, so the reflow reason for waiting did not apply. The row-stagger and track-width work, which does read layout, stays on `load`. All formats.
  - **The EmDash `vitops_hero` image** (eager, and the likely LCP element) now carries `fetchpriority="high"`.
  - **Scaffolded `public/_headers`** (both templates) gains `Strict-Transport-Security: max-age=31536000` and `Cross-Origin-Opener-Policy: same-origin-allow-popups`. HSTS deliberately omits `includeSubDomains` and `preload`: those commit every subdomain to HTTPS and are hard to take back, so that is the site owner's decision. The comment that said allowing a third-party tag's origin was enough to enforce the CSP was wrong for inline tag bodies (gtag's config, Matomo's `_paq`, Clarity's loader): the consent gate re-creates those as new scripts and each needs its own `'sha256-…'`. It now says so.

  **Not changed, and why:** `<Head />` still preloads `polyfills.js` rather than `elements.js` and its chunks. Preloading the chunks would couple `<Head />` to the bundle's internal chunk names, and nothing here measured a gain. Hashing the gate's inline tag bodies automatically would need the integration to hand the policy the resolved tags, which is a design of its own; the scaffolds stay Report-Only, which is what shows the values to add.

  Affects the browser bundle and components in all formats; no CSS change. Other fixed-group packages: no consumer-facing change.

## 9.0.0-alpha.6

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

- 3a5aa13: Add `<wc-config-preview>` (`@getvitops/core/config-preview`, ~1.1 KB gzipped, Lit-free) and `<ConfigPreview>`: a config form's edits are previewed on the page they are made on. On each `config-change` it regenerates the design system's token layers in the browser (`@getvitops/generator/preview`, a dynamic import fetched on the first edit) and injects them after the page stylesheet; a seed the generator would refuse (a contrast failure, a role naming a missing hue) is reported and the last good CSS stays. Reset removes it. `/configure` has a sample panel and the preview. `@fallback none`: a live preview has no meaning without script. Affects the web-component bundles in all formats; no CSS or class changes. Other fixed-group packages: no consumer-facing change.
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

- a9d00c9: Two fixes to the config form. **Saving no longer resurrects or loses fields.** `mergeOwned` (the portal's merge) moves into `@getvitops/config/forms`, with `ownedFromProjections`: a submission replaces only the paths its projections own, a value the form dropped (cleared, or a row removed) is removed from the result, and fields a projection never shows (a palette hue's `anchors`, a role's `solid`) are kept. `<wc-config-form>` gains `merged(base)` and an `owned` attribute (or `ownedItems` property), and `<ConfigForm projections={[…]}>` wires them. `/configure` used a plain deep merge, which could not delete anything. **A select built from another map's keys stays current.** A colour role's hue select is re-read from the palette as hues are added or removed (`data-options-from` on the select, `optionsFrom` on the descriptor), keeping the current choice. Affects the web-component bundle in all formats; no CSS or markup class changes. Other fixed-group packages: no consumer-facing change.
- 0b7e7f1: **`vitops({ polyfills: { disable, enable } })` chooses which feature-detected polyfills load, and the Temporal polyfill is now opt-in.** `polyfills.js` used to load every polyfill whose feature test failed, including `temporal-polyfill/global` for every visitor on an engine without `Temporal`, although nothing in core reads that API (`<wc-format>` uses `Intl`). Now:

  - Everything core depends on stays **on by default** (`webcomponents`, `template-shadowroot`, `popover`, `constructed-stylesheets`, `invoker-commands`, `css-anchor-positioning`). `disable: ['popover']` leaves one out, for a site whose browser support policy makes it dead weight.
  - `temporal` is **off by default**; `enable: ['temporal']` turns it on.
  - Names are a closed union (`PolyfillName`, exported from `@getvitops/astro`), and an unknown name, or one listed in both lists, fails the build instead of silently loading the wrong set. `<Head />` passes the choice to the bundle as `data-polyfills-enable` / `data-polyfills-disable` on the `polyfills.js` tag (omitted when empty, so a default page's markup is unchanged).

  **Migration:** a site whose own scripts call `Temporal` and relied on core to supply it adds `polyfills: { enable: ['temporal'] }` to `vitops()`. A site that loads `polyfills.js` by hand, with no `<Head />`, gets the default set, which no longer includes Temporal. Nothing in this repo or the scaffolded templates used it. Affects the browser bundle in all formats; no CSS change. Other fixed-group packages: no consumer-facing change.

- 0f5c3cc: **Added: `<wc-config-form>` and `<ConfigForm>`, live feedback over a config form that already works.** Wrap a form written by `renderProjectionHtml` (`@getvitops/utils/forms`) and, with scripting on, the config schema validates as you type and each message appears in its `<wc-field>`; a keyed map (locations, services, ad platforms) gains a row as its blank one is used; and `value` is the config document the form describes (`formToConfig`), with an optional `output` element filled on every change and a `config-change` event.

  - **Messages appear when they are due.** A field's message shows once the visitor has left it, or a submit has been attempted: never while they are still reading the form. Row fields are matched to their schema path through the row's key control, so an error on `gutters`'s price lands on that row.
  - **A submit with errors is cancelled** and the first invalid field is focused, unless the element has `novalidate` (the server decides). A clean submit is untouched, so a plain `<form method="post">` still posts the names the server parses.
  - **Its own bundle, `@getvitops/core/config-form`** (3.6 KB gzipped, Lit-free, a plain `HTMLElement`), not part of `elements.js`: it carries the validator and the form codec, which a page with no config form should not download. It enhances `<wc-field>` without importing it, so the two load in either order. `<ConfigForm id schema paths output>` (`@getvitops/astro/components/ConfigForm.astro`) emits the element, embeds the schema narrowed to `paths` (`pickSchema`), and loads the bundle.
  - **`verify:bundle-size`** gains a 4,000 B ceiling for `config-form.js`.

  **CSS, all formats** (`forms.css`): `wc-config-form` is `display: block` while un-upgraded, so the tag does not form an inline box around a block `<form>`.

  `@getvitops/generator`: a `config-form` entry in `TIERS`. `config`, `utils`, `cli` and `vite` — no consumer-facing change in these packages.

- fdbec9c: **Added: `<wc-field>` and `<Field>`, a labelled control with help text and an error.** The fallback is a label that **nests** its control, so with no JavaScript it is a labelled control and needs no `id`/`for` pair (one field can appear twice on a page without a collision). The element only adds what the platform can't do alone:

  - `aria-describedby` from the control to its help text and, while one shows, its error; `aria-invalid` with it.
  - An inline message in a polite live region, shown once the visitor leaves the control or a submit reports it (`:user-invalid`'s timing, so an empty required field is not an error on arrival). The browser's own bubble and focus-the-first-invalid still happen; the message is in addition.
  - `setError(message)` / `clearError()` for a host that validates against something richer than HTML constraints. It goes through `setCustomValidity`, so the form's own `reportValidity()` blocks submit; typing drops it and the host asserts it again if it still applies.
  - A `maxlength` counter, and a `field-change` event (`{ name, value, valid }`).

  It is deliberately **not form-associated**: the native control it wraps already submits, validates and takes focus, and `delegatesFocus` is a shadow-root option where this is light DOM. `<Field label help error optional>` (`@getvitops/astro/components/Field.astro`) emits the element itself, with a server-rendered `error` kept until the value is edited.

  **CSS, all formats** (`forms.css`): `.field`, `.field__control`, `.field__label`, `.field__help`, `.field__error`, `.field__counter`, `.field__optional`, at zero specificity, sharing `.form-group`'s tokens. `.field__control > input` and `> textarea` now take the same base control border, radius and padding as `.form-group > input`. A label that wraps a checkbox or radio lays out on one line.

  `@getvitops/generator`: a `field` entry in `TIERS`. `config`, `utils`, `cli`, `vite` — no consumer-facing change in these packages.

- 798a04a: Config forms: rows you can add and remove, and a colour picker on brand colours.

  - **`<wc-multifield>`** replaces `<wc-multi-field>` (**breaking: rename `wc-multi-field` to `wc-multifield`**; the Bricks element key `vitops-multi-field`, the `--multi-field-gap` property and the `multi-field-*` events are unchanged). It is now light DOM and Lit-free, so the framework's form CSS applies and the controls are native: the authored inputs are the no-JS fallback and submit with the form. Kept from the old element: `min`, `max`, `protect-defaults`, Clear, `add-label` / `clear-label` / `delete-label`, `type`, `placeholder`, `name` (`name[]`). New: it repeats a whole fieldset too, with each row an open `<details>` titled by its key, a polite announcement of changes, and a row unfolds when a blocked submit is about it. The slots `add-label` / `clear-label` / `delete-label` and the `::part`s are gone (shadow DOM); use the attributes and the `.multifield__*` classes. `renderProjectionHtml` wraps every keyed map in it, so rows are now `<details class="field__row">` with the fields in `.field__row-body` where they were `<fieldset class="field__row">`. Forms CSS: **all formats**.
  - **`<wc-color-field>`** (`@getvitops/core/color-field`, new): a colour text input with the theme editor's OKLCH picker offered beside it. The text input is still the fallback and the only submitted control; the picker (~40 KB gzipped) is fetched only when it is first opened. `<ConfigForm colorPicker>` loads it. Forms CSS: **all formats**.
  - `verify-bundle-size` now counts the chunks an entry imports statically (Lit is shared between `elements.js` and the picker), so `elements.js` is measured as the page downloads it; its ceiling moves from 33,000 to 33,600 B for that reason.

  No consumer-facing change in `@getvitops/cli` and `@getvitops/vite`.

- 53683a2: **Added: a stepper, in three forms.** `.stepper` is the progress list for a sequence of steps; `<StepperNav>` renders it for a flow where each step is its own page; `<wc-stepper>` / `<Stepper>` shows one long form a step at a time.

  - **`.stepper`** (`stepper.css`): an `<ol>` of links, the number a CSS counter. The current step is `aria-current="step"`; `--complete` and `--invalid` on the item change the marker's glyph (a tick, a bang), so no state is colour alone. A forced-colors pass keeps the current marker filled. Distinct from `.steps`, the static "what happens next" list.
  - **`<StepperNav steps current status hrefFor>`** (`@getvitops/astro/components/StepperNav.astro`): the same list for a multi-page flow, driven by the server (`status` is what `allStepStatuses` returns). No JS at all; a step with no URL is a `<span>`, not a dead link.
  - **`<wc-stepper>` and `<Stepper steps hash>`** (`@getvitops/astro/components/Stepper.astro`): with no JS a complete long form (headed `<section data-step>`s inside one `<form>`, `#anchor` links), every section visible. With JS one section shows, with Back and Next. Next and a forward nav link validate the steps they pass and stop at the first invalid one, so a required field cannot be skipped; going back is free. A submit the browser blocks on a hidden step shows that step; Enter moves on rather than submitting early; focus moves to the new step's heading; the URL fragment selects a step (`hash` writes it). Fires `stepper-change`.
  - **Its own bundle, `@getvitops/core/stepper`** (Lit-free, ~1 KB gzipped, `verify:bundle-size` ceiling 2,000 B), not part of `elements.js`, which is at 99% of its budget. It loads in either order with `<wc-config-form>` and `<wc-field>`.

  **CSS, all formats** (`stepper.css`; `wc-stepper` is `display: block` while un-upgraded). `@getvitops/generator`: a `stepper` entry in `TIERS`. `config`, `utils`, `cli` and `vite`: no consumer-facing change in these packages.

### Patch Changes

- 8b823d5: **Added `site.accessibility`: the accessibility target a site is held to.** `{ standard: 'wcag20' | 'wcag21' | 'wcag22', level: 'none' | 'A' | 'AA' | 'AAA', acceptedRisk?: string }`. It records a decision, not a conformance claim; `acceptedRisk` is free text (who accepted a lower target, when, why) printed in the audit header.

  - **WCAG 2 contrast ratio is now checked beside APCA** (`contrastRatio()` in `@getvitops/utils/color`; 4.5:1 for text, 3:1 for icons and boundaries). APCA is not the legal test: AODA is WCAG 2.0 AA, which is a ratio, and a palette can pass APCA and miss 4.5:1. At `level: 'AA'` or `'AAA'` a ratio miss **fails the build**; at `A`, `none`, or with no `site.accessibility` it is a build warning. APCA failures still fail the build in every case, and `acknowledgeContrast` still applies to APCA only. **Migration:** a site that sets `AA` and has a palette under 4.5:1 will now fail `generate`; fix the palette, or record a lower `level` with `acceptedRisk`.
  - **`vitops audit` reads `site.accessibility`** (`--input`, default `site.json`, optional): axe tags follow the standard and level, and `level: 'none'` reports violations without failing the run (performance budgets still apply). It now also writes `report.html`. **The report is an artifact, never site content**: it lists every violation, so keep it under `.vitops/audit/` and out of the build output.
  - **New scaffolds and `vitops init --site` default to `wcag21` / `AA`.** Existing sites are unchanged until they add the field.

  Affects all formats equally (no CSS change). No consumer-facing change in `@getvitops/core`, `@getvitops/vite` or `@getvitops/astro`.

- dbc4dda: **Added: `@getvitops/config/forms`, the field layer for editing a `site.json` in a form.** Pure and Worker-safe (no zod, no Node builtin, no import from the rest of the toolchain): every function takes the JSON Schema (`config.schema.json`) as an argument, so a host that cannot load the generator still gets the same field choice, grouping and validation as one that can.

  - **Projections.** `PROJECTIONS` are named, ordered groups of config paths (`organization.identity`, `site.accessibility`, `brand.basics`, …) and `ONBOARDING_STEPS` arranges them into the sequence a new client fills in. `resolveProjection()` and `describeField()` turn a path into a descriptor (label, required, the widget derived from the schema node: text, email, date, radio or select for an enum, switch, locale map, lines, keyed map, fieldset) so the decision is made once, from the schema that validates the value. Labels live in `FIELD_META`, not the schema; a field with none gets a humanised key.
  - **Validation.** `validateAgainstSchema()` and `validateField()` are a JSON Schema walker for exactly the keywords the config schema uses (including `prefixItems`, `minLength`, `minItems` and `oneOf`, which the portal's copy of this walker did not know). `unhandledKeywords()` is the tripwire.
  - **Form codec.** `formToConfig()` and the name builders (`scalarName`, `locName`, `mapKeyName`, …) are the flat `name=value` wire format a no-JS form posts, moved here from the portal so the renderer and the parser import the same names. An empty number field now writes nothing; the portal's copy wrote `0`.
  - **`pickSchema()`, `stepStatus()`.** The first narrows the schema to the paths a form edits, so a required field elsewhere is not reported against it; the second derives which onboarding steps a draft has finished (complete, incomplete, invalid, empty), so no progress is stored.
  - **`renderInlineMarkdown`** moved here from `@getvitops/generator`, which re-exports it, so nothing that imports it changed.

  Three drift guards in `@getvitops/generator`: every projected path must exist in the schema; every top-level `organization` / `site` key must be projected or listed in `UNPROJECTED` with a reason; and the validator must implement every keyword the schema uses. A fourth walks the built `@getvitops/generator/config` import graph and fails on a Node builtin, lightningcss or tailwind, since the portal runs it on a Worker (a static check, not a workerd run).

  No CSS changed, so no format is affected. `@getvitops/generator`: the tests and the re-export only. `core`, `utils`, `cli`, `vite` and `astro` — no consumer-facing change in these packages.

- 333880e: **Fixed: a form field is only marked required when everything above it is.** `site.domains.canonical` is required _within_ `domains`, and `site.crm.provider` within `crm`, but both blocks are optional, so a form that put the native `required` attribute on them forced a custom domain and a CRM onto every site. `FieldDescriptor.required` (`@getvitops/config/forms`) now uses `isUnconditionallyRequired`: the field is required by its parent and every ancestor is required by its own. Validation is unchanged; the schema still requires `canonical` once `domains` exists.

  **CSS, all formats** (`stepper.css`): a `.stepper__actions` row honours the `hidden` attribute, and a `<wc-stepper>` section the element has put away stays hidden whatever display its own classes set (`.rhythm` would otherwise out-rank the attribute).

  The docs site gains a `/configure` page that builds a `site.json` step by step with `<Stepper>` and `<ConfigForm>` (no package change). `config`: the required fix. `core`: the CSS above. `utils`, `generator`, `cli`, `vite`, `astro`: no consumer-facing change in these packages.

- 237a9fd: **Fixed: `<wc-image-compare position="25">` was ignored on first render.** The slider always started at 50 unless `position` changed a second time, because the constructor's own `_offset` assignment defeated the guard that applied the attribute. It now starts where the attribute says. JS only; no CSS changed, so no format is affected.

  **Hardened: `nodesToHtml` refuses elements that run code or change parsing** (`script`, `style`, `iframe`, `frame`, `object`, `embed`, `template`, `base`, `meta`, `link`, `portal`) at any depth and in any case, and escapes a quote in an object-form `style` value so it cannot close the attribute. Only authored legal text and `NodeRenderer` data go through it today, so no shipped output changes; a tree that did contain one of those tags now throws instead of rendering it.

  Added DOM tests for `<wc-consent>` and `<wc-image-compare>`; `<wc-image-compare>` is now named in AGENTS.md as the element that renders into a shadow root.

  `@getvitops/generator`, `cli`, `vite` and `astro` — no consumer-facing change in these packages.

- 0a3a01f: **Docs: a dropdown is the Popover API plus anchor positioning, not a component.** The `dropdown` entry in the component manifest now says so and gives the recipe (`popovertarget` trigger, `[popover]` panel, `anchor-name` / `position-anchor`, `.dropdown--show-on-hover` for hover reveal). `dropdown-trigger`, `dropdown-menu` and `dropdown-icon` are now listed under the `nav` entry, where their CSS lives (`patterns/nav.css`), instead of `dropdown-menu` being attributed to `dropdown.css`. No CSS changed in any format, and nothing was removed or renamed.

  `@getvitops/core`, `utils`, `cli`, `vite` and `astro` — no consumer-facing change in these packages.

- 0b7e7f1: Element fixes from a web-standards review. `<wc-copy>` announces "Copied" / "Copy failed" through a polite live region beside the button (`copied-label` and `failed-label` set the spoken text) instead of swapping the button's own name, and no longer logs the copied value to the console. `BaseElement` gains `connectionSignal`, an `AbortSignal` that lives while the element is connected, so a listener on `document`/`window` is torn down by one mechanism. `initFromLightDom` retries once more at `DOMContentLoaded` when an element is defined before the parser has reached its children. The `combobox`, `tabs`, `format` and `contrast-toggle` elements use `connectionSignal`. Affects the web-component bundle in all formats; no markup or class changes. Other fixed-group packages: no consumer-facing change.
- d380b78: **Added: the `vitops_tree` block, and landing pages in the emdash template.**

  - **`vitops_tree`** (`@getvitops/emdash`): an expandable outline for a file tree, a site map or nested sections. Block fields can't nest, so the editor types an indented outline (one node per line, indent to nest, `| badge` for a chip) and the block builds the `<Tree />` from it. Only plain label, badge and a derived id reach the tree: it never sets `descriptionHtml`, which `<Tree />` renders as raw HTML, so markup typed into the outline is shown as text. Capped at 500 nodes and six levels. The `tree` manifest entry no longer carries an `emdashExempt` reason.
  - **Landing pages** (`@getvitops/create`, emdash template): new scaffolds ship a `landings` collection whose `layout` is a `blocks` field of `vitops_section`, the `vitops_section` block type in `seed/seed.json`, and `src/pages/landings/[slug].astro` (prerendered, like `pages`). Create a landing in the admin and stack sections, each holding any Vitops block. No sample landing is seeded. `templates.test.ts` fails if the seeded block type drifts from `vitopsBlockTypes()`.

  ### Migration

  A seed is applied once, at a site's first boot, so an existing site gets none of this automatically. Either run `vitops emdash schema apply --from <a site that has it> --to <your site>` for the collection, add `...vitopsBlockTypes()` to the seed's `blockTypes` (a new environment only), or add the collection by hand with `emdash schema create landings` and a `blocks` field allowing `vitops_section`, and copy `src/pages/landings/[slug].astro`. Block types are not replayed by `schema apply` (they are reported); add `vitops_section` from the admin or the seed.

  `@getvitops/generator`, `core`, `astro`, `utils`, `cli`, `vite` and `config` — no consumer-facing change in these packages. No CSS changed, so no format is affected.

- 0b7e7f1: **`<wc-entries>` builds its table cells by cloning the author's nodes instead of copying `innerHTML` strings.** The generated table is an aria-hidden presentation copy of the heading and `<dl>` pairs. It used to serialise each `<dd>` and heading to a string and re-parse it into a cell, a round-trip that can alter markup and is where HTML sanitisers get bypassed. Cloning keeps links, `<time>`, `<data>` and inline markup as they were, adds no parser step, and needs no sanitiser in `elements.js` (which sits near its size budget). Affects the web-component bundle in all formats; no markup or class changes. Other fixed-group packages: no consumer-facing change.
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

- 8d00032: Every web component now states its no-JS standing in its docblock with `@fallback full|partial|none <what the no-JS state is>`, and the generated components reference and docs table gain a "With no JS" column (`TierWc.fallback`). A test fails when an element lacks the tag or TIERS disagrees. No consumer-facing change in `@getvitops/core`'s runtime or CSS. No consumer-facing change in the other packages.
- a5754c1: The brand step edits fonts. A map of plain strings (`designSystem…fonts`, `typography.families`) now renders a value field per row (it showed only the key before), named `…$map.N.$value` and read back by `formToConfig`. A new `combobox` widget (`FieldMeta.suggestions`) renders a `<wc-combobox>` over an `<input list>`, so font stacks come with suggestions and still accept free text, with the native datalist as the no-JS fallback. A row copied by `<wc-multifield>` after its combobox upgraded gets a clean one of its own. No consumer-facing change in `@getvitops/generator` or `@getvitops/core` beyond that.
- 1e5edfc: **Added: the Google Business Profile API approval is now a step in `SETUP.html`.** Google reviews come only from the Business Profile API, which rejects every call from a Google Cloud project Google has not approved, whatever the credential. The approval is a one-time request that takes days to weeks, is per Google Cloud project rather than per site or client, and cannot be done in code, so it is a checklist step (`connections.gbp`) to file at kickoff instead of being discovered as a `403` when the reviews block is built. The setup skill, in both templates, lists it as a hard stop: an agent reports it as a blocker with that lead time and does not tick the step until `vitops reviews --check` stops answering 403. No code or config changed.

  `@getvitops/utils`, `generator`, `core`, `cli`, `vite`, `astro` and `config` — no consumer-facing change in these packages.

- 0b7e7f1: **`interpolate-size: allow-keywords` is now set once, page-wide, in the animation engine.** It used to be declared on `:root` inside `patterns/reveal.css`, behind an `@supports` block, while `animation.css` and `patterns/details.css` described it as living elsewhere (`utilities.css`). The declaration now sits in `animation.css` as a plain `:root` rule, which every format reads (the tailwind format skips `global.css`, so that was not an option). An engine that does not know the property drops it, so `auto` heights resize instantly there, exactly as before. The `@supports` guards on `.transition` and `.reveal-h` are unchanged.

  Affects all formats equally. No class, token or markup change, and nothing to migrate. No consumer-facing change in `@getvitops/config`, `@getvitops/utils`, `@getvitops/cli`, `@getvitops/vite` or `@getvitops/astro`.

- 0e525b8: **Added: location and service pages.** One `organization.locations` or `organization.services` entry becomes a page with the right JSON-LD, so local SEO is a few lines per site instead of hand-written markup.

  - **`<LocationPage location defaultLocale>`** (`@getvitops/astro/components/LocationPage.astro`): the name, description, `<address>` (phone and email as `tel:` / `mailto:` links), an opening-hours table (`Monday – Friday`, `9:00 AM – 5:00 PM`, localised, with a "Closed" row for a dated closure), photos and the `LocalBusiness` JSON-LD, with a slot for your own copy and a `photos` slot to swap in `<Carousel>` / `<Gallery>`. A plain-string photo renders as decorative (`alt=""`); give it `{ src, alt }` to describe it. Visible words come from `labels`.
  - **`<ServicePage service defaultLocale providerName>`**: the name, description, priced offers and the `Service` JSON-LD naming the provider.
  - **`serviceGraph()`** and `<Service>` (`@getvitops/utils/schema`, `@getvitops/astro/schemas/Service.astro`), the missing JSON-LD builder, in the style of `localBusinessGraph`.
  - **`resolveSlug`, `locationToLocalBusiness`, `serviceToGraph`** (`@getvitops/astro/schemas/graph-adapters.ts`): pure adapters over the structural shapes a plain `import site from './site.json'` has (a weekday is checked at runtime, not trusted to the type). `listings` is never emitted.
  - **`GBP_CATEGORY_TYPES` / `localBusinessTypeForCategory()`** (`@getvitops/utils/schema`): a Google Business Profile category id to a `LocalBusiness` subtype, for seeding a location's `type`. Incomplete by design and **not yet verified against Google's category list** (that needs the Business Information API access request); an unknown id returns `undefined`.

  Routing is not scaffolded: a `getStaticPaths()` over an empty record is dead weight on every site without locations. The idiom is in `LocationPage.astro`'s docblock and works on EmDash sites too, since a concrete `locations/[slug].astro` wins over the catch-all. One path per location, not per locale. No CSS changed, so no format is affected.

  **Also: the container render tests now run in CI.** `@getvitops/astro` and `@getvitops/emdash` render `.astro` components through Astro's container API in their own vitest configs, which the root `vp test run` excludes; nothing ran them, so they could have broken unnoticed. CI has a "Container render tests" step, and `@getvitops/astro` gets the `test:container` script its docblock always named. The note that its `container.test.ts` throws was stale: it passes.

  `@getvitops/generator`, `core`, `cli`, `vite` and `config` — no consumer-facing change in these packages.

- 50ea0f6: Delete the unregistered, unshipped `WCColorWheel`, `WCIconPicker` and `WCTypography` (`<wc-color-wheel>`, `<wc-icon-picker>`, `<wc-typography-config>`) and their `TIERS` entries. None was in any bundle, so no consumer could have used them. Not CSS; no format affected. Other fixed-group packages: no consumer-facing change.
- 82774d1: **Added: `@getvitops/utils/forms`, a renderer that turns config fields into a complete no-JavaScript HTML form.** `renderProjectionHtml()`, `renderProjectionSection()` and `renderStepHtml()` take the descriptors `@getvitops/config/forms` produces and write the markup once, for every host: an Astro page (`set:html`), an EmDash admin route, a Worker. Every field is a `<wc-field>` around a label that nests its control; help text and the error are pre-linked with `aria-describedby`, so a page re-rendered after a failed POST is already right with scripting off. The form posts the names `formToConfig` parses, and a round trip of every onboarding step against the real schema is a test.

  - **Worker-safe, and light.** No Node builtin and no parse5: the pure node-tree renderer (`nodesToHtml`, `styleList`, `toHtml`) moved out of `html.ts` into `html-render.ts`, which `html.ts` re-exports, so no import changed. A test fails if the forms entry reaches parse5 or the zod-carrying config root.
  - **Safe by construction.** Everything goes through `nodesToHtml`, so text is escaped and tag and attribute names are validated. Attribute values additionally have `&` escaped, so what a visitor typed (`AT&T`, `&copy`) comes back out exactly. A `notice` takes plain text (escaped) or nodes; schema descriptions are rendered as nodes, never spliced in as HTML.
  - **Switches start from the schema default.** An unset `default: true` field would otherwise render unchecked and be saved as an explicit `false`. `FieldDescriptor.default` carries it.
  - **Known shape changes on an unedited save** (inherent to the wire format, documented in the tests): with several languages configured a bare string becomes `{ <default locale>: … }`, and an unset switch is saved as `false`.

  **Changed in `@getvitops/config/forms`.** `formToConfig` parses a keyed-map row with itself, so a row may hold `$loc`, `$lines`, `$bool`, `$num` and a nested `$map`, to any depth (it handled only `$bool`/`$num` before). The validator no longer shows a visitor a regular expression: a `format` and a `pattern` that both fail report one sentence ("Must be an email address."), and a bare pattern reports "Isn't in the expected format."

  **CSS, all formats** (`forms.css`): `.field__group`, `.field__row`, `.field__option`, `.field__notice`, `.field-section` and `.field-section__intro`, at zero specificity where they style an element. `@getvitops/generator`, `cli`, `vite` and `astro` — no consumer-facing change in these packages.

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

## 8.3.0-alpha.5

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

## 8.3.0-alpha.4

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

- 00a9d86: - **`vitops audit` lets the page settle before axe reads colours.** At `load` Chromium can still be running the CSS transitions every pattern declares, so axe measured a filled button mid-way from its unstyled colour and reported ten `color-contrast` failures no visitor sees. The audit now waits (up to 2 s) for CSS transitions to finish first.
  - `.carousel__hint` reads `text-surface-muted` instead of `x-muted` (the placeholder tier the contrast contract exempts), and its scroll-driven fade ends hidden instead of at 0.2 opacity (`--carousel-hint-dimmed` now defaults to 0): a hint parked at 20% was still text to an audit (1.34:1). all formats.
  - The templates' `button` pattern becomes the toolkit's `btn` affordance (`fill: false`, transparent, text colour inherited), as `defaultSiteConfig()` already shipped: the old filled entry lost its white text to the new `link` pattern on `<a class="btn">` (dark green on green, 1.36:1). A filled call to action is `.cta`.
  - The templates move the `info` and `danger` solids to step 700. Their step-600 solids (sky, rose) clear the generator's APCA bar for `text-on-<role>` (Lc 60) but not WCAG AA's 4.5:1 that axe and Lighthouse apply (4.2:1 and 4.4:1), so a `.cta-info` or a CTA inside an `info` callout failed the audit. Step 700 reads at 6.4:1 and 6.8:1 with the recomputed text. The APCA/WCAG gap in the contract itself is logged in TODO.md.

## 8.3.0-alpha.3

## 8.3.0-alpha.2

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

## 8.3.0-alpha.1

### Patch Changes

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

## 8.3.0-alpha.0

### Minor Changes

- 93d2067: New framework patterns and an `Entries` component for the EmDash block library.

  **CSS, all formats** (css, bricks and inlined into tailwind's `components` layer; no existing class changes): `tone` (a shared tint/solid colour convention driven by `--tone-*` custom properties, plus `.accent` for a run inside a heading), `section` (head and heading-left `--split` layout), `steps` (numbered `<ol>` with a connector line), `stats` (figures and `--tiles`), `callout` (a call-to-action band), `logos` (a still partner grid) and `embed` (a consent-gated iframe frame). All are structural partials, classified `vitops.components`.

  **`@getvitops/astro`:** new `Entries.astro` (`@getvitops/astro/components/Entries.astro`) emits `<wc-entries>` itself with the semantic heading + `<dl>` fallback.

  **`@getvitops/generator`:** `TierEntry` gains `emdashExempt` (a reason a shipped web component has no EmDash block). `tiers.test.ts` now fails if a shipped `wc-*` has neither `emdash` nor `emdashExempt`, and the components doc and the docs site list the exemptions.

  No other consumer-facing change in `@getvitops/core`, `@getvitops/utils`, `@getvitops/cli` or `@getvitops/vite` beyond the version bump.

- 161c7f3: A contact form that works end to end: `vitops setup turnstile`, `<wc-turnstile>`, the `vitops.form` EmDash block, and the route the emdash template ships to receive it.

  **CSS, all formats** (no existing class changes): `forms.css` gains `.form-notice--target:not(:target)` (a message revealed only when the URL fragment names it, which is how a prerendered page shows a no-JS form's result) and `:where(wc-turnstile) { display: block }`.

  **`@getvitops/core`:** new `<wc-turnstile sitekey="…">` in `elements.js`. It loads Cloudflare Turnstile on the first interaction with its form (no request to `challenges.cloudflare.com` for a visitor who only reads the page), holds an early submit until the token arrives, and leaves its slotted no-JS explanation in place until JS takes over. Turnstile is category `necessary`, so it is not behind the consent banner.

  **`@getvitops/utils` / `@getvitops/cli`:** new `@getvitops/utils/turnstile` and `vitops setup turnstile [--dry] [--check] [--no-write] [--no-secret]`. It plans from the site's hostnames, creates a managed widget unless one already covers them (an existing widget is adopted, never edited, rotated or deleted), writes the public key to `site.security.turnstile.siteKey`, and pipes the one-time secret to `wrangler secret put VITOPS_TURNSTILE_SECRET` without writing it to any file. Needs `CLOUDFLARE_API_TOKEN` with **Account > Turnstile > Edit** and `CLOUDFLARE_ACCOUNT_ID`.

  **`@getvitops/astro`:** `virtual:getvitops/head` gains `turnstileSiteKey` (read from `site.security.turnstile.siteKey`) so blocks can render the widget. No other change.

  **`@getvitops/generator`:** `TIERS` gains a `turnstile` entry (wc-turnstile, claimed by `vitops.form`); `wc-multi-field`'s `emdashExempt` reason is reworded now the form block exists.

  **`@getvitops/emdash`:** new `vitops.form` block: a field repeater (text, email, phone, long text, choose one, tick box), required flags, help text, success/error messages, optional Turnstile. It renders a semantic `<form method="post">` that works with no JavaScript, with a honeypot named per `createConversionRoute`'s defaults. A field named `phone` submits as `tel`, because the route reserves `phone` and `event`.

  **`@getvitops/create`:** the emdash template ships `src/pages/api/track.ts` (`prerender = false`, `createConversionRoute()`), a seeded contact form, and `challenges.cloudflare.com` in both templates' Report-Only CSP (`script-src`, `frame-src`). The route refuses a post with nowhere to deliver and fails closed when a site key exists without `VITOPS_TURNSTILE_SECRET`. SETUP.html gains the Turnstile step. Existing sites: copy the route and the CSP change, then run `vitops setup turnstile`.

- 175d16e: **Added: `vitops.reviews` and `vitops.nav` EmDash blocks.** Non-breaking.

  - **`vitops.reviews`** renders Google reviews from the committed `.vitops/reviews.json` cache (`vitops reviews`) as a grid, carousel or marquee of `<ReviewCard>`. Fields: location key, layout, columns, limit, lowest rating, order, featured ids, reviewer photos (off by default), tone/colour. Which reviews show is `selectReviews()`, the one shared decision. Review JSON-LD is not offered (Google treats self-marked-up reviews as ineligible for rich results). A new review reaches the page after `vitops reviews` is re-run, committed and the site rebuilt, not when an editor saves; with no cache file the block renders nothing (a note in `astro dev`).
  - **`vitops.nav`** renders a named EmDash menu inside page content (site map, section links, footer-style columns), never the header. Fields: menu (picked from the site's menus via a new `menus/list` plugin route, with `footer-sitemap`/`footer-legal`/`primary` as the static fallback), accessible name, visible heading and level, layout `list | inline | columns | sitenav`, depth 1-3, tone/colour. It is a `<nav>` with a name that is never `Primary`, `Site map` or `Legal` (the layout's landmarks), `aria-current="page"`, no runtime JS; a missing or empty menu renders nothing.
  - `@getvitops/astro`: **`virtual:getvitops/reviews`**, served by `vitops()`, is `.vitops/reviews.json` as a build-time import (an empty cache when absent or unreadable), because a Worker cannot read the file. `<ReviewCard>` now renders the review's source link (`.review__source`, `rel="nofollow noopener noreferrer"`), which the pattern already styled. **Fix:** `src/json-ld.ts` was missing from the published `files`, so any consumer importing `<ReviewCard>` (which composes `schemas/Review.astro`) failed to build with an unresolved import. `@getvitops/emdash` now needs this version of `@getvitops/astro` for the `vitops.reviews` block.
  - `@getvitops/utils`: new Worker-safe subpath **`@getvitops/utils/reviews/select`** (`selectReviews` and the review types, no `node:fs`). `selectReviews` now takes only the display fields (`featured`, `minRating`, `limit`, `sort`), so a caller with no configured `locationId` can use it; existing calls are unchanged.
  - `@getvitops/core`: new `.navlist` pattern in `patterns/sitenav.css` (`.navlist`, `__item`, `__link`, `__label`, `__sub`, `--inline`, `--columns`). **All formats** (css, bricks, tailwind). No existing class changes.
  - `@getvitops/generator`: `TIERS.review` lists `vitops.reviews` and `TIERS.sitenav` lists `vitops.nav` (and `.navlist`), so `vitops docs components` and the docsite show them.

- 55061e2: **Added: `<SiteNav>` and `<SiteFooter>` for Astro/EmDash sites.** Both are tier-1 markup over the existing `sitenav` pattern (no runtime JS: `<details>` accordions + Popover API drawer). Non-breaking.

  - `<SiteNav {...await loadNavMenus(getMenu)} />` renders EmDash menu `primary` (the default: depth 3, dropdowns from the `md` container width, drawer below). If a `primary-mobile` menu exists it replaces the nav below `md` (depth 1); if `primary-mega` exists it replaces it from `xl` (mega panels). Adding the menu in the admin is the whole change. Only one tier is in the accessibility tree at a time. An item's `titleAttr` is its description (EmDash has no description field yet).
  - `<SiteFooter sitemap legal name>` renders `footer-sitemap` + `footer-legal` + a copyright line.
  - `@getvitops/astro/components/sitenav.ts` exports the pure helpers (`loadNavMenus`, `selectTiers`, ...).
  - CSS (`patterns/sitenav.css`, **all formats**): tier visibility classes (`.sitenav-tier--below-*`/`--from-*`), `.sitenav--mega`, `.sitenav__desc`, `.sitefooter*`, `aria-current` styling, reduced-motion and forced-colors handling. Existing `.sitenav` rules are unchanged, so the Bricks element is unaffected.
  - `@getvitops/create` (emdash template): the layout now renders header and footer through these components, with the colour-scheme toggle in the header. It reads menus `primary`, `footer-sitemap` and `footer-legal`; a template whose seed still has the old `footer` menu renders no footer links until the seed is updated.
  - `@getvitops/generator`: `TIERS.sitenav` now lists the two Astro components.

## 8.2.0

### Minor Changes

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

- 88b465a: **Accessibility and layout fixes for the web components.**

  - **`<wc-entries>`: the column selector is no longer `aria-hidden`.** Its buttons are real and
    focusable, so hiding the `<nav>` left a keyboard user on a control that assistive tech never
    announced. It is now exposed as a `Column selector` navigation. The generated table stays
    `aria-hidden` (it duplicates the `<dl>`, which is what assistive tech reads) and contains nothing
    focusable.
  - **`prefers-reduced-motion` is honoured by programmatic scrolling.** `<wc-carousel>` (prev/next and
    marker clicks) and `<wc-tree>` (deep-link scroll) always passed `behavior: 'smooth'` to
    `scrollIntoView`, which overrides the stylesheet's `scroll-behavior` and so ignored the setting.
    They now scroll instantly when it is set, reading the preference at call time.
  - **Pre-upgrade `display` for six more elements** — `wc-entries`, `wc-image-compare`,
    `wc-split-panel`, `wc-multi-field`, `wc-dismissable` (all `block`), `wc-copy` (`inline-flex`) and
    `wc-marquee` (`block`, as a fallback under the `.marquee` class). Each is declared in its pattern's
    partial inside `:where()` (zero specificity, so any consumer rule wins) and matches the element's
    upgraded `:host`, so registering no longer shifts layout. `wc-split-panel`, which declared no
    display at all, is now a block after upgrade too — a visible change if a layout relied on it being
    inline. `wc-counter` is deliberately left inline.
  - **A dismiss button no longer shows before it can work.**
    `wc-dismissable:not(:defined)` hides `.banner__close`, `.notification__close` and `[data-dismiss]`
    buttons, so with no JS a banner has no dead ✕. (`:not(:defined)` is also true until `elements.js`
    has run, so the button appears on upgrade.)

  Formats reached for the CSS changes: all formats (the partials are components-layer patterns, inlined
  by the tailwind format as well). Other packages in the `fixed` group: No consumer-facing change in this
  package.

### Patch Changes

- 734ab60: EmDash gallery and carousel blocks now derive their element id from the block's `_key`, so two blocks with the same label on one page no longer open each other's dialog. `<wc-entries>` column navigation now honours `prefers-reduced-motion`.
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

- fdc3f7e: `<wc-marquee>` adds a "Pause animation" button beside the track (WCAG 2.2.2), and the marquee also pauses while focus is inside it (`data-paused` and `:focus-within`). Pattern CSS: all formats. `<wc-consent>` moves focus into the banner when a visitor opens it from a settings control and returns it on close; an unprompted banner still doesn't take focus. `<wc-image-compare>`'s before/after panes are `role="group"` so their labels are announced. The conversion route format-checks `phone`/`email` beacon payloads and imports the Worker-safe `@getvitops/utils/content` instead of the utils root barrel.

## 8.2.0-alpha.0

### Minor Changes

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

### Patch Changes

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

## 8.1.0

### Minor Changes

- **Added — `.no-rhythm` utility (all formats).**

  A `<ul>`/`<ol>` inside a `.rhythm` container picks up a top margin on every item but the first
  (`.rhythm :where(ul, ol) > li + li`), which is correct for prose but wrong for a list whose item
  spacing is already a `gap`-based grid or flex wrap the framework has no pattern for. `.gallery`,
  `.tag-list`, `.cluster`, `.masonry`, `.comment-thread`, `.subgrid` and `.grid-auto` already
  neutralise this automatically; `.no-rhythm` is the same escape hatch for a consumer's own custom
  list — add it alongside your own class (`<ul class="my-cards no-rhythm">`) to opt out. It wins by
  cascade layer (`vitops.utilities`, later than every pattern's `vitops.components`), the same
  guarantee a colour utility uses to beat a pattern's own background — no selector tricks needed on
  your end.

### Patch Changes

- **Fixed — `.banner[hidden]` now actually hides (all formats).**

  `.banner`'s own `display: flex` and the UA `[hidden] { display: none }` rule are both 0-1-0
  specificity, and the author stylesheet wins that tie by source order — so `<p class="banner" hidden>`
  rendered visibly instead of hiding. Added an explicit `.banner[hidden] { display: none }` override.
  No markup change required.

- **Added — `vitops init --site` and `vitops setup`, the scripted client-onboarding path.**

  `vitops init --site [--name] [--url]` scaffolds a starter `site.json` (the umbrella `Config`,
  embedding a starter design system at `designSystem.themes.default`) instead of a bare
  `design-system.json` — exported as `defaultSiteConfig()` from `@getvitops/generator`, alongside a
  new `CONFIG_SCHEMA_LOCAL_PATH` and an optional `$schema` field on `ConfigSchema` so a scaffolded
  config gets editor autocomplete the same way `design-system.json` already does.

  `vitops setup <repo|hosting|domain|search|ads|all>` (new `@getvitops/utils/hosting` subpath: a
  pure planner + `wrangler`/`gh`-shelling executors, following the same idempotent
  plan/observe/apply split as `onboarding`/`ads`) automates GitHub repo + branch policy and
  Cloudflare dev D1/R2 + repo secrets, and plans/checks the workers.dev-vs-custom-domain
  consistency without ever applying the cutover itself — see AGENTS.md's new "Client onboarding"
  section for the full design rationale. `search`/`ads` forward to the existing `search setup`/
  `ads setup` subcommands rather than reimplementing them.

  No consumer-facing change in `@getvitops/vite` or `@getvitops/astro` in this release — bumped
  only because they are in the `fixed` release group with `generator`/`utils`/`cli`.
  `@getvitops/core` does have a real fix in this release; see the separate `banner-hidden-fix`
  changeset.

- **Fixed — five patterns rendered as `<ul>`/`<ol>` kept the UA list styles (all formats).**

  `.gallery`, `.tag-list`, `.cluster`, `.masonry` and `.comment-thread` never neutralised the
  browser's default list padding/margin/markers, so `<Gallery />`'s generated `<ul role="list">`
  (and any hand-authored `<ul>` carrying one of the other four classes) rendered with a
  40px-ish inline padding and a bullet on every item. Each now resets `margin`/`padding`/
  `list-style` behind a `:is(ul, ol)` gate — conditional so the class stays usable on a `div` —
  and neutralises `.rhythm :where(ul, ol) > li + li`'s sibling margin the same way `.subgrid` and
  `.grid-auto` already do, so an item inside a prose container doesn't pick up a stray top
  margin that offsets the first grid cell alone. No markup change required.

## 8.0.1

## 8.0.0

### Major Changes

- Rebuild the lightbox on one dialog + the existing carousel, fixing the flicker on
  prev/next and the stutter on open.

  **Breaking (`css`/`bricks` and `tailwind` formats — `.lightbox-dialog`'s markup
  contract changed):**
  - `<Gallery />` now emits ONE `<dialog class="lightbox-dialog">` per gallery,
    wrapping a `<Carousel />`, instead of one dialog per image. A `.gallery__trigger`
    is now a plain `<a href="#slide-id">`, not a `command="show-modal"` button.
  - `.lightbox-dialog__content` / `__image` / `__nav` / `__nav-button` /
    `__caption` are gone. The dialog's child is `.lightbox-dialog__track` (a
    `.carousel`) — prev/next, dots, arrow keys and swipe are the carousel's,
    reused rather than reimplemented. `.lightbox-dialog__close` is unchanged.
  - `<wc-gallery>` no longer builds nav buttons or steps between images — the
    nested `<wc-carousel>` does. It fires `gallery-open` (unchanged shape) and
    re-emits the carousel's own stepping as `gallery-change`.
  - `packages/core/src/web-components/utils/gallery.ts` dropped `keyToAction` and
    `swipeAction` (the carousel's own key/swipe handling covers both now).
    `stepIndex`/`preloadTargets` are unchanged.

  **Why:** stepping used to close one `<dialog>` and open another, which made
  `animation.css`'s top-layer driver play a full exit-then-entry transition on
  every step — visible as a flicker on prev/next, by construction, not a bug to
  tune away. Opening also awaited the full image's `decode()` before starting the
  view-transition morph, so the dialog visibly stalled on a slow network. One
  dialog containing one carousel makes the first failure mode unrepresentable
  (stepping is a scroll, not a close/open pair) and removes the wait for the
  second (the morph starts immediately, painting the thumbnail as a CSS
  background placeholder until the full image arrives).

  **Also improved, not just fixed:** the no-JS fallback is no longer a _stripped_
  lightbox — it's a genuine one. Each trigger is ordinary fragment navigation
  (`:has(:target)` in `lightbox.css` reveals the dialog), which needs no Invoker
  Commands polyfill in any engine, and it now has working prev/next with no
  JavaScript at all — the previous per-dialog fallback had no way to express that.

  **Migration:** a consumer using `<Gallery />` needs no changes — the component's
  props are unchanged. Anyone who hand-authored `.lightbox-dialog` markup (per
  `docs/concepts/patterns.md` / `docs/css/classes.md`) must move to the new single-
  dialog-wrapping-a-carousel shape; see `patterns.astro`'s "Gallery, hand-authored"
  demo for the reference markup. `<wc-gallery>` consumers listening for
  `gallery-change` keep the same event shape (`{ index, total }`).

### Minor Changes

- Add Google Business Profile reviews: fetch, cache, render.
  - **`vitops reviews`** (new CLI command) fetches a client's GBP reviews (legacy v4 API — the only
    one that has them) and writes them to `.vitops/reviews.json`, meant to be committed so a build
    never needs a live Google credential. `--dry` prints the plan; `--check` diffs against the cache
    without writing. Requires the same `VITOPS_GOOGLE_CLIENT_ID`/`_CLIENT_SECRET`/`_REFRESH_TOKEN` (or
    ADC login) `search setup` uses, scoped to `business.manage` — **and the calling GCP project must
    be allowlisted by Google first**, a separate one-time approval from every other Google API here.
  - **`site.reviews`** (config): which `organization.locations` to fetch, and per-location
    `featured`/`minRating`/`sort`/`limit` selection. `schema` (JSON-LD) and `avatars` both default to
    **off** — see the migration notes below.
  - **`@getvitops/utils/reviews`** (new subpath): the pure plan/select/merge functions plus the GBP
    fetcher and cache reader/writer, mirroring `./indexing`'s pure/IO split.
  - **`<ReviewCard>`** (new Astro component, `@getvitops/astro`): one review card from a cache entry.
    No web component — nothing here needs progressive enhancement. Composes the existing
    `schemas/Review.astro` for JSON-LD only when both `schema` and `itemReviewed` are passed.
  - **`<Marquee>`** (new Astro component): the tier-3 wrapper `wc-marquee`/`marquee.css` was missing.
  - **`.review` pattern** (`css`/`bricks` and `tailwind` formats): a new config-generated
    `patterns.items.review` entry plus `packages/core/css/patterns/review.css` for the structural
    parts (rating, identity, body, reply, source link). Two new semantic icon names, `star` and
    `star-half`, across every icon set.

  **Migration:** no breaking change. A site adding `site.reviews` should read the "Google reviews"
  section in AGENTS.md before enabling `schema` — Google's structured-data policy treats a business
  marking up reviews of itself as ineligible for review rich results and risks a manual action, which
  is why it defaults off.

- Repo-wide simplification pass: de-boilerplate the CLI, dedupe shared cache/plan
  primitives in `@getvitops/utils`, drop dead code, and tighten dependency hygiene.

  No breaking changes. (`vitops icons`'s `--site` flag was briefly going to be renamed to
  `--input` for consistency with the other `Config`-anchored commands — deferred rather than
  spending a major bump on a rename with no other breaking change riding along; it stays
  `--site` for now.)

  **Fixed:**
  - `@getvitops/core`'s 12 runtime deps (`lit`, both `@oddbird` polyfills, both
    `@webcomponents` packages, `colorjs.io`, etc.) were listed as `dependencies` despite
    being bundled into `dist/elements.js`/`dist/polyfills.js`/`dist/deferred.js` — a
    consumer installed them twice for nothing. Moved to `devDependencies`; no change to
    what ships.
  - Deleted `old-css-lib/` (59 files), superseded by `packages/core/css/` since the
    in-memory bundling change — no consumer-facing effect, it was not part of any
    published output.
  - Deleted a dead Astro module (`packages/astro/src/scripts/deferred.ts`) that had
    silently diverged from `packages/core/src/js/deferred.ts` and had zero importers.

  **No consumer-facing change in `@getvitops/vite`** beyond the fixed-group version bump —
  task-graph and caching fixes internal to this repo's own build.

  Everything else (the `cli.ts` file split into `commands/{search,ads}.ts`, shared
  `json-store.ts`/`plan-format.ts` helpers in `@getvitops/utils`, a `.github/actions/setup`
  composite action, restatement-comment cleanup) is internal refactoring with no change to
  any published API, CLI flag, or generated output.

## 7.0.0

### Major Changes

- aad43b7: A gallery/lightbox that is a fully working modal lightbox with **zero JavaScript**, plus
  `ImageMetadata` support in `<Carousel />`.

  Only `@getvitops/core`, `generator` and `astro` change here. This changeset makes **no
  consumer-facing change** to `utils`, `cli` or `vite` — they still ship in this release because
  the six share one version, but from a different changeset (`localbusiness-schema.md`) that
  touches `utils` and `generator` for an unrelated reason.

  **Breaking — `css`/`bricks`/`tailwind` (all formats):** the `.lightbox` thumbnail grid is now
  `.gallery`, so it composes with the dialog it opens (`.lightbox-dialog`, unchanged) rather than
  sharing its name. `vitops lint --fix` cannot cover this: `movedTokens()` renames colour token
  names only, and there is no class-rename mechanism in `@getvitops/cli`. Migrate by hand:

  | Old                | New               |
  | ------------------ | ----------------- |
  | `.lightbox`        | `.gallery`        |
  | `.lightbox__item`  | `.gallery__item`  |
  | `.lightbox__thumb` | `.gallery__thumb` |

  `.lightbox-dialog` and its `__content` / `__image` / `__close` / `__nav` / `__nav-button` /
  `__caption` parts are unchanged.

  **Added — `css`/`bricks`/`tailwind` (all formats):** `patterns/gallery.css` — the `.gallery` grid,
  now on the token cascade (`--br-gallery` etc.) it only half-had before.

  **Added — `wc`:** `<wc-gallery>` (`@getvitops/core/elements`). Wraps a `.gallery` grid of
  `command="show-modal"` triggers and the `.lightbox-dialog`s they open. With no JS, each trigger is
  a real Invoker Commands button for its own dialog — open and close both work. `<wc-gallery>` adds
  what the fallback deliberately cannot contain: prev/next, arrow keys, swipe (horizontal to step,
  vertical to dismiss), an announced image counter, neighbour preload, and a thumbnail → full-image
  `document.startViewTransition` morph where supported. Prev/next can't exist in the fallback — a
  second `show-modal` invoker inside an already-open dialog stacks a second modal rather than
  replacing the first — so it is generated by the element, never authored, the same rule
  `<wc-tree>`'s search field follows.

  **Added — `astro`:** `<Gallery />` (`@getvitops/astro/components/Gallery.astro`) — emits a
  `.gallery` grid plus one `.lightbox-dialog` per image and its own `<wc-gallery>`; do not wrap it in
  one. Images take `string | ImageMetadata`, rendered through a new internal `<ResponsiveImage />`
  helper: a plain string renders the same raw `<img>` every component here used before, unchanged;
  an `astro:assets` import renders through `<Picture />` for AVIF/WebP derivatives.

  **Changed — `astro`:** `<Carousel />`'s `CarouselSlide.src` now also accepts `ImageMetadata`,
  through the same `<ResponsiveImage />` helper, plus a new `formats` prop. Every existing
  string-`src` call site renders byte-identical markup — purely additive.

  **Added — `wc`:** the Invoker Commands API (`<button command commandfor>`) polyfill
  (`invokers-polyfill`, feature-detected via `@getvitops/core/polyfills`) — resolves the TODO
  `polyfills.ts` carried since 4.0. `<wc-gallery>`'s fallback and `<Drawer />` (which already emitted
  `command="show-modal"` unconditionally) both now get real cross-browser coverage rather than
  depending on it being "too new to rely on yet." Fetched only in an engine that doesn't support the
  API natively, so a current browser downloads none of it.

  **Migration:** rename `.lightbox` → `.gallery` and `.lightbox__item`/`.lightbox__thumb` →
  `.gallery__item`/`.gallery__thumb` wherever authored (see table above); everything else is
  additive. Consumers using the CSS pattern with no JS need no other change — the fallback markup is
  unchanged in shape, only the class names moved.

- eb9ac79: `<wc-tree>` gains WAI-ARIA tree semantics and roving-tabindex keyboard navigation, and the
  keyboard-navigation code behind it lands as shared utilities the next roving-tabindex component
  (Dropdown, Tabs, Combobox) can reuse.

  **Breaking — `wc` (`@getvitops/core`).** On upgrade, `<wc-tree>` now unwraps every branch's
  `<details>`/`<summary>` into a plain, JS-owned structure (`role="tree"` on the root,
  `role="treeitem"` on every item, `role="group"` on every nested list, a roving `tabindex`, and
  `aria-expanded` mirroring expand state). This is a deliberate, named exception to the framework's
  normal "parse the fallback and augment it in place" rule — the alternative, an ARIA-attribute
  overlay left on top of the native `<details>`/`<summary>` structure, was tried first and rejected
  because `<summary>` stays focusable regardless, which leaves a permanent duplicate `role="button"`
  node inside every branch. The no-JS fallback is completely unaffected: it is still native nested
  `<details>`, exactly as `<Tree />` has always rendered it, and `enhance={false}` still gets the
  bare fragment with no `<wc-tree>` at all.

  Two concrete things break for a consumer that reached into the enhanced DOM directly:
  - A script holding a reference to the original `<details>`/`<summary>` nodes — including one
    captured via `getElementById` before upgrade, since the flat markup shape's `<details>` carries
    the item's `id` — loses that reference once JS runs. `tree-toggle` (mirroring the existing
    `tree-filter` custom event) is the replacement surface for reacting to expand/collapse.
  - `<wc-tree>` becomes a single tab stop. Tabbing through every row in a large tree no longer
    works; arrow keys replace it (Up/Down between visible nodes, Right/Left to open/close a branch or
    step in/out, Home/End, type-ahead), matching the WAI-ARIA tree pattern. Left/Right flip under
    `direction: rtl`.

  **Fixed — `wc` (`@getvitops/core`).** `<wc-carousel>`'s dot-nav arrow keys now follow writing
  direction. In an RTL document, `ArrowLeft` moves the roving tabindex to the visually-left dot and
  `ArrowRight` to the visually-right one — previously both were index-based and moved the focus ring
  against the direction the dots are actually drawn in. `ArrowUp`/`ArrowDown` are unchanged and never
  flip (`direction` is a horizontal-axis property). The prev/next buttons are unchanged too — they
  still step to the previous/next slide in both directions, and only their glyph flips. Also fixed:
  two arrow presses faster than the dot nav's smooth scroll can settle now reliably advance two dots
  instead of sometimes landing on the same one twice.

  **Changed — `css`/`bricks`/`tailwind` (all formats).** `patterns/tree.css` gains a `.tree__summary`
  row class (the enhanced-state replacement for `<summary>`), a hand-rolled expand/collapse animation
  replacing the native `<details>` one that no longer applies post-upgrade, and a focus ring scoped to
  the row rather than the whole item (the roving tabindex now lands on `.tree__item`, whose box wraps
  its entire subtree once expanded). Visually equivalent to before; no consumer class rename needed.

  **Added — `wc` (`@getvitops/core`, internal).** `web-components/utils/keynav.ts` (generic
  key-decoding + type-ahead primitives) and `utils/tree-nav.ts` (tree-specific navigation decisions)
  are new pure modules, and `utils/RovingTabindex.ts` is a new shared `ReactiveController` — modelled
  on the existing `DragController` — that owns roving-tabindex bookkeeping for any keyboard-navigable
  group. `<wc-carousel>`'s dot nav now runs on it too, and `<wc-gallery>` reuses `keynav.ts`'s
  `stepIndex`. None of the three are in `@getvitops/core`'s public `exports` map. Only
  `RovingTabindex` is re-exported from `web-components/index.ts`, the same way `DragController`
  already is, not as new published API; `keynav.ts` and `tree-nav.ts` stay internal modules imported
  directly by path (as `RovingTabindex.ts` and `gallery.ts` already do) since neither is consumed
  outside the components that already import them directly.

  **This changeset makes no consumer-facing change in `@getvitops/generator` beyond documentation
  output.** `tiers.ts`'s `tree` entry gains `tree__summary` to its class list and describes the new
  keyboard navigation and ARIA semantics — this changes what `vitops docs components` /
  `concepts/components.md` render for the `tree` pattern, nothing else. `generator`'s real change in
  this release is unrelated to `wc-tree` — see `localbusiness-schema.md`.

### Minor Changes

- a6a8b39: `radii.pill` / `--br-pill` is gone. `999px` is a shape, not a design decision, so it no longer
  has a config-editable token of its own — it's now the `rounded-full` utility, named and valued
  to match Tailwind's own class, alongside a new `rounded-none`.

  **Breaking — `css`/`bricks` only** (the tailwind format never emitted `--br-pill`; Tailwind
  already ships `rounded-full`/`rounded-none` natively and always has). A consumer who overrode
  `--br-pill` directly, or set `radii.pill` in their own `design-system.json` expecting it to
  reshape the switch track, the facet-list count or the badge-indicator bubble, has to migrate:
  - The switch track, facet count and badge indicator each already had their own consumer hook
    (`--br-switch-track`, `--br-count`, `--br-badge-indicator`) and now fall back straight to the
    literal `999px` instead of chaining through `--br-pill`. Override the specific hook instead of
    the removed shared one.
  - `.badge` is unaffected — it already resolved to `999px` and still does, now via its own
    override (`patterns.items.badge.overrides.br`) rather than a shared primitive.
  - Anything that wants a fully round corner outside those three patterns should reach for
    `class="rounded-full"` (or `rounded-none` to zero one out) rather than a `--br-*` variable.

  This is **not** reachable by `vitops lint --fix` — its token-rename table is built from colour
  role names, and there is no equivalent static table for a shape primitive going away — so this
  entry is the migration.

  `radii.circle` / `--br-circle` (50%) is untouched: `status`, the radio and the switch thumb all
  depend on it, and Tailwind has no equivalent to defer to.

- 7b391b3: Add `<wc-counter>` — animates a number from a start value to the value already in its fallback
  text, on intersection. The stat/percentage figure in a media tile ("0 → 94%"), a KPI row, a
  metrics band.

  No consumer-facing change in this release outside `core`, `generator` and `astro` — `utils`,
  `cli` and `vite` still ship in this release only because the six share one version.

  **Added — `css`/`bricks`/`tailwind` (all formats):** `.counter` / `.counter__value` /
  `.counter__presentation` (`patterns/counter.css`). A registered `--_n` custom property drives the
  count via a plain CSS `@keyframes` animation — the interpolation and the easing curve are CSS's,
  never duplicated in JS.

  **Added — `wc` (`@getvitops/core`).** `<wc-counter>` parses the final value out of its own
  `.counter__value` fallback text — never from a separate attribute, so the no-JS reading and the
  animated reading can't disagree — and renders it back through `Intl.NumberFormat`, seeded from the
  fallback text's own separators (a grouped `1,284` never animates through ungrouped intermediates).
  `counter()` cannot do that part: no decimals, no locale grouping, which is the one thing here that
  genuinely needs JavaScript.
  - Triggers on intersection via a single shared `IntersectionObserver`, not on upgrade — a counter
    below the fold that finished before the visitor scrolled to it would have done nothing.
  - `prefers-reduced-motion: reduce` means don't animate at all, checked before the observer is even
    created, with `patterns/counter.css`'s own reduced-motion query as a second belt.
  - The accessible name stays the final value for the whole animation: `.counter__value` is toggled
    to the framework's `.sr-only` utility while running, never hidden — `display: none`/`visibility:
    hidden` would pull it out of the accessible-name computation along with the visual hiding, and a
    screen reader must never be read ~60 intermediate numbers. The animated text lives in a separate
    `aria-hidden` presentation span it never reaches.
  - `data-from` (default `0`), `data-duration` (ms, default `1200`), `data-easing` (`linear` |
    `ease-in` | `ease-out` | `float-sine` | `float-bounce` — maps onto the real
    `--custom-ease-*`/`--ease-float-*` tokens, so a curve edited in `animation.css` cannot drift out
    of step with this element), `data-decimals` (inferred from the fallback text when absent).
  - Never leaves an intermediate value on screen as the resting state: disconnecting mid-animation
    restores the fallback immediately, and it was never mutated in the first place — only the
    presentation span was ever written to.

  **Added — `astro`.** `<Counter value="94%" />` emits its own `<wc-counter>` — do NOT wrap it in
  one, same rule as `Gallery`/`Carousel`/`Tree`. `value` is the only source of the final figure;
  there is no separate `to` prop, for the same one-source-of-truth reason the element itself parses
  its fallback rather than taking a duplicate attribute. `enhance={false}` emits the bare fallback
  for a page that cannot run `elements.js`.

### Patch Changes

- **Added — `utils`.** `itemListGraph()`, a pure schema.org `ItemList` JSON-LD builder — a sibling
  of `breadcrumbGraph()`/`localBusinessGraph()`. Extracted from `@getvitops/astro`'s `<Carousel />`
  so any consumer can build a valid `ItemList` (Google's "all-in-one page" carousel format:
  `ListItem.item` carrying `@type`/`name`/`url`) for content that isn't one of the six Google
  carousel rich-result types (`Article`/`Recipe`/`Movie`/`Course`/`Restaurant`/`Product`) — the
  entity type is no longer constrained to that set.

  **Changed — `astro`.** `<Carousel />`'s `CarouselItem['type']` now accepts any string, not just
  the six carousel rich-result types — non-breaking, the union only widens. It's a thin wrapper
  over `itemListGraph()` now; behaviour for existing callers is unchanged.

  No consumer-facing change in this release outside `utils` and `astro` — `generator`, `cli` and
  `vite` still ship in this release only because the six share one version.

  **Fixed — `core` (`css`/`bricks`/`tailwind` build output, all formats).** The CSS and HTML
  authored inside Lit's `css`/`html` tagged templates in `<wc-*>` component sources previously
  survived JS minification verbatim — a JS minifier treats a template literal's cooked text as
  opaque, so `elements.js` shipped ~690 lines of indented, unminified CSS (and the equivalent in
  HTML) inside an otherwise-minified 886-line file. Two source-level build transforms now collapse
  both before bundling: `postcss` + `postcss-lit` + `cssnano` for `css` templates, `minify-html-literals`
  (`conservativeCollapse: true`, so whitespace between inline elements in light-DOM components never
  collapses to zero) for `html` templates. `elements.js` drops from 886 lines / ~101 KB to 49 lines /
  ~96 KB. A second build step deduplicates the 17 `@license` comment blocks (only 6 are textually
  distinct) down to one verbatim copy of each — required by BSD-3/MIT/Apache-2.0's notice-retention
  terms either way, just no longer repeated once per source file that carries it. No API change;
  build-time only, and none of the added tooling (`postcss`, `postcss-lit`, `cssnano`,
  `minify-html-literals`) is a runtime or published dependency.

- Updated dependencies [c0c092b]
- Updated dependencies
- Updated dependencies [2b50f9e]
  - @getvitops/utils@7.0.0

## 6.0.0

### Major Changes

- Carousel rework: a scroll strip that is operable and discoverable with no JS in every engine, and
  real controls where the scroll-marker pseudo-elements are missing.

  `::scroll-button()`, `::scroll-marker` and `::scroll-marker-group` are still Chromium-only, and
  there is no usable polyfill (the one prototype targets the superseded syntax and only re-parses
  inline `<style>` elements). So the carousel no longer assumes them: `<wc-carousel>` builds real
  prev/next `<button>`s and a real dot nav where they are absent, styled from the same declarations
  as the native ones. Which branch is live is decided **by the stylesheet** — one `@supports` sets
  `--carousel-native-nav: 1` and the element reads it back — so the condition is written once and
  the two cannot disagree.

  **Breaking — `.carousel` is now a shell and `.carousel__track` is the scroller** (all formats). The
  hint and the controls need a home outside the scrollport, and absolute positioning against the
  shell replaces `position: fixed` + `anchor-name`/`position-area`, which pinned controls to a
  viewport corner in any engine without anchor positioning. The 5.x single-element form is still
  styled via `:not(:has(> .carousel__track))` and is promoted by the element at runtime, but it is
  deprecated: wrap your slides in `<ul class="carousel__track">`.

  **Breaking — looping is opt-in.** `<wc-carousel loop>` clones the slides; the default no longer
  does. Cloning triples the markup, duplicates every image element and makes the scrollbar report 3×
  the real content. `autoplay` implies `loop`. Migration: add `loop`.

  **Breaking — `[part='autoplay']` is now `.carousel__autoplay`** (aliased for one release; `part`
  only crosses a shadow boundary and this element is light DOM, so it was never a part). The button
  is also a child of the shell rather than the track, where it used to occupy a slide-width column.

  **Breaking — the host role is `group`, not `region`.** `region` is a landmark, so every carousel
  grew an entry in the landmark list. Pass `landmark` to `<Carousel />` where it really is one.

  **Changed (visual)** — the scrollbar is visible by default (`scrollbar-width: thin`, was `none`)
  and a "Scroll for more" hint renders above the strip; both dim once the visitor scrolls, via a
  scroll-progress timeline where available and a `data-scrolled` attribute otherwise. Opt out with
  `.carousel--no-scrollbar` and `hint={false}`. `@getvitops/core`'s `global.css` also gains a narrow
  media reset (`max-inline-size: 100%` on replaced elements, `block-size: auto` on `img`/`video`) —
  deliberately without `display: block`, which would change inline images in prose.

  **Added** — `@getvitops/astro/components/Carousel.astro`, a tier-3 wrapper emitting semantic
  `<ul>`/`<li>`/`<figure>` markup with the right per-slide image priorities: the first slide eager
  and high (the LCP candidate), the rest `lazy`/`low`/`async`. `loading="lazy"` is honoured for
  images clipped by a horizontal scroll container, so off-screen slides defer with no JavaScript at
  all. Also new: `carousel--markers-below` and `carousel--no-scrollbar`, and
  `--carousel-slide-aspect`, which keeps slide heights equal whatever each image's aspect ratio is.

  **Fixed** — `::scroll-button()` glyphs sat off-centre in their circles (`global.css`'s `*` reset
  does not reach a pseudo-element, so the button was `content-box` with the UA's `padding: 1px 6px`
  and `inline-size` + `aspect-ratio` sized an ellipse); the hover state was a no-op (it set the same
  token as the base rule); slide heights varied with each image's aspect ratio; navigation used
  physical `left`/`right` and so put "previous" on the wrong side in RTL; cloned slides duplicated
  their `id`s; and `scrollBy(clientWidth)` overshot whenever `--carousel-slide-size` was not `100%`.

### Patch Changes

- @getvitops/utils@6.0.0

## 5.0.0

### Major Changes

- **Dangling token references are now a build failure.** `validate()` resolves every `var(--…)` a
  config authors — in `patterns.defaults` / `radii` / `groups` / `items.*.{base,overrides,states}`,
  `typography.roles` and `shadows` — against the tokens that config actually emits. A reference to a
  token that does not exist used to validate, generate, minify and ship, then resolve to nothing in
  the browser: one downstream config shipped a `.cta` whose `color` fell back to `inherit` on a brand
  fill (unreadable text on every filled button), and two of its four dead references had been dead for
  several releases with nothing ever reporting them.

  The check is deliberately anchored to the namespaces the generator owns — `--color-*`, `--shadow-*`,
  `--z-tier-*`, `--surface-glass`, `--overlay` — the same discipline `vitops lint` follows. A pattern
  may legitimately reference a framework token from `@getvitops/core` or a hook of your own, and
  enumerating "every valid token" would make those false positives. A reference carrying a fallback
  (`var(--x, 0.25rem)`) is never flagged: that is you saying what happens when the token is absent.
  Errors name the config path and suggest the nearest token that does exist.

  Two related diagnostics ship with it:
  - **Pre-1.0 colour-grammar references are reported as one rename table**, not as a dozen separate
    "no such token" errors — the shape the 3.0 flat-config detector uses, applied to the 1.0 colour
    change. It is built from your own role names, and it says to apply the renames _simultaneously_,
    because several of them rotate (`--surface-bg` → `--color-bg-surface-muted`,
    `--surface-bg-bold` → `--color-bg-surface`) and sequential replacement compounds them.
  - **A surface-shaped role declared chromatic now warns.** A bare hue string is shorthand for
    `kind: "chromatic"`, which emits no bare `--color-bg-<role>` and no `.bg-<role>` — so writing
    `"surface": "ink"` silently removed `--color-bg-surface` and the 36 references the framework's own
    CSS makes to it. Relatedly, `--surface-glass`, `--overlay` and `.glass` are no longer emitted when
    `surface` is chromatic: they read `--color-bg-surface`, so emitting them pointed at nothing.

  **`vitops lint --fix` is now the migration tool.** It reads `var(--…)` out of CSS and `<style>`
  blocks (not just `class` attributes) and rewrites pre-1.0 token references in a **single pass**, so
  the rotating renames cannot compound. Nothing else is rewritten — every other finding it reports is
  a judgement call. Run it after a major bump.

  **`--help` works on every subcommand.** `vitops lint --help` used to exit non-zero with
  `Unknown option '--help'`; every leaf subcommand parsed its own argv strictly and none declared the
  option. It is now answered before dispatch, so no command can forget it, and a drift guard fails the
  build if a command has no documented options. (`validate`'s options were genuinely undocumented and
  now are.)

  **The Astro integration reads `site.tracking` and `site.legal.cookieConsent`.** These drive the
  generated cookie notice, while `vitops({ consent, tracking })` drove the runtime — two hand-synced
  declarations of the same fact with nothing comparing them, so a site could ship a notice naming
  categories its banner never offered, or disclosing an `_ac` cookie no capture script ever wrote, and
  the build was clean. The config blocks are now defaults (as `css` / `fonts` / `favicon` / `ads`
  already were) and a genuine contradiction — `true` against `false` on the same fact — **fails the
  build**, naming both sides. An absent option is not a contradiction; it just takes the config's
  value.

  Also fixed, each from a downstream report:
  - **`@getvitops/astro/tracking`** re-exports `@getvitops/utils/tracking` (plus `TRACKING_ENDPOINT`),
    so the documented conversion flow works with one install. Under strict pnpm app code cannot
    resolve a transitive dependency, and the obvious workaround — importing the same symbols from the
    package index — is the one that drags the integration's Node builtins toward a Worker bundle. This
    entry and `./routes` are both clean.
  - **`createConversionRoute`'s example was broken on every supported Astro.** It read the binding off
    `locals.runtime.env`, removed in Astro v6, while the package peers on `>= 7` — and because the
    throw precedes the response, Astro re-reads the request and reports a misleading "Body has already
    been used". It also called a `toNotifyContext()` helper that does not exist. The example now uses
    `import { env } from 'cloudflare:workers'` and a plain `NotifyContext`.
  - **`/api/track` is exported as `TRACKING_ENDPOINT`**, and the integration warns at build when
    tracking is on and no route answers it. It was a bare literal inside the inlined capture script:
    name the route file anything else and every `tel:` beacon 404s, conversions vanish, and nothing
    errors anywhere.
  - **`describeEvent` no longer reports "from Unknown"** for forms that don't have a field literally
    named `name`. It now falls back through `first_name`/`last_name`, `full_name`, and finally the
    email address.
  - **`sendEmail` takes `timeoutMs` (default 10s).** `binding.send()` had no deadline, so one hung
    attempt hung the request that produced it — indefinitely, in the one module otherwise built on
    always saying why. A timeout is retried, like any other transient failure.
  - **`vitops search notify` warns when the sitemap's URLs aren't on the configured origin.** A 404
    fails loudly; a well-formed sitemap belonging to someone else did not — a route collision served a
    valid document listing another site's pages and the run reported a healthy submission. Surfaces at
    `--dry`.
  - **`require()` warns when the page has no `<wc-consent>`.** The demand can never be granted, so
    whatever waited on it never runs — silently. Hit by rendering `<Tracking />` on pages where
    `<CookieConsent />` wasn't.
  - **`vitops agents` no longer writes a path it guessed.** It used to warn and then write "tokens
    live in `design-system.json`" into a project whose tokens are in `company.json`, with the four
    emitted `vitops generate` commands hard-coded to match — copy-paste-broken in exactly the projects
    that most need the block to be right. It now finds the config by shape, interpolates the resolved
    path into every emitted command, and fails rather than guessing when there is nothing to name.
  - **`vitops search setup --dry` and `vitops ads setup --dry` run without credentials.** A dry run
    that mutates nothing should not demand the token to mutate; with none set it plans from scratch
    and says so. (`--check` still needs them — drift is a comparison against live state.) Both now
    also mention that the Cloudflare token needs `Zone:Read` alongside `Zone:DNS:Edit` — the
    zone-by-name lookup uses it, and its absence read as "the zone isn't in this account".
  - **`vitops legal` names the files it wrote and flags new ones.** Enabling `cookieConsent` silently
    produced a `cookie-notice` document that then needs a page, a route, a link and a `policyUrl`; the
    command said only "3 files". The review reminder is also printed on the stdout path, where it was
    missing entirely.
  - **`vitops init` writes a versioned `$schema`** — `./node_modules/@getvitops/generator/schema.json`,
    following wrangler — instead of an unpinned unpkg URL that resolved to whatever was newest, so an
    editor validated a pinned project against a schema it wasn't built with.
  - **`favicon.backgroundColor` and `favicon.name` are described accurately.** `backgroundColor` is
    not manifest-only: it fills the opaque `apple-touch-icon.png` and `icon-mask.png`, which are
    written whether or not a manifest is. `name` documents that it and `themeColor` **together** are
    what make a site installable. The missing-background warning now also fires for a dark opaque mark,
    not only a transparent source — `apple-touch-icon` insets the logo and fills the surround either
    way.

- **The framework now says out loud which patterns are foundational, and reports it when you
  reach past them.** From repeated downstream reports: sites were inventing a `.wrap` class and
  using it everywhere instead of `.centered`, and `.subgrid` — the class for any set of cards —
  was going essentially unused. Neither failure is visible in a build: every class involved is
  real, nothing errors, and the page renders.

  **`.subgrid` was missing from the generated class reference entirely.** So was `.cluster`, and
  so was `.region`. `vitops docs classes` is the doc an agent is told to fetch for "which class
  do I apply", and the framework's answer for a set of cards was not in it — which is most of why
  it never got used. All three are now documented, along with `grid-auto`, and the reference opens
  with a **Foundations** section that states the six substitutions as
  _temptation → what to write instead_ rather than as a vocabulary list. The same table is now in
  the shipped agent skill and in the `@getvitops/create` template's `AGENTS.md`, because a pointer
  to a doc only helps someone who already suspects there is something to look up. (`css`/`bricks`
  and `tailwind` alike — this is documentation and the `TIERS` manifest, not emitted CSS.)

  **`vitops lint` gained three reuse rules and a markup pass.** The existing `.centered` rule only
  fired when the hand-written CSS already referenced `--width-measure`, which is precisely the
  author who was never going to hand-roll a container. It now also catches a page-scale
  `max-width` (≥ 48rem, or a `ch` reading measure) with auto margins, and a
  container-shaped class name — `wrap`, `wrapper`, `container`, `inner`, `shell`, … — carrying any
  width cap at all. Reading the cap out of `min()` / `clamp()` too. New rules report a
  hand-written `repeat()` grid as `.subgrid` (or `.grid-auto`), and a new **markup** pass reports a
  repeated card set laid out without either — a loop that renders a card, or three or more cards
  written out. That last one is the only check that can see this drift at all, since a card list
  built from utility classes contains no bad class and no hand-written CSS.

  All of these are `suggestion` severity, so they do not fail your build unless you pass
  `--strict`. They found five real instances in this repo's own docs site.

  **`vitops lint [files...]`** now takes explicit paths instead of scanning `--src`, so it can be
  wired into a pre-commit hook — `vp`'s `staged` key appends the staged files to whatever it runs,
  and a command that refused positionals could not be put in the one place the feedback lands at
  the moment the code is written. Unreadable and non-source paths are skipped rather than fatal. The
  `@getvitops/create` emdash template wires it up with `--strict` and adds a `lint:design` script.

  **Two answers for "the whole card is a link", because one cannot exist.** Reported downstream:
  agents dislike the `<li>` wrapper when a card is a link and write `<li><a class="card">` instead.
  That shape is **wrong in a way that renders fine**, which is why it survives review — the `<li>`
  is the grid item, so the anchor is an ordinary block inside it and the tranches within the anchor
  never reach the parent's shared row lines. The alignment `.subgrid` exists for silently does not
  happen, and the anchor does not fill the cell either. Putting the anchor in the grid's place
  (`<ul><a></ul>`) is invalid HTML, so there was genuinely no correct shape to reach for.

  There are now two, and they trade against each other because **no CSS-only technique can make a
  whole card clickable and leave its text selectable** — a transparent overlay necessarily receives
  the pointer-drag:

  | Want                                     | Use                                         |
  | ---------------------------------------- | ------------------------------------------- |
  | zero JS, whole card clickable            | `.stretched-link` — **text not selectable** |
  | selectable text **and** a clickable card | `<Cards>` / `<wc-cards>` — needs JS         |

  `.stretched-link` goes on a link inside the card; its `::after` covers the card.
  **`<wc-cards>` is a new tier-2 element** that adds no overlay and instead tells a click apart from
  the end of a drag, so text selection survives. Its fallback is the card's own link, fully usable
  with no JS, and the pointer cursor is applied by the element — so the affordance never appears
  without the behaviour. `<Cards>` emits it for you. They are alternatives, never layered: with an
  overlay present the JS has nothing to do, and `vitops lint` reports the combination. (All formats
  — pattern partials, deliberately not `utilities.css`, which the tailwind format skips on the
  invariant that everything left in it is a name Tailwind ships itself.)

  ### Breaking
  - **`<Subgrid />` renders its slot verbatim — author the `<li>` items yourself.**

    ```diff
      <Subgrid>
    -   <article class="card">…</article>
    +   <li class="card subgrid-card">…</li>
      </Subgrid>
    ```

    It used to parse the slotted HTML and rebuild each child as an `<li>`, carrying over only
    `class` and `style`. That existed solely because a `<ul>` may contain nothing else, and it cost
    more than it bought: the child's tag was discarded, `id`/`data-*`/`aria-*` were silently
    dropped, and `href` could not survive at all. Nothing is copied now, so nothing is lost. `as`
    picks the container (`ul` by default, `ol`, `div`), and all other props are forwarded — they
    were previously discarded, including `role`.

  - **`<Subgrid />` and `<Tree />` now emit `role="list"`,** as does the Bricks `sitenav` element.
    `list-style: none` stops Safari + VoiceOver announcing a `<ul>` as a list, so every marker-less
    framework list was silently losing the semantics its `<ul>` was chosen for. If you hand-write
    `.subgrid`, `.list`, `.facet-list`, `.nav-items`, `.collapse-menu` or `.tree` markup, add
    `role="list"` yourself — the framework cannot add it to markup it does not render, and each
    partial now says so at the `list-style` reset.
  - **`<Cards />` no longer adds `class="card"` to slotted children,** because it no longer parses
    them. Write the class on the item. It now emits `<wc-cards>` around a `<Subgrid>`, which is what
    makes the whole card clickable — and like `<Tree />`, **it emits its own element, so do not wrap
    it in `<wc-cards>` yourself.** It also previously passed a `role="list"` that `<Subgrid>` silently
    discarded, so that never took effect.
  - **`.subgrid-card` now sets `position: relative`**, so `stretched-link` inside it needs no extra
    class. If you were absolutely positioning a descendant of a `.subgrid-card` against an ancestor
    _outside_ that card, it will now resolve against the card. Move the positioning context
    explicitly. (`css`/`bricks`/`tailwind` — the pattern partial is inlined into all three.) Not
    reachable by `vitops lint --fix`: the fix depends on which ancestor you meant, which the
    linter cannot know.

  ### Fixed
  - **`packages/generator/src/docs.ts` contained a literal NUL byte** (`CODE_SLOT`, written as the
    raw character rather than an escape). libmagic classified the file as `data` rather than text, so
    grep and ripgrep treated the largest doc emitter in the repo as **binary and silently skipped
    it** — every search for a string in it returned nothing, with no error. It is now written as the `\u0000` escape.
    Behaviour is identical; the file is searchable.
  - **`.grid-auto` is documented.** It was a real framework class for auto-fit card grids with no
    entry in the class reference, so the honest alternative to `subgrid` was as invisible as
    `subgrid` itself.
  - **`.raised` replaces the advice to use `.relative` above a `stretched-link` overlay**, which
    could not work: a positioned element at `z-index: auto` does not rise above an explicit
    `z-index` regardless of DOM order, so a second link or button in the card stayed underneath and
    unclickable. `.raised` sets both, against the same `--z-tier-raised` token the overlay now uses
    instead of a hard-coded `1`.

### Patch Changes

- Updated dependencies
  - @getvitops/utils@5.0.0

## 4.1.0

### Patch Changes

- Updated dependencies [2c890c0]
  - @getvitops/utils@4.1.0

## 4.0.0

### Major Changes

- c6b99e7: Consent is now demand-driven: the banner appears when something actually needs permission, not on every first visit.

  Previously, enabling the gate showed a banner to every new visitor regardless of what the site did — including sites whose only analytics provider was cookieless, where there was nothing to consent to. The build decided whether the machinery shipped and the runtime showed the banner because no cookie existed yet.

  Now those are two separate facts. The build decides what the banner _can_ ask (rows in the markup); the runtime decides what it _does_ ask. A gated tag registers its demand when it reaches its loading strategy, and `<color-scheme-toggle>` registers `preferences` when a visitor picks a scheme. A site that gates nothing never interrupts anyone.

  **Breaking — consent cookie schema (v1 → v2).** Consent is now recorded per category as granted / declined / **not yet asked**. The third state is what lets a later demand ask about a category an earlier prompt didn't cover: accepting an analytics banner no longer silently declines preferences. Every stored v1 choice is invalid and re-prompts once — a v1 cookie asserted a definite answer for categories the visitor was never shown.

  **Breaking — `ConsentApi`.**
  - `needed()` now means "something demanded a category the visitor hasn't answered", not "no cookie yet". A custom banner calling it will now stay hidden until something asks.
  - `ConsentState.decided` (a single boolean) is gone. Use `decidedFor(state, category)`, or `undecidedCategories(state)`.
  - New: `require(category)` registers a demand and reports whether it is granted; `request(category)` resolves once the visitor answers it; `demanded()` lists what has asked so far.
  - `acceptAll()` / `rejectAll()` still mean every optional category. The banner no longer routes its buttons through them — "Accept" applies to the categories on screen.

  **Breaking — `<color-scheme-toggle>` persistence.** The chosen scheme still applies immediately, but writing it to `localStorage` now waits on the `preferences` category **when the site has a consent gate**. Sites without `consent` enabled are unaffected and keep storing as before. If your site enables consent and offers a theme toggle, make sure `preferences` is among the offered categories (it is by default).

  **Changed — offered categories.** `consent.categories` defaults to `['analytics', 'preferences']` (plus `marketing` when a configured tag needs it) rather than only what analytics detection could see. An unused row is hidden markup, so offering broadly costs nothing and covers `data-consent` markup no build-time scan can find. Pass `categories` explicitly to narrow it.

  **Added — `<Head />` emits a small inline consent stub** when the gate is on. `consent.js` and `elements.js` are both deferred with no ordering between them, so without it a theme toggle could be clicked before the gate existed, read "no gate", and store. The stub answers `false` and queues, and the runtime replays the queue on load.

  **Fixed — the generated cookie notice** now discloses the stored display preference when `preferences` is offered, and no longer promises a banner "shown when you first visit", which is no longer how the banner works.

- Every custom element now carries the `wc-` prefix. **Two renames affect existing markup:**
  - `<color-scheme-toggle>` → **`<wc-color-scheme-toggle>`**
  - `<wc-multifield>` → **`<wc-multi-field>`**

  Update your templates. An unknown element name is not an error — the browser treats it as an
  inert `HTMLUnknownElement` — so a missed rename shows up as a control that renders and simply
  never works, with nothing in the console.

  `<wc-multifield>` was itself renamed in 3.0 (from `<multi-field>`), and hyphenating it now
  means the tag matches its pattern name and its Bricks element everywhere else in the toolchain;
  `3.0` shipped the inconsistency by accident.

  **Unchanged:** the Bricks element keys (`vitops-color-scheme-toggle`, `vitops-multi-field`), so
  elements already placed on a Bricks page keep working; the custom properties; and the events.

  The remaining renames are prefix-only and reach no consumer: `<color-wheel>`, `<icon-picker>`,
  `<oklch-color-picker>` and `<typography-config>` are registered but shipped in **no bundle** (the
  editor-v2 track), so those tags were already inert in a consumer project — `vitops docs components`
  now says so per element rather than leaving it to be discovered.

### Minor Changes

- 14813fa: Add `<wc-tree>`, and a schema walker that feeds it.

  `<wc-tree>` is progressive enhancement for the existing `.tree` pattern: given a nested
  `<details>` disclosure tree it adds a filter, expand-all / collapse-all, and hash deep-linking.
  It ships in `elements.js`.

  `@getvitops/astro` gains `./components/Tree.astro` and `./components/tree.ts` (its `TreeItem`
  type) to build that markup from data. As with every wrapper over a web component, `<Tree />`
  emits the `<wc-tree>` tag itself with the accessible fallback inside — so `<Tree items={…} />`
  is the whole call, and wrapping it in your own `<wc-tree>` nests two elements on one tree.

  The slotted markup is the whole content and works without it — every node readable, expandable
  and linkable — so the element only adds what CSS cannot do. Four things worth knowing:
  - **The toolbar is generated, never authored.** A search field that does nothing is worse than
    no search field, so the controls exist only once the element upgrades.
  - **Deep-linking is the non-obvious one.** A node inside a closed `<details>` has no layout box,
    so the browser's own fragment navigation finds nothing and silently stays at the top of the
    page. `<wc-tree>` opens the target's ancestors — and the target's own disclosure — then scrolls.
  - **Filtering matches a node's own label and description, never its subtree's text.** The obvious
    `textContent` implementation makes every ancestor of a hit match, so the root matches any query
    and the filter narrows nothing. That decision lives in a pure, tested module (`matchTree`)
    rather than in the DOM wiring.
  - **It initialises even when upgraded mid-insertion.** An element connected during an
    `innerHTML` write — a view-transition swap, a client-side navigation — has no children yet
    (measured: zero). Setup retries once the insertion completes, because the failure mode was
    silent: no toolbar, no filter, no deep link, no error.

  `patterns/tree.css` now supports two markup shapes: the item may be the `<details>` (the
  pattern's original contract) or an `<li class="tree__item">` wrapping one, which is what gives
  assistive tech list position and depth.

  **`.tree` indent is fixed and now fluid**, which matters for any deep tree. Three separate leaks
  compounded, each invisible in the CSS and each charging roughly one extra indent per level:
  - the rule set both `margin-inline-start` and `padding-inline-start` to `--tree-indent`;
  - `.tree { padding: var(--_p) }` applied to every nested `.tree`, not just the outermost — on all
    four sides, so it narrowed from the end as well;
  - `patterns/details.css` gives every non-summary child of a `<details>`
    `margin-inline: var(--_content-margin)`, and its `details, .details` selector takes `:is()`
    specificity under CSS nesting (**0-1-1**), so `.tree { margin: 0 }` at 0-1-0 _loses_ to it. A
    nested tree is exactly such a child.

  Measured in a browser: **41px per level against a 24px design**, so a 9-deep tree spent 382px on
  indent and left its deepest label 162px wide. Now 24px per level, 198px total, and 653px of label.
  The nested rule resets both box axes before applying the one indent it owes, and the default is
  `clamp(0.75rem, 2.5vw, 1.5rem)` — 12px on a phone, 24px on a desktop — because a tree's depth is a
  property of the data and cannot be known when the pattern is written. `--tree-indent` still
  overrides it, and the `--lines` elbow derives from the same resolved value so the two cannot
  disagree.

  **Leaf rows now align with their branch siblings.** A branch spends a toggle column on its chevron
  before its label; a leaf has none, so every leaf label sat one full column (24px, measured) to the
  inline-start of its siblings and nothing at a given depth lined up. `.tree` exposes
  `--_node-indent` (the toggle column) and `--_leaf-indent` (what a row without a toggle owes to
  reach the same label column); `.tree__content` and `.tree__desc` both read the latter rather than
  re-deriving the sum.

  `<wc-tree>` also wraps its generated filter in `.input-group`, because `forms.css` styles text
  controls as `.form-group > input` / `.input-group > input` — a bare `<input>` rendered with the
  browser's 2px inset border and square corners next to the framework's own rounded controls.

  `schemaTreeNodes(schema, { idPrefix, maxDepth, prune })` is new in `@getvitops/generator`: it walks
  a JSON Schema — the same walk behind the `authoring.md` / `config.md` references — and returns tree
  **data**, not markup, so each medium renders it (markdown for agents, an accessible `<details>`
  tree for a site). Field ids are dotted config paths (`site.analytics.clarityId`), so any field can
  be linked to directly.

  `prune` exists for a specific hazard. The project config declares `designSystem.themes` as a
  looser shape than `DesignSystemSchema`, because the full one is applied separately by
  `resolveTheme` — so its embedded copy is an **approximation**, and measurably missing the
  descriptions for `colors`, `colors.palette`, `colors.roles` and `colors.utilities`. Anything
  rendering that copy as the token reference would silently document the colour system less well
  than the toolchain already does; `prune` lets a caller stop at the wrapper and render `jsonSchema`
  alongside instead.

  `renderInlineMarkdown()` is exported for schema description text. It **lifts code spans out before
  applying emphasis**, and that ordering is load-bearing rather than tidy: `colors.utilities`
  describes its families as `` `bg-*` ``, `` `text-*` ``, `` `border-*` `` — literal asterisk
  _wildcards_. Run emphasis over the raw string and the `*` closing `bg-*` pairs with the one
  closing `text-*`, italicising the text between two unrelated utilities and eating both asterisks,
  leaving prose that names families which don't exist. It also now renders single-asterisk emphasis,
  which the schema does use (`*presentation*`, `*domain properties*`) and which previously printed
  the asterisks literally.

  Also fixed: `config.md` claimed "Only the wrapper is listed here" under `designSystem` and then
  emitted the entire token schema anyway — `themes.<name>` _is_ a design system, so the walk
  descended into it. It now stops at the wrapper and delegates to `authoring.md` as it always said
  it did.

### Patch Changes

- 14813fa: Fix `<wc-entries>`, `<wc-carousel>` and `<wc-marquee>` silently failing to enhance when inserted
  dynamically.

  All three parse their slotted markup in `connectedCallback` and return early when they find
  nothing. That is fine when `elements.js` loads as a deferred module, because the document is
  fully parsed before any definition registers. But an element upgraded _during_ insertion is
  connected **before its children exist** — verified: an `innerHTML` write runs
  `connectedCallback` with zero children.

  So on an Astro view-transition swap, a client-side navigation, an `innerHTML` write or a cloned
  template, `<wc-entries>` never built its table, `<wc-carousel>` never cloned its slides or
  started autoplay, and `<wc-marquee>` never took over from the CSS-only path. Nothing errored;
  the un-enhanced fallback just stayed on screen, which is why this went unnoticed.

  Initialisation is now expressed as a function that reports whether it found its markup, and is
  retried once the insertion completes (`initFromLightDom`). Setup is guarded so a retry after a
  genuinely empty state can't double-apply — an `<wc-entries>` building its table twice would
  have been the obvious way to fix this badly.

  `<wc-tree>` uses the same helper. If you write a light-DOM component, use it too; the hazard is
  documented in `web-components/utils/upgrade.ts`.

- a9d7916: Fix `sitenav` shipping its drawer geometry into its navbar state.

  A `.sitenav` carrying both a drawer-direction modifier and a breakpoint promotion rendered its navbar one full panel-width toward the inline-end at and above the promotion width — off the page, with a horizontal scrollbar and anything laid out after the panel pushed out of view. Reported downstream against `sitenav--bp-lg sitenav--drawer-end`; it affected every `--bp-*` value and both drawer directions.

  One cause, three symptoms. `@container` contributes no specificity, so when the four per-breakpoint blocks were consolidated into a single style query in 3.0.0, the wide-state reset lost the `.sitenav--bp-*` class that had been winning it the tie. Every narrow-state rule with a heavier selector then won _inside the wide state_:
  - `.sitenav--drawer-end .sitenav__panel` (0,2,0) beat the navbar's `translate: none` (0,1,0) — the reported bug.
  - The mobile accordion's `.sitenav__item--branch > .sitenav__submenu { overflow: hidden }` (0,2,0) beat the dropdown's `overflow: visible`, which **clipped away every third-level megamenu** at width. Its `padding-inline-start: 1rem` leaked in the same way.
  - The wide block's counter-rule for depth caps beat the base `.sitenav__submenu { display: flex }`, so a `sitenav__item--desktop-branch` dropdown lost its column direction and gap.

  The drawer and the navbar are now mutually exclusive branches of the same style query — `@container style(--_sitenav-wide: 0)` alongside the existing `: 1` — so there is no cascade contest to lose rather than a contest that is currently being won. A new test in core asserts the invariant across every two-state pattern.

  **Two visible changes at width, both intended:** dropdown padding is now symmetric `0.5rem` (it was `1rem` on the inline-start side only), and depth-capped dropdowns regain their `0.25rem` gap.

  Also fixed in the same pattern: `.sitenav__panel` never undid the UA `[popover]` sheet's `margin: auto` and `height: fit-content`, so `inset-block: 0` bought nothing and the drawer rendered as a content-height card floating in the vertical centre instead of filling the edge. It is now a full-height drawer, and the auto margins no longer absorb free space when a promoted `.sitenav` is stretched rather than content-sized.

  Note the narrow state now also depends on `@container style()` (Chrome 111 / Safari 18 / Firefox 128), which the wide state already required. On an older engine the sitenav degrades to a popover holding an expanded link list — usable and accessible, but neither drawer nor navbar.

- Updated dependencies [c6b99e7]
- Updated dependencies [f7bc0a0]
- Updated dependencies [ceed51f]
  - @getvitops/utils@4.0.0

## 3.0.0

### Major Changes

- 6e68ace: **Breaking:** the site config is now a three-section `Config` — `designSystem`,
  `organization`, `site`.

  The flat `SiteConfig` held the company (`organization`, `contact`, `locations`) and the
  deployment (`analytics`, `environments`, `seo`, `legal`) as peers, so no single noun
  described it, and a second site sharing the same company had no way to say so. The three
  sections split those apart: several sites can now carry one `organization` and differ only
  in `site`.

  **Migrating.** `designSystem` stays at the root, and the fields already under
  `organization` stay where they are. Everything else moves into one of two sections:
  - → `site`: `defaultLocale`, `locales`, `domains`, `dns`, `cloudflare`, `environments`,
    `abTesting`, `fonts`, `tags`, `postTypes`, `galleries`, `testimonials`, `templates`,
    `navigation`, `seo`, `analytics`, `notifications`, `tracking`, `security`, `legal`,
    `icons`, `favicon`, `deployment`
  - → `organization`: `contact`, `primaryLocation`, `locations`, `services`, `links`

  You do not have to work this out from the list: `vitops validate` detects a pre-3.0 flat
  config and prints every move by name, rather than reporting a dozen unknown keys.

  ```jsonc
  {
    "designSystem": {
      "themes": {
        "default": {/* … */},
      },
    },
    "organization": {
      "name": "Acme",
      "contact": "hq",
      "locations": {
        "hq": {/* … */},
      },
    },
    "site": {
      "defaultLocale": "en",
      "domains": {/* … */},
      "analytics": {/* … */},
    },
  }
  ```

  **Renamed exports** (`@getvitops/generator`): `SiteConfigSchema` → `ConfigSchema`,
  `SiteConfig` → `Config`, `validateSite` → `validateConfig`, `resolveSiteConfig` →
  `resolveConfig`, `isSiteConfig` → `isConfig`, `siteJsonSchema` → `configJsonSchema`,
  `SITE_SCHEMA_URL` → `CONFIG_SCHEMA_URL`, `SiteValidationResult` →
  `ConfigValidationResult`. `ResolvedInput.site` is now `ResolvedInput.config`. New:
  `OrganizationConfig` and `SiteSection` for the two sections.

  **Renamed schema file:** `@getvitops/generator/site.schema.json` →
  `@getvitops/generator/config.schema.json`. Update the `$schema` key in your config.

  Option names are unchanged — `vitops({ site: { input } })`, the Vite plugin's `site`,
  and `generate({ site })` still point at the config file.

  **The Astro integration is now `vitops()`, not `getvitops()`.** It is a default export,
  so the name is yours and nothing breaks on upgrade, but every example now reads
  `import vitops from '@getvitops/astro'` — matching the Vite plugin, which has always been
  `vitops`. The `@getvitops/*` package scope and the internal `virtual:getvitops/*` module
  ids are unchanged; neither is an import name.

  **Added:** a generated config authoring reference — `vitops docs config`, `docs/config.md`
  in the OKF bundle, and _Config reference_ on the docs site. It is walked from the published
  JSON Schema by the same helper that renders the `design-system.json` reference, so it
  cannot describe a field validation does not accept.

- b115993: Nav shells, a top-layer animation driver, and a pile of fixes to things that never worked

  ### Breaking
  - **Two custom elements renamed.** `<copy-button>` → `<wc-copy>`, `<multi-field>` →
    `<wc-multifield>`. Update your markup. The Bricks element keys
    (`vitops-copy-button`, `vitops-multi-field`) are **unchanged**, so elements already
    placed on a Bricks page keep working; so are the `--multi-field-*` custom properties
    and the `multi-field-*` events.
  - **`<details>` now animates open and closed** where `prefers-reduced-motion` allows.
    It was previously instant by deliberate choice — the transition used to deadlock the
    disclosure shut. Re-verified on Chrome 149 with a real click; both `block-size` and
    `content-visibility` must stay in the transition list, and dropping the latter
    reproduces the deadlock.
  - **Drawers and dialogs now animate on close.** Both drove their entry with
    `animation:` on `[open]`, which by construction plays once — so the close was
    instant. They now use the top-layer driver and animate both ways.
  - **`.rhythm` gives every non-heading block heading-spacing before a heading.** The
    pairs used to enumerate `p` (later `p, pre, blockquote, table, dl, ul, ol`), so a
    heading after anything else got paragraph spacing. They are now defined by what a
    heading _is_ — `h1`–`h6` plus the `font-display` / `font-title` / `font-heading` type
    roles — and inverted to `:not(<heading>) + <heading>`. Expect slightly more space
    above headings that follow a code block, table, figure-like `<div>` or component.
  - **`popover.css` no longer pins `[popover]:popover-open { opacity: 1 }`.** It never
    animated anything on its own, but it outranked `.transition` and made every
    top-layer fade impossible. Removing it is what lets the driver work.
  - **`nav.css`'s `.drawer-menu` timing** now follows `--animation-duration` /
    `--custom-ease-out` instead of hand-set 0.4s / 0.7s.

  ### Fixed
  - **`.sitenav--bp-sm` dropdowns could never open.** Its desktop block had drifted onto
    an older markup shape, selecting `.sitenav__disclosure > .sitenav__submenu` where the
    submenu is the disclosure's _sibling_. The four "intentionally parallel" breakpoint
    blocks are now one shared block behind a style query — `md`/`lg`/`xl` were
    byte-identical and only `sm` had rotted, which is exactly the drift the arrangement
    invited. 583 → 361 lines.
  - **Hover dropdowns rendered off-screen.** A closed popover is not in the top layer but
    keeps the UA's `position: fixed`, and `.dropdown--show-on-hover` reset only `inset` —
    so the panel faithfully faded in ~3300px from its trigger. Now anchored to it, and it
    follows on scroll. Affects `.split-link--show-on-hover` too.
  - **Horizontal overflow on narrow screens.** `.centered > *` floors at
    `min-inline-size: 0`; `body` gets `overflow-wrap: break-word`; `patterns/code.css`
    gains the `pre` rules it never had (`max-inline-size: 100%`, `overflow-x: auto`) and
    gives inline `<code>` `overflow-wrap: anywhere`. Note a scroll container does _not_
    zero its min-content contribution in Chrome, which is what made a single `<pre>` hold
    a 390px viewport open at 797px.
  - **`.split-<a>-<b>` now publishes `--_flex-direction: row`.** Only `.flex-*` did, so
    `class="split flex-col md-split-1-2"` left the variable reading `column` at every
    width and a nested `.grouped` collapsed its borders on the wrong axis.
  - **`.toc-layout` uses `minmax(0, 1fr)`** instead of a bare `1fr`, whose automatic
    minimum is min-content.

  ### Added
  - **`patterns/navshell.css` + `<NavShell>` / `<NavShellToggle>`** — a navigation aside
    beside content at width, collapsing to a toggle and drawer below it. **It nests**: a
    site nav wrapping an on-this-page nav, each promoting at its own breakpoint, via a
    style query on an inherited flag rather than four copied blocks. Its content column
    is a container, so an inner shell measures the space it actually has. The toggle can
    live outside the shell (a site header) with `toggle="external"`.
  - **`patterns/navbar.css`** — `.navbar` extracted from `nav.css`, where it was only
    half of that file's drawer⇄navbar pair, plus `--start` / `--center` / `--end`,
    `__spacer` and `--sticky` (old `.navbar-sticky` aliased).
  - **A top-layer animation driver.** `animation.css` gained the fourth driver alongside
    `animate-view` / `animate-scroll` / `animate-trigger` / `transition`, and every effect
    gained an `open-<fx>` state variant. Overlays now state _where they start_
    (`--translate-x-from`) instead of owning a keyframe: `class="drawer drawer--right
    open-fade-in"` composes slide and fade. Applied at zero specificity with identity
    defaults, so a popover that sets no effect vars is unchanged.
  - **One scrim.** `--scrim` / `--scrim-filter` tokens and `.no-scrim` in `popover.css`,
    replacing 18 `::backdrop` blocks across seven partials. `.drawer--modeless` is aliased.
  - **`<wc-marquee>`** — clones the content enough times to cover the track, so every gap
    matches including the seam. The CSS-only `.marquee` is unchanged and still works
    without it; the element only makes the spacing right. `--marquee-gap` added.
  - **`--width-nav`** joins `--width-measure` / `-breakout` / `-spotlight` as the nav
    column width.
  - **`.skip-link`** in `patterns/anchor-link.css`, using a clip rather than the
    `-100vw` idiom (which overflows in RTL and ignores the scrollbar gutter).
  - **`.table-wrapper`** documented as the scroll wrapper for wide tables.

  ### Notes
  - `patterns/nav.css` is marked legacy. Its header promised a Lit nav component that was
    never written and is not planned — the house pattern is native. Use `navbar`,
    `sitenav` or `navshell`; removal is a later change.
  - `scroll-target.css`'s `.is-current` no longer claims to be a JS scroll-spy fallback.
    There is no such code; `:target-current` is the only working highlight, which today
    means Chrome.
  - `elements.js` gains one element (`wc-marquee`), so the shared bundle is slightly
    larger for every consumer.
  - A registered custom property's `initial-value` must be computationally independent —
    `16rem` is not, so `@property` silently drops the whole rule. `navshell` uses an
    inline fallback instead.

### Patch Changes

- Updated dependencies [6e68ace]
  - @getvitops/utils@3.0.0

## 2.1.0

### Patch Changes

- Updated dependencies [20e518e]
- Updated dependencies [9bf975a]
  - @getvitops/utils@2.1.0

## 2.0.0

### Major Changes

- bf453b0: The framework now ships a border-box reset.

  ```css
  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }
  ```

  **This is a behavioural change for the `css` and `bricks` formats.** If your project does not
  already set border-box — Tailwind's preflight does, as does normalize and almost every modern base
  stylesheet — elements with padding or a border now measure their declared width inclusive of it, so
  some boxes will come out narrower than before. The `tailwind` format is unaffected: preflight
  already did this.

  The framework used to refuse this on the grounds that a global reset silently reflows consumer
  layouts, and that reasoning was sound when nothing was layered. Two things changed:
  - **It is layered.** The rule lives in `vitops.base`, the lowest of the three framework layers, so
    it loses to any unlayered consumer CSS. The opt-out is one rule in your own stylesheet:
    `*, *::before, *::after { box-sizing: content-box }`.
  - **Patterns are only correct under it.** `.split`'s ratio is a flex basis, which sizes the border
    box; under content-box a padded column came out wider than its sibling by exactly its padding.
    Stating the assumption once beats every pattern re-asserting it and the ones that forget being
    quietly wrong.

- bf453b0: Utilities now beat patterns, in every format. Cascade layers are assigned by what a rule **is**,
  not by which file it happens to live in.

  `vitops.base → vitops.components → vitops.utilities` has existed for a while, and its whole purpose
  is to let `class="card bg-danger-muted"` work without `!important`. But the layer was chosen per
  **partial**, and `layout.css` was one file holding both the structural patterns (`.rhythm`,
  `.centered`, `.split`) and roughly three quarters of the framework's utilities (`.m-*`, `.flex-*`,
  `.items-*`, `.justify-*`, `.text-*`, `.split-<a>-<b>`, track placement). Unmapped, it defaulted to
  `vitops.components` — so all of those utilities were shelved _below_ the patterns they are meant to
  override, and quietly did nothing. `utilities.css` had the mirror-image problem: it held the
  `.reveal` component family, which therefore outranked every pattern _and_ the display utilities.

  Both are now split — `layout.css` / `layout-utilities.css`, and `patterns/reveal.css` — and the
  classification is asserted across formats by a shared `LAYER_CONTRACT`, so the two halves cannot
  drift apart again.

  **What visibly changes.** Each of these was silent before and now takes effect. That is the point,
  but if you wrote one of these combinations and never noticed it did nothing, you will see a change:

  | markup                                   | before                                     | after                  |
  | ---------------------------------------- | ------------------------------------------ | ---------------------- |
  | `class="table text-center"`              | `.table { text-align: start }` won         | `.text-center` wins    |
  | `class="banner items-start"`             | `.banner`'s centring won                   | the utility wins       |
  | `class="cluster-between justify-center"` | `.cluster-between` won                     | `.justify-center` wins |
  | `class="icon justify-start"`             | `.icon { justify-content: center }` won    | `.justify-start` wins  |
  | `class="combobox flex-row"`              | `.combobox { flex-direction: column }` won | `.flex-row` wins       |
  | `class="media items-center"`             | `.media { align-items: flex-start }` won   | `.items-center` wins   |
  | `<details>` first content child + `m-0`  | `details.css`'s `> summary + *` margin won | `.m-0` wins            |
  | `class="split flex-col"`                 | worked, but on source order                | works by layer         |

  The reveal family moves the other way, having been mis-shelved as a utility: `class="reveal hidden"`
  and `class="reveal-fade block"` used to keep the reveal's own `display` and now lose to the display
  utility. The duplicate `details::details-content` rules in `utilities.css` are deleted —
  `patterns/details.css` was always the owner, and its selector is a superset — so the collapsed
  content box is now `overflow: hidden` rather than `clip`.

  **Removed: the bare `<bp>-split` classes** (`sm-split`, `md-split`, `lg-split`, `xl-split`).
  `.split` is a pattern now, and `@utility` cannot live in a cascade layer — measured against
  tailwindcss@4.3.3, it throws inside `@layer` _and_ inside a file imported with `layer(…)`, and a
  `@custom-variant` can't reach a components-layer class either — so `@md:split` became impossible and
  the css/bricks counterpart had to go with it. Use `md-flex-row` for "become a row at md"; it says
  the same thing in every format. The one thing lost is resetting a bare ratio back to equal at a
  breakpoint, which had no usages; apply the ratio at the breakpoint instead.

  **Also fixed, in the tailwind format only** — three divergences found while auditing the layers:
  - `body` was emitted with `container-type` but not `container-name: body`, so the
    `@container body (…)` queries in the scroll/TOC patterns never matched: `.toc-layout` and
    `.toc-sidebar` were stuck in their narrow layout.
  - `grid-auto` was missing the `:is(ul, ol) > li + li` margin reset, so a `<ul class="grid-auto">`
    inside `.rhythm` got a stray top margin on every item but the first.
  - **`.sticky` was being deleted outright.** `sticky` is a Tailwind utility name, and the strip that
    defers those to Tailwind matched a rule's leading class — taking `patterns/sticky.css` with it,
    including `--sticky-offset`, the z-index wiring and every `.sticky--bottom` / `--inline-start` /
    `--inline-end` variant. Components whose names collide with Tailwind utilities are now allowlisted.

  **Migration.** If a layout utility on a patterned element now "suddenly works" and you preferred the
  old result, remove the utility — it was never doing anything. To keep a pattern winning over the
  framework's utilities, write the declaration in your own stylesheet: unlayered CSS still beats all
  three framework layers.

### Minor Changes

- 4756788: Add `<Analytics />` and a general-purpose consent gate.

  `getvitops({ analytics })` configures Google Analytics 4, Microsoft Clarity, Matomo and Plausible;
  `<Analytics />` emits their tags. Nothing touches the critical path — `strategy` defaults to `'idle'`,
  which loads every tag after `load` on an idle callback (`'async'` and `'interaction'` are the other
  options), and no `preconnect` is emitted, since warming a third-party connection during parse is the
  cost `idle` exists to avoid.

  `getvitops({ consent })` adds the gate: `@getvitops/core/consent`, a 2.3 KB gzipped Lit-free bundle,
  plus `<CookieConsent />`.

  ```js
  vitops({
    analytics: { googleAnalytics: 'G-XXXXXXXXXX', plausible: 'acme.com' },
    consent: { policyUrl: '/legal/cookies' },
  });
  ```

  **Consent is not an analytics feature.** The gate is general — mark anything
  `data-consent="<category>"` and it waits on the same choice, so A/B assignment, personalisation and
  third-party embeds use it too, and a site can enable the banner with no analytics at all. Categories
  are `necessary` / `analytics` / `marketing` / `preferences`, and `window.vitopsConsent` plus a
  `vitops:consent` event on `document` are how your own code reads the answer.

  **Which category a provider needs is derived, not declared.** It follows from whether that provider
  sets cookies, which follows from its own config: Matomo runs cookieless by default (`disableCookies`)
  and so needs no banner; `cookies: true` opts in and moves it behind `analytics`. You can't mark
  Google Analytics `necessary` to skip the banner — but you can pick a genuinely cookieless provider.

  Gated tags render as `<script type="text/plain">` with the URL on `data-src`, so an undecided or
  declining visitor's page issues **no third-party request at all**. For Google Analytics that is basic
  consent mode rather than Consent Mode v2 advanced: nothing reaches Google until the visitor accepts.
  Clarity additionally receives `clarity('consentv2', …)`, because Microsoft enforces the signal
  separately for EEA/UK/CH traffic. Nothing is stored until a choice is made — the banner can't be the
  thing that needs consent — and revoking clears the provider's cookies and reloads, because an
  already-executing tracker can't be unloaded any other way.

  The banner is shown in the top layer via `popover="manual"`, like `.tooltip`: a plain fixed banner
  resolves against the nearest containing block, and `body { container-type: inline-size }` — ordinary
  in a framework whose breakpoints are container queries — would otherwise trap it mid-page.

  **The site config gained `analytics.clarityId` and `analytics.matomo`**, so `vitops legal` discloses
  them. Clarity and Matomo join the processor table with their real cookie names, cookieless Matomo
  asserts positively that it sets none, and a Clarity site's privacy policy now describes session
  replay rather than filing it under page-view analytics. Configure `legal` alongside `analytics` and
  the Astro integration cross-checks the two, naming any provider you'd otherwise run without
  disclosing; it also warns when a cookie-setting provider has no `consent` gate.

  Existing configs are unaffected — both options are off unless provided. One behaviour change if you
  use the ad-conversion tracking script: `packages/astro/src/scripts/tracking.ts` now waits for
  `marketing` consent before writing its 90-day `_ac` click-ID cookie, when the gate is present. With
  no gate on the page it behaves exactly as before.

- bf453b0: Animation families that never actually animated, and a driver that fired before you could see it.

  Each of these looked correct in source and failed somewhere else — in the bundler, in hit-testing,
  or in the difference between a time-based and a progress-based timeline. Nothing here needs a
  markup change.

  **Changed: entrances are now timed off the element's midpoint.** Every driver used to key off a
  fraction of the element's _own height_, which meant the same class behaved differently on a 4rem
  card and a full-bleed section — and on small elements it was over before they appeared
  (`entry 20%` is about 17px of scroll for a 5.5rem tile). Motion now starts once the element's
  **midpoint is 10% of the viewport in**, and a one-shot entrance completes at **25%**. This applies
  to `animate-view` and to the `.is-active` observer that drives `animate-trigger` and the
  `active-<fx>` transition variants, so everything on a page starts at the same moment on screen.

  The pivot is `entry 50%` — the one point that means "midpoint on the viewport edge" for an element
  of any height — plus a viewport length. Shift the window with `--anim-start` / `--anim-end`, or
  replace it with `--anim-range`. `--stagger-range-step` is now a viewport length (`5vh`) to match.

  **Fixed: every journey ran on a truncated range.** The generator emitted `animation-range: entry
  exit`; lightningcss parsed the end of that shorthand as `exit 0%` rather than the spec's `exit
  100%`, so the bundle shipped `entry exit 0%`. Journeys reach their `100%` keyframe — the hidden
  `from` state — as the element hits the top of the viewport, which is to say they faded out while
  still fully on screen. Journeys now run `entry calc(50% + 10vh) → exit 100%`: they start on the same
  midpoint pivot as everything else and keep the full entry → hold → exit arc, so the hold sits in the
  middle of the crossing. `animation-effects.test.ts` asserts on the **bundled** css, because the
  emitter was right the whole time.

  **Fixed: `slide-journey` had no distance to travel.** `animations.journeys.base.slide` was `{}` in
  both `defaultConfig()` and the shipped example, so the keyframe animated `translate: 0 → 0`. It now
  declares `translate-y-from: var(--slide-distance, 2rem)` — the same var the `slide-up` effect uses,
  so one knob tunes both. If your own config has an empty `slide` base, add the same line.

  **Fixed: `reveal-*` on hover was unreachable.** A `hover-reveal-left` element rests at `clip-path:
  inset(0 100% 0 0)`, and `clip-path` clips **hit-testing** as well as painting — so it had zero
  hittable area and could never receive the hover that would reveal it. The state variants now match
  the element **or its direct parent**, mirroring what `animation.css` already did for the trigger
  driver (`:is(.is-active, [data-active]) > .animate-trigger`):

  ```css
  .hover-<fx>:hover, :hover > .hover-<fx> { … }
  .focus-<fx>:focus-visible, :focus-within > .focus-<fx> { … }
  ```

  Specificity is unchanged (0-2-0), so nothing reorders. **Behaviour change:** a `hover-<fx>` element
  that is a direct child of a hovered element now flips with its parent. Wrap it in an intermediate
  element if you need the old element-only behaviour.

  **Fixed: `.stagger` did nothing on a scroll-driven timeline.** It offsets children with
  `animation-delay`, which is time-based and is ignored outright on a `view()` / `scroll()` timeline,
  so `.stagger > .animate-view` arrived all at once. It now also offsets each child's view
  `animation-range` by the same index, so one class works under both driver families — tune the
  scroll-driven step with `--stagger-range-step` (default `5vh`). Journeys declare their own range and
  opt out by construction.

  Two smaller faults found alongside it: `@supports (--x: sibling-index())` is **always true** — any
  token stream is a valid custom-property value — so the guard around `sibling-index()` guarded
  nothing in both `.stagger` and `.subgrid`'s row index, and on an engine without support the
  declaration went invalid rather than being skipped. Both now test a real property. And the CSS path
  was 1-based while the JS fallback wrote 0-based, so the two disagreed by one step wherever both ran.

  **Fixed: the pre-paint `<html>` class script was missing entirely.** `<Head />` now emits it again,
  outside the `webComponents` block since it gates stylesheet behaviour rather than the element
  runtime. It does two things `animation.css` depends on and that three other files documented as
  already shipping:
  - `no-js` → `js`, so `.animate-trigger` is paused only where JS can un-pause it;
  - `.no-scroll-timeline` when `animation-timeline: view()` is unsupported, which is what cancels
    `.animate-view` / `.animate-scroll`. Scroll-driven animations are deliberately **not** polyfilled,
    so without this flag those elements sit at their `from` keyframe — `opacity: 0`, i.e. invisible
    content — on any engine without support. It had been dropped in the move to publishable packages,
    leaving the cancel rule as dead code.

  **New: `hover-size-grow` and friends exist.** The layout effects (`size-grow`, `size-shrink`) were
  the one family with no state variants, on the grounds that `.transition` doesn't cover `height`.
  That wasn't a platform limit — `height: 0 → auto` just needs `interpolate-size: allow-keywords`,
  which the framework already sets on `:root`, and which the `layout` **keyframe** depended on
  equally. So the exclusion bought no portability; it only made `hover-size-grow` a class the docs
  advertised and the stylesheet didn't define. `.transition` now declares `height` inside an
  `@supports (interpolate-size: allow-keywords)` block, and the generator emits the full
  `hover-`/`focus-`/`active-` set for layout effects, carrying each effect's own `overflow: clip` so a
  collapsed box hides its content instead of spilling it. Where `interpolate-size` is missing, the
  height simply doesn't transition — the same degradation the keyframe path has. (For the record:
  `transition-behavior: allow-discrete` is _not_ the tool here — it only lets genuinely discrete
  properties transition, and would snap at the midpoint.)

  `.transition` switched from the `transition` shorthand to `transition-property` +
  `transition-duration` + `transition-timing-function`, so the gated block can append `height` without
  restating the list. If you override `.transition`'s timing, override the longhands.

  The generated class reference (`vitops docs classes`) was the upstream source of that mismatch — it
  listed every effect under "with the state prefixes above", including the layout ones. It now states
  which stage needs the feature gate, when each driver plays, and how `stagger` composes with both.

- bf453b0: New `gap-*` utilities over the fluid space scale, in all three formats.

  `gap-<name>`, `gap-x-<name>` (column) and `gap-y-<name>` (row), for every step of your
  `spaceScale` — `gap-2xs` … `gap-7xl` — each breakpoint-prefixable (`md-gap-l` in css/bricks,
  `@md:gap-l` in tailwind).

  There was no gap utility at all before. `vitops docs css` advertised a `g` class that was never
  emitted, so the honest answer for a css or bricks consumer was an inline `style="gap: …"`. Tailwind
  did not fill the hole either: the fluid steps are deliberately kept **out** of Tailwind's
  `--spacing-*` namespace, because named keys there shadow the size scales (`max-w-7xl` would resolve
  to `var(--spacing-7xl)` and collapse layouts), so `gap-l` was not something Tailwind could derive.
  Measured against tailwindcss@4.3.3: the emitted `@utility gap-l` is honoured, accepts variants, and
  coexists with the built-in numeric `gap-4`, which keeps Tailwind's own multiplier.

  The whole matrix is emitted rather than a plausible subset. An undefined step produces no rule and
  no error in either format, so a missing `md-gap-x-2xl` would be indistinguishable from a working
  one.

  In the css and bricks bundles these land in `vitops.utilities`, so `class="cluster gap-l"` beats
  the pattern's own gap.

- 04a51d8: Icons: one semantic vocabulary across icon sets, with the bundle derived from your source.

  Name icons by meaning — `<Icon name="menu" />` resolves to `fa7-solid:bars`, `ph:list` or
  `lucide:menu` depending on the set you configure, so swapping sets is a config edit rather than a
  find-and-replace. A name containing `:` still passes through untouched, which is the escape hatch
  for a set-specific glyph.

  **New `icons` option on `getvitops()`.** Configures the sets once per site and, under
  `output: 'server'`, derives astro-icon's `include` map by scanning your source — the list most
  projects end up maintaining by hand. On a static build no `include` is passed at all, because
  astro-icon is already zero-config there and a list could only drop a glyph the scan couldn't see.
  Names you declare that don't resolve fail the build; names only the scan found just warn; names
  computed at runtime are reported with file and line so you can declare them.

  **New `<Icon />` component**, and a real fix with it: `Popover`, `Details` and `Drawer` imported
  `astro-icon/components` at module scope, so the _optional_ peer was resolved whether or not an icon
  ever rendered — hard-failing anyone who hadn't installed it. Engines now load dynamically. The
  per-component `iconResolver` prop still works but is deprecated in favour of the integration option.

  **New SVG sprite** (`icons.sprite: true` in your site config) for consumers that can't run an icon
  integration — Bricks/WordPress, EmDash renderers, plain HTML. `<use href="…/icons.svg#ph--list">`,
  no JavaScript and no icon-API request. Every semantic name also gets a set-independent `icon-<name>`
  alias, so sprite markup survives an icon-set change. WordPress gets `vitops_icon()`, a
  `[vitops_icon]` shortcode and a **Vitops → Icon** Bricks element.

  **New `vitops icons`** command: reports which icons your source uses, which names couldn't be
  resolved, and which are computed at runtime; `--sprite` builds the sprite, `--json` for CI.

  **Renamed, and completed to all four directions.** Chevrons and arrows are the
  one family whose _meaning is_ its direction, and that direction is physical, not
  logical — a chevron in a details marker points down in every writing mode. So they
  are named for where they point: `expand-more`/`expand-less` →
  `chevron-down`/`chevron-up`, and `arrow-forward`/`arrow-back` →
  `arrow-right`/`arrow-left`. `chevron-left`/`chevron-right` keep their names.
  `arrow-up`/`arrow-down` are new, so both families now cover all four directions.
  `lightning` is new.

  If you passed any of the old names to `<Icon />`, `resolveIcon` or an `icons`
  config, update them. They fail loudly rather than silently: an unresolvable
  declared name throws, and `vitops icons` reports scanned ones.

  **Fixed three Font Awesome mappings that named no real glyph** and so rendered an
  empty box: `login`/`logout` were mapped to `login`/`logout` (Font Awesome calls
  them `right-to-bracket`/`right-from-bracket`) and `backup` to `backup`
  (`cloud-arrow-up`). Every value in all four UI sets is now checked against the
  installed collection.

  **Phosphor (`ph`) joins the semantic map**, with all 83 names verified against the real icon set.
  Phosphor keeps every weight in one collection and varies the name (`list`, `list-bold`), unlike Font
  Awesome's per-weight collections, so `resolveIcon` and `generateIconInclude` gained a `weight`
  option for sets shaped that way.

  Fixes: `site.icons` was a closed object, so any icon collection not in its hand-written key list was
  silently dropped during validation — your config passed and the icons never bundled. It accepts any
  collection name now.

- bf453b0: Detect JavaScript and scroll-driven timelines in CSS, so no-JS visitors stop getting invisible
  content.

  `animation.css` gated two rules on classes that had to be put on `<html>`: `no-js`, which the
  framework expected an author to write into their own markup, and `.no-scroll-timeline`, which an
  inline `<head>` snippet was supposed to set. **That snippet never shipped.** Three source comments
  described it and nothing implemented it, so on every Astro and Bricks site the `:root:not(.no-js)`
  gate matched unconditionally and `.animate-trigger` stayed `animation-play-state: paused` with no
  `IntersectionObserver` coming to release it. An entrance animation that never runs is `opacity: 0`.

  Both gates are now platform queries:

  ```css
  @media (scripting: enabled) {
    .animate-trigger {
      animation-play-state: paused;
    }
    /* …released by .is-active */
  }

  @supports not (animation-timeline: view()) {
    :where(.animate-view, .animate-scroll) {
      animation: none;
    }
  }
  ```

  Nothing to install, nothing to remember, and correct for consumers the old approach could not reach —
  a Bricks site, or anyone rendering their own `<head>`. It also fails the right way round: an engine
  that doesn't know either feature drops the block and the animation simply runs, costing an
  enhancement rather than hiding the page.

  **Nothing to do to adopt this.** Drop `class="no-js"` from your `<html>` and any script that removes
  it if you like — both are inert now, not harmful. `<Head />` no longer emits a class-flipping script.

  Support is baseline: `scripting` shipped in Firefox 113, Safari 17 and Chrome 120, all in 2023.

- bf453b0: `.split` gets a stacking convention, a reversal, and a ratio that actually holds.

  **Fixed: a padded column silently broke the ratio.** `.split > *` was `flex: 1` — a zero basis plus
  a grow factor — and `flex-grow` shares out only the _free_ space, which a child's padding is not
  part of. So a padded column came out wider than its sibling by exactly its horizontal padding, and
  `.split-1-2` quietly stopped being 1:2. Measured in Chrome: an equal `.split` 1000px wide with 40px
  of padding a side on one child resolved 540/460, and `split-1-2` resolved 387/613. The ratio is now
  a **flex basis**, which sizes the border box, so padding sits inside the share: 500/500 and 333/667.
  Nothing to change in your markup — ratios that looked slightly off now land where they read.

  Two consequences worth knowing. The basis applies only to a **two-child** split, because a ratio is
  a pair contract (only `:first-child` and `:last-child` ever carried one) and with three or more
  children a middle child would collapse to zero; those keep the previous behaviour. And the ratio
  only holds on **border-box** children — a basis sizes the border box, and under content-box the
  padding lands outside the share again, reproducing the exact defect. That is what the new global
  border-box reset is for (see its own note); `.split > *` restates it so the pattern still holds if
  you override the reset in a layer of your own.

  **Fixed: long unbreakable content stretched a column.** `.split > *` now carries
  `min-inline-size: 0`. A flex item's automatic minimum is its min-content size, so a URL, a code span
  or a `<pre>` used to push its column past its share — and every consumer re-derived `min-w-0` to
  stop it. It belongs to the pattern.

  **Stacking is now a two-class idiom, using `flex-col` you already have.**

  ```html
  <div class="split flex-col md-split-1-2 gap-l"></div>
  ```

  Stacked below 48rem, 1:2 above. What happens when there isn't room for two columns was the question
  `.split` never answered, so every project re-derived
  `flex flex-col gap-… lg-flex-row lg-items-start lg-split`. The `sm-`/`md-`/`lg-`/`xl-` ratio classes
  now assert `flex-direction: row`, which is what un-stacks the pair at the breakpoint. There is
  deliberately **no** `.split-stack`: it would be `flex-col` under a second name.

  `.flex-col` wins because `.split` is a **pattern** and every utility sits one cascade layer above
  it — see the layering note in this release. `.md-split-1-2` then wins because a breakpoint-scoped
  utility sorts after an unscoped one, which is stable in both formats. (`.split` itself now states
  `flex-direction: row`, so a host that defaults an element to `column` — Bricks' block element —
  can no longer stack it by accident, as long as that host's rule is itself layered.)

  While stacked the ratio goes inert on its own and needs no reset: a percentage flex basis resolved
  against an auto-height column container behaves as `content`. It does apply if you give the split a
  definite `block-size`, which is a ratio in the block axis — what asking for one on a fixed-height
  column means.

  **New `.split-reverse`** (breakpoint-prefixable) — swaps the two panels. It is `order` on the first
  child rather than `row-reverse`, so it reverses on **whichever axis the split is currently on**:
  bare, it swaps the columns in a row _and_ the rows in a stack; scoped to a breakpoint
  (`md-split-reverse`) it swaps only once there are two columns — put the media first in source and it
  leads on mobile while sitting on the right at width. The ratio stays attached to the source-first
  child, not to visual position.

  > **Accessibility.** Reversing puts visual order out of step with DOM order, and focus order follows
  > the DOM (WCAG 2.4.3 Focus Order) — so a keyboard user tabs through a reversed split in the order it
  > is written, not the order it is seen. Put focusable content in **only one** of the two panels. The
  > pattern declares `reading-flow: flex-visual`, which fixes this properly where it is supported;
  > support is not yet broad enough to rely on, and an unknown property is inert, so treat it as an
  > enhancement rather than a guarantee.

  **New `.flex-row-reverse` / `.flex-col-reverse`** (breakpoint-prefixable) in the `css` and `bricks`
  formats. These names were already in the list the `tailwind` format defers to Tailwind for, but
  they were never defined here — so a mirrored row was inexpressible in framework classes in the two
  formats with no fallback.

### Patch Changes

- bf453b0: Make `text-wrap` a stated decision on every type role, emit the `typography.headings` bindings in the tailwind format, and add the four `text-{wrap,nowrap,balance,pretty}` utilities.

  `text-wrap: balance` for headings and `pretty` for copy belong to the **type role**, not to a
  reset — the role already owns the property (`--<role>-tw`, editable in the live theme editor),
  and `typography.headings` projects it onto bare `h1`/`body` so unclassed markup gets it with no
  class at all. Three things stopped that working end to end.

  **Omitting `text-wrap` was never "inherit".** Like `style`, `text-transform` and
  `text-decoration`, it is emitted on every role at its identity value so that applying one role
  class over another fully resets it. So a role that left it out emitted `text-wrap: wrap` and
  **cancelled** the `pretty` it would otherwise inherit from a `body`-mapped role — captions and
  footnotes quietly opted out of the thing they most benefit from. The behaviour is unchanged
  (the reset is what makes role classes composable); what changed is that the schema description
  now says so, and the shipped configs state the value on every role rather than leaving it to
  the identity.

  `vitops init` now scaffolds `balance` on `display`/`heading` and `pretty` on `body`. If you
  already have a `design-system.json`, add `text-wrap` to each role deliberately — `balance` for
  heading-like roles, `pretty` for copy, `wrap` for short single-line labels.

  **The tailwind format dropped `typography.headings` entirely.** It emitted the
  `@utility font-<role>` half of the typography layer and none of the bare-element bindings, so a
  Tailwind consumer's `<h1>` and `<body>` carried no role styling at all — no family, no size, no
  `text-wrap` — while the css and bricks formats styled them. They are now emitted into Tailwind's
  `base` layer, which keeps `font-<role>` and the patterns able to override them.

  **This visibly changes existing tailwind sites.** Elements named in your `typography.headings`
  map start picking up their role's typography, which for most projects is the styling they were
  missing — but if you have been compensating with your own `h1`/`body` rules, they now stack.
  Your own unlayered CSS still wins; utilities layered by Tailwind will not. Either drop the
  compensating rules or remove the entry from `typography.headings`.

  **New utilities** `text-wrap`, `text-nowrap`, `text-balance`, `text-pretty` (css/bricks only —
  Tailwind ships these natively, so they are in `TW_CLASH` and the tailwind bundle drops our
  copies). They are the per-element escape hatch for markup that carries no role class, such as a
  Bricks-authored heading.

- Updated dependencies [04a51d8]
- Updated dependencies [bf453b0]
- Updated dependencies [bf453b0]
  - @getvitops/utils@2.0.0

## 1.0.0

### Major Changes

- bb92a14: **The colour system is rebuilt on a target-prefixed grammar and a shared lightness ladder.**
  This is a breaking change to every colour token and utility class.

  ## Why

  Two axes shared one class namespace — functional _planes_ (`--<role>-bg-muted`) and
  appearance-relative _stops_ (`--color-<role>-muted`) — arbitrated by a "plane wins" rule. The
  result was not a scale. On the shipped palette, light mode:

  | class                              | resolved to  | step                                          |
  | ---------------------------------- | ------------ | --------------------------------------------- |
  | `bg-ui-accent-x-muted`             | stop         | 100                                           |
  | `bg-ui-accent-muted`               | plane        | 100 — identical, so `x-muted` was a dead rung |
  | `bg-ui-accent`                     | plane        | 50 — _lighter_ than both its "muted" rungs    |
  | `border-ui-accent-muted` / `-bold` | stop / plane | 300 / 300 — identical                         |
  | `text-ui-accent-bold`              | stop         | 700 — _lighter_ than `text-…-muted` (800)     |

  Every family was non-monotonic, two had duplicate rungs, and `--color-<role>-muted` was
  unreachable through any `bg-` class.

  ## The new grammar

  ```
  --color-<target>-<role>[-<variant>]        target ∈ bg | text | icon | border
  ```

  The target is **inside** the name, so `bg-danger-muted` and `text-danger-muted` are different
  tokens and there is nothing left to arbitrate. **The class name is the token name minus
  `--color-`** — one vocabulary instead of two.

  Variants are ordinal (`xx-muted` < `x-muted` < `muted` < bare < `bold` < `x-bold`) and the
  tables are sparse: only cells that hold their contrast target exist.

  ## Role kinds

  `colors.roles` values may now be `{ hue, kind }` as well as a bare hue string:

  ```jsonc
  "roles": {
    "danger":  "rust",                             // shorthand => chromatic
    "surface": { "hue": "navy", "kind": "surface" }
  }
  ```

  - **`surface`** — a page/panel colour: `bg-<role>` is the card, `bg-<role>-muted` the page
    behind it, `bg-<role>-x-muted` a well, `bg-<role>-bold` the inverse surface. Full text scale.
  - **`chromatic`** (default) — a signal colour: tints (`bg-<role>-x-muted`/`-muted`) and solids
    (`bg-<role>-solid[-bold|-x-bold]`), with **no bare `bg-<role>`** — say how loud you mean.
    `text-on-<role>` is the guaranteed foreground for the solid family.

  ## Palette generation

  Every ramp now sits on one **fixed lightness ladder** (50 → L 0.98 … 950 → L 0.21); only chroma
  and hue vary. That is what makes a step mean the same lightness in every hue. Previously each
  seed transposed the curve, so relative luminance at step 300 ranged from 0.253 to 0.384 across
  the shipped palette — the same variant read differently depending on the role.

  Authored colours are still reproduced **exactly**. A `seed`, an `anchors` entry or a `tones`
  value is pinned verbatim at its nearest step; every other step takes the ladder. Snapping brand
  colours to the ladder was measured and rejected: 11 of 18 real brand hexes moved beyond a
  just-noticeable difference (worst ΔE-OK 0.050 — Facebook's `#1877F2` → `#0067e1`) and six left
  sRGB gamut. Deviation is now bounded and local to pinned steps, and warns past ~0.03 L.

  Two tones that claim the same step now **error** instead of one silently overwriting the other;
  the record form (`tones: { "600": "…", "700": "…" }`) is how you resolve it.

  ## New
  - **`icon-<role>`** — a non-text tier, so a glyph may run more vivid than text. `icon` is now a
    default utility family alongside `bg`/`text`/`border`.
  - **`--color-border-focus`** — the focus-ring tone, taken from `ui-primary`'s solid.
  - **Contrast is enforced at build time**, not only in tests: text ≥ APCA Lc 75 on its primary
    background, ≥ 60 on secondary planes, icons and surface boundaries ≥ 45, both appearances.
    A violation now fails `generate`. Chromatic text is checked against the _surface_ planes it
    actually sits on, not only its own tints. `text-<role>-x-muted` (placeholder) and `-xx-muted`
    (disabled) are explicitly exempt; nothing else is.

  ## Migrating

  Rename `--<role>-<suffix>` → `--color-<target>-<role>[-<variant>]`, and the same for classes:

  | before                                  | after                                                            |
  | --------------------------------------- | ---------------------------------------------------------------- |
  | `--<role>-bg` / `bg-<role>` (chromatic) | `--color-bg-<role>-x-muted` / `bg-<role>-x-muted`                |
  | `--<role>-bg-muted`                     | `--color-bg-<role>-muted`                                        |
  | `--<role>-solid` / `-solid-bold`        | `--color-bg-<role>-solid` / `-solid-bold`                        |
  | `--<role>-on-solid` / `text-on-<role>`  | `--color-text-on-<role>` (class unchanged)                       |
  | `--<role>-text` / `-text-muted`         | `--color-text-<role>` / `-muted`                                 |
  | `--<role>-border` / `-border-bold`      | `--color-border-<role>` / `-bold`                                |
  | `--color-<role>-muted` (stop)           | judge by use: `--color-bg-<role>-muted` or `--color-text-<role>` |

  **`surface` background names rotate**, value-preserving: what was `--surface-bg` (the page) is
  now `--color-bg-surface-muted`; what was `--surface-bg-bold` (raised) is now
  `--color-bg-surface`. Elevation is expressed by which token you reach for — page `bg-muted`,
  card `bg` — rather than a raised/sunken pair, which is what lets a future surfaces axis flatten
  it without touching markup.

  `vitops lint` reports role classes that no longer resolve, and now derives its suggestions from
  what the generator actually emits rather than a hand-maintained list.

### Patch Changes

- Updated dependencies [bb92a14]
  - @getvitops/utils@1.0.0

## 0.9.0

### Minor Changes

- **The theme editor no longer dims the page it's editing.**

  The panel used `.drawer`'s scrim and `popover="auto"`, which fought the whole purpose of a live
  editor: the page you were tuning sat behind a 4px blur, and the first click on it dismissed the
  panel. It is now modeless — no scrim, and clicking through to the page keeps it open. Escape still
  closes it (wired explicitly, since `popover="manual"` doesn't provide it), as does the × button.

  **New: `.drawer--modeless`.** The same treatment is available to any drawer — a side panel you work
  _alongside_ rather than through (an inspector, a live editor, a filter rail). Pair it with
  `popover="manual"`:

  ```html
  <div class="drawer drawer--right drawer--modeless" popover="manual">…</div>
  ```

  An `auto` popover light-dismisses on the first outside click, which is exactly the interaction a
  modeless panel exists to permit — so `manual` is part of the pattern, not an afterthought. It also
  drops Escape, so give the panel a visible close control.

  **Added:** a drift guard tying `<wc-theme-editor>`'s dark-override selector to the generator's
  `DARK_SEL`. The two must match or the editor's dark-mode edits land on a rule the page never
  matches — a failure that is invisible in light mode, so nothing would have caught it.

- **Fixed: `Subgrid` and `Cards` rendered as unstyled lists, in every format.**

  `Subgrid.astro` drew its geometry with Tailwind utilities — `grid-rows-subgrid` and
  `row-span-(--row-span)`, the latter Tailwind v4's arbitrary-CSS-variable syntax. No framework CSS
  layer defines those, so under `css.format: 'css'` or `'bricks'` the component had no layout at all.

  It failed under `'tailwind'` too, which is the part worth internalising: **Tailwind v4 is JIT and
  does not scan `node_modules`**, so a class that only a shipped component references is never
  generated. A consumer had to add the package to Tailwind's `@source` by hand to get a subgrid;
  without that, cards silently laid out at `grid-row: auto` — visually plausible, quietly wrong. The
  same trap applied to `grid` in `Subgrid` and `sr-only` / `not-sr-only` in `Popover` / `Drawer`:
  those are in the generator's `TW_CLASH` list, so the framework strips its own rules for them from
  the tailwind bundle and defers to Tailwind — meaning they resolved only when the consumer's own
  templates happened to use the same class.

  The components now emit framework classes only, and the `subgrid` pattern owns the layout:
  - `Subgrid` renders `<ul class="subgrid"><li>…` and ships no `<style>` block of its own.
  - `Popover` / `Drawer` use a component-scoped `visually-hidden` instead of `sr-only`. The
    `not-sr-only` on their icons was a no-op and is gone.
  - The `subgrid` pattern absorbed the wrapped-row margin the component used to carry, so
    hand-written `.subgrid` markup gets it too, and resets list markers on `ul`/`ol`.

  **Also fixed: `Cards` discarded the `card` class and every class you put on a child.** It wrote
  `card` onto the slotted element and then serialised that element's _inner_ HTML, dropping the
  attribute it had just set. Child `class` and `style` now reach the rendered `<li>`.

  **Breaking — the subgrid custom properties are renamed.** One `--subgrid-*` vocabulary now covers
  both the pattern and the component; the old names are removed, not aliased:

  | removed                         | use                  |
  | ------------------------------- | -------------------- |
  | `--items-per-row`, `--cols`     | `--subgrid-cols`     |
  | `--rows-per-item`, `--row-span` | `--subgrid-row-span` |
  | `--row-margin`                  | `--subgrid-row-gap`  |

  `--subgrid-gap` (the grid gap) is unchanged, as are the `.subgrid-cols-*` / `.subgrid-rows-*` /
  `.subgrid-responsive` modifiers. Anything still setting an old name falls back to the pattern
  defaults — 3 columns, span 2 — so grep for them when you upgrade.

### Patch Changes

- **Fixed: `vitops init` and `vp create` scaffolded configs referencing tokens that no longer
  exist.** `defaultConfig()` and the EmDash template still pointed at `--color-surface-xl` and
  `--color-surface-xxl`, aliases from the named-step colour scale removed in 0.6. A scaffolded
  project therefore got a `card` with no background and an invalid default border colour, with
  nothing reporting it. Both now use `--surface-bg` / `--surface-bg-muted`. The EmDash template
  also dropped its `patterns.radii.card` key, which collided with the `card` pattern on
  `--br-card` — the collision `validate()` has been warning about (the `panel` group already
  supplies the same radius, so nothing changes visually).

  **Fixed: `.text-reveal` rendered invisible text.** Its gradient consumed
  `--text-reveal-color-from`/`-to` with no defaults, so unless a consumer set both, the `var()`
  substitution failed, `background` became invalid at computed-value time, and the accompanying
  `color: transparent` left the text with no way to render. Both tones now default to the
  functional text tokens.

  **Fixed: `.bordered` fell back to `currentColor`** via a reference to `--color-surface-xl`,
  which the generator never emitted. It now resolves `--surface-border`.

  **New: `validate()` warns when a required role is missing.** `colors.roles` is an open map —
  any name works and generates a full token set — but the shipped component CSS references
  `brand-primary`, `danger`, `neutral`, `surface`, `ui-primary` and `warning` with no fallback,
  so omitting one leaves those components uncoloured. This is a warning, not an error; the
  required list is re-derived from the CSS partials by a test so it cannot drift.

  `vitops docs` and `vitops agents` now surface config warnings (on stderr, so piping `docs` is
  unaffected). They previously discarded them, unlike `generate` and `validate`.

  Docs corrections, all in the generated bundle:
  - **Raw scale classes are frozen and do not remap in dark mode** — stated explicitly for the
    first time, with a migration table to the role equivalents. The dark-mode guarantee only ever
    applied to functional role tokens, and nothing said so.
  - **Roles are extensible over a required core** — the schema description and class reference
    read as a closed enumeration, which is why a consumer forked their own colour layer rather
    than adding a role.
  - **The `md:` / `@md:` / `md-` distinction** in the tailwind format: `@md:` uses the framework's
    breakpoints, `md:` works but uses Tailwind's (which differ — `sm:` is 40rem, `@sm:` is 30rem),
    and `md-` is silently inert. Plus a note that registering `--container-*` also re-points
    Tailwind's `max-w-*` scale.
  - The css and bricks bundles now carry a `/*!` banner pointing at `npx vitops docs classes`
    (the previous plain comment was stripped by the minifier, so it never reached the file).

  Contrast checking now covers **every** background plane a role emits (`bg`, `bg-muted`, and
  `bg-bold`), not just `bg` — body text on a `card` was previously unguaranteed.

- **Fixed: `<details>` disclosures never opened.**

  Every `<details>` on a page using this framework was inert in Chrome 149 — clicking a summary
  toggled the `open` attribute and nothing else happened. This affected the bare element, not just
  `.details`, so it hit the docs table-of-contents, the mobile nav, and the theme editor's sections
  alike.

  The cause was the open/close animation on `::details-content`. It used the canonical recipe
  (`block-size: 0 → auto` plus `content-visibility` under `allow-discrete`, backed by
  `interpolate-size: allow-keywords`), and that recipe deadlocks: `content-visibility` stays `hidden`,
  so the content has no layout, so `auto` resolves to `0`, so the transition has nothing to animate
  and the state never advances. The failure is total rather than cosmetic — collapsed content simply
  could not be reached.

  Bisected against a bare `<details>` with only the framework stylesheet. `transition: none` is the
  only thing that restores it; transitioning `block-size` alone, `content-visibility` alone,
  `calc-size(auto, size)`, and the `grid-template-rows: 0fr → 1fr` technique all fail identically.

  **So the transition is gone and disclosures now open instantly.** Correctness over motion. If you
  reinstate it, verify a _first click actually expands_ in a real browser — the syntax is valid and
  `@supports` reports it as supported, so a feature query proves nothing here; only the interaction
  does.

  **Also fixed: `.details--marker-start` right-aligned its label.** It mirrored the trailing marker's
  `margin-inline-start: auto` as `margin-inline-end: auto`, which pushed everything after the icon to
  the opposite edge instead of just placing the icon first.

  **Also:** `<wc-theme-editor>`'s section headers now carry a disclosure marker. The `.details`
  pattern removes the native one and expects a `.details-icon`; without it a panel of ~40 nested
  sections gave no indication anything was collapsible.
  - @getvitops/utils@0.9.0

## 0.8.0

### Minor Changes

- **New: `<wc-theme-editor>`, a live theme editor you can ship with your site.**

  Tune the whole design system in the browser — palette, semantic roles, type roles, spacing, layout,
  pattern geometry, radii, shadows — with no rebuild. Edits are layered as `:root` custom-property
  overrides, persist to localStorage, and export as CSS or as a `design-system.json` patch. It follows
  your site's colour scheme and drives the same `data-theme` + storage key as `<color-scheme-toggle>`,
  so the two no longer fight.

  It ships as a **separate, opt-in bundle** (`@getvitops/core/editor`, ~13 kB, no Lit) and is never
  registered in `elements.js`: a page that doesn't ask for it pays nothing.

  ```js
  // astro.config.mjs
  getvitops({
    css: { input: 'design-system.json', format: 'css', out: 'src/styles' },
    editor: true,
  });
  ```

  ```html
  <!-- anywhere in your layout -->
  <wc-theme-editor></wc-theme-editor>
  ```

  `editor: true` copies `editor.js` into `public/vitops/`, loads it from `<Head />`, and mirrors
  `design-manifest.json` to `/vitops/design-manifest.json` (override with the `manifest` attribute).
  Outside Astro, load the bundle yourself and point `manifest` at the file.

  **Save straight back to your config, in dev.** `@getvitops/vite` now serves a dev-only
  `/__vitops/design-system` endpoint: the editor POSTs its patch, the plugin deep-merges it into your
  `design-system.json`, validates the _merged_ result, writes it back preserving the file's formatting,
  then regenerates and reloads. The endpoint exists only under `vite dev` — on a static deploy the
  editor detects its absence and hides the button, while everything else still works.

  **Added:** `colors.roleTokens` in `design-manifest.json` — the functional token set (bg / border /
  solid / on-solid / text / emphasis stops) precomputed per hue, in `default` and `surface` variants for
  both appearances. Re-pointing a role at another hue needs these: `solid` is chosen by scanning the hue
  and `on-solid` is a computed contrast value, so neither is derivable by a browser client.

  **Removed:** the dead `interaction` block from `design-manifest.json` — a hardcoded
  `{duration, easing}` literal with no schema key, no reverse-index entry, and no corresponding CSS
  variable. Nothing could have consumed it meaningfully. The real animation knobs are
  `--animation-duration-*` / `--custom-ease-*`.

  **Fixed:** a `[popover]` reset in `popover.css` was stripping the background, padding and border from
  any pattern used as a popover. It is imported after `drawer.css`, so at equal specificity it beat
  `.drawer` — and `dialog` (0-0-1) too — leaving a `.drawer[popover]` transparent and unpadded despite
  drawer.css documenting popover as supported. The reset now sits in `:where()` at zero specificity, so
  it still overrides the UA stylesheet but any pattern class takes its surface back. Open/closed
  behaviour is unchanged.

  **Added:** `input[type="range"]` and `input[type="color"]` now have baseline styling in `forms.css`
  (accent colour from `--ui-primary-solid`; the colour swatch picks up the control border and radius).

### Patch Changes

- @getvitops/utils@0.8.0

## 0.7.0

### Patch Changes

- @getvitops/utils@0.7.0

## 0.6.0

### Patch Changes

- @getvitops/utils@0.6.0

## 0.5.0

### Patch Changes

- @getvitops/utils@0.5.0

## 0.4.0

### Patch Changes

- Updated dependencies [d7e6491]
  - @getvitops/utils@0.4.0

## 0.3.0

### Patch Changes

- Updated dependencies
  - @getvitops/utils@0.3.0

## 0.2.1

### Patch Changes

- @getvitops/utils@0.2.1

## 0.2.0

### Minor Changes

- Redesign the colour system: seeded OKLCH tonal scales plus functional semantic tokens
  (`bg`/`text`/`solid`/`on-solid`, `muted`/`bold`), with named-alias back-compat. Updates the
  framework CSS, the schema, and the generated docs to the new token model.

### Patch Changes

- @getvitops/utils@0.2.0
