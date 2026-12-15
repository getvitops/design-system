---
'@getvitops/create': minor
---

The EmDash template is ready for a second language:

- Add it to `site.locales` in `vitops.json` (`"fr": { "name": "Français" }`), and pages are served at `/fr/…` from each entry's EmDash translation.
- The header shows a language switcher.
- `<html lang>`, the skip link and the brand link's name follow the page.
- Entries get `hreflang` alternates from `<EmDashHead>`, and legal pages from the layout.
- A page or menu with no translation yet shows the default language's content: that content is marked with its real `lang`, and its canonical points at the original.

`astro.config.mjs` sets `i18n: i18nFromConfig(config)`. A scaffolded site picks this up by copying `astro.config.mjs`, `src/layouts/Layout.astro`, `src/pages/index.astro` and `src/pages/[...slug].astro` from a fresh scaffold.
