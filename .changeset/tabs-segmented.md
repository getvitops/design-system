---
'@getvitops/core': minor
'@getvitops/astro': minor
---

**Segmented tabs.** `<Tabs variant="segmented">` (or `tabs--segmented` on a hand-written `<wc-tabs class="tabs">`) draws the tab list as one joined button bar instead of underlined tabs. `<wc-tabs>` builds it from the existing grouping utilities: the list gets `.group-inline` (`.group-block` when `orientation="vertical"`) and each tab `.bordered`, so corners come from `--br-grouped` and shared borders collapse the same way as any other `.group`. The selected tab is filled (`--tabs-selected-bg`, default `--color-bg-brand-primary-muted`) and keeps the indicator bar; under forced colours it uses `SelectedItem` / `SelectedItemText`. New CSS in all formats (css, bricks, tailwind).

Also fixed, all formats: vertical tab labels now start-align when the tab button is a centred flex box (the framework's bare-button base is one); `text-align` alone left them centred.

EmDash's Tabs block gets a matching "Tab style" setting in `@getvitops/emdash`.
