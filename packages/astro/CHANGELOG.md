# @getvitops/astro

## 9.0.0-alpha.21

### Minor Changes

- 8d5c6d9: **Segmented tabs.** `<Tabs variant="segmented">` (or `tabs--segmented` on a hand-written `<wc-tabs class="tabs">`) draws the tab list as one joined button bar instead of underlined tabs. `<wc-tabs>` builds it from the existing grouping utilities: the list gets `.group-inline` (`.group-block` when `orientation="vertical"`) and each tab `.bordered`, so corners come from `--br-grouped` and shared borders collapse the same way as any other `.group`. The selected tab is filled (`--tabs-selected-bg`, default `--color-bg-brand-primary-muted`) and keeps the indicator bar; under forced colours it uses `SelectedItem` / `SelectedItemText`. New CSS in all formats (css, bricks, tailwind).

  Also fixed, all formats: vertical tab labels now start-align when the tab button is a centred flex box (the framework's bare-button base is one); `text-align` alone left them centred.

  EmDash's Tabs block gets a matching "Tab style" setting in `@getvitops/emdash`.

### Patch Changes

- Updated dependencies [dbcd381]
- Updated dependencies [053dad7]
- Updated dependencies [a2f1077]
- Updated dependencies [d2fd5ce]
- Updated dependencies [d2fd5ce]
- Updated dependencies [8544f64]
- Updated dependencies [8d5c6d9]
- Updated dependencies [8d5c6d9]
- Updated dependencies [8f95e50]
  - @getvitops/utils@9.0.0-alpha.21
  - @getvitops/generator@9.0.0-alpha.21
  - @getvitops/core@9.0.0-alpha.21
  - @getvitops/vite@9.0.0-alpha.21
  - @getvitops/config@9.0.0-alpha.21

## 9.0.0-alpha.20

### Patch Changes

- Updated dependencies [5a1892d]
  - @getvitops/core@9.0.0-alpha.20
  - @getvitops/generator@9.0.0-alpha.20
  - @getvitops/config@9.0.0-alpha.20
  - @getvitops/utils@9.0.0-alpha.20
  - @getvitops/vite@9.0.0-alpha.20

## 9.0.0-alpha.19

### Minor Changes

- cef8d14: Three gaps found by running page-building prompts through an agent against a scaffolded site.

  - **Pricing says which plan is recommended (astro, emdash, core: all formats).** A featured plan was only styled differently, so nothing told a screen-reader or colour-blind visitor which plan was recommended. A featured plan's heading now carries a screen-reader-only "(recommended)" (translated). Plans also take an optional `badge` ("Most popular"), shown above the name as a `.badge` in a new `.pricing-card__badge`; with a badge, the hidden text is dropped. `vitops_pricing` gains a **Badge** field per plan, empty by default: no plan shows a badge until an editor writes one.
  - **`.media--reverse` and `.media--stack` (core: all formats).** `--reverse` puts the figure at the inline end (alternate it for a zig-zag list). `--stack` drops the body below the figure when both do not fit, with no breakpoint (`--media-body-min`, default 20rem). Together, the figure still sits on top once stacked.
  - **Placeholder images content can name (create).** The emdash template also ships its wireframe placeholders under `public/placeholder/`, so seed content and block image fields can use `/placeholder/wireframe-600x400.svg`. The `src/assets/placeholder/` copies stay, for templates to import. Existing sites can copy the folder in.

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

- 7a845cc: **`<wc-image-compare>` no longer shifts the page when it upgrades.** Its no-JS fallback stacked the two images, twice the height of the slider, so the content below jumped when the element registered (0.06 of the layout shift on the toolchain's own audit page).

  - **Core (all formats):** `splitter.css` adds `.image-compare__switch`. Put a `<div class="image-compare__switch" role="radiogroup" aria-label="…">` holding two labelled radios (`value="before"`, `value="after"`, one shared unique `name`) after the slotted images, and without JS the images share one frame while the radios choose which is visible. The switch is unslotted, so the upgraded element never renders it. Markup without a switch keeps the stacked fallback unchanged. An engine without `:has()` keeps the stacked fallback too, with the switch hidden.
  - **EmDash:** `vitops_imageCompare` renders the switch, labelled with its before/after label fields (see `block-locale-defaults` for those fields' new empty defaults).
  - **Astro:** a new `compareShow` UI string (en "Show", fr "Afficher") names the switch's radio group.

- Updated dependencies [7a845cc]
- Updated dependencies [cef8d14]
- Updated dependencies [7a845cc]
- Updated dependencies [7a845cc]
- Updated dependencies [c89d420]
- Updated dependencies [7a845cc]
- Updated dependencies [7a845cc]
- Updated dependencies [7a845cc]
  - @getvitops/generator@9.0.0-alpha.19
  - @getvitops/core@9.0.0-alpha.19
  - @getvitops/utils@9.0.0-alpha.19
  - @getvitops/config@9.0.0-alpha.19
  - @getvitops/vite@9.0.0-alpha.19

## 9.0.0-alpha.18

### Minor Changes

- 0e6609c: The generated `site.webmanifest` no longer makes a site installable by default. It now says `display: "browser"`, so it still gives supporting browsers the name, icons and theme colours, but Chromium and Edge no longer show an install prompt or an address-bar install icon. To get the old behaviour (`display: "standalone"`), set `site.webmanifest.installable: true` in `vitops.json`, or pass `webmanifest: { installable: true }` to `vitops()` (Astro or Vite); the option wins over the config. `faviconManifest()` / `writeFaviconManifest()` take a matching `installable` option. No service worker is shipped either way.

  **Upgrading:** a site that relied on being installable must set `site.webmanifest.installable: true`.

### Patch Changes

- 598c860: Fix `vitopsPageCss()` and `vitopsPreloadElements()` hanging every page where their manifest is missing, as in `astro dev`. The middleware fetches its manifest from the site's own origin; a missing file made Astro render the 404 page through the same middleware, which then waited on the fetch it was answering. These fetches now carry an `x-vitops-subrequest` header and such requests pass straight through, so a missing manifest is a plain 404 and the page is served untransformed. Production builds, where the manifest is a static asset, were not affected. No CSS change. The `fetch` option of `vitopsPageCss()` now also receives a `RequestInit` as its second argument; a custom fetch should forward it.
- Updated dependencies [cb470af]
- Updated dependencies [25b889c]
- Updated dependencies [0d58335]
- Updated dependencies [0e6609c]
  - @getvitops/generator@9.0.0-alpha.18
  - @getvitops/utils@9.0.0-alpha.18
  - @getvitops/vite@9.0.0-alpha.18
  - @getvitops/core@9.0.0-alpha.18
  - @getvitops/config@9.0.0-alpha.18

## 9.0.0-alpha.17

### Minor Changes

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

- e697b15: `@getvitops/astro` adds `<Accordion>`, `<Testimonial>` and `<TextBody>`, the markup the `vitops_accordion`, `vitops_testimonial` and rich-body blocks render, so a hand-written Astro page gets the same output. `inline-text.ts` now also exports `bodyBlocks()` and `bodyPlainText()`. No CSS change.

  `@getvitops/emdash`: those blocks are now thin adapters over the new components. The rendered markup is unchanged.

- 963a2a9: Bilingual routing from `site.locales`. When the site config names more than one language, the integration sets Astro's `i18n`:

  - The default language stays at the bare URL and every other one is served under its prefix (`/fr/…`). This is Astro's default strategy, the one EmDash supports.
  - A project that writes its own `i18n` block keeps it.
  - `vitops({ site: { i18n: false } })` turns the derivation off.
  - A one-language site is unchanged.

  Integrations listed before `vitops()` (EmDash) read `i18n` before it is set, so `i18nFromConfig(config)` returns the same block for `defineConfig({ i18n })`.

  New `<LanguageSwitcher links={[{ lang, href, label }]} />` (`@getvitops/astro/components/LanguageSwitcher.astro`):

  - links the other languages of the page
  - shows the current language as plain text with `aria-current`
  - gives each link `hreflang` and `lang`
  - renders nothing with fewer than two links

  New default strings in English and French: `language`, `skipToContent`, `homeNamed`. No CSS change.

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

- e571dc9: **Server-side Google Ads uploads move to the Data Manager API, and can report from a hashed email or phone.** Google no longer accepts new integrations on `ConversionUploadService.UploadClickConversions`: since 2026-06-15 a project that sent no uploads between 2025-12-17 and 2026-06-15 gets `CUSTOMER_NOT_ALLOWLISTED_FOR_THIS_FEATURE`. A site this toolchain onboards is a new integration, so `createConversionRoute({ googleAdsOffline })` now calls `events:ingest` instead.

  **Behaviour change**

  - **Credentials:** no developer token. Google sunset them on 2026-09-09. The OAuth refresh token must now be minted with the `https://www.googleapis.com/auth/datamanager` scope, and its identity needs access to the Google Ads account. A token minted for the old API will answer 403 and the notification email says so. `developerToken` stays on `GoogleAdsCredentials` as an optional, ignored field.
  - **Identifiers:** the submitter's email and phone are sent, SHA-256 hashed, **only when the visitor granted `marketing`**. `unasked` and `declined` never send them. A click id alone still uploads for `granted` and `unasked`, as before.
  - **No click id needed:** a visitor who granted `marketing` and submitted an email or phone is reported even with no `gclid`.
  - The legacy `uploadClickConversion` is kept for accounts that are already allowlisted; its API version moves from v17 (sunset) to v26.

  **Added:** `@getvitops/utils/notify`: `ingestGoogleConversion`, `buildIngestBody`, `normaliseEmailForGoogle`, `toE164`, `sha256Hex`. `planAdUpload` gains `hasIdentity` and returns `sendIdentifiers`.

  **Not yet verified against a live account.** The request follows Google's published reference. Run one upload with `validateOnly` against a real account before relying on it; the module's docblock names the two shapes the docs did not confirm.

  Server route only; no CSS, so no format is affected. Other fixed-group packages: no consumer-facing change.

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

- bcf7698: **Meta Conversions API: server-side Lead reporting.** `createConversionRoute({ metaCapi })` reports a form submission to Meta as a `Lead`, and a tap on a phone or email link as a `Contact`, from the server instead of the browser pixel. Set `site.ads.meta.reporting` to `"server"` (it was Google-only) and give the route the pixel id and an access token from the environment. The token is never config.

  **Consent**, matching the Google upload: a visitor who **declined** `marketing` is never reported (the notification email says so). A click identifier (`fbclid` on `_ac`, or the `_fbp` cookie, which the pixel sets only after consent) is enough for a visitor who was never asked. Hashed email, phone and name are sent only on an explicit grant.

  **No double counting:** the generated pixel bootstrap fires `PageView` only, so the server event is the only `Lead` Meta sees. Each event carries an `event_id`, so a site that later fires a browser `Lead` with the same `eventID` is de-duplicated by Meta.

  **Added:** `@getvitops/utils/notify`: `planMetaUpload`, `sendMetaConversion`, `buildMetaBody`, `describeMetaResult`, `metaEventName`, `fbcFromClickId`. The route result gains `meta`, and the lead log records a `meta` delivery.

  **Not yet verified against a live pixel.** Built from Meta's published reference (Graph API v27.0). Send one event with `testEventCode` and check Events Manager > Test events before relying on it.

  Server route only; no CSS, so no format is affected. `@getvitops/config`: description text only. Other fixed-group packages: no consumer-facing change.

- 12cadc6: Per-page CSS for on-demand pages (tailwind format only). The build now splits the design-system stylesheet into a shared core file (theme, base, utilities, layout patterns) and an index of the remaining pattern rules, and writes `/_vitops/page-css/manifest.json` (`css.pageCss`, on by default; `VITOPS_PAGE_CSS=0` turns it off). The new `vitopsPageCss()` middleware from `@getvitops/astro/middleware` uses them to replace the render-blocking sheet with the core plus an inline `<style>` holding only the pattern rules the rendered page can match. By default the full sheet still loads, without blocking, at the end of the body as a safety net; pass `{ safetyNet: false }` to drop it once your pages are checked.

  Nothing changes on a page until the site adds the middleware. The emdash template now does. Existing EmDash sites: add `vitopsPageCss()` to the `sequence(...)` in `src/middleware.ts`, after `designSavePurge()`. The EmDash admin, pages that mount the theme editor, and `astro dev` are left as they were.

  `@getvitops/utils/purge` adds `buildPageCss()`, `applyPageCss()`, `linkedSheets()` and `PAGE_CSS_MANIFEST` (the last three are also in the Worker-safe `@getvitops/utils/purge/page`).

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

- 26a29ab: `createConversionRoute` now starts the server-side Google Ads and Meta reports before the email-list and CRM writes and runs them alongside, instead of one after another. A form post with all four configured answers sooner; every outcome is still known before the notification email is sent, so the email and the lead log report them as before.

  Server route only; no CSS, so no format is affected.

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

- 3052391: **The EmDash template now wires server-side ad conversions.** `src/pages/api/track.ts` passes `googleAdsOffline` when `site.ads.google.reporting` is `"server"` and `metaCapi` when `site.ads.meta.reporting` is `"server"`. Nothing changes for a site that leaves both at the default.

  Worker secrets read by the route:

  - Google Ads: `VITOPS_GOOGLE_ADS_CLIENT_ID`, `VITOPS_GOOGLE_ADS_CLIENT_SECRET`, `VITOPS_GOOGLE_ADS_REFRESH_TOKEN` (minted with the `https://www.googleapis.com/auth/datamanager` scope), and optionally `VITOPS_GOOGLE_ADS_LOGIN_CUSTOMER_ID` for a client account under a manager account. There is no developer token.
  - Meta: `VITOPS_META_CAPI_TOKEN`, and optionally `VITOPS_META_TEST_EVENT_CODE` while verifying in Events Manager > Test events (remove it afterwards).

  A missing secret skips the report; it never fails a submission. Existing sites copy the new `track.ts` blocks by hand; the template is scaffolded once. `@getvitops/astro`: the `metaCapi.testEventCode` option accepts `undefined`.

  Server route only; no CSS, so no format is affected.

- eb59ed1: **Added the `vitops-ux-laws` skill: the Laws of UX as a reference for judging a design.** An agent loads it when asked whether a design is good or usable, when a decision has no answer in the design system, or when asked for a deliberately unconventional design and it wants to know what that costs users. It is not a step in ordinary styling work and never sends an agent back to re-question a framework pattern. A departure from a law is reported as a trade-off, never enforced. `laws.md` lists all thirty laws with what each applies to and which toolkit pattern already embodies it.

  - `DESIGN.md` (the `design` format only) gains one line in its Do's and Don'ts pointing at lawsofux.com.
  - `vitops-design-system` (shipped in `@getvitops/cli`) gains one line pointing at the skill.

  No CSS change in any format. No consumer-facing change in `@getvitops/core`, `@getvitops/config`, `@getvitops/utils`, `@getvitops/vite` or `@getvitops/astro`.

- Updated dependencies [e3dcd13]
- Updated dependencies [7def6c9]
- Updated dependencies [a8e565f]
- Updated dependencies [f25e0dc]
- Updated dependencies [b4763a7]
- Updated dependencies [192f15b]
- Updated dependencies [e571dc9]
- Updated dependencies [e3dcd13]
- Updated dependencies [02c7ff3]
- Updated dependencies [a84f3a3]
- Updated dependencies [2a2cd07]
- Updated dependencies [173ce4d]
- Updated dependencies [bcf7698]
- Updated dependencies [89f9699]
- Updated dependencies [2a2cd07]
- Updated dependencies [c72c73e]
- Updated dependencies [e6116e3]
- Updated dependencies [12cadc6]
- Updated dependencies [2eb1466]
- Updated dependencies [2a2cd07]
- Updated dependencies [c626507]
- Updated dependencies [f38e60a]
- Updated dependencies [fa8f355]
- Updated dependencies [2a2cd07]
- Updated dependencies [2a2cd07]
- Updated dependencies [eb59ed1]
- Updated dependencies [fe2b2ec]
  - @getvitops/utils@9.0.0-alpha.17
  - @getvitops/core@9.0.0-alpha.17
  - @getvitops/config@9.0.0-alpha.17
  - @getvitops/generator@9.0.0-alpha.17
  - @getvitops/vite@9.0.0-alpha.17

## 9.0.0-alpha.16

### Minor Changes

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
  - @getvitops/core@9.0.0-alpha.16
  - @getvitops/generator@9.0.0-alpha.16
  - @getvitops/vite@9.0.0-alpha.16
  - @getvitops/config@9.0.0-alpha.16
  - @getvitops/utils@9.0.0-alpha.16

## 9.0.0-alpha.15

### Minor Changes

- 7a20d23: Block images now reliably become responsive AVIF, and say so when they cannot.

  - `@getvitops/astro` sets Astro's `site` for builds when the project has none, from `EMDASH_SITE_URL`, then `site.environments.<env>.url`, then `site.domains.canonical` (production only). Placeholder hosts such as `example.com` are skipped. Before this, a prerendered page saw `localhost` as its origin, the image service handed the URL back unchanged, and the hero shipped as the full-size original with no `width` or `height`. It does not touch `emdash({ siteUrl })`, which is also the passkey origin. A project that sets `site` itself is unchanged. Affects all formats.
  - `@getvitops/emdash`: when a block image has a ratio but is not transformed, the build now logs one warning per origin and reason instead of falling back silently.
  - `@getvitops/emdash`: Gallery thumbnails (cropped to the block's `aspect`), Carousel slides (`srcset`, `sizes`, `width`, `height`, cropped to `aspect`) and Section backdrops (16:9) are now transformed. The Gallery dialog image keeps its own shape. Logos and Marquee still render plain `<img>`.

- 799c145: Web components now load on demand: a page downloads only the `<wc-*>` elements it uses.

  `elements.js` was one 95KB bundle that registered every element, so a page with a single `<wc-copy>` still downloaded the carousel, the tree and the combobox (Lighthouse: 70KB, 75%, unused on a typical home page). Each element is now its own module under `elements/<tag>.js`, and a new `loader.js` scans the page for undefined `wc-*` tags, imports those (plus each class's `static dependencies`, for example `wc-gallery` needs `wc-carousel`), and keeps watching for tags added later. Late upgrade is safe because the pre-upgrade state is the tier-2 no-JS fallback. A page with one Lit element downloads about 11KB gzipped instead of about 38KB. Prerendered pages also get `modulepreload` hints for the elements they use, so the loader, the element and Lit load in parallel.

  - **`@getvitops/astro`:** `<Head />` loads `loader.js` by default. `vitops({ componentLoading: 'eager' })` keeps the single `elements.js` (which now loads every element at once, with no observer). All formats.
  - **`@getvitops/emdash`:** `fragments` mode follows the same default; `vitops_emdash({ elements: 'eager' })` opts out.
  - **`@getvitops/generator` (Bricks):** unchanged behaviour. The theme still enqueues `elements.js`, a builder re-renders markup constantly, which is the hardest case for an observer. The generated `dist/` now carries `elements/` and `chunks/` beside it.
  - **`@getvitops/core`:** the shared-chunk folder `polyfills/` is renamed `chunks/` (it holds Lit and shared helpers, not polyfills). **Breaking only if you import `polyfills/*` directly**; nothing documented does. `@getvitops/core/elements` still resolves to the eager entry. `wc-consent`, `wc-stepper`, `wc-config-form`, `wc-color-field` and `wc-config-preview` keep their own entries and are not touched by the loader.
  - **Custom elements added by a site** (their own `wc-*` tags) are ignored by the loader, so they never 404; load them yourself.

- 658840d: `vitops()` now strips unused CSS from the built site, on by default.

  The tailwind format inlines every pattern partial into `@layer components`, which Tailwind never prunes, so a site shipped the rules for patterns it never renders. After the build, the integration scans the prerendered HTML and the web-component bundles (which add classes at runtime) and writes a purged stylesheet under a new hashed name (`*.p<hash>.css`), repointing only the prerendered pages. On-demand routes (CMS pages, admin) keep the full sheet. On this repo's docs site it takes the sheet from 270KB to 203KB.

  State rules a page cannot show at build time are kept: every `data-*` / `aria-*` attribute the framework CSS selects on (including `:root[data-contrast=more]`), `:is(:popover-open, .\:popover-open)`, `[href=\#anchor]`, and the `is-` / `has-` / `wc-` prefixes. A test fails if the framework CSS gains a new state attribute that is not on the list.

  Opt out with `css: { purge: false }` or `VITOPS_PURGE_CSS=0`. Applies to `css.format` `tailwind` and `css`; `bricks` is skipped, and `vitops build` output outside Astro is unchanged. `@getvitops/utils` gains a `./purge` entry (`purgeStylesheet`, `purgeBuildOutput`). A site that wrote its own PurgeCSS step (for example `integrations/purge-css.ts`) should delete it.

- 4db2855: **Added: a documented route for each legal document, and a default cookie-notice link on the consent banner.** The cookie notice was named `cookies` in the CLI (`vitops legal --doc cookies`) but written to `cookie-notice.*`, and nothing said which URL a site should publish it at. The convention is now explicit and exported: `LEGAL_PATHS` (`@getvitops/generator`) maps each document to its short route — `/privacy`, `/terms`, `/cookies`, `/accessibility` — beside `DOC_SLUGS`, which stays the file stem. **No output files are renamed.**

  On a config-driven site (`site: { input }` or a `css` config that reads as a `Config`) with consent on, `<CookieConsent>` now links the notice at `/cookies` by default. An explicit `consent.policyUrl` (or the component's `policyUrl` prop) still wins; a site with no config gets no default link, since nothing generates the page. **Migration:** if your notice lives elsewhere and you relied on the banner having no link, set `consent: { policyUrl: '/your/path' }`. All formats: not applicable (no CSS change).

  `@getvitops/emdash`, `@getvitops/utils`, `@getvitops/cli`: no consumer-facing change in these packages.

- a6ef8a7: **Added: `window.vitopsAds.ready`.** A promise that resolves once the Google tag's bootstrap has defined `gtag`, so a script that reports a conversion on page load (for example a form redirect's landing page) can `await window.vitopsAds.ready` instead of polling for `gtag` every 150 ms. It is checked at load and again on each `vitops:tag` event the consent runtime fires, so a late consent resolves it too. It stays pending for a visitor who never consents or a site with no Google tag: treat it as optional and never block a redirect on it.

  Where #15's other points stand, for the record: per-action conversions already shipped as `site.ads.google.conversionLabel` (a string, or a `{ call, email, form }` map); a conversion that arrives before the tag is held and sent when the tag activates; `vitopsFormConversion(form)` reports once per form; and `reporting: 'server'` uploads the click conversion from the confirmed submission. Not added: a one-shot token for the thank-you page (the server upload path is the de-duplicated route).

  All formats: no CSS change. `@getvitops/core` and the rest of the fixed group: no consumer-facing change in this entry.

### Patch Changes

- 8d379d2: Small fixes from two sites' upstream reports.

  - **`.section__body` no longer overflows (`css`/`bricks`/`tailwind`).** Its column track is `minmax(0, 1fr)` instead of an implicit `auto`, so one long word or an unshrinkable figure cannot push the body wider than the section.
  - **The footer no longer scrolls sideways on a phone (all formats).** `.sitefooter__inner.centered` has `column-gap: 0`; the inherited 1rem gap landed between the zero-width named tracks and pushed a 390px viewport to 454px.
  - **A themed form reads as a card (all formats).** `.form-block` with `tone--tint` or `tone--solid` gets padding, border and radius (`--form-block-padding` to override); an untoned form is unchanged.
  - **The page has a ground (all formats).** `html` paints `--color-bg-neutral` (fallback `Canvas`). Before, the ground was the browser's own, which differs per engine and which axe treats as white, so a correct dark site reported 1.2 to 1.7:1 contrast failures for light text on every page.
  - **Dark-only sites no longer apply a stored `light` choice (`@getvitops/astro`).** With `defaultColorScheme: "dark"` in the site config, `<Head />` omits the colour-scheme bootstrap. localStorage is per origin and Vitops projects share localhost ports, so a `light` saved by another site turned every untoned band white.
  - **`colors.tint` is accepted in a theme (`@getvitops/generator`).** The full colours schema already took it; the theme patch schema (which `designSystem.themes.<name>` is parsed with) did not, so `vitops validate` rejected the key that `vitops docs authoring` describes.
  - **The tailwind `.rhythm` block gap now includes `.form-block`, `.callout` and `.logos-block` (tailwind only).** `css`/`bricks` already had them; a parity test now keeps the two lists in step.
  - **`vitops lint` (`@getvitops/cli`):** `/* vitops-lint-ignore */` on the line above a CSS rule skips it, for reuse hints on elements a block renders and a site cannot give a class. `1fr 1fr` columns now suggest `split-1-1`, which exists. `--strict` help says it is a heavy CI default.

- Updated dependencies [0e2f557]
- Updated dependencies [73a332c]
- Updated dependencies [799c145]
- Updated dependencies [658840d]
- Updated dependencies [4db2855]
- Updated dependencies [aa33777]
- Updated dependencies [3772d96]
- Updated dependencies [8d379d2]
  - @getvitops/core@9.0.0-alpha.15
  - @getvitops/generator@9.0.0-alpha.15
  - @getvitops/utils@9.0.0-alpha.15
  - @getvitops/vite@9.0.0-alpha.15
  - @getvitops/config@9.0.0-alpha.15

## 9.0.0-alpha.14

### Patch Changes

- Updated dependencies [cdd6256]
- Updated dependencies [41792ee]
- Updated dependencies [be2cf77]
- Updated dependencies [be2cf77]
  - @getvitops/core@9.0.0-alpha.14
  - @getvitops/generator@9.0.0-alpha.14
  - @getvitops/vite@9.0.0-alpha.14
  - @getvitops/config@9.0.0-alpha.14
  - @getvitops/utils@9.0.0-alpha.14

## 9.0.0-alpha.13

### Minor Changes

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

- b8535eb: `vitops_entries` values that are exactly `[label](url)` render as links (`tel:`, `mailto:`, pages) instead of raw Markdown, and other values show their text with the markup flattened. `<Entries>` pairs take an optional `href`.
- b8535eb: `<SiteFooter>` owns its page track. The footer now renders an inner `.sitefooter__inner.centered` row (`width="content"`, the default), so the gutters come from the page track like `<Masthead width="content">`; `width="full"` runs it edge to edge inside `--sitefooter-gutter`. The starter used to pass `class="centered"` to the footer, where `.sitefooter { display: flex }` cancelled it and left the footer against the viewport edge.

  **Migration:** run `vitops lint --fix`. The new `SiteFooter.centered` error finds `<SiteFooter class="centered">` and removes the token. A site that styled `.sitefooter` as the flex container should retarget `.sitefooter__inner`. The lint summary now reports layout findings as "layout errors" rather than "unresolvable classes". CSS: **all formats**.

### Patch Changes

- 20662f7: **Breaking: the default config file is now `vitops.json`, not `site.json`** (`@getvitops/generator`, `@getvitops/cli`, `@getvitops/emdash`, `@getvitops/create`, `@getvitops/skills`). The file holds the design system and the organization as well as the site, and the first two serve more than websites, so it is named for the toolchain. Nothing about its shape changed, and it is still recognised by shape (a top-level `designSystem` key), so a file you named something else keeps working. There is no fallback to the old name.

  Migration: `git mv site.json vitops.json`, then update every import or `input` that names `./site.json` (`astro.config.mjs`, `vite.config.ts`, `package.json` scripts, `wrangler.jsonc` comments). A command that cannot find the config now says this when it sees a `site.json` that is a config and no `vitops.json`: the CLI commands, `vitops emdash` and the site deploy workflow all print the `git mv` line. `vitops lint --fix` does not rename files, so that message is the migration path. A client repo on the reusable `site-deploy-emdash.yml` should rename the file in the same commit that picks up this release.

  - `@getvitops/generator`: exports `CONFIG_FILENAME` (`'vitops.json'`, Worker-safe, from `@getvitops/generator/config`) and `legacyConfigHint()` (Node-only). `vitops docs` and the generated reference name `vitops.json`.
  - `@getvitops/cli`: `-i/--input` defaults, `init --site`, the `--site` flag of `emdash form-template`/`check-prerender`, `report`, `audit` and `setup` all use `vitops.json`; config discovery no longer lists `site.json`; help text updated.
  - `@getvitops/emdash`: the design-system editor's git sync commits to `vitops.json`.
  - `@getvitops/create`: both templates ship `vitops.json` and import it by that name. Existing sites are unchanged until they rename.
  - `@getvitops/skills`: the agent skills name `vitops.json` and say older sites used `site.json`.
  - No consumer-facing change in `@getvitops/core`, `@getvitops/utils`, `@getvitops/vite` or `@getvitops/astro` beyond comments and the `fixed` bump. No CSS change in any format.

- 9b6f819: Fixes from the vitops.ca build, none of which need a code edit in a consumer.

  - **Section body links** no longer stretch: a bare `<a>` in `.section__body` is sized to its label like a button. `.subgrid` and `.pricing-grid` use `minmax(0, 1fr)` tracks so wide content cannot overflow on mobile. (css/bricks/tailwind: all formats)
  - **`.rhythm`** gives `.form-block`, `.callout` and `.logos-block` the block gap. (all formats; the tailwind output carries the same selector list)
  - **`<select>`** without `appearance: base-select` drops the native arrow so it no longer shows two chevrons. (all formats)
  - **`<Masthead width="content">`** keeps its row on the page track (`.masthead__row:not(.centered)` is the only row forced to `block`). (all formats)
  - **`vitops_logos` text-only entries** size through `--heading-fs`, so they are no longer 45px. (all formats)
  - **`.btn` on an `<a>`** is no longer underlined: a pattern on the bare `a` element (`link`) is now emitted before the other element patterns, whatever order `patterns.items` is authored in, so `.btn` wins the tie. (generator; css/bricks/tailwind)
  - **`<SiteFooter>`** puts a space between the year and the name and moves the legal links onto the copyright row (`.sitefooter__base`). Sites that styled `.sitefooter__group--legal` inside `.sitefooter__nav` should retarget it. (astro)

  `@getvitops/core` also gains `.list--check` (a ticked, flush list) in `list.css`. No consumer-facing change in `@getvitops/cli`, `@getvitops/vite`, `@getvitops/utils` or `@getvitops/config` beyond the fixed-group bump.

- Updated dependencies [20662f7]
- Updated dependencies [95367bf]
- Updated dependencies [b8535eb]
- Updated dependencies [b8535eb]
- Updated dependencies [b8535eb]
- Updated dependencies [b8535eb]
- Updated dependencies [9b6f819]
  - @getvitops/generator@9.0.0-alpha.13
  - @getvitops/core@9.0.0-alpha.13
  - @getvitops/utils@9.0.0-alpha.13
  - @getvitops/vite@9.0.0-alpha.13
  - @getvitops/config@9.0.0-alpha.13

## 9.0.0-alpha.12

### Patch Changes

- Updated dependencies [e3edde1]
- Updated dependencies [44e0d0f]
  - @getvitops/core@9.0.0-alpha.12
  - @getvitops/generator@9.0.0-alpha.12
  - @getvitops/config@9.0.0-alpha.12
  - @getvitops/utils@9.0.0-alpha.12
  - @getvitops/vite@9.0.0-alpha.12

## 9.0.0-alpha.11

### Patch Changes

- Updated dependencies [fcc4a30]
  - @getvitops/core@9.0.0-alpha.11
  - @getvitops/generator@9.0.0-alpha.11
  - @getvitops/config@9.0.0-alpha.11
  - @getvitops/utils@9.0.0-alpha.11
  - @getvitops/vite@9.0.0-alpha.11

## 9.0.0-alpha.10

### Patch Changes

- Updated dependencies [3b78c4f]
- Updated dependencies [04d97e7]
- Updated dependencies [cd9e1b4]
- Updated dependencies [1907f39]
  - @getvitops/core@9.0.0-alpha.10
  - @getvitops/generator@9.0.0-alpha.10
  - @getvitops/vite@9.0.0-alpha.10
  - @getvitops/config@9.0.0-alpha.10
  - @getvitops/utils@9.0.0-alpha.10

## 9.0.0-alpha.9

### Minor Changes

- fcbef9e: **`vitops({ analytics })` and the consent categories now default from the site config, so they are no longer copied by hand.**

  - **`analytics`:** the providers in `site.analytics` (`googleAnalyticsId`, `clarityId`, `plausibleDomain`, `matomo`) are the tags `<Analytics />` loads. The cookie notice already disclosed providers from that block; the tag now comes from the same place, so the two cannot drift. The option still adds a provider, overrides one, or sets `strategy`, and wins per provider; a provider given only in the option still warns that the notice will not disclose it. `googleTagManagerId` has no `<Analytics />` provider and is unchanged.
  - **`consent`:** an object option used to replace `site.legal.cookieConsent.categories` outright, so `consent: { policyUrl }` silently dropped the categories the notice named and the banner fell back to a default that always offers `preferences` (vitops-website's config carries a paragraph warning about exactly this). The option's `categories`, when given, still wins; anything else in the object now leaves the config's list in place.

  **Behaviour change:** a site whose `site.analytics` names a provider but whose `vitops()` call omitted `analytics` now loads that tag (before, the notice named a provider nothing loaded). A cookie-setting provider with the consent gate off warns, as before. To keep a provider out of the page, remove it from `site.analytics`. **Migration:** a site that copied the provider out of its config (`analytics: { clarity: config.site.analytics.clarityId }`) can delete the option; one that passed `consent: { categories }` only to dodge the replacement can drop it. Other fixed-group packages: no consumer-facing change.

- 0da5f42: **Breaking: the `astro` peer floor is now `>=7.4` (was `>=7`).** The templates, this repo's catalog and every site onboarded so far already run Astro 7.4 or later, and the integration is built and tested only against it; the old range promised support for 7.0 through 7.3 that nothing exercised. **Migration:** a site pinned below 7.4 (`astro: ~7.1`, or a lockfile holding 7.1 to 7.3 under an exact range) raises `astro` to `^7.4.13`; a site on a caret range already resolves to 7.4 or later and changes nothing. The Astro 5 and 6 shims are already gone, so there is no code to remove. Other fixed-group packages: no consumer-facing change.
- e4262a8: **`<SiteFooter>` and `<Masthead>` read `organization` from the site config, so a site no longer rewrites its logo and contact column by hand.** Pass `config={site}` (the same value `<Masthead>` already takes for `site.chrome`).

  - **`<SiteFooter>`**: the brand column shows `organization.logo` (linked home, `loading="lazy"`) when there is no `brand` slot, and a new **contact column** follows the menus: the postal address as an `<address>`, a `tel:` link built from the phone number, a `mailto:` link, the opening hours of one location (grouped to `Mon–Fri  8 am–5 pm`), and the public profile links (`organization.links`) in a labelled `<nav>`. A column only appears for facts the config states, so a config that states none renders the footer it did before. New props: `contact` and `logo` (both default true), `location` (which `organization.locations` key supplies the hours; default the one `organization.contact` names, else the first), and `contactLabel` / `hoursLabel` / `socialLabel`.
  - **`<Masthead>`**: with no `brand` slot it shows `organization.logo` as a link to `brandHref` (default `/`); `logo={false}` omits it. A logo link is named by the logo's `alt`, else the organization name, else "Home".
  - **Gutter.** `.sitefooter:not(.centered)` now has `padding-inline: var(--sitefooter-gutter, 1rem)`, matching the masthead's `width: full` row, so the logo and columns no longer sit flush against the viewport edge on a wide screen. A footer with `class="centered"` is unchanged (the track is its gutter). New hooks: `--sitefooter-gutter`, `--sitefooter-logo-h` (3rem), `--masthead-logo-h` (2rem).

  Every URL that reaches an `href` or `src` (the logo, the profile links) must be a same-site path or an http(s) URL; anything else (`javascript:`, `data:`, `//host`) is dropped. Affects css, bricks and tailwind alike (the partials are shared). **Migration:** none required; a site that fills the `brand` slot keeps its own markup. A site with a hand-built footer contact column can delete it. Other fixed-group packages: no consumer-facing change.

- 29f5aca: **New: `<ContactForm />`**, a contact / enquiry form for a page written in code. `<ContactForm />` renders name, email, phone and message; `fields={[{ label, type, required, name, options }]}` replaces them. It is a real `<form method="post">` that works with no JavaScript and posts to `createConversionRoute()` (`/api/track`), with the honeypot the route recognises, the `_next` return path, both result notices (revealed by the URL fragment after a no-JS submit) and `<wc-turnstile>` when `site.security.turnstile.siteKey` is set (`turnstileSiteKey` overrides it, `null` turns it off). A slot takes a heading and intro.

  Use it instead of a hand-written form. The route reserves four names, and a form that trips one fails silently: an input named `phone` is dropped (it is the `tel:` click payload), so the number never reaches the notification or CRM; a filled `website` / `honeypot` / `_honeypot` makes the route answer success and deliver nothing. `<ContactForm />` submits a phone as `tel` and keeps every field clear of the reserved names. It is also what the `vitops_form` block renders, so a form in code and one in the CMS cannot differ.

  **Migration:** none required. A site with its own `api/contact.ts` and `<form>` (jblsigns, vitops-website) can replace both with `<ContactForm />` and `createConversionRoute()`; the `emdash-contact-form` skill and the `forms` entry of the components reference say how. Affects the Astro component and the generated components reference; no CSS changes in any format. Other fixed-group packages: no consumer-facing change.

- 7da3eea: **A Google Ads conversion that happens before the Google tag has loaded is held and sent, not dropped.** `gtag` and the per-action `send_to` map are defined by the consent-gated bootstrap, so a `tel:`/`mailto:` tap or a `vitopsFormConversion(form)` call that arrived first (consent not given yet, or an `idle` tag not yet at its turn) used to find neither, skip silently, and, for the form, mark the form as converted so a retry could not recover it. The tracking script now queues the action and flushes it when the runtime announces the tag, so the wait is tied to consent instead of a polling deadline. Several taps on one action before the tag loads report once. jblsigns' `AdConversions.astro` poll-for-`gtag` loop is no longer needed.

  **New: `vitops:tag`.** `<wc-consent>`'s runtime dispatches a `vitops:tag` event on `document` each time it activates a gated tag, with `detail.category`. It is the "this tag has loaded" counterpart of `vitops:consent`; `TAG_EVENT` is exported from `@getvitops/core/consent` beside `CONSENT_EVENT`. `consent.js` grows by about 100 bytes gzipped (3177 of 3500 B budget). Affects all formats (the web-component and script bundles are the same in each). Other fixed-group packages: no consumer-facing change.

- 8329394: Add the `vitops_location` block: one of the site's `organization.locations` (address, phone, email, hours, photos) with its `LocalBusiness` JSON-LD.

  It is a thin adapter over `<LocationPage>`, so a hand-built location page and the block cannot differ, and a blank key renders the first location. The data comes from a new `virtual:getvitops/organization` module that the `vitops()` integration serves from `site.json` (only `organization.locations` and the default locale; empty when there is no config). `<LocationPage>` now passes extra HTML attributes and `class` through to its `<article>`, which is how the block applies its anchor, class and style. The `location-pages` entry in the tier manifest lists the block. Reaches the EmDash renderer and Astro integration only; no CSS change.

### Patch Changes

- 9d945b1: **`<Breadcrumbs>` accepts the attributes of the `<nav>` it renders in its types.** It already spread the rest of its props onto the `<nav>`, but `Props` did not admit them, so `<Breadcrumbs id="trail" …>` was a type error under `astro check`. `Props` now extends `HTMLAttributes<'nav'>` (as `<Tabs>` does for its `<div>`); no markup or behaviour changes. All formats (a type-only change). Other fixed-group packages: no consumer-facing change.
- 7b463e5: **Four small fixes from the first migration of an existing site (wilsonlandscaping.ca).**

  - **`@getvitops/create` (emdash template):** `_gitignore` now ignores `src/styles/design-manifest.json`. The tailwind format has emitted it beside `tailwind.css` since the editor manifest change, and it showed up as untracked in every new site. The static template already ignores all of `src/styles/`.
  - **`@getvitops/astro`:** the "emdash() is registered, and its `<EmDashHead>` emits the same tags" warning fires only when `vitops({ seo })` is passed explicitly. It used to fire on config-derived defaults too, but `site.seo` also feeds indexing and robots, so any site with a configured environment `robots` or a `site.seo` block was warned about a `<Seo />` it never rendered. The message now says how to silence it (drop the `seo` option).
  - **`@getvitops/emdash`:** `vitops_embed`'s map provider accepts the classic `https://maps.google.com/maps?q=…&output=embed` address, the form Google's own embed snippet produced for years, so a migrated page's iframe URL is no longer rejected silently. It is accepted on an explicit `output=embed` and a google.com host only; the same URL without it, and any other host, are still refused. The README's tested-against note moves to `emdash@1.5.x`.
  - **`@getvitops/core`:** a comment on the carousel's `::column` rules records why lightningcss warns about them on every build (it does not know the pseudo-element, through 1.33) and that the warning is harmless; `@supports selector(::column)` does not silence it. No CSS change in any format.

  **Migration:** none. Other fixed-group packages: no consumer-facing change.

- Updated dependencies [1e2c49f]
- Updated dependencies [65c30b1]
- Updated dependencies [e4262a8]
- Updated dependencies [b071515]
- Updated dependencies [29f5aca]
- Updated dependencies [200a4a7]
- Updated dependencies [2406333]
- Updated dependencies [7da3eea]
- Updated dependencies [8329394]
- Updated dependencies [4c149cf]
- Updated dependencies [d2c8dff]
- Updated dependencies [7b463e5]
  - @getvitops/generator@9.0.0-alpha.9
  - @getvitops/core@9.0.0-alpha.9
  - @getvitops/utils@9.0.0-alpha.9
  - @getvitops/vite@9.0.0-alpha.9
  - @getvitops/config@9.0.0-alpha.9

## 9.0.0-alpha.8

### Minor Changes

- c66bda9: Sitemap `<lastmod>` on EmDash sites (all formats — no CSS change).

  EmDash dates every CMS entry in its own `/sitemap.xml`, but cannot list `src/pages` routes and offers no way to add them; the only escape (a hand-written `sitemap.xml` route) discards its dates. Hybrid sites were left with undated pages and `search notify` advice (`gitLastmod()` in the `sitemap` option) that did nothing under EmDash.

  - **`vitops({ sitemap })` now works with `emdash()` registered** (it used to warn and skip). A build writes `public/pages-sitemap.xml` for the `src/pages` routes only, dated from git, and writes **nothing** when there are none. New `sitemap.exclude` option for a page that only renders a CMS entry. A file without the generated marker is never replaced. CI needs full history (`fetch-depth: 0`); the shared `site-deploy-emdash.yml` now does this.
  - **`seo.indexing.sitemapUrl` accepts a list.** Unset, `search notify` discovers `sitemap-index.xml` (Astro), `sitemap.xml` (EmDash) and `pages-sitemap.xml` and uses the ones that exist and hold a `<url>`; an explicit value turns discovery off. Previously an EmDash site with no `sitemapUrl` derived `sitemap-index.xml`, which EmDash does not serve.
  - **`search notify` output lists every sitemap** with why it is there (`required for non-EmDash content (src/pages)`), submits each to Search Console, and names up to three URLs missing a `<lastmod>`. `vitops robots` emits one `Sitemap:` line per listed URL.
  - Migration: none required. `@getvitops/emdash`, `@getvitops/core`, `@getvitops/vite`: No consumer-facing change in this package.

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

### Patch Changes

- Updated dependencies [c66bda9]
- Updated dependencies [0414685]
- Updated dependencies [c38ce48]
  - @getvitops/config@9.0.0-alpha.8
  - @getvitops/utils@9.0.0-alpha.8
  - @getvitops/generator@9.0.0-alpha.8
  - @getvitops/core@9.0.0-alpha.8
  - @getvitops/vite@9.0.0-alpha.8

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

- a0be5d9: Add `<wc-notifications>` and `<Notifications>`: the one labelled, top-layer region a page's notifications stack in. `element.show({ message, title?, tone?, duration?, actions? })`, or `document.dispatchEvent(new CustomEvent('vitops:notify', { detail }))` from anywhere, builds a `.notification`. They persist until closed unless a `duration` is set; a countdown pauses while the pointer is over a notification or focus is inside it; they are announced through `ariaNotify()` where the browser has it and the page's shared live region otherwise; they never take focus; a modal dialog holds them back until it closes; closing the one with focus hands focus to a neighbour. The fallback is the slot: a server-rendered `<div class="notification" role="status">` is an inline message with no JS and is adopted into the stack on upgrade (`data-duration` to dismiss it). `.notification[data-tone]` styles `info`, `success`, `warning` and `danger` from each role's own tint, and the exit animation is skipped under `prefers-reduced-motion`. `announce()` in `utils/announcer.ts` takes a `delay` so a notification speaks at once while form fields keep their 500 ms. CSS (`notification.css`): all formats. `elements.js` grows; its size budget moves up. Other fixed-group packages: no consumer-facing change.
- 2bd8ecb: Add `<Tooltip>` (`@getvitops/astro/components/Tooltip.astro`) and a toggletip. `<Tooltip id label>text</Tooltip>` emits a `.tooltip-trigger` button and its `[popover="manual"].tooltip` as siblings; `deferred.js` already opens it on hover and keyboard focus and closes it on Escape, so the component is markup only, and with no JS the trigger's `popovertarget` is a click toggle. `<Tooltip toggle>` is a "?" button for more than a phrase and for touch and screen-reader users: a `popover="auto"` with `.tooltip--toggle`, opened by hover, focus or click, pinned open once clicked until Escape or a click outside, and reporting `aria-expanded` (not `aria-describedby`) on its trigger. `js/tooltip.ts` gains the toggletip handling and `tooltip.dom.test.ts`. CSS (`tooltip.css`, `.tooltip--toggle` wraps its text): all formats. Other fixed-group packages: no consumer-facing change.

### Patch Changes

- Updated dependencies [e154fee]
- Updated dependencies [7d5efa0]
- Updated dependencies [d34ac50]
- Updated dependencies [caf4f5f]
- Updated dependencies [16a63d0]
- Updated dependencies [a0be5d9]
- Updated dependencies [2bd8ecb]
  - @getvitops/core@9.0.0-alpha.7
  - @getvitops/generator@9.0.0-alpha.7
  - @getvitops/vite@9.0.0-alpha.7
  - @getvitops/config@9.0.0-alpha.7
  - @getvitops/utils@9.0.0-alpha.7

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
- 0b7e7f1: **`<Head textScale />` opts a page into the operating system's text-size setting.** It emits `<meta name="text-scale" content="scale">`, which asks supporting mobile browsers to scale `1rem` to match Dynamic Type or Android's font size instead of ignoring it. Off by default, because it changes the rendered size of every rem-based length for visitors with a large OS setting; the framework's type and space scales are rem-based and follow it cleanly, but a site with fixed-pixel layout should test a large setting first. Browsers without support ignore the tag. No markup change unless the prop is set. Other fixed-group packages: no consumer-facing change.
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

- 0e525b8: **Added: location and service pages.** One `organization.locations` or `organization.services` entry becomes a page with the right JSON-LD, so local SEO is a few lines per site instead of hand-written markup.

  - **`<LocationPage location defaultLocale>`** (`@getvitops/astro/components/LocationPage.astro`): the name, description, `<address>` (phone and email as `tel:` / `mailto:` links), an opening-hours table (`Monday – Friday`, `9:00 AM – 5:00 PM`, localised, with a "Closed" row for a dated closure), photos and the `LocalBusiness` JSON-LD, with a slot for your own copy and a `photos` slot to swap in `<Carousel>` / `<Gallery>`. A plain-string photo renders as decorative (`alt=""`); give it `{ src, alt }` to describe it. Visible words come from `labels`.
  - **`<ServicePage service defaultLocale providerName>`**: the name, description, priced offers and the `Service` JSON-LD naming the provider.
  - **`serviceGraph()`** and `<Service>` (`@getvitops/utils/schema`, `@getvitops/astro/schemas/Service.astro`), the missing JSON-LD builder, in the style of `localBusinessGraph`.
  - **`resolveSlug`, `locationToLocalBusiness`, `serviceToGraph`** (`@getvitops/astro/schemas/graph-adapters.ts`): pure adapters over the structural shapes a plain `import site from './site.json'` has (a weekday is checked at runtime, not trusted to the type). `listings` is never emitted.
  - **`GBP_CATEGORY_TYPES` / `localBusinessTypeForCategory()`** (`@getvitops/utils/schema`): a Google Business Profile category id to a `LocalBusiness` subtype, for seeding a location's `type`. Incomplete by design and **not yet verified against Google's category list** (that needs the Business Information API access request); an unknown id returns `undefined`.

  Routing is not scaffolded: a `getStaticPaths()` over an empty record is dead weight on every site without locations. The idiom is in `LocationPage.astro`'s docblock and works on EmDash sites too, since a concrete `locations/[slug].astro` wins over the catch-all. One path per location, not per locale. No CSS changed, so no format is affected.

  **Also: the container render tests now run in CI.** `@getvitops/astro` and `@getvitops/emdash` render `.astro` components through Astro's container API in their own vitest configs, which the root `vp test run` excludes; nothing ran them, so they could have broken unnoticed. CI has a "Container render tests" step, and `@getvitops/astro` gets the `test:container` script its docblock always named. The note that its `container.test.ts` throws was stale: it passes.

  `@getvitops/generator`, `core`, `cli`, `vite` and `config` — no consumer-facing change in these packages.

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

- d380b78: **Added: the `vitops_tree` block, and landing pages in the emdash template.**

  - **`vitops_tree`** (`@getvitops/emdash`): an expandable outline for a file tree, a site map or nested sections. Block fields can't nest, so the editor types an indented outline (one node per line, indent to nest, `| badge` for a chip) and the block builds the `<Tree />` from it. Only plain label, badge and a derived id reach the tree: it never sets `descriptionHtml`, which `<Tree />` renders as raw HTML, so markup typed into the outline is shown as text. Capped at 500 nodes and six levels. The `tree` manifest entry no longer carries an `emdashExempt` reason.
  - **Landing pages** (`@getvitops/create`, emdash template): new scaffolds ship a `landings` collection whose `layout` is a `blocks` field of `vitops_section`, the `vitops_section` block type in `seed/seed.json`, and `src/pages/landings/[slug].astro` (prerendered, like `pages`). Create a landing in the admin and stack sections, each holding any Vitops block. No sample landing is seeded. `templates.test.ts` fails if the seeded block type drifts from `vitopsBlockTypes()`.

  ### Migration

  A seed is applied once, at a site's first boot, so an existing site gets none of this automatically. Either run `vitops emdash schema apply --from <a site that has it> --to <your site>` for the collection, add `...vitopsBlockTypes()` to the seed's `blockTypes` (a new environment only), or add the collection by hand with `emdash schema create landings` and a `blocks` field allowing `vitops_section`, and copy `src/pages/landings/[slug].astro`. Block types are not replayed by `schema apply` (they are reported); add `vitops_section` from the admin or the seed.

  `@getvitops/generator`, `core`, `astro`, `utils`, `cli`, `vite` and `config` — no consumer-facing change in these packages. No CSS changed, so no format is affected.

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

- 1e5edfc: **Added: the Google Business Profile API approval is now a step in `SETUP.html`.** Google reviews come only from the Business Profile API, which rejects every call from a Google Cloud project Google has not approved, whatever the credential. The approval is a one-time request that takes days to weeks, is per Google Cloud project rather than per site or client, and cannot be done in code, so it is a checklist step (`connections.gbp`) to file at kickoff instead of being discovered as a `403` when the reviews block is built. The setup skill, in both templates, lists it as a hard stop: an agent reports it as a blocker with that lead time and does not tick the step until `vitops reviews --check` stops answering 403. No code or config changed.

  `@getvitops/utils`, `generator`, `core`, `cli`, `vite`, `astro` and `config` — no consumer-facing change in these packages.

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

- Updated dependencies [19f9a53]
- Updated dependencies [8b823d5]
- Updated dependencies [59d2f23]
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
  - @getvitops/config@9.0.0-alpha.6
  - @getvitops/utils@9.0.0-alpha.6
  - @getvitops/core@9.0.0-alpha.6
  - @getvitops/vite@9.0.0-alpha.6

## 8.3.0-alpha.5

### Minor Changes

- bb61a35: **Call tracking numbers: show an ad visitor a number that attributes the phone call.** Two additive config blocks, no CSS, no breaking change — all formats unaffected.

  - **`site.ads.google.callTracking`** — Google Ads _website call conversions_. `{ label, number, cache? }` makes the consent-gated Google tag fetch a Google forwarding number (Canada supported) and swap it in for visitors who arrived from a Google ad. Google replaces text only, so the capture script also rewrites the matching `tel:` href. Needs `pixelId` and `site.tracking.enabled`; rejected on any other platform (only Google can put a number on the website — Microsoft's exist only inside the ad, in the US/UK/AU).
  - **`site.tracking.phoneNumbers`** — per-platform numbers for every other platform: the real `number`, `sources` keyed by `site.ads` platform (plus `default-paid`), and an informational `provider`. You provision the numbers with a call-tracking service (Twilio, CallRail, …). The landing URL decides first, then the `_ac` cookie, so a visitor who declines `marketing` sees a tracking number on the landing page only. An organic visitor is never swapped, and the server-rendered HTML always carries the real number.
  - The `tel:` tap beacon now carries which number was shown (`phoneSource`), and the conversion notification says so.
  - `vitops ads lint` flags a call-tracking provider that is not in `site.legal.privacyPolicy.processors`, and notes that `callTracking` plus `conversionLabel.call` can count one call twice (make one secondary in Google Ads).
  - `@getvitops/utils/tracking` exports the pure `selectPhoneNumber()` and helpers; the capture script mirrors it and `tracking.test.ts` pins the two.
  - `@getvitops/skills` gains a **`vitops-ads`** skill (overview plus a `call-tracking.md` topic). The templates gitignore synced skills by prefix (`vitops-*`, `emdash-*`), so it needs no `.gitignore` line of its own.

  `@getvitops/core`, `@getvitops/vite` and `@getvitops/emdash` — no consumer-facing change in these packages.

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

- 785b8b3: Docs only: the `site.ads.google.conversionLabel` field descriptions and `vitops ads` now state which Google Ads category each conversion action needs (`call` → Phone call lead, `email` → Contact, `form` → Submit lead form). The category is set on the action in Google Ads, not by the tag, so a wrong one reports under the wrong goal with no code-side signal. `vitopsFormConversion()`'s docblock also warns against firing a form conversion from a success-page query parameter. No behaviour change.
- Updated dependencies [785b8b3]
- Updated dependencies [bb61a35]
- Updated dependencies [4d94c8b]
  - @getvitops/config@8.3.0-alpha.5
  - @getvitops/utils@8.3.0-alpha.5
  - @getvitops/generator@8.3.0-alpha.5
  - @getvitops/core@8.3.0-alpha.5
  - @getvitops/vite@8.3.0-alpha.5

## 8.3.0-alpha.4

### Minor Changes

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
  - @getvitops/core@8.3.0-alpha.4
  - @getvitops/generator@8.3.0-alpha.4
  - @getvitops/utils@8.3.0-alpha.4
  - @getvitops/vite@8.3.0-alpha.4
  - @getvitops/config@8.3.0-alpha.4

## 8.3.0-alpha.3

### Patch Changes

- @getvitops/config@8.3.0-alpha.3
- @getvitops/core@8.3.0-alpha.3
- @getvitops/generator@8.3.0-alpha.3
- @getvitops/utils@8.3.0-alpha.3
- @getvitops/vite@8.3.0-alpha.3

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

### Patch Changes

- Updated dependencies [0a47856]
- Updated dependencies [0a47856]
  - @getvitops/generator@8.3.0-alpha.2
  - @getvitops/core@8.3.0-alpha.2
  - @getvitops/utils@8.3.0-alpha.2
  - @getvitops/vite@8.3.0-alpha.2
  - @getvitops/config@8.3.0-alpha.2

## 8.3.0-alpha.1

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
  - @getvitops/vite@8.3.0-alpha.1
  - @getvitops/utils@8.3.0-alpha.1
  - @getvitops/core@8.3.0-alpha.1
  - @getvitops/config@8.3.0-alpha.1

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

- 06d6112: Fix the EmDash `/design-system` admin page erroring on a tailwind site. It fetches `/vitops/design-manifest.json`, which the `tailwind` format never emitted and the integration only mirrored under `editor: true` (which also loads `editor.js` on every public page).

  - **generator** (`tailwind` format only): `design-manifest.json` is now emitted alongside `tailwind.css`. No change to the CSS.
  - **astro**: new `vitops({ editorManifest: true })` writes everything an outside host needs into `public/vitops/` (`design-manifest.json`, `editor.js`, a standalone `editor.css`, and `design-system-editor.html`) without loading the editor on public pages. `editor: true` still loads it from `<Head />`.
  - **vite**: `editorManifestDir` also writes `vitops/editor.css`, from a throwaway `css`-format pass on tailwind sites.
  - **emdash**: the `/design-system` admin page was unstyled and overflowed the admin, because the editor borrows the framework CSS and the admin never loads it. It now embeds `/vitops/design-system-editor.html` in an iframe, so the design system can't leak into the admin's styles. **Requires `editorManifest: true`** in `vitops({ … })`.
  - **create**: the EmDash template sets `editorManifest: true`. Existing sites: add it to `vitops({ … })` in `astro.config.mjs`.

  No consumer-facing change in the other toolchain packages.

- 224a731: **`@getvitops/astro` (no CSS change; all formats unaffected)**

  - **`site.fonts` is no longer silently ignored.** `vitops()` now turns webfonts on by default when the site config (`site` option, or a `css.input` that is a site config) declares `site.fonts`, and logs that it did. Before, no `@font-face`, preload or warning was emitted unless you also passed `fonts: true`. Pass `fonts: false` to opt out. Migration: none — sites that already set `fonts` behave the same; sites that declared `site.fonts` without it will start loading those families.
  - **The icon sprite is served when the site config asks for it.** `site.icons.sprite: true` made the generator write `icons.svg`, but only the `icons` integration option copied it to `public/vitops/`, so `/vitops/icons.svg` was never served. It is now mirrored whenever the site config sets it.
  - **Strict CSP is achievable.** New build-time exports `inlineScriptHashes()`, `cspScriptHash()` and `contentSecurityPolicy()` give the SHA-256 hashes of the two inline scripts `<Head />` emits (colour-scheme bootstrap, consent-gate stub) and a starting policy built on them, with no `'unsafe-inline'` in `script-src`. The scripts moved from `Head.astro`'s frontmatter to `src/inline-scripts.ts` (shipped in the package) so the hash and the emitted bytes are the same constant; the rendered output is byte-identical.

  **`@getvitops/create` (templates; existing scaffolded sites are not changed)**

  - **emdash: every public page is prerendered.** `index.astro`, `[...slug].astro` (via `getStaticPaths` over the published `pages`) and `404.astro` set `prerender = true`. Unknown URLs now return the prerendered 404 with a real 404 status — the old `Astro.rewrite('/404')` from an on-demand route to a prerendered one was refused by Astro, so every unknown URL was a 500. `scripts/pull-content.mjs` (first step of `deploy`/`deploy:dev`) loads production's D1 into the local build database, because the Cloudflare adapter prerenders against a local D1 that is empty on CI; it fails closed. The deploy-prod workflow also runs on a `repository_dispatch` of type `emdash-publish`. Migration for an existing site: copy those pages, the script and the two `package.json` scripts, and add the trigger; previews of unpublished drafts no longer work on the public routes (see AGENTS.md).
  - **emdash: seed menus are `primary` (Contact), `footer-sitemap` (Home, Contact) and `footer-legal` (Privacy Policy, Terms & Conditions, Cookie Notice)**, replacing `primary` (Home, About) and `footer` (Terms, Privacy), with placeholder `contact` and `cookies` pages so every seeded link resolves. The template Layout still reads the old menu names until it is updated; the seed only applies to an empty database, so existing sites keep their menus.
  - **Both templates: `badge` and `tag` patterns (group `label`) are enabled, `button` carries `class: "btn"` so `<a class="btn">` is styled, and `neutral`/`surface` are declared as surface roles** (they were chromatic, which emitted no `.bg-neutral`/`text-neutral-muted`). css/bricks/tailwind output of a scaffolded site changes accordingly.
  - **Both templates ship `public/_headers` with a `Content-Security-Policy-Report-Only` default** naming `<Head />`'s inline scripts by hash. It blocks nothing. `_headers` applies to static assets only, not Worker-rendered responses; see AGENTS.md for the EmDash admin and HTML-block trade-off.
  - **Guidance is Vite+-first**: `AGENTS.md`, README, the `setup` skill, `SETUP.html` and the session hook use `vp`/`vpr`/`vp exec` instead of `pnpm`/`npx`, with one command table; `vpr dev` is documented as returning immediately. There is no `vp change`/`vp pm change` (checked against vp 1.5.0); the release flow is `dev` → promote.
  - emdash ships `.agents/skills/custom-blocks/SKILL.md` (compose, extend, site-local, upstream; naming and lifecycle rules) and the favicon `themeColor`/`name` now derive from `site.json`.
  - Label vocabulary: `badge` is a static label, `tag` is static or dynamic; `chip`/`pill` are not used.

  **`@getvitops/cli`**: the bundled `vitops-design-system` skill points at `vp exec vitops docs <topic>`.

  No consumer-facing change in `@getvitops/core`, `@getvitops/generator`, `@getvitops/utils` or `@getvitops/vite`.

- 55061e2: **Added: `<SiteNav>` and `<SiteFooter>` for Astro/EmDash sites.** Both are tier-1 markup over the existing `sitenav` pattern (no runtime JS: `<details>` accordions + Popover API drawer). Non-breaking.

  - `<SiteNav {...await loadNavMenus(getMenu)} />` renders EmDash menu `primary` (the default: depth 3, dropdowns from the `md` container width, drawer below). If a `primary-mobile` menu exists it replaces the nav below `md` (depth 1); if `primary-mega` exists it replaces it from `xl` (mega panels). Adding the menu in the admin is the whole change. Only one tier is in the accessibility tree at a time. An item's `titleAttr` is its description (EmDash has no description field yet).
  - `<SiteFooter sitemap legal name>` renders `footer-sitemap` + `footer-legal` + a copyright line.
  - `@getvitops/astro/components/sitenav.ts` exports the pure helpers (`loadNavMenus`, `selectTiers`, ...).
  - CSS (`patterns/sitenav.css`, **all formats**): tier visibility classes (`.sitenav-tier--below-*`/`--from-*`), `.sitenav--mega`, `.sitenav__desc`, `.sitefooter*`, `aria-current` styling, reduced-motion and forced-colors handling. Existing `.sitenav` rules are unchanged, so the Bricks element is unaffected.
  - `@getvitops/create` (emdash template): the layout now renders header and footer through these components, with the colour-scheme toggle in the header. It reads menus `primary`, `footer-sitemap` and `footer-legal`; a template whose seed still has the old `footer` menu renders no footer links until the seed is updated.
  - `@getvitops/generator`: `TIERS.sitenav` now lists the two Astro components.

### Patch Changes

- efd4e72: Fix `astro dev` answering every route with `module is not defined` on the Cloudflare adapter. `<Icon>` imports `@getvitops/generator/icons-sprite`, which imports `@iconify/utils`; workerd's dev runner cannot load that un-prebundled, and Vite only pre-bundles what a site's own sources import, so a site that reached `<Icon>` only through a package's `.astro` file (for example the `vitops.reviews` EmDash block, which renders `<ReviewCard>`) crashed in dev while building fine. `vitops()` now adds the module to `ssr.optimizeDeps.include`. No change to builds or to output.

  No consumer-facing change in the other toolchain packages.

- Updated dependencies [93d2067]
- Updated dependencies [161c7f3]
- Updated dependencies [175d16e]
- Updated dependencies [83d6f3c]
- Updated dependencies [892b204]
- Updated dependencies [06d6112]
- Updated dependencies [6297337]
- Updated dependencies [55061e2]
- Updated dependencies [b47df4d]
  - @getvitops/core@8.3.0-alpha.0
  - @getvitops/generator@8.3.0-alpha.0
  - @getvitops/utils@8.3.0-alpha.0
  - @getvitops/vite@8.3.0-alpha.0
  - @getvitops/config@8.3.0-alpha.0

## 8.2.0

### Minor Changes

- 65a13cc: **New: `site.experiments`** — runtime, per-visitor A/B content experiments for a page that
  must stay at one URL (unlike `site.abTesting`'s existing build-time variant merge, which is
  for a full design-system/CSS-level test via two manual deploys — `site.experiments` is the
  opposite granularity: one page, one cookie, content branched in the page itself). Keyed by
  an open experiment name, so more than one can run at once, each with its own consent
  category, cookie name/lifetime, split ratio and pair of variant names.

  **New `vitopsAbTesting()` middleware** (`@getvitops/astro/middleware`) — the first Astro
  middleware this toolchain ships. Wire it into your own `src/middleware.ts`:

  ```ts
  import { vitopsAbTesting } from '@getvitops/astro/middleware';
  import config from '../site.json' with { type: 'json' };

  export const onRequest = vitopsAbTesting({
    experiments: config.site.experiments ?? {},
  });
  ```

  It assigns and cookie-pins a visitor to one of an experiment's two variants on first visit,
  by weighted random (`splitRatio`) — and never touches an already-set cookie, so a recognized
  query parameter named after the cookie itself (`?_ab_<key>=<variant>`) reliably forces that
  variant, even overriding an existing assignment. Combined with `splitRatio: 0`, this is a
  blue/green-style "100% on control, but a shared link reveals the other variant" mode with no
  special-cased logic.

  A page reads its own experiment's cookie (`Astro.cookies.get(cookieName)?.value`) and
  renders whichever of its two hand-written blocks matches — there's no config-schema
  representation of "the variant content," which is what keeps this lightweight regardless of
  how many experiments are configured.

  **`<Analytics />` gained a reporting hook**: each configured provider's bootstrap now
  attaches an enabled experiment's assignment to the real pageview via that provider's own
  mechanism — Plausible via `plausible.init({customProperties})`, Matomo via
  `setCustomDimension` (needs a new `site.analytics.matomo.abVariantDimensions` entry — the
  dimension must exist in your Matomo instance first), GA4 via a runtime-merged
  `gtag('config', …)` call. A no-op when `site.experiments` is unset — zero behavior change
  for every existing site.

  Also new: `experimentDimensionWarnings(site)` (`@getvitops/generator`) — a build-time warning
  (not a hard error) when an enabled experiment's site also configures Matomo but has no
  matching `abVariantDimensions` entry.

  **Not included in this pass, deliberately**: a mechanism for a fully prerendered
  (`output: 'static'`) page — this needs a genuinely separate Cloudflare Worker Route + two
  pre-built static variants, real but bounded follow-up work. Everything above applies to an
  on-demand-rendered page (the current EmDash templates' default), which needs zero new
  deploy infrastructure.

- 89265af: **New package: `@getvitops/config`** — the site-config provider blocks (`site.crm`, `site.ads`,
  `site.reviews`, `site.seo.indexing`, `site.searchConsole`, `site.notifications`, `site.tracking`,
  `site.security`, `site.deployment`) as zod schemas and inferred types, with the closed provider lists
  (`AD_PROVIDERS`, `CRM_PROVIDERS`, `BIGIN_DATA_CENTERS`) on a zod-free `./providers` entry. It joins the
  `fixed` group.

  Why: `@getvitops/utils` holds the provider code but could not import its configuration types — the schema
  lived in `@getvitops/generator`, a layer above — so it kept a hand-copied mirror beside each module,
  an adapter converting into it, and a test holding the copy to the schema. The mirrors are gone.

  - **`@getvitops/generator`**: `AD_PROVIDERS`, `CRM_PROVIDERS`, `BIGIN_DATA_CENTERS`, `AdProvider` and
    `CrmProviderConfig` are re-exported unchanged. No import path changes.
  - **`@getvitops/utils`**: the config types in `./crm`, `./ads`, `./indexing`, `./onboarding`, `./reviews`,
    `./tracking` and `./notify` (`CrmConfig`, `HubSpotConfig`, `BiginConfig`, `JobberConfig`,
    `IndexNowConfig`, `SearchConsoleConfig`, `ReviewsConfig`, `ReviewLocationConfig`, `TrackingConfig`,
    `NotificationsConfig`, `EmailChannelConfig`, `DomainSetup`, `AdPropertySetup`) are now inferred from the
    schema. Same names, same fields, but **optional fields now follow zod's inference**, so a hand-written
    object literal typed against them may need `| undefined` handled. `AdPropertySetup` gains the fields the
    schema always had (`conversionActionId`, `reporting`).
  - **`@getvitops/astro`**: `GetvitopsAdProperty` and `GetvitopsTrackingOptions` are aliases of the schema
    types. `toCrmConfig()` and `toGoogleAdsConfig()` are **deprecated** — they returned their argument's
    field unchanged; pass `config.site.crm` / `config.site.ads?.google` directly.
  - **`@getvitops/cli`**: `vitops ads` now passes `conversionActionId` and `reporting` through to the planner;
    it previously copied a hand-picked subset of the block and dropped them.

  Formats reached: none — no CSS change.

- 0574388: Add `site.crm` — push form submissions into HubSpot, Zoho Bigin, or Jobber.

  Client sites need form submissions to land in the client's CRM. The options available before this
  — a HubSpot/Bigin/Jobber iframe or JS embed — fail on three counts: the markup can't be
  white-labelled against this design system, nothing can operate on the submission before it leaves
  the page, and the submission never touched `createConversionRoute()`, so `_ac` ad-click attribution
  was lost and no conversion notification was planned.

  This adds one server-side path for all three CRMs, hung off the conversion route that already
  exists. `createConversionRoute()` gets a new `crm` option (`{ config, credentials, fetch?,
  timeoutMs? }`); credentials arrive as a function of `locals`, exactly like the existing `binding`
  option, and are never config. A failed CRM write never fails the request and is folded into the
  notification email's new "Delivery" section, so a broken CRM token is never silent.

  New `@getvitops/utils/crm` subpath: `deliverToCrm()`, `mapSubmission()`, `deriveLastName()` (Bigin
  requires a last name; this derives one from an explicit field, a full name, or an email address,
  refusing rather than fabricating one), `submitToHubSpot()`, `submitToBigin()`, `submitToJobber()`.
  `identifySubmitter()` was promoted out of `notify`'s private name-guessing cascade into
  `@getvitops/utils/tracking`, since the CRM mapper needed the whole identity (first/last name,
  email, phone, company), not just a display name.

  Jobber is GraphQL, not REST, and answers `200 OK` for failures — a rejected `clientCreate` returns
  `userErrors[]`, a malformed request returns top-level `errors[]`. `submitToJobber()` classifies on
  the response body, not just the status. Its refresh tokens also rotate by default: **Refresh Token
  Rotation must be turned off** in the app's Developer Center settings, since a Worker reading a
  static `VITOPS_JOBBER_REFRESH_TOKEN` cannot persist a rotated one — a rotated token is detected at
  exchange time and reported with the fix, rather than surfacing an hour later as an opaque 401.
  Attribution and unmapped extra fields render into a best-effort note by default (works on every
  Jobber plan); a resubmitting visitor creates a second Jobber client unless `crm.jobber.dedupe: true`
  is set once its lookup query has been verified against a live account (defaults `false` pending
  that verification — see `jobber.ts`'s docblock).

  New `site.crm` config block (`provider`, `hubspot`/`bigin`/`jobber`, `fieldMap`, `trackingFields`)
  and two CLI commands: `vitops crm check` (fetches the live HubSpot property list or Bigin field
  list and reports every mapped name that doesn't exist there — HubSpot rejects an unknown field
  outright, Bigin silently drops it; Jobber has nothing live to check yet, since its mapped values
  currently render as note text) and `vitops crm setup` (creates missing HubSpot properties; Bigin
  and Jobber have no such API, so both always print a manual reminder).

  The generated privacy policy now names HubSpot, Zoho Bigin, or Jobber when `site.crm` configures
  one. Bigin gets the same cross-border-transfer derivation Matomo Cloud already gets: a
  `dataCenter: 'ca'` asserts no transfer outside Canada, any other data centre does. Jobber's
  operator (Octopusapp Inc. d/b/a Jobber) is Canadian, but its own privacy policy names the United
  States as a processing location too, so the policy always asserts a cross-border transfer for
  Jobber regardless of config — a Canadian operator is not read as Canadian-only storage.

  Credentials: `VITOPS_HUBSPOT_ACCESS_TOKEN` for HubSpot; `VITOPS_ZOHO_CLIENT_ID` /
  `VITOPS_ZOHO_CLIENT_SECRET` / `VITOPS_ZOHO_REFRESH_TOKEN` for Bigin; `VITOPS_JOBBER_CLIENT_ID` /
  `VITOPS_JOBBER_CLIENT_SECRET` / `VITOPS_JOBBER_REFRESH_TOKEN` for Jobber. Never config.

  No consumer-facing change in `@getvitops/astro` beyond the new `crm` route option and a build
  warning when `site.crm` is configured with no route answering `TRACKING_ENDPOINT` — CSS/Bricks/
  tailwind outputs are unaffected.

- 8d8aad7: **New: server-side Google Ads offline conversion upload.** Set
  `site.ads.google.reporting: "server"` and a matching
  `conversionActionId` (a numeric id or full
  `customers/…/conversionActions/…` resource name — **not** the same value
  as `conversionLabel`, which is the opaque label the web tag uses and
  which the Ads API's upload endpoint doesn't accept) and
  `createConversionRoute`'s new `googleAdsOffline` option uploads the
  conversion via `ConversionUploadService.UploadClickConversions` instead
  of relying on the visitor's browser to fire `gtag.js`. An action with no
  matching `conversionActionId` keeps firing client-side regardless of
  `reporting`, so turning it on before the id is filled in never silently
  drops a conversion. `@getvitops/astro/routes` exports a matching
  `toGoogleAdsConfig(config)` adapter, alongside `toCrmConfig`.

  Structurally typed against Google's documented REST shape, not verified
  against a live Ads account — no developer-token/MCC access exists
  anywhere in this toolchain's own setup to test against. Wrapped so a
  wrong guess degrades to a stated failure reason (folded into the
  conversion email's "Delivery" section, same as a failed CRM write) rather
  than breaking, the same caveat `@getvitops/utils/crm`'s Jobber executor
  already carries for its own unverified surfaces.

  `vitops ads lint` now flags a `reporting: "server"` property whose
  configured actions have no matching `conversionActionId` — not a
  failure, since that action keeps firing client-side, but worth surfacing
  rather than leaving someone to wonder why nothing changed.

  Not built: `vitops ads provision` (upserting conversion actions via
  `ConversionActionService` and printing back both the label and the
  resource id) — same credential blocker, and deliberately left unscoped
  until there's a live account to verify the request/response shape
  against.

- 0574388: Fire a Google Ads conversion on a tel:/mailto: click, and fix a rate-limit bug on the conversion
  route that could silently drop one of the two.

  `site.ads.google.conversionLabel` used to be accepted by the config schema and typed all the way
  through to the rendered tag, but nothing actually read it — no `gtag('event', 'conversion', …)`
  was ever emitted. When set, the click tracker `<Tracking />` inlines now fires the conversion at
  the moment a visitor taps a `tel:` or `mailto:` link, using the `AW-…/label` target Google Ads
  expects. A `conversionLabel` that can't safely land inside the inline bootstrap script (the same
  check `pixelId`/`accountId` already get) is dropped with a warning rather than firing something
  malformed — the ad tag itself still loads.

  Also: `createConversionRoute()`'s rate limiter previously keyed on IP address alone, so a call
  beacon and an email-click beacon from the same visitor, seconds apart, competed for one window —
  the second could 429 and vanish with no error anywhere. It's now keyed on IP _and_ event type, so
  distinct conversion types never starve each other; repeats of the same type are still throttled
  exactly as before.

  No config changes — a site with `site.ads.google.conversionLabel` already set picks this up
  automatically on the next build.

- 2a0a559: The Astro integration now warns when `site.locales`/`site.defaultLocale` disagree with
  `astro.config.mjs`'s own `i18n` block — naming which locale codes are missing from each side, and
  when the two `defaultLocale`s differ. EmDash reads its locale list straight from `i18n`, while our
  own SEO/legal code reads `site.locales`, so the two had no way to notice they'd drifted apart. A
  warning, not a build error — like the existing ads/analytics/consent consistency checks, either
  side can legitimately be configured without the other, so only a genuine disagreement is flagged.
- 0574388: Track `mailto:` link clicks as conversions, alongside the existing `tel:` link tracking.

  Before this, the capture script only beaconed `tel:` clicks; a `mailto:` link on the same page was
  invisible to attribution — a visitor who emailed the business instead of calling generated no
  conversion event at all. `<Tracking />`'s inlined script now listens for both, sending `{ event:
  'email', email }` via `navigator.sendBeacon` the same way it already sends `{ event: 'call', phone
  }`.

  `ConversionEvent['type']` gains an `'email'` member alongside `'form'`/`'call'`, with a new
  `email` field. `createConversionRoute()` handles it exactly like a call: no honeypot, Turnstile or
  CRM checks (there are no form fields to validate or map), a 204 response, and a notification email
  subject reading `[Email Click] Visitor emailing ...`.

  No config changes and no new options — a site with `<Tracking />` already mounted picks this up
  automatically the next time it rebuilds.

- dde3df3: **`site.ads.google.conversionLabel` now accepts a per-action map** —
  `{ call?, email?, form? }` — instead of one bare string shared by every
  interaction. A bare string still works (back-compat, treated as `call`), but a
  call and an email click used to report as the **same** Google Ads conversion
  action, indistinguishable in the account; each action now gets its own
  `send_to` target.

  **New: `vitopsFormConversion(formEl)`**, exposed as `window.vitopsFormConversion`
  by `<Tracking />`'s capture script — call it from your own fetch-based form
  submit handler once the POST to `createConversionRoute()` succeeds, to fire the
  `form` Google Ads conversion action client-side (mirroring the existing
  tel:/mailto: click handler, which now fires `call`/`email` instead of sharing
  one label). Idempotent per form element. There's deliberately no server-side
  equivalent for a no-JS `<form method="post">` submission — that's a full-page
  redirect with no script to fire from, and a real server-side Google Ads
  conversion needs the Ads API's click-conversion upload (developer token + MCC
  access), tracked separately in the vNext backlog.

  **Fixed: the conversion route's rate limiter no longer trusts the client's
  raw `event` field.** It used to key on whatever string a client sent
  (`` `${ip}:${body.event}` ``), so varying that value on every request let a
  form submission dodge the per-IP rate limit entirely — only `'call'`/`'email'`
  were ever recognized, and anything else got its own fresh bucket. The key now
  uses the server's own classification (`call` | `email` | `form`), closing that
  bypass without changing the existing call-vs-email-don't-compete behavior.

  **New: `site.notifications.actionUrl`** — an optional action-link template
  added to the conversion-notification email as an "Actions" section.
  `{clickId}` is replaced with the ad click ID captured on `_ac` (gclid, fbclid,
  etc.); the section is omitted when the event has no click ID to interpolate,
  rather than emailing a broken link.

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

- 7fd5f8f: **`site.seo` is now the single source of site-level SEO defaults** (ADR-0002). Until now `site.seo`
  declared `titleTemplate`, verification tokens, `openGraph` and `twitter` that nothing read, while
  `<Seo />` took a second, differently-shaped vocabulary through `vitops({ seo })` that no other stack
  could see.

  - `SeoSchema` moves to `@getvitops/config` and gains what only the integration had: `siteName`,
    `defaultTitle`, `defaultDescription`, `openGraph.localeAlternates` and `openGraph.image` as
    `{ src, alt, width, height, type }`. Text fields are localisable.
  - `@getvitops/astro` exports `resolveSeoDefaults(config, { locale, env })`. The integration reads
    `site.seo` from the site config it already loads; `siteName` falls back to `organization.name`, and
    the environment's `robots` wins over `site.seo.robots`, the same fact `vitops robots` and
    `search notify` read.
  - `vitops({ seo })` keeps working unchanged and is now an **override** merged over the config, field by
    field (`openGraph` and `twitter` merge key by key).
  - **Removed from the config schema** (nothing read them): `descriptionTemplate` → use
    `defaultDescription`; `openGraph.siteName`/`title`/`description` and
    `twitter.title`/`description`/`image` → set per page on `<Seo />`, or the site-wide values above.
    A config that still carries one now fails `vitops validate` with an unrecognised-key error.
  - `openGraph.type` is now `website | article | profile`.

- 3bbb8c3: Add `toNotifyContext(config, locale?)` and `toCrmConfig(config)`, exported from
  `@getvitops/astro/routes` beside `createConversionRoute()`. Builds the `context`/`crm.config`
  options straight from a resolved `Config` instead of hand-writing a `NotifyContext` literal —
  `conversion.ts`'s own docblock used to state this helper "does not exist."

  `organization.name` is localizable; `toNotifyContext` resolves it for a given locale (default
  `site.defaultLocale`), falling back to `legalName` when neither locale nor default resolves to
  anything. `locationEmails` is ordered primary location first, then every other location with an
  `email` set, in `organization.locations`' own key order.

### Patch Changes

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

- 1a3e811: **Fixed: `<Icon />` no longer crashes a Cloudflare Workers SSR page.** It statically imported
  `loadIconSvg`/`spriteId` from `@getvitops/generator`'s root entry, which also re-exports
  `generate.ts` — reaching lightningcss, whose native binary Workers cannot `require()`.
  Rendering `<Icon>` anywhere in an SSR project 500'd every request, regardless of
  `icons.engine`, since the import itself (not just calling the function) pulled lightningcss
  into the bundle. Fixed by publishing a new Worker-safe `@getvitops/generator/icons-sprite`
  subpath (`buildIconSprite`/`loadIconSvg`/`spriteId`, no lightningcss in its import graph) and
  switching `<Icon />` to import from there.
- 0f8c018: **New: `resolveOrganizationName(config, locale?)`**, exported from `@getvitops/astro/routes`
  alongside `toNotifyContext`/`toCrmConfig` — the same `organization.name` → `legalName` →
  `undefined` fallback chain `toNotifyContext` already used for its `organizationName` field,
  now usable standalone anywhere a build-time-only display name is needed (favicon generation,
  a scaffold's `astro.config.mjs`, a `Layout.astro` fallback). `toNotifyContext` is unchanged —
  it now delegates to this helper internally.

  The emdash scaffold uses it to remove a three-way duplicated `'My EmDash Site'` string:
  `astro.config.mjs`'s favicon `name` and `Layout.astro`'s title fallback both previously
  hardcoded it independently of `site.json`'s `organization.name`. EmDash's own
  `getSiteSettings().title` (set in the admin) still wins at render time when it's set — it's a
  runtime-only fact that can't be read at build time at all — this only replaces the two
  hardcoded _fallback_ strings.

- 7f4f50e: `@getvitops/utils/url` exports `safeHref()` (a Worker-safe scheme allowlist: http, https, mailto, tel and relative), shared by the EmDash blocks and the Astro components. It now also guards the EmDash image-compare block, the review avatar and the cookie-notice policy link. `nodesToHtml`/`toHtml` throw on invalid tag or attribute names and on `on*` event-handler attributes, and drop `href`/`src`-style values that fail `safeHref`. EmDash cards link text now names the card for screen readers.
- 2ef2d41: **`resolveOrganizationName()` accepts a plain `import site from './site.json'`.** It was typed
  against the full `Config`, which a JSON import cannot satisfy — TypeScript widens its literals
  (`colors.utilities` becomes `string[]`, not the schema's union) — so every scaffolded site's
  `Layout.astro` failed `astro check`. It now takes `OrganizationNameSource`, the slice it actually
  reads (`organization.name` / `legalName`, `site.defaultLocale`); a resolved `Config` still
  satisfies it, so nothing that compiled before stops compiling.

  **Both templates now typecheck and lint clean on a fresh scaffold**, found by the new `scaffold`
  CI job (it installs each template against this checkout's packed packages):

  - `site.json` declares `neutral` and `surface` as `{ "hue": "ink", "kind": "surface" }`. As bare
    hue strings they were chromatic roles, which emit no bare `bg-neutral` and no
    `text-neutral-muted`, so the template's own footer class resolved to nothing and `vitops lint
    --strict` (run by the template's pre-commit hook) failed. **Existing sites are unaffected** —
    this changes only what a new scaffold starts with; if your own `site.json` has the same two
    lines and uses `text-neutral-*` or `bg-surface*`, change them the same way.
  - The `emdash` template's `index.astro` and `[...slug].astro` cast `page.data.title`, which is
    `unknown` until `emdash types` has run against a live site, so `astro check` passed only after
    the first `pnpm dev`.

  No consumer-facing change in `@getvitops/core`, `@getvitops/generator`, `@getvitops/utils`,
  `@getvitops/cli` or `@getvitops/vite`.

- fdc3f7e: `<wc-marquee>` adds a "Pause animation" button beside the track (WCAG 2.2.2), and the marquee also pauses while focus is inside it (`data-paused` and `:focus-within`). Pattern CSS: all formats. `<wc-consent>` moves focus into the banner when a visitor opens it from a settings control and returns it on close; an unprompted banner still doesn't take focus. `<wc-image-compare>`'s before/after panes are `role="group"` so their labels are announced. The conversion route format-checks `phone`/`email` beacon payloads and imports the Worker-safe `@getvitops/utils/content` instead of the utils root barrel.
- Updated dependencies [65a13cc]
- Updated dependencies [67e2088]
- Updated dependencies [89265af]
- Updated dependencies [0574388]
- Updated dependencies [c3c1bcb]
- Updated dependencies [0574388]
- Updated dependencies [734ab60]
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
- Updated dependencies [88b465a]
- Updated dependencies [fdc3f7e]
  - @getvitops/generator@8.2.0
  - @getvitops/config@8.2.0
  - @getvitops/utils@8.2.0
  - @getvitops/core@8.2.0
  - @getvitops/vite@8.2.0

## 8.2.0-alpha.0

### Minor Changes

- 65a13cc: **New: `site.experiments`** — runtime, per-visitor A/B content experiments for a page that
  must stay at one URL (unlike `site.abTesting`'s existing build-time variant merge, which is
  for a full design-system/CSS-level test via two manual deploys — `site.experiments` is the
  opposite granularity: one page, one cookie, content branched in the page itself). Keyed by
  an open experiment name, so more than one can run at once, each with its own consent
  category, cookie name/lifetime, split ratio and pair of variant names.

  **New `vitopsAbTesting()` middleware** (`@getvitops/astro/middleware`) — the first Astro
  middleware this toolchain ships. Wire it into your own `src/middleware.ts`:

  ```ts
  import { vitopsAbTesting } from '@getvitops/astro/middleware';
  import config from '../site.json' with { type: 'json' };

  export const onRequest = vitopsAbTesting({
    experiments: config.site.experiments ?? {},
  });
  ```

  It assigns and cookie-pins a visitor to one of an experiment's two variants on first visit,
  by weighted random (`splitRatio`) — and never touches an already-set cookie, so a recognized
  query parameter named after the cookie itself (`?_ab_<key>=<variant>`) reliably forces that
  variant, even overriding an existing assignment. Combined with `splitRatio: 0`, this is a
  blue/green-style "100% on control, but a shared link reveals the other variant" mode with no
  special-cased logic.

  A page reads its own experiment's cookie (`Astro.cookies.get(cookieName)?.value`) and
  renders whichever of its two hand-written blocks matches — there's no config-schema
  representation of "the variant content," which is what keeps this lightweight regardless of
  how many experiments are configured.

  **`<Analytics />` gained a reporting hook**: each configured provider's bootstrap now
  attaches an enabled experiment's assignment to the real pageview via that provider's own
  mechanism — Plausible via `plausible.init({customProperties})`, Matomo via
  `setCustomDimension` (needs a new `site.analytics.matomo.abVariantDimensions` entry — the
  dimension must exist in your Matomo instance first), GA4 via a runtime-merged
  `gtag('config', …)` call. A no-op when `site.experiments` is unset — zero behavior change
  for every existing site.

  Also new: `experimentDimensionWarnings(site)` (`@getvitops/generator`) — a build-time warning
  (not a hard error) when an enabled experiment's site also configures Matomo but has no
  matching `abVariantDimensions` entry.

  **Not included in this pass, deliberately**: a mechanism for a fully prerendered
  (`output: 'static'`) page — this needs a genuinely separate Cloudflare Worker Route + two
  pre-built static variants, real but bounded follow-up work. Everything above applies to an
  on-demand-rendered page (the current EmDash templates' default), which needs zero new
  deploy infrastructure.

- 0574388: Add `site.crm` — push form submissions into HubSpot, Zoho Bigin, or Jobber.

  Client sites need form submissions to land in the client's CRM. The options available before this
  — a HubSpot/Bigin/Jobber iframe or JS embed — fail on three counts: the markup can't be
  white-labelled against this design system, nothing can operate on the submission before it leaves
  the page, and the submission never touched `createConversionRoute()`, so `_ac` ad-click attribution
  was lost and no conversion notification was planned.

  This adds one server-side path for all three CRMs, hung off the conversion route that already
  exists. `createConversionRoute()` gets a new `crm` option (`{ config, credentials, fetch?,
  timeoutMs? }`); credentials arrive as a function of `locals`, exactly like the existing `binding`
  option, and are never config. A failed CRM write never fails the request and is folded into the
  notification email's new "Delivery" section, so a broken CRM token is never silent.

  New `@getvitops/utils/crm` subpath: `deliverToCrm()`, `mapSubmission()`, `deriveLastName()` (Bigin
  requires a last name; this derives one from an explicit field, a full name, or an email address,
  refusing rather than fabricating one), `submitToHubSpot()`, `submitToBigin()`, `submitToJobber()`.
  `identifySubmitter()` was promoted out of `notify`'s private name-guessing cascade into
  `@getvitops/utils/tracking`, since the CRM mapper needed the whole identity (first/last name,
  email, phone, company), not just a display name.

  Jobber is GraphQL, not REST, and answers `200 OK` for failures — a rejected `clientCreate` returns
  `userErrors[]`, a malformed request returns top-level `errors[]`. `submitToJobber()` classifies on
  the response body, not just the status. Its refresh tokens also rotate by default: **Refresh Token
  Rotation must be turned off** in the app's Developer Center settings, since a Worker reading a
  static `VITOPS_JOBBER_REFRESH_TOKEN` cannot persist a rotated one — a rotated token is detected at
  exchange time and reported with the fix, rather than surfacing an hour later as an opaque 401.
  Attribution and unmapped extra fields render into a best-effort note by default (works on every
  Jobber plan); a resubmitting visitor creates a second Jobber client unless `crm.jobber.dedupe: true`
  is set once its lookup query has been verified against a live account (defaults `false` pending
  that verification — see `jobber.ts`'s docblock).

  New `site.crm` config block (`provider`, `hubspot`/`bigin`/`jobber`, `fieldMap`, `trackingFields`)
  and two CLI commands: `vitops crm check` (fetches the live HubSpot property list or Bigin field
  list and reports every mapped name that doesn't exist there — HubSpot rejects an unknown field
  outright, Bigin silently drops it; Jobber has nothing live to check yet, since its mapped values
  currently render as note text) and `vitops crm setup` (creates missing HubSpot properties; Bigin
  and Jobber have no such API, so both always print a manual reminder).

  The generated privacy policy now names HubSpot, Zoho Bigin, or Jobber when `site.crm` configures
  one. Bigin gets the same cross-border-transfer derivation Matomo Cloud already gets: a
  `dataCenter: 'ca'` asserts no transfer outside Canada, any other data centre does. Jobber's
  operator (Octopusapp Inc. d/b/a Jobber) is Canadian, but its own privacy policy names the United
  States as a processing location too, so the policy always asserts a cross-border transfer for
  Jobber regardless of config — a Canadian operator is not read as Canadian-only storage.

  Credentials: `VITOPS_HUBSPOT_ACCESS_TOKEN` for HubSpot; `VITOPS_ZOHO_CLIENT_ID` /
  `VITOPS_ZOHO_CLIENT_SECRET` / `VITOPS_ZOHO_REFRESH_TOKEN` for Bigin; `VITOPS_JOBBER_CLIENT_ID` /
  `VITOPS_JOBBER_CLIENT_SECRET` / `VITOPS_JOBBER_REFRESH_TOKEN` for Jobber. Never config.

  No consumer-facing change in `@getvitops/astro` beyond the new `crm` route option and a build
  warning when `site.crm` is configured with no route answering `TRACKING_ENDPOINT` — CSS/Bricks/
  tailwind outputs are unaffected.

- 0574388: Fire a Google Ads conversion on a tel:/mailto: click, and fix a rate-limit bug on the conversion
  route that could silently drop one of the two.

  `site.ads.google.conversionLabel` used to be accepted by the config schema and typed all the way
  through to the rendered tag, but nothing actually read it — no `gtag('event', 'conversion', …)`
  was ever emitted. When set, the click tracker `<Tracking />` inlines now fires the conversion at
  the moment a visitor taps a `tel:` or `mailto:` link, using the `AW-…/label` target Google Ads
  expects. A `conversionLabel` that can't safely land inside the inline bootstrap script (the same
  check `pixelId`/`accountId` already get) is dropped with a warning rather than firing something
  malformed — the ad tag itself still loads.

  Also: `createConversionRoute()`'s rate limiter previously keyed on IP address alone, so a call
  beacon and an email-click beacon from the same visitor, seconds apart, competed for one window —
  the second could 429 and vanish with no error anywhere. It's now keyed on IP _and_ event type, so
  distinct conversion types never starve each other; repeats of the same type are still throttled
  exactly as before.

  No config changes — a site with `site.ads.google.conversionLabel` already set picks this up
  automatically on the next build.

- 2a0a559: The Astro integration now warns when `site.locales`/`site.defaultLocale` disagree with
  `astro.config.mjs`'s own `i18n` block — naming which locale codes are missing from each side, and
  when the two `defaultLocale`s differ. EmDash reads its locale list straight from `i18n`, while our
  own SEO/legal code reads `site.locales`, so the two had no way to notice they'd drifted apart. A
  warning, not a build error — like the existing ads/analytics/consent consistency checks, either
  side can legitimately be configured without the other, so only a genuine disagreement is flagged.
- 0574388: Track `mailto:` link clicks as conversions, alongside the existing `tel:` link tracking.

  Before this, the capture script only beaconed `tel:` clicks; a `mailto:` link on the same page was
  invisible to attribution — a visitor who emailed the business instead of calling generated no
  conversion event at all. `<Tracking />`'s inlined script now listens for both, sending `{ event:
  'email', email }` via `navigator.sendBeacon` the same way it already sends `{ event: 'call', phone
  }`.

  `ConversionEvent['type']` gains an `'email'` member alongside `'form'`/`'call'`, with a new
  `email` field. `createConversionRoute()` handles it exactly like a call: no honeypot, Turnstile or
  CRM checks (there are no form fields to validate or map), a 204 response, and a notification email
  subject reading `[Email Click] Visitor emailing ...`.

  No config changes and no new options — a site with `<Tracking />` already mounted picks this up
  automatically the next time it rebuilds.

- dde3df3: **`site.ads.google.conversionLabel` now accepts a per-action map** —
  `{ call?, email?, form? }` — instead of one bare string shared by every
  interaction. A bare string still works (back-compat, treated as `call`), but a
  call and an email click used to report as the **same** Google Ads conversion
  action, indistinguishable in the account; each action now gets its own
  `send_to` target.

  **New: `vitopsFormConversion(formEl)`**, exposed as `window.vitopsFormConversion`
  by `<Tracking />`'s capture script — call it from your own fetch-based form
  submit handler once the POST to `createConversionRoute()` succeeds, to fire the
  `form` Google Ads conversion action client-side (mirroring the existing
  tel:/mailto: click handler, which now fires `call`/`email` instead of sharing
  one label). Idempotent per form element. There's deliberately no server-side
  equivalent for a no-JS `<form method="post">` submission — that's a full-page
  redirect with no script to fire from, and a real server-side Google Ads
  conversion needs the Ads API's click-conversion upload (developer token + MCC
  access), tracked separately in the vNext backlog.

  **Fixed: the conversion route's rate limiter no longer trusts the client's
  raw `event` field.** It used to key on whatever string a client sent
  (`` `${ip}:${body.event}` ``), so varying that value on every request let a
  form submission dodge the per-IP rate limit entirely — only `'call'`/`'email'`
  were ever recognized, and anything else got its own fresh bucket. The key now
  uses the server's own classification (`call` | `email` | `form`), closing that
  bypass without changing the existing call-vs-email-don't-compete behavior.

  **New: `site.notifications.actionUrl`** — an optional action-link template
  added to the conversion-notification email as an "Actions" section.
  `{clickId}` is replaced with the ad click ID captured on `_ac` (gclid, fbclid,
  etc.); the section is omitted when the event has no click ID to interpolate,
  rather than emailing a broken link.

- 3bbb8c3: Add `toNotifyContext(config, locale?)` and `toCrmConfig(config)`, exported from
  `@getvitops/astro/routes` beside `createConversionRoute()`. Builds the `context`/`crm.config`
  options straight from a resolved `Config` instead of hand-writing a `NotifyContext` literal —
  `conversion.ts`'s own docblock used to state this helper "does not exist."

  `organization.name` is localizable; `toNotifyContext` resolves it for a given locale (default
  `site.defaultLocale`), falling back to `legalName` when neither locale nor default resolves to
  anything. `locationEmails` is ordered primary location first, then every other location with an
  `email` set, in `organization.locations`' own key order.

### Patch Changes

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

- 1a3e811: **Fixed: `<Icon />` no longer crashes a Cloudflare Workers SSR page.** It statically imported
  `loadIconSvg`/`spriteId` from `@getvitops/generator`'s root entry, which also re-exports
  `generate.ts` — reaching lightningcss, whose native binary Workers cannot `require()`.
  Rendering `<Icon>` anywhere in an SSR project 500'd every request, regardless of
  `icons.engine`, since the import itself (not just calling the function) pulled lightningcss
  into the bundle. Fixed by publishing a new Worker-safe `@getvitops/generator/icons-sprite`
  subpath (`buildIconSprite`/`loadIconSvg`/`spriteId`, no lightningcss in its import graph) and
  switching `<Icon />` to import from there.
- 0f8c018: **New: `resolveOrganizationName(config, locale?)`**, exported from `@getvitops/astro/routes`
  alongside `toNotifyContext`/`toCrmConfig` — the same `organization.name` → `legalName` →
  `undefined` fallback chain `toNotifyContext` already used for its `organizationName` field,
  now usable standalone anywhere a build-time-only display name is needed (favicon generation,
  a scaffold's `astro.config.mjs`, a `Layout.astro` fallback). `toNotifyContext` is unchanged —
  it now delegates to this helper internally.

  The emdash scaffold uses it to remove a three-way duplicated `'My EmDash Site'` string:
  `astro.config.mjs`'s favicon `name` and `Layout.astro`'s title fallback both previously
  hardcoded it independently of `site.json`'s `organization.name`. EmDash's own
  `getSiteSettings().title` (set in the admin) still wins at render time when it's set — it's a
  runtime-only fact that can't be read at build time at all — this only replaces the two
  hardcoded _fallback_ strings.

- Updated dependencies [65a13cc]
- Updated dependencies [67e2088]
- Updated dependencies [0574388]
- Updated dependencies [c3c1bcb]
- Updated dependencies [0574388]
- Updated dependencies [0574388]
- Updated dependencies [0574388]
- Updated dependencies [1a3e811]
- Updated dependencies [0574388]
- Updated dependencies [dde3df3]
- Updated dependencies [d9f213b]
  - @getvitops/generator@8.2.0-alpha.0
  - @getvitops/utils@8.2.0-alpha.0
  - @getvitops/core@8.2.0-alpha.0
  - @getvitops/vite@8.2.0-alpha.0

## 8.1.0

### Patch Changes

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

- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @getvitops/core@8.1.0
  - @getvitops/generator@8.1.0
  - @getvitops/utils@8.1.0
  - @getvitops/vite@8.1.0

## 8.0.1

### Patch Changes

- @getvitops/core@8.0.1
- @getvitops/generator@8.0.1
- @getvitops/utils@8.0.1
- @getvitops/vite@8.0.1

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

### Patch Changes

- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies [a84839b]
  - @getvitops/core@8.0.0
  - @getvitops/generator@8.0.0
  - @getvitops/utils@8.0.0
  - @getvitops/vite@8.0.0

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

### Minor Changes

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

- 2b50f9e: Extract the LocalBusiness JSON-LD builder out of `<LocalBusiness />` into a reusable
  `localBusinessGraph()`, and add the location fields listing platforms (GBP, Bing Places, Apple
  Business Connect) actually need.

  **Added — `@getvitops/utils`.** `localBusinessGraph(options)` (+ its `LocalBusinessGraphOptions`,
  `OpeningHoursSpecification` and `SpecialHoursSpecification` types) is now exported from
  `@getvitops/utils`, alongside the existing `organizationGraph`/`articleGraph`/`breadcrumbGraph`/
  `faqGraph` builders — same module, same shape, usable anywhere a JSON-LD graph is built outside an
  Astro component.

  **Added — `authoring`/`config` (`@getvitops/generator`).** Four new `organization.locations.<slug>`
  fields: `hoursSpecial` (dated deviations from the recurring `hours` — holiday hours, a one-off
  closure), `photos` (`ImageRefSchema[]` → JSON-LD `image`), `sameAs` (this location's own listing
  URLs, distinct from `organization.sameAs`, which is the company overall), and `listings` (external
  listing ids keyed by platform — `google` | `bing` | `apple` — not consumed by the generator today;
  recorded so a future listings-sync command has a stable id to match against).

  **Changed — `astro`.** `<LocalBusiness />`'s `Props` type is now `LocalBusinessGraphOptions`
  (re-exported, not redefined) rather than a local interface that had drifted from what the builder
  actually accepted. No markup or prop-name change for an existing consumer.

- Updated dependencies [c0c092b]
- Updated dependencies
- Updated dependencies [aad43b7]
- Updated dependencies [2b50f9e]
- Updated dependencies [a6a8b39]
- Updated dependencies [7b391b3]
- Updated dependencies [eb9ac79]
  - @getvitops/utils@7.0.0
  - @getvitops/generator@7.0.0
  - @getvitops/core@7.0.0
  - @getvitops/vite@7.0.0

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

- Updated dependencies
  - @getvitops/core@6.0.0
  - @getvitops/generator@6.0.0
  - @getvitops/vite@6.0.0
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
- Updated dependencies
- Updated dependencies
  - @getvitops/generator@5.0.0
  - @getvitops/utils@5.0.0
  - @getvitops/core@5.0.0
  - @getvitops/vite@5.0.0

## 4.1.0

### Minor Changes

- 2c890c0: Link a site to its ad properties: `site.ads`, `vitops ads`, and `<Ads />`.

  `vitops search` covers the whole Search Console relationship. Nothing covered the equivalent one
  with ad platforms, and a site's ad accounts had nowhere to live — so a Meta pixel pasted into a
  template was invisible to the rest of the toolchain. It set `_fbp` on a site whose generated cookie
  notice never mentioned it, whose consent gate never cleared it on revoke, and — for LinkedIn and
  Pinterest — whose attribution never captured the click ID at all, so every conversion from those
  platforms arrived indistinguishable from organic traffic.

  **New `site.ads` block**, keyed by platform (`google`, `meta`, `linkedin`, `reddit`, `tiktok`,
  `microsoft`, `pinterest`, `snapchat`):

  ```jsonc
  {
    "site": {
      "ads": {
        "meta": { "pixelId": "123456789", "domainVerification": "abc123" },
        "google": {
          "accountId": "123-456-7890",
          "pixelId": "AW-987654321",
          "conversionLabel": "xyz",
        },
      },
    },
  }
  ```

  **`vitops ads setup`** ensures each platform's domain-verification DNS record. Only four platforms
  verify a domain at all — Meta, TikTok, Pinterest and Snapchat, by apex DNS TXT — and that record is
  the one thing created for you (in Cloudflare, via `CLOUDFLARE_API_TOKEN`; created only, never edited
  or deleted). Google Ads, LinkedIn, Reddit and Microsoft Ads have no domain verification: linking
  there is the tag and the account id, and the run says so rather than skipping in silence. No
  platform Marketing API is called — Meta's needs a system-user token and Google's an approved
  developer token with your own account on the line — so the final "Verify" click is surfaced as a
  reminder. `--dry` prints the plan, `--check` reports drift and exits non-zero.

  **It asks for what the config is missing.** A verification token does not exist until someone
  fetches it from the platform UI, so a first run prompts for it, naming the exact UI path, folds the
  answer into the plan and writes it to your config. The token is not a secret — it is published in
  DNS, and the platform fetching it back is the ownership proof, exactly like the IndexNow key.
  Prompting requires a TTY: with `--dry`, `--check`, `--no-prompt`, or in CI, you get a named error
  instead and the run never hangs. `--no-write` keeps the answer out of the config.

  **`vitops ads tags`** prints each pixel as an inert, consent-gated `<script>` — `type="text/plain"`
  with the library URL on `data-src`, so an undecided visitor's page issues no third-party request.
  For Bricks, WordPress, Eleventy: any stack without the Astro integration.

  **`vitops ads lint`** reports the gaps that are invisible at runtime: a click ID the platform stamps
  that attribution does not capture, a pixel while `site.tracking` is off, a property with no tag id.

  **`<Ads />` in `@getvitops/astro`**, a sibling of `<Analytics />` rather than part of it — ad
  properties come from the site config, state their own consent category (`marketing` by default,
  rather than being derived), and switch per environment on their own
  (`environments.<env>.ads`, defaulting to `analytics`, then true, so a preview deployment can send
  pageviews without firing conversion pixels). Both components now render through one `<GatedTags />`,
  so the inert markup has a single implementation.

  **Your cookie notice now discloses every configured pixel** — name, cookies and opt-out — from the
  same table that writes `data-consent-cookies`, so the notice and the revoke cannot disagree. If you
  add `site.ads` to a config whose privacy policy or cookie notice you have already published,
  re-generate and re-read them.

  `li_fat_id` (LinkedIn) and `epik` (Pinterest) join the click-ID capture vocabulary; a site running
  either platform starts attributing conversions it previously recorded as organic.

### Patch Changes

- Updated dependencies [2c890c0]
- Updated dependencies [e764090]
  - @getvitops/generator@4.1.0
  - @getvitops/utils@4.1.0
  - @getvitops/vite@4.1.0
  - @getvitops/core@4.1.0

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

### Minor Changes

- c6b99e7: Ad-click attribution and conversion notifications ship as part of the toolchain.

  A visitor arriving on an ad carries a click ID in the URL; `<Tracking />` captures it into a first-party `_ac` cookie, and when that visitor later submits a form or taps a `tel:` link, the conversion handler reads the cookie back and notifies whoever the config says. Previously this was per-site code.

  **Added — `@getvitops/utils/tracking`.** The attribution vocabulary and cookie, as pure functions over a cookie _string_ so the browser capture and the server-side handler share one implementation: `parseTrackingCookie`, `serializeTrackingCookie`, `mergeTracking`, `identifyPlatform`, `getPrimaryClickId`, plus the click-ID/UTM tables. No DOM, no network, no clock — every function that needs "now" takes it as an argument, so it runs unchanged in a Worker.

  **Added — `@getvitops/utils/notify`.** Conversion notifications, split the way `indexing/` is: `plan.ts` decides everything purely (which channels fire, who they reach, and **why anything is skipped**), `render.ts` turns the event into prose, `email.ts` executes and decides nothing. A misconfigured site can therefore be told exactly why no notification will arrive — a silently unsent one is indistinguishable from no conversion.

  The `ConversionEvent` is the abstraction: the event is the _fact_, and how it reads is the channel's business.

  **Added — the `email` channel, via Cloudflare Email Sending.** Uses the current structured binding (`env.EMAIL.send({ to, from, subject, html, text })`), not the legacy `EmailMessage` + hand-built MIME path. The binding is **passed in, never imported**, so `@getvitops/utils` takes no Cloudflare dependency and the sender is testable with a stub. Retries only the transient error codes; a configuration fault like `E_SENDER_NOT_VERIFIED` is surfaced verbatim rather than collapsed into "send failed". With no binding it prints the notification — the dev path.

  Remember to onboard the sending domain (`wrangler email sending enable <domain>`) and add `"send_email": [{ "name": "EMAIL" }]` to `wrangler.jsonc`, or every send fails.

  **Added — `<Tracking />` and `createConversionRoute()`** in `@getvitops/astro` (`@getvitops/astro/Tracking.astro`, `@getvitops/astro/routes`). The route factory handles both the `tel:` beacon and a form POST; validation and business rules stay the consumer's, because every site's form differs. A failed notification never fails the request — the visitor has already submitted, and refusing them because our mail didn't go out turns a lost notification into a lost conversion.

  **Added — `site.tracking` and a widened `site.notifications`.** `notifications.email` now accepts a full channel object as well as a bare address (which still means what it did). `tracking` gains `category`.

  **Fixed — the capture script now asks for consent instead of only reading it.** It previously checked `granted('marketing')` passively, which under the demand-driven banner is a permanent no-op: nothing else on a page demands `marketing`, so the banner never offered it, so it was never granted, so `_ac` was never written — silently, on every site with the gate enabled. It now calls `require()`, which is what raises the banner, and only when the URL actually carried a click ID or UTM. A visitor arriving organically has nothing to attribute and is never asked.

  The integration adds `marketing` to the offered categories when tracking is on, so the banner has a row for the category the script will demand, and warns when tracking is enabled with `consent` off.

  **Fixed — revoking consent now clears `_ac`.** The marker `<Tracking />` emits carries `data-consent-cookies`, which the consent runtime's cleanup reads. There was no cleanup path for this cookie before.

  **Fixed — the cookie notice discloses `_ac`.** It is first-party, so no provider table would ever name it, and a site running attribution alongside a cookieless analytics provider was previously described as setting no cookies at all.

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

- Updated dependencies [14813fa]
- Updated dependencies [c6b99e7]
- Updated dependencies [c6b99e7]
- Updated dependencies [f7bc0a0]
- Updated dependencies [14813fa]
- Updated dependencies [ceed51f]
- Updated dependencies [a9d7916]
- Updated dependencies [14813fa]
- Updated dependencies
- Updated dependencies [14813fa]
  - @getvitops/generator@4.0.0
  - @getvitops/utils@4.0.0
  - @getvitops/core@4.0.0
  - @getvitops/vite@4.0.0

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
- Updated dependencies [b115993]
  - @getvitops/generator@3.0.0
  - @getvitops/utils@3.0.0
  - @getvitops/core@3.0.0
  - @getvitops/vite@3.0.0

## 2.1.0

### Minor Changes

- 20e518e: Add `vitops indexing` — tell search engines about a deploy, instead of opening Search Console by hand.

  Configure it in your site config under `seo.indexing`, then run it after deploying:

  ```jsonc
  "seo": {
    "indexing": {
      "indexNow": { "key": "…" },
      "searchConsole": { "siteUrl": "sc-domain:acme.ca" },
      "priorityUrls": ["https://acme.ca/", "https://acme.ca/services"]
    }
  }
  ```

  ```
  vitops indexing --dry     # print the plan, make no requests
  vitops indexing           # submit
  vitops indexing --check   # a day or two later: did Google actually index them?
  ```

  It reads your sitemap, diffs it against the previous run, and submits only what changed —
  pinging **IndexNow** and re-submitting your sitemap through the **Search Console API**.
  `--check` inspects `priorityUrls` and exits non-zero on a page Google hasn't indexed, so a
  scheduled CI job can catch a page that quietly fell out of the index.

  **Be clear-eyed about what this can do.** Google exposes no API that requests indexing — the
  button in Search Console isn't available anywhere, URL Inspection is read-only, and the sitemap
  ping endpoint was removed in 2023. IndexNow reaches Bing, Yandex, Naver, Seznam and Yep; Google
  doesn't participate. So this automates every sanctioned step and then verifies the outcome; it
  does not make Google re-index on demand, and nothing can. Google's Indexing API is deliberately
  not wired: it's scoped to job postings and livestreams, and using it for ordinary pages violates
  its terms.

  Also new, and worth wiring at the same time — **`gitLastmod()` for real sitemap dates**:

  ```js
  import vitops, { gitLastmod } from '@getvitops/astro';
  vitops({ sitemap: { serialize: await gitLastmod() } });
  ```

  `@astrojs/sitemap` emits no `<lastmod>` by default, which means a crawler is told your pages
  exist but never that one changed — and it's what lets `vitops indexing` submit a handful of URLs instead
  of all of them. `gitLastmod()` derives each date from the source file's last commit, and leaves a
  page alone rather than guessing (dynamic routes, ambiguous slugs, shallow clones): an inaccurate
  `lastmod` is worse than none, because Google stops trusting the field site-wide.

  Requires `fetch-depth: 0` in CI — the default shallow clone has no history to read, and it warns
  when that's the case.

  **Credentials.** IndexNow's key is public by design (it's served at `/<key>.txt` as the ownership
  proof), so it lives in your config, and the Astro integration writes the file into `public/` for
  you — `vitops indexing --new-key` generates one, `--write-key <dir>` writes it for non-Astro stacks.
  Search Console needs a service account in `VITOPS_GSC_SERVICE_ACCOUNT` or
  `GOOGLE_APPLICATION_CREDENTIALS`, added as an owner of the property; it's never read from the
  config file.

  Persist `.vitops/` between runs (a CI cache) — that's the changed-URL state, and without it every
  run submits everything.

  An environment whose `robots` policy says `noindex` is refused outright, so pointing this at
  staging can't publish it to a search engine.

- 9bf975a: Add `vitops media` — encode raw video into web-ready outputs, instead of hand-rolling an ffmpeg
  script per project.

  Keep unprocessed video in a `raw/` directory and run:

  ```
  vitops media --raw raw --out src/assets/processed
  ```

  Each source becomes three files: **VP9/WebM**, an **H.264/MP4** fallback, and a **JPG poster**.
  Import them like any other asset, so your bundler content-hashes them:

  ```astro
  ---
  import hero from '../assets/processed/hero.webm';
  import poster from '../assets/processed/hero.jpg';
  ---

  <video poster={poster.src} autoplay muted loop playsinline>
    <source src={hero} type="video/webm" />
  </video>
  ```

  In Astro it's an integration option — `vitops({ css, media: { raw: 'raw', out: 'src/assets/processed' } })`
  — and it runs in the same pass that generates your CSS. `@getvitops/vite` gains a matching `media`
  option, and `@getvitops/utils/media` exports `processMedia()` for anything else.

  Defaults: capped at 1920px wide, CRF 32, audio dropped (the common case is a muted autoplay loop),
  poster from frame 0. All of them are flags. `--dry` prints exactly what a run would do.

  **Runs are cached**, on source content plus encode settings, in `.vitops/media-manifest.json` — a
  24 MB clip that took 88 seconds the first time takes 0.14 seconds the second. A missing output
  re-encodes; a corrupt manifest re-encodes everything. Neither ever reads as "already done", because
  that failure is silent and no rebuild would fix it.

  **Commit the outputs and the manifest.** A fresh CI clone has neither and would re-encode from
  scratch; committing both means CI never needs ffmpeg. It also keeps your history clean — ffmpeg
  output isn't byte-reproducible across versions, so a CI re-encode would rewrite every video on any
  toolchain bump. Use `--force` when you mean to re-encode.

  **`ffmpeg` is an external tool, not an npm dependency** — install it yourself (`brew install
  ffmpeg`, `apt install ffmpeg`, `winget install Gyan.FFmpeg`). The command fails without it rather
  than skipping: a page referencing a video that was never encoded is broken, not degraded.

  Two defaults worth knowing about. The MP4 exists because older iOS and the in-app webviews inside
  social apps still don't decode VP9, and it's written with `+faststart` — without which a browser
  downloads the whole file before showing frame one. And a poster taken from frame 0 is often black
  on a clip that fades in; that's `--poster-time`, not a bug.

### Patch Changes

- Updated dependencies [20e518e]
- Updated dependencies [9bf975a]
  - @getvitops/generator@2.1.0
  - @getvitops/utils@2.1.0
  - @getvitops/vite@2.1.0
  - @getvitops/core@2.1.0

## 2.0.0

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

- bf453b0: Anywhere the toolchain takes a config, that file may now be a `design-system.json` **or** the larger
  site config that embeds one.

  If you keep your tokens inside a `company.json` / `site.json`, you had to maintain a second file for
  the tooling's sake — or duplicate your whole token set, because a site config must carry a complete
  `designSystem`. Now you point the same option at the file you already have:

  ```js
  // astro.config.mjs
  getvitops({ css: { input: 'company.json', format: 'css' } });
  ```

  ```
  vitops generate --input company.json --format css --out dist
  vitops lint --input company.json --src src
  ```

  The design system is taken from `designSystem.themes[theme]` with its `extends` chain resolved —
  `defaultTheme`, else `default`, else whatever `--theme` / the `theme` option names. Nothing changes
  for a plain `design-system.json`; the two are told apart by shape, not by filename, so you can call
  the file anything.

  **A site config also supplies the site-level facts generation reads**, so the path is declared once
  rather than per option:
  - `designSystem.defaultColorScheme: "system"` — emits the `prefers-color-scheme` block, which is
    what makes `<color-scheme-toggle>`'s System position do anything.
  - `legal.*.enabled` — renders the documents. `legal: {}` is now the whole declaration; `legal.input`
    is optional.
  - `icons.sprite` — builds `icons.svg`.
  - `fonts` — `fonts: true` reads the families from it.

  Each of those is already gated on a field in that config, so nothing new appears unless the config
  asks for it. An explicit `site` option still wins when the two are genuinely different files.

  Also:
  - **`vitops validate` routes on the file's shape.** Pointed at a site config it used to report a
    single `unrecognized_keys` for `designSystem` and nothing about the file's actual contents — a
    wrong answer that reads like a right one. It now validates a site config as one, including the
    cross-field integrity JSON Schema can't express, and checks every theme resolves to a complete
    design system (`validateSite` only checked that the `extends` chain resolved, not what it resolved
    to).
  - **`generate()` gained `theme` and `siteEnv`.** The A/B variant for `siteEnv` is applied before the
    theme is selected, so a variant can override tokens.
  - **The theme editor's Save to source follows the design system into a site config.** Its patch is
    design-system-relative, so the dev server merges into that subtree and writes only the surrounding
    file whole. It locates the subtree in the raw on-disk object rather than the normalised one, so an
    author who wrote either `designSystem` shorthand still gets their own keys edited.

- bf453b0: **Breaking (site config):** `designSystem` is now an object, and the toggle's "System" position works.

  `<color-scheme-toggle>` has always shipped three segments, and "System" did nothing. It removes the
  theme attribute, and with no `prefers-color-scheme` block in the generated CSS the page fell straight
  through to light on every machine — so a third of the control was inert, and a no-JS page could never
  follow the OS at all.

  The fix is a second, opt-in copy of the dark delta under
  `@media (prefers-color-scheme: dark)`, scoped to "no explicit choice has been made". An explicit
  light choice still wins over a dark OS. It costs **+303 B gzipped** on the colour layer — the block
  repeats only the tokens whose dark value differs, and two identical runs of text compress to almost
  nothing. It is opt-in because switching it on visibly flips an existing site dark for dark-OS
  visitors.

  Turning it on is a site-level fact, which needed somewhere to live:

  ```jsonc
  "designSystem": {
    "themes": { "default": { … }, "elegant": { "extends": "default", … } },
    "defaultTheme": "default",
    "defaultColorScheme": "system"   // 'light' | 'dark' | 'system'
  }
  ```

  **What changed.** `designSystem` was a bare map of themeName → design system, so _every_ key was a
  theme name and there was nowhere to put a system-wide field without it colliding with a theme of that
  name. The map moves under `themes`, and `defaultTheme` + `defaultColorScheme` move inside the block.
  `respectSystemPreference` is gone — `defaultColorScheme: "system"` says the same thing, and the two
  were always read together, so the incoherent combination is no longer expressible.

  **Migration is automatic at runtime.** `resolveSiteConfig` accepts all three spellings — the
  canonical shape, a bare theme map (the old schema), and a bare design system written inline. But
  `site.schema.json` is published to a stable URL, so an editor pinned to `$schema` will flag the old
  shape; update it when convenient.

  One behavioural change worth knowing: shorthand normalisation now runs **before** the A/B variant
  merge, not after. Previously an `abTesting` override's key path depended on which shorthand the base
  config happened to use, so the same patch landed in different places in two otherwise-equivalent
  configs. Overrides now always address `designSystem.themes.<name>`.

  Also: `getvitops({ site: { input } })` gives the Astro integration one place to name the site config
  — `legal`, `fonts` and the colour scheme all read from it — and `css.systemColorScheme` sets the
  appearance directly for consumers who have no site config.

  Light/dark remains **derived**, not a theme: `functionalRole()` builds both appearances from one ramp,
  which is what lets the contrast contract check both at build time and what gives every consumer a
  working dark mode without authoring one. `themes` is for authored variants.

- bf453b0: `getvitops({ fonts })` — load webfonts through Astro's Fonts API instead of hand-rolling it.

  The design system names fonts and loads none of them, and there was no seam for the loading half —
  so the only available path was installing a `@fontsource*` package and importing its CSS, which
  renders correctly while silently giving up subsetting, preload, and the `size-adjust` /
  `ascent-override` fallback metrics. That is a CLS regression that looks like a working setup. This
  is the counterpart to `vitopsHosting()`: declare the family, let the integration wire it.

  ```js
  getvitops({
    fonts: [
      {
        name: 'League Spartan',
        provider: 'fontsource',
        cssVariable: '--font-league-spartan',
        weights: ['100 900'],
        subsets: ['latin'],
        preload: true,
      },
    ],
  });
  ```

  ```jsonc
  // design-system.json — the token points at the variable, not at a literal stack
  "fonts": { "display": "var(--font-league-spartan), sans-serif" }
  ```

  `fonts` also takes a **string**: the path to a site config, whose `fonts` array has carried exactly
  these declarations (provider / weights / subsets / preload) since it was written — nothing had ever
  read it. Or `{ input, families, siteEnv }` for both.

  `<Head />` now emits `<Font />` for each declared family, with `preload` driven by the declaration.
  That half is not optional: Astro's `fonts:` config resolves the files, but `<Font />` is what puts
  the `@font-face` on the page, so a declaration without `<Head />` in your layout loads nothing.

  Notes:
  - Independent of `css` — the wiring runs in `astro:config:setup`, not the Vite plugin.
  - Only families declared here get a `<Font />`. One from your own `astro:config` `fonts:` array or
    from another integration is left alone, because `<Font />` throws on a `cssVariable` Astro cannot
    resolve. Astro concatenates the arrays, so the three coexist; two entries claiming one variable
    is the collision that matters, and it now throws (within our set) or warns (against yours)
    instead of silently dropping a family.
  - `provider: 'adobe'` throws with instructions: `fontProviders.adobe({ id })` needs a key from the
    environment, and a JSON declaration has nowhere to hold one.
  - New exports from `@getvitops/generator`: `SiteFontSchema` and the `SiteFont` type.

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

- bf453b0: Maskable favicons are now opaque, so they stop rendering as a logo in a black box.

  `icon-mask.png` is declared `purpose: "maskable"` and `apple-touch-icon.png` is linked on every
  page. Both sit a deliberately-inset logo on a larger canvas — that inset **is** the maskable safe
  zone and was always correct — but the canvas was filled with `alpha: 0`. From any transparent
  source that left 36% of `icon-mask.png` and 40% of `apple-touch-icon.png` transparent, on two files
  whose entire contract is full bleed: the OS crops them to its own shape and composites the rest onto
  whatever it likes, usually black. iOS discards alpha on the apple-touch-icon outright.

  `backgroundColor` was already the obvious input for this and already plumbed — as far as the web
  manifest, and no further. So the raster and the manifest disagreed about the very colour meant to
  sit behind the icon.

  Now:
  - those two outputs are composited onto `backgroundColor`, defaulting to `#ffffff` — the same
    default the manifest's `background_color` already used;
  - `favicon.svg`, `icon-{16,32,192,512}.png` and `favicon.ico` keep the source's transparency, since
    none of them is maskable;
  - a transparent source with no `backgroundColor` set now warns, rather than silently inheriting
    white — a dark logo would lose against it;
  - `icon-192`/`icon-512` declare `purpose: "any"` explicitly. Omitting it was legal (unset means
    "any"), but with a maskable present and nothing claiming "any", some launchers picked the maskable
    — the one with the safe-zone inset — for slots that wanted a plain icon.

  `vitops favicon` gained `--background <hex>`; it previously had no way to set this at all.
  `getvitops({ favicon })` and the Vite plugin now forward the option they were already accepting.

- feae1a3: `<Seo />`: `titleTemplate` now applies to `<title>` only — `og:title` and `twitter:title` get the
  untemplated page title.

  A social card is self-contained and already shows `og:site_name` and the domain, so the templated
  value put the brand on screen twice: `og:title="Installation · Acme"` sitting directly above
  `og:site_name="Acme"`. `<title>` keeps the suffix, because a browser tab or a search result has
  nothing else to disambiguate it.

  ```html
  <!-- before -->
  <title>Installation · Acme</title>
  <meta property="og:title" content="Installation · Acme" />
  <meta property="og:site_name" content="Acme" />

  <!-- after -->
  <title>Installation · Acme</title>
  <meta property="og:title" content="Installation" />
  <meta property="og:site_name" content="Acme" />
  ```

  Adds an `ogTitle` prop for pages that want a genuinely different social headline, and exposes the
  resolved value as `socialTitle` on `resolveSeo()`'s return. Nothing changes for sites that don't set
  `titleTemplate` — the two values are identical there.

### Patch Changes

- bf453b0: Fixed: a site on `css.format: 'css'` failed to build because of Tailwind.

  `getvitops()` loads `@tailwindcss/vite` lazily, so a project that never sets `css.format:
  'tailwind'` should never touch it. But the specifier was a literal, which makes it statically
  analysable — so the bundler **followed** the import regardless of the branch ever running, down
  through `@tailwindcss/node` to `@tailwindcss/oxide`'s native `.node` binding, which it cannot parse.
  The build died on `[UNLOADABLE_DEPENDENCY] … stream did not contain valid UTF-8`, naming a package
  the project does not use and never asked for.

  The specifier now goes through a constant with `/* @vite-ignore */`, matching how the other
  optional peers in that file (`astro-icon`, `astro-iconset`) were already loaded. Optional has to
  mean optional to the bundler too.

- Updated dependencies [4756788]
- Updated dependencies [bf453b0]
- Updated dependencies [bf453b0]
- Updated dependencies [bf453b0]
- Updated dependencies [bf453b0]
- Updated dependencies [bf453b0]
- Updated dependencies [bf453b0]
- Updated dependencies [bf453b0]
- Updated dependencies [bf453b0]
- Updated dependencies [04a51d8]
- Updated dependencies [bf453b0]
- Updated dependencies [bf453b0]
- Updated dependencies [bf453b0]
- Updated dependencies [bf453b0]
- Updated dependencies [bf453b0]
- Updated dependencies [bf453b0]
- Updated dependencies [bf453b0]
- Updated dependencies [bf453b0]
- Updated dependencies [bf453b0]
- Updated dependencies [bf453b0]
  - @getvitops/generator@2.0.0
  - @getvitops/core@2.0.0
  - @getvitops/vite@2.0.0
  - @getvitops/utils@2.0.0

## 1.0.0

### Minor Changes

- fd1a35b: Add `<Seo />` — page metadata for non-EmDash sites: `<title>`, description, canonical, Open Graph,
  Twitter cards, robots, `article:*`, `hreflang` and verification tokens.

  Site-level defaults go in the integration; pages pass only what differs.

  ```js
  // astro.config.mjs
  vitops({
    seo: {
      siteName: 'Acme',
      titleTemplate: '%s · Acme',
      defaultDescription: 'We make the thing.',
      openGraph: {
        locale: 'en_CA',
        image: { url: '/og.png', alt: 'Acme', width: 1200, height: 630 },
      },
      twitter: { site: '@acme' },
    },
  });
  ```

  ```astro
  ---
  import Seo from '@getvitops/astro/Seo.astro';
  ---

  <Seo title={title} description={description} image={cover} />
  ```

  **`<Seo />` owns `<title>` and `<meta name="description">` — remove them from your layout when you
  adopt it.** It already computes the resolved title for `og:title`/`twitter:title`, and emitting those
  in one place while the layout emits `<title>` in another is how the two drift apart. `<Head />` is
  unaffected and still handles favicons, theme-color and the web-component runtime; use both.

  Notable behaviour:
  - `titleTemplate` is skipped when a page's title already equals `siteName`, so a homepage titled
    "Acme" emits `Acme` rather than `Acme · Acme`. It never applies to `defaultTitle`.
  - Canonical, `og:url` and relative `og:image` values need the `site` astro.config option. Without it
    they're omitted rather than derived from the request URL — a canonical built from a dev or preview
    origin can de-index you — and the integration warns at build time. Absolute image URLs still work.
  - `robots` is omitted unless it says something; `index, follow` is what crawlers already assume. Use
    `noindex`/`nofollow`/`noarchive`/`nocache`/`robotsExtras` per page, `robots` for a full override, or
    `seo.robots` site-wide.
  - `twitter:card` upgrades to `summary_large_image` whenever an image resolves.
  - `hreflang` alternates are explicit only — pass `alternates`, including the current page. Nothing is
    inferred from a locale list.
  - No JSON-LD. The `./schemas/*` components take entity data and compose alongside it.

  **On an EmDash site use `<EmDashHead>` instead** — it emits the same tags from the CMS, and rendering
  both duplicates every one of them. The integration warns if `seo` is configured alongside `emdash()`.

  The merge logic ships as the pure `resolveSeo(defaults, props, ctx)` if you need to drive it yourself.

- 20252c2: Add an opt-in `sitemap` option to `getvitops()`, and link the result from `<Head />`.

  `sitemap: true` registers the official `@astrojs/sitemap` for you; pass an object to configure it
  (`filter`, `customPages`, `changefreq`, `priority`, `i18n`, `entryLimit`, `filenameBase`,
  `serialize`, …). `<Head />` gains a matching `<link rel="sitemap">`.

  ```js
  getvitops({ sitemap: true });
  getvitops({ sitemap: { filter: (page) => !page.includes('/draft/') } });
  ```

  `@astrojs/sitemap` is an **optional peer** — install it yourself (`pnpm add -D @astrojs/sitemap`) and
  the build fails with a message saying so if you don't, rather than silently emitting nothing. The
  option also needs the `site` astro.config option, since a sitemap lists absolute URLs; without it the
  option warns and skips. Note `@astrojs/sitemap` enumerates **prerendered** routes only, so on an
  `output: 'server'` site you'll want `export const prerender = true` on the pages you want indexed, or
  `sitemap.customPages`.

  **On an EmDash site, leave it off** — EmDash serves its own database-driven `/sitemap.xml`, which also
  covers on-demand pages a static sitemap can't. The option detects `emdash()` and skips with a warning.
  If you want both, add `sitemap()` to your own `integrations` array; getvitops detects that too and
  leaves yours in charge, which is also how you reach the few `@astrojs/sitemap` options this
  integration doesn't mirror.

  Also fixes the `virtual:getvitops/head` type declaration, which was missing the `editor` field that
  `<Head />` already reads — a type error in consumer projects that don't set `skipLibCheck`.

- bb92a14: Add a fourth output format, `design`, that emits `DESIGN.md` — the agent-facing brief in
  [google-labs-code/design.md](https://github.com/google-labs-code/design.md) format.

  ```sh
  vitops generate --format design --out .     # DESIGN.md, and nothing else
  vitops generate --format css,design         # compose it with a stylesheet
  ```

  The file is YAML front matter carrying the tokens (`colors`, `typography`, `rounded`,
  `spacing`, `components`, cross-referenced with `{group.token}`) followed by a prose body
  carrying the rationale — colour model, fluid scales, layout vocabulary, elevation, shape
  cascade, component tiers, do's and don'ts. Every section is rendered from your config, so
  it cannot describe a system the other formats don't build. Point a coding agent, a Figma
  import, or a designer at this one file when they don't have the toolchain; `vitops docs`
  remains the richer reference for those who do.

  It is emitted with `--out .` in mind: DESIGN.md conventionally lives at a repo root beside
  `AGENTS.md`, not in a build directory.

  Three things the spec cannot express, handled the same way every time and explained in the
  emitted prose so the file is self-describing:
  - **Fluid `clamp()` sizes** → the maximum (desktop) value, since a spec `Dimension` is a
    bare number plus px/em/rem.
  - **Dark mode** → light values only, with the automatic functional flip explained. Role
    tokens are emitted as `{colors.<hue>-<step>}` references into the raw ramps rather than
    flattened hexes, so the role → ramp lineage survives the export — flattening them is
    exactly what breaks dark mode downstream.
  - **A `50%` radius** → dropped from `rounded` (it is not a `Dimension`) and named in the
    Shapes prose instead, so nothing is silently lost.

  **New:** an optional `meta` key in `design-system.json` (`{ name, description }`) supplies
  the brand name and the Overview paragraph. It affects no other format.

  **New:** `StylesheetFormat` (`Exclude<Format, 'design'>`), exported from
  `@getvitops/generator`. `@getvitops/astro`'s `css.format` now takes that narrower type —
  `design` produces no stylesheet to inject, so passing it there is a type error rather than
  a missing-file failure at build time. `vitops lint --format` is likewise restricted to the
  three CSS formats. No change for anyone already passing `tailwind`, `css` or `bricks`.

- bb92a14: Generate legal documents from your site config

  `vitops legal` renders a privacy policy, terms of service and cookie notice from a site
  config, in markdown, HTML or EmDash Portable Text:

  ```sh
  vitops legal --out ./content                 # every enabled document, as markdown
  vitops legal --doc privacy --format html     # one document, as an HTML fragment
  ```

  The documents are **derived from your config**, not filled into a form. The analytics
  provider they name is the one whose ID you set; the personal information they list is what
  your configured forms actually collect; the countries they name come from the providers you
  use. So a provider swap updates the policy on the next build, and the fix for a wrong policy
  is a corrected config — hand-editing the output is overwritten.

  Enable documents under `legal`, which gains the facts the prose asserts:

  ```jsonc
  {
    "legal": {
      "jurisdiction": "ca", // only 'ca' (PIPEDA) ships today
      "privacyPolicy": {
        "enabled": true,
        "lastUpdated": "2026-08-01",
        "retention": "24 months after our last contact with you",
        // Third parties the config cannot imply. Analytics, Turnstile and your
        // deploy platform are detected automatically — list only the rest.
        "processors": [
          {
            "name": "Stripe",
            "purpose": "payment processing",
            "country": "the United States",
          },
        ],
      },
      "termsOfService": { "enabled": true },
      "cookieConsent": {
        "enabled": true,
        "type": "opt-in",
        "categories": ["Essential", "Analytics"],
      },
    },
  }
  ```

  Delivery, by stack:
  - **Any stack** — `vitops legal`. No integration code; prints to stdout without `--out`.
  - **WordPress/Bricks** — `vitops generate --site <path>` also writes `dist/legal/*.html`, and
    the theme loader now registers `[vitops_legal doc="privacy"]` to render one in a page. The
    document updates on the next deploy with no action in WordPress.
  - **Astro** — `getvitops({ legal: { input: 'site.json', out: 'src/content/legal' } })` writes
    markdown into a content collection and re-renders when the site config changes. It needs a
    `css` config (that is what registers the Vite plugin); without one, use the CLI.
  - **EmDash** — `--format portable-text`, pasted into the admin.

  Also new on the public API: `generateLegal()`, `renderMarkdown()`, `renderNodes()`,
  `derivePolicyVars()`, `parseMarkdown()` / `toHtmlFragment()` / `toPortableText()`, and
  `resolvePrivacyContact()`.

  Two things to know before you publish anything this produces:
  - **It is not legal advice.** Every document opens with a review banner saying so. The
    bundled terms-of-service prose in particular is generic website boilerplate and
    deliberately does not cover sales, refunds, subscriptions, accounts or user-generated
    content — a site doing any of those needs clauses drafted for it.
  - **It is only as true as your config.** A policy asserting things your site does not do is
    worse than no policy. Check that the config describes reality before you ship the output.

  `validateSite` now rejects a config that enables a privacy policy without a contact for
  privacy requests or a `domains.canonical`, since both are interpolated into sentences that
  would otherwise render blank.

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

- Updated dependencies [bb92a14]
- Updated dependencies [bb92a14]
- Updated dependencies [bb92a14]
- Updated dependencies [bb92a14]
- Updated dependencies [eeb059f]
  - @getvitops/generator@1.0.0
  - @getvitops/vite@1.0.0
  - @getvitops/utils@1.0.0
  - @getvitops/core@1.0.0

## 0.9.0

### Minor Changes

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

- **`tailwindcss` and `@tailwindcss/vite` are now optional peer dependencies, not dependencies.**

  Only `css.format: 'tailwind'` ever used them, but every consumer installed them — including
  `'css'` and `'bricks'` projects that never touch Tailwind. The integration now loads
  `@tailwindcss/vite` lazily inside that branch and throws a directive error if it is missing.

  **Migration:** if you use `css.format: 'tailwind'` (the default), add both to your
  `devDependencies` — `pnpm add -D tailwindcss @tailwindcss/vite`. Most Tailwind projects already
  have them. Everyone else can drop them.

### Patch Changes

- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies [c949cae]
- Updated dependencies
- Updated dependencies
- Updated dependencies
- Updated dependencies
  - @getvitops/generator@0.9.0
  - @getvitops/core@0.9.0
  - @getvitops/vite@0.9.0
  - @getvitops/utils@0.9.0

## 0.8.0

### Minor Changes

- a334049: Make the semantic icon mapping reachable, and fail the build on unresolvable names.

  `generateIconInclude()` — declare the semantic icon names a site needs plus which sets to draw
  them from, get back the `include` map that keeps the bundle to just those glyphs — already existed
  but was unreachable: it lived in `@getvitops/core/src/utils/`, which the package doesn't export.
  It has moved to `@getvitops/utils` (a build-time concern, in the build-time utilities package),
  which `@getvitops/astro` re-exports wholesale. So from `astro.config.mjs`:

  ```js
  import { generateIconInclude } from '@getvitops/astro';
  import icon from 'astro-icon';

  integrations: [
    icon({
      include: generateIconInclude({
        ui: 'fa7-solid',
        brand: 'simple-icons',
        semantic: ['menu', 'close', 'search', 'github'],
      }),
    }),
  ];
  // → { "fa7-solid": ["bars","xmark","magnifying-glass"], "simple-icons": ["github"] }
  ```

  Swapping `ui` to `'lucide'` yields `{ lucide: ["menu","x","search"] }` from the same declaration —
  which is the point: the semantic names are what your markup commits to, and the set is a config
  choice. The output shape is the `include` both `astro-icon` and `astro-iconset` accept, so the
  mapping doesn't tie you to either.

  **Unresolvable names are now a build error.** Previously they were skipped silently, so swapping
  sets appeared to succeed and the gaps surfaced as missing glyphs in production. The error names
  every offender; an unknown set name throws too, listing the known sets.

  Also fixes `@getvitops/create`'s emdash template, which pinned `@getvitops/astro: ^0.4.0` — a range
  that stopped resolving when astro joined the fixed group at 0.7.0, so scaffolded projects were
  stuck on the old line.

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

- aa2863d: Persist the colour scheme across navigations, and drop the UA body margin.

  **The colour scheme now sticks.** `<color-scheme-toggle>` records the explicit choice in
  `localStorage` (`vitops-color-scheme`) and restores it on load. Previously every navigation reset
  to System — the component defaulted to `system` on each page and its `disconnectedCallback` even
  deleted the attribute on unmount, so the scheme was per-page state rather than a user preference.
  Choosing System clears the key, so a visitor can go back to following their OS.

  `<Head />` from `@getvitops/astro` now also emits a tiny synchronous script that applies the stored
  value **before first paint**. Without it the persisted choice would still work, but every page
  would render light and flip once the deferred element bundle upgraded. A test asserts the storage
  key stays in step between the two (they can't share an import: core exports only prebuilt bundles,
  and the Head script must be a literal in the emitted HTML).

  **`body { margin: 0 }`** is now part of the framework. The UA's 8px margin offset every full-bleed
  surface — sticky headers and `bg-*` bands rendered inset with a sliver of canvas around them, since
  the framework owns page gutters through `.centered`'s `--gutter`. This is the only UA reset the
  framework makes; it deliberately still ships no general reset (no global `box-sizing` change),
  which would silently reflow existing layouts.

  **Migration:** if you were compensating for the body margin with a negative offset or your own
  `body { margin: 0 }`, you can drop it. Sites relying on the 8px inset will need to add their own
  padding.

- Updated dependencies
  - @getvitops/core@0.8.0
  - @getvitops/generator@0.8.0
  - @getvitops/vite@0.8.0
  - @getvitops/utils@0.8.0

## 0.7.0

### Minor Changes

- 44de07f: Split the button pattern into two tiers named by intent: `.cta` (persuasion) and `.btn`
  (affordance).

  **Breaking: a bare `<button>` is no longer a filled brand-primary button.** It now renders as a
  quiet interactive control — geometry, cursor, subtle hover, focus ring — with no fill, no
  `font-weight: 600`, and no shadow.

  **Migration:** add `class="cta"` to any button that should stay prominent. Submit buttons, hero
  actions, and anything driving a conversion are the usual candidates; dialog closes, toolbar
  buttons, icon buttons and toggles should keep the new default. If you want the old behaviour
  globally, set `patterns.items.btn` in your `design-system.json` back to the previous filled base.

  New in this release:
  - **`.cta`** — filled, bolder, roomier, lifts on hover. It is a class, not an element rule, so it
    finally works on `<a>` — which is what a call to action usually is, since it navigates. Role
    variants: `.cta-{success,danger,warning,info}`.
  - **`.btn`** — the affordance tier. Emitted as one zero-specificity `:where(button, .btn)` rule, so
    a bare `<button>` gets it with no class, `.btn` carries it to any other tag, and any explicit
    class (including `.cta`, or a component's own class) overrides it without `!important`.
  - **`:where(a, .link)`** — the link pattern now pairs its element with a class the same way.
  - A pattern may now set **both `element` and `class`**, emitting one combined
    `:where(<element>, .<class>)` rule. This is the general mechanism behind the above.
  - A pattern may declare **`fill: true|false`** to state whether states and role variants drive
    `background-color` (plus `on-solid` text) or `color`, instead of relying on the previous
    inference from the pattern's name and base declarations. Existing configs are unaffected — the
    old inference is still the fallback.

  **Breaking: `chip` is retired as vocabulary.** The two small-label patterns are now split by
  behaviour, not size: **`badge`** is a _static_ label (status, count, category) and **`tag`** is an
  _editable and/or dismissable_ one (e.g. entries in a filter list).
  - `.chip-list` → **`.tag-list`**, and its `--*-chip-list` / `--chip-list-focus-color` tokens →
    `--*-tag-list` / `--tag-list-focus-color`.
  - `.chip-list__chip` and `.chip-list__chip-remove` are **removed**. A tag list is a list of tags, so
    its items are now the existing `.tag` / `.tag__remove` — which also means they pick up tag role
    variants. **Migration:** replace `<span class="chip-list__chip">x <button
    class="chip-list__chip-remove">` with `<span class="tag">x <button class="tag__remove">`. Note the
    items change appearance: `.tag` is outlined (border + neutral text) where the old chip was filled
    with `--color-surface-muted`.
  - The `radii.chip` primitive is **removed** from the example config; it was only ever an alias of
    `--br-tag`. Consumers who set `--br-chip` should use `--br-tag`.

  **Pattern geometry now resolves through the group alias layer.** Every grouped pattern already
  emitted `--<prop>-<name>-group` aliases (e.g. `--br-btn-group: var(--br-control)`), but most
  patterns bypassed them and hard-coded `var(--br-control, …)` into the rule. `btn`, `cta`, `badge`,
  `tag`, `card` and `status` now reference the alias and restate only their deviations via
  `overrides`, so the whole chain — `--p-btn` → `--p-btn-group` → `--p-control` → `--p-default` — is
  live CSS custom properties, inspectable and editable in the browser. Computed values are unchanged.

  Also fixed:
  - Role variants on element patterns were emitted at specificity 0-1-1 (`button.danger`), which
    outranked any plain class. They now emit as `:where(button, .btn).danger, .btn-danger` — both at
    class specificity, and reachable from a non-`<button>` host.
  - The `link` pattern declared `default_role: "brand-primary"` while hard-coding a `ui-primary` base
    colour, so hovering shifted hue instead of intensifying. Its `default_role` is now `ui-primary`.
  - `@getvitops/astro`'s `FormRenderer` defaulted its submit button to `class="btn btn-primary"`, a
    class that never existed and a role that is not emitted; it now defaults to `.cta`.
  - The Tailwind bundle is no longer assembled during `css` / `bricks` builds, where it was computed
    and discarded (it also read every framework partial off disk).

### Patch Changes

- @getvitops/core@0.7.0
- @getvitops/generator@0.7.0
- @getvitops/utils@0.7.0
- @getvitops/vite@0.7.0

## 0.4.2

### Patch Changes

- Updated dependencies [2cc847d]
  - @getvitops/generator@0.6.0
  - @getvitops/vite@0.6.0
  - @getvitops/core@0.6.0
  - @getvitops/utils@0.6.0

## 0.4.1

### Patch Changes

- Updated dependencies
  - @getvitops/generator@0.5.0
  - @getvitops/vite@0.5.0
  - @getvitops/core@0.5.0
  - @getvitops/utils@0.5.0

## 0.4.0

### Minor Changes

- 54a06e9: Add `css.inject` option to `getvitops()` (default `true`). Set `inject: false` to stop the global `page-ssr` stylesheet injection and import the generated CSS from your site layout instead — needed when other integrations add routes that must not inherit the design system (e.g. EmDash's `/_emdash/admin`, which the auto-injected CSS was bleeding into).

## 0.3.1

### Patch Changes

- d7e6491: Extract schema.org JSON-LD graph builders (articleGraph/organizationGraph/breadcrumbGraph/faqGraph) into @getvitops/utils so platform hooks (e.g. the new @getvitops/emdash plugin's future page:metadata contributions) can share them; the corresponding schemas/\*.astro become thin wrappers. Also removes Layout.astro's import of the deleted Polyfills.astro.
- Updated dependencies [d7e6491]
  - @getvitops/utils@0.4.0
  - @getvitops/core@0.4.0
  - @getvitops/generator@0.4.0
  - @getvitops/vite@0.4.0

## 0.3.0

### Minor Changes

- Extract the framework-agnostic content model + HTML helpers into `@getvitops/utils`
  (new `content`/`html` exports: `Elmnt`/`Link`/`ContentNode` types + guards, `t`,
  `partAttrs`, `parseRenderedSlots`, `toHtml`, `nodesToHtml`, `styleList`, …), and ship
  the generic Astro component tier from `@getvitops/astro/components/*`: `Subgrid`,
  `Cards`, `NodeRenderer`, `WebComponentLoader`, plus `Popover`/`Details`/`Drawer`
  (the latter three use `astro-icon`, now declared as an optional peer). Config-bound
  chrome (Template/SEO/ContentInfo/FormRenderer/Nav/Submenu) stays internal pending the
  EmDash integration.

### Patch Changes

- Updated dependencies
  - @getvitops/utils@0.3.0
  - @getvitops/core@0.3.0
  - @getvitops/generator@0.3.0
  - @getvitops/vite@0.3.0

## 0.2.0

### Minor Changes

- 4d89eca: Add Schema.org / JSON-LD structured-data components, exported at `@getvitops/astro/schemas/*`
  (`Article`, `Organization`, `LocalBusiness`, `Product`, `Review`, `Event`, `FAQ`, `Recipe`,
  `Breadcrumb`, `JobPosting`, and more) — each emits a typed `<script type="application/ld+json">`
  block at SSR time with no runtime JS. `Head.astro` moved to `src/components/` (the public
  `@getvitops/astro/Head.astro` import is unchanged).

## 0.1.1

### Patch Changes

- Updated dependencies [d28aae7]
  - @getvitops/generator@0.2.1
  - @getvitops/vite@0.2.1
  - @getvitops/core@0.2.1
  - @getvitops/utils@0.2.1
