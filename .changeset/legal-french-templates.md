---
'@getvitops/generator': minor
'@getvitops/cli': minor
---

French legal documents. Every document (privacy policy, terms of service, cookie notice, accessibility statement, and the CASL paragraph) now has a Canadian-French template for both the `ca` and `qc` jurisdictions, with the same sections, conditions and facts as the English. Tests pin heading and bullet parity between the two languages, so a section added to one and not the other fails.

**Behaviour change for French sites:** documents render in the site's `defaultLocale` by default. A site whose `defaultLocale` is French (`fr`, `fr-CA`) now gets French documents where it used to get English. Pass `locale: 'en'` to `generateLegal()` / `renderMarkdown()`, or `vitops legal --locale en`, to keep English. English sites are unchanged.

New: `generateLegal(cfg, { locale })`; a `locale` parameter on `renderMarkdown`, `renderNodes`, `renderBody` and `renderBodyNodes`; `defaultLegalLocale()`, `legalLocales()` (one per language in `site.locales`, default first); French routes `LEGAL_PATHS_FR` (`/confidentialite`, `/conditions-utilisation`, `/temoins`, `/accessibilite`), plus `legalPath()` / `legalPaths()` (the default language is unprefixed, another is `/fr/…`); `TEMPLATES_FR` and `LOCALIZED_TEMPLATES`. `TEMPLATES` is still the English set. `vitops legal --locale en|fr`.

The French text was written by the toolkit, not by a translator or a lawyer, and each French document's review banner says so. Have a fluent reader and counsel review it before publishing. A processor purpose or storage scope you declare yourself in config is published as written, so write it in French on a French site.
