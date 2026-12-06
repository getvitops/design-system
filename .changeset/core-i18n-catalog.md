---
'@getvitops/core': minor
---

**Web components speak the page's language (English and Canadian French).** Every visitor-facing string a `<wc-*>` element writes or announces (button names, live-region announcements, status messages, the spam-check notices) now comes from one catalog keyed by message id, chosen by the nearest `lang` attribute and then `<html lang>`. A page in `fr` or `fr-CA` gets French; anything else gets English, exactly as before.

- **English output is unchanged**, string for string.
- **Author labels still win.** An attribute such as `copied-label`, `add-label` or `empty-text` overrides the catalog, as it always overrode the English default.
- **The browser's language is not used.** A French page read in an English browser still speaks French, because the text around it is French.
- `<wc-range>` formats its output in the page language instead of the browser's.
- Other languages: `registerMessages('es', { … })` in `utils/i18n.ts` adds a catalog; missing keys fall back to English.

The French wording has been reviewed by the toolkit, not a translator: a client launching in French should have a fluent reader check it.

Affects the JS bundles only; no CSS, so no format is affected. Other fixed-group packages: no consumer-facing change.
