---
'@getvitops/generator': minor
---

Groundwork for French legal documents: `derivePolicyVars(cfg, locale)` takes `'en'` (the default, unchanged) or `'fr'`, and in French derives every list fragment, the provider purposes and countries the toolchain states itself, the retention period, the province and the date in Canadian French. New exports: `LegalLocale`, `LEGAL_LOCALES`, `legalLocale()`, French review banners (`REVIEW_NOTICE_FR`, `QC_REVIEW_NOTICE_FR`) and `REVIEW_NOTICES`, which `renderBody()` now strips in both languages. `longDate()` and `updatedLine()` take an optional locale. A processor you declare yourself is a fact and passes through as written. The French templates follow separately.
