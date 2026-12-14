# Legal documents

Moved out of AGENTS.md so the root file stays small. Read this before changing the area; the root file keeps only the cross-package rules.

`generateLegal(site, { docs, output })` (`packages/generator/src/legal/`) renders a privacy
policy, terms of service, cookie notice and accessibility statement from a **`Config`**. It reads facts from two of its
sections — the company from `organization`, what the site actually does from `site` — which is
the split the documents already assumed. It is a sibling of
`generateDocs`, **not** a `generate()` format, and that is structural rather than stylistic:
`generate()` is keyed to a `DesignSystem`, so a legal format would be a format that ignores
its own input. It returns a `{ filename: content }` map and lets each caller write it.

**File stem is not route.** Each document is written to a long-form stem (`DOC_SLUGS`: `privacy-policy`,
`terms-of-service`, `cookie-notice`, `accessibility-statement`) but belongs at a short route
(`LEGAL_PATHS`: `/privacy`, `/terms`, `/cookies`, `/accessibility`). The routes are what the audit's
default page list, the emdash template's seed and the consent banner's default link assume; nothing
assumes a stem is a URL. Don't rename a stem to "match" a route: the Bricks `load.php` shortcode
allowlist is keyed to the stems, and a rename is a breaking output change.

The governing rule is **the config records facts; the template owns prose.** Nothing in
`derive.ts` writes a sentence a lawyer would review, and no template invents a fact. That is
what lets wording be corrected without touching a consumer's config, and a consumer's
provider change without touching prose. It also means **the fix for a wrong policy is a
corrected config** — hand-editing the output is overwritten by the next build.

Four things here are load-bearing:

- **The provider table (`providers.ts`) is what makes derivation possible.** A policy naming
  Plausible while the site runs GA is a compliance defect, not a typo, so the provider comes
  from which analytics ID is set, whether `site.security.turnstile.siteKey` exists, and what
  `site.deployment.platform` says — never from a hand-maintained string. It covers only what the
  schema can imply; everything else (payment, CRM, mail) is declared in
  `site.legal.privacyPolicy.processors` and flows through the same pipeline. `cookies: []` is
  **meaningfully different from `undefined`**: it asserts a provider is cookieless (Plausible),
  which the cookie notice states positively rather than omitting.
- **Form templates are the PII inventory.** `site.templates` entries of type `form` are the only
  place the config says what personal information the site actually collects, so
  `piiCollected` derives from their `FormFieldSchema` fields. `hidden` fields and honeypots are
  excluded — neither is visitor-supplied, and describing them as collected would be untrue.
- **The markdown subset is closed and the renderer throws outside it.** We author every
  template, so `render.ts` is exactly as capable as they are: `#`/`##`/`###`, `- ` bullets,
  `> ` quote, `**strong**`, `` `code` ``, `[text](url)` links (added for the accessibility
  statement; the URL is made safe at the output, not the input). An unsupported construct is an
  error, not a silent degrade — that is what stops a literal `| --- |` reaching a published
  page. HTML goes through
  `nodesToHtml` from `@getvitops/utils` (escaping already solved); Portable Text maps the `> `
  quote to `vitops_banner` and **drops the `# ` heading**, which is EmDash's `data.title` field.
- **`JURISDICTIONS` in `config.ts` and `TEMPLATES` in `legal/templates/index.ts` are checked
  against each other** by `satisfies`. Adding a jurisdiction is: author three templates, add
  one enum member, add one registry key — skip either and it fails to compile rather than
  rendering against the wrong body of law. `ca` (PIPEDA) and `qc` (Quebec Law 25) ship. The
  `ca` prose names the Office of the Privacy Commissioner of Canada and frames transfers as
  "outside of Canada", so do not reuse it elsewhere; `qc` is its own text (Commission d'accès
  à l'information, transfers "outside Quebec") and carries a second review banner naming
  counsel review, the person in charge of privacy and French availability.

Delivery is one renderer, four consumers — the CLI is the load-bearing one, because it is the
surface every consumer has regardless of stack:

| Consumer      | How                                                                                                                                                                                                                                                                 |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **any stack** | `vitops legal [--doc <name>] [--format md\|html\|portable-text] [--out <dir>]` — stdout without `--out`. Hugo, Eleventy, a hand-built WP theme need no integration code.                                                                                            |
| **WordPress** | `generate({ site })` also emits `dist/legal/*.html`; `bricks/load.php` registers `[vitops_legal doc="privacy"]`, whose `doc` is matched against a fixed allowlist (it lands in a filesystem read). `legal.test.ts` drift-guards that allowlist against `DOC_SLUGS`. |
| **Astro**     | `vitops({ legal: { input, out } })` — a sibling of `css`, not a widening of it. Runs inside `@getvitops/vite`'s `run()` so it regenerates on config change; writes markdown to a content collection. No route injection (nothing in the repo does that).            |
| **EmDash**    | Rendered at request time by `<LegalPage>` (`@getvitops/emdash/astro`); see "Rendering and review on EmDash" below. `--format portable-text` still works for a site that wants the text in the CMS.                                                                  |

Every document opens with a non-optional review banner. These are rendered from a template by
a build tool; the one failure mode with real consequences is a consumer publishing one as-is.

## Rendering and review on EmDash

The scaffolded EmDash site has **no seeded legal pages**. `[...slug].astro` looks for an entry at the
slug first (an editor-written page always wins: a lawyer's text overrides the generated one), then
falls back to `resolveLegalDoc(config, slug)`, which renders the enabled document for that route.
The page carries the `legal` cache tag. The template's `vitops.json` enables all four documents, with
a placeholder email and canonical domain, because `validateConfig` refuses an enabled document with no
contact or canonical URL.

`@getvitops/generator/legal` is its own entry for this: it is what a Worker imports at request time,
so it reaches no `node:*`, lightningcss or parse5 (`legal-worker-safe.test.ts` walks the built graph;
`legal/` imports `@getvitops/utils/content` and `/url`, never the barrel).

**Review is bound to the text.** `renderBody()` is the document minus its review banners (removed by exact
match on `REVIEW_NOTICE` / `QC_REVIEW_NOTICE`); the plugin stores `{ hash, reviewedAt, reviewedBy }` per
document under the `legalReview` plugin setting, where the hash is the SHA-256 of that body. A document is
`reviewed` while the stored hash equals the current one, `changed` when it does not, `unreviewed` when
nothing is stored. Three consequences worth keeping:

- **A click never outlives the text it approved.** Edit the config so the prose differs and the page
  goes back to a notice. The hash excludes the banners so showing or hiding one cannot change it.
- **The admin sends the hash it displayed.** `POST /_emdash/api/plugins/vitops/legal { doc, hash }`
  refuses with 409 when the live hash differs, so approving text nobody read is not possible by race.
- **Admin only.** The route needs `plugins:manage`: marking reviewed is the one action here that changes
  what visitors see. `designSavePurge()` invalidates the `legal` tag on a successful POST, because a plugin
  route has no cache handle.

Notices, so a pending document is seen: the public page shows a warning callout (and
`data-legal-review="pending|changed|reviewed"`), the admin has a **Legal pages** page and a dashboard widget
listing what needs review, and `vitops audit` / `vitops setup domain --check` warn from the served
attribute. They only warn: an unreviewed policy is a person's decision, not a build failure.

**Each page has its own meta description, in three layers.** Without one, every legal page inherited the
site tagline and SEO audits flagged them as duplicates. Most specific wins: an override typed on the
admin's Legal page (plugin setting `legalMeta`, keyed like the review records), then
`site.legal.<doc>.description` (a `Localizable`), then a hand-written EN/FR default per document
(`LEGAL_DESCRIPTIONS` in `legal/descriptions.ts`, naming the business). Hand-written rather than lifted
from the first paragraph, because the openings are legal prose and make poor snippets. Two rules:

- **Metadata, not text.** It is outside `renderBody()`, so it never moves the hash: tuning a
  description neither needs nor disturbs a review.
- **A config map missing a language uses that language's default, not the default language's
  value.** This deliberately differs from `t()`, so a French page never gets English copy.

The template passes `legal.description` to `<Layout>`. Entries need the same, and EmDash's page
context never reads the SEO panel, so every route passes `entryDescription(data)` (SEO panel, else
`excerpt`).

**Each document prints its own date, in one format.** `terms` and the cookie notice read their own
`lastUpdated` (`site.legal.termsOfService.lastUpdated`, `site.legal.cookieConsent.lastUpdated`), never the
privacy policy's; a document with no date prints none. `longDate()` and `updatedLine()` in
`templates/shared.ts` are the one formatter. Contact emails and provider privacy URLs render as links in every
document (`link()` / `urlLink()`).

**Lead-log retention is derived, never typed twice.** When `site.notifications.persist` is set, the
privacy policy adds "Details you send us through a form on this website are kept in our records for
N and then deleted", with N formatted from `retentionDays` (`formatRetentionDays` in `derive.ts`):
whole years only for an exact multiple of 365, otherwise exact days, because the store does not round
and a published retention period is a promise ("6 months" for 180 days would be one it does not
keep). The default (730) lives in one place, `DEFAULT_LEAD_RETENTION_DAYS` in `@getvitops/config`'s
bare-literals `./providers` entry, read by the lead store (a Worker module, so it may not take a value
from the zod root) and by this template; a test pins that they are the same number. The sentence sits
beside the consumer's free-text `privacyPolicy.retention`, not instead of it, so `leadLogWarnings`
(shown by `vitops validate`) flags the two coexisting, and flags a lead log with no generated policy at
all. Because the sentence is part of the body the review hash binds to, changing `retentionDays`
un-reviews the policy, which is the intent: the text a person approved no longer says what the store
does.

## Languages

Every template has a Canadian-French twin (`templates/*.fr.ts`), keyed in `LOCALIZED_TEMPLATES[locale][jurisdiction]`.

- **Facts and fragments.** `derivePolicyVars(cfg, locale)` takes its list fragments from `phrases.ts`. That is one table per language, and the French one is typed against the English, so a missing fragment is a type error. Provider purposes and countries the toolchain states itself go through `term()` before the cross-border dedupe. A processor the consumer declares is a fact and is published as written.
- **Twins change together.** A French template keeps every branch and `${v.*}` of its English twin. The `*.fr.test.ts` parity tests compare heading and bullet counts per config, so a section added in one language and not the other fails.
- **Which language.**
  - Rendering defaults to `site.defaultLocale` (`legalLocale()`: any `fr*` is French).
  - `legalLocales(cfg)` is every language in `site.locales`, default first.
  - The default language is served at the bare route: `/privacy`, or `/confidentialite` on a French-default site, which also keeps answering at `/privacy`. Another language is prefixed: `/fr/confidentialite`.
- **Review per language, on EmDash.** A lawyer who read the English has not read the French, so each copy has its own record.
  - The default language keeps the bare key (`privacy`), so reviews made before languages existed survive.
  - Another language uses `privacy:fr`.
  - The admin shows one card per copy.
  - Switching a site's default language makes its old English record no longer match. The French copy then reads "changed since review", which is correct.
- **Not a translation service.** The French was written by the toolkit. `REVIEW_NOTICE_FR` says no translator or lawyer has reviewed it, and that stays true until one has.
