---
'@getvitops/emdash': minor
---

Legal pages in every language the site publishes. On a site whose `site.locales` includes English and French, each enabled document is served in both: the default language at its usual route (`/privacy`), the other prefixed (`/fr/confidentialite`). A French-default site serves French at `/confidentialite` and still answers at `/privacy`. Each language is reviewed on its own in **Legal pages**, which now shows one card per document per language. Existing reviews keep their key and stay valid; a French copy is stored as `privacy:fr`. The legal route's `POST` takes an optional `locale`. `LegalPage` writes its notices in the document's language and marks a document in another language than the page with `lang`. `resolveLegalDoc()` needs no change: it now finds the document and its language from the slug, and the returned document carries `locale` and `key`.
