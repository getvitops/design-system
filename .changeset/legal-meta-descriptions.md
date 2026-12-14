---
'@getvitops/generator': minor
'@getvitops/cli': minor
'@getvitops/emdash': minor
'@getvitops/create': patch
---

Each generated legal page now has its own meta description. Before this, the privacy policy, terms, cookie notice and accessibility statement all fell back to the site tagline, so SEO audits flagged them as duplicate meta descriptions.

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
