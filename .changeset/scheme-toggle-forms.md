---
'@getvitops/core': minor
'@getvitops/generator': minor
---

`<wc-color-scheme-toggle>` can be a dropdown, and can drop its text, so it fits a phone header.

- **`variant`**: `group` (default, the segmented buttons as before), `menu` (a dropdown) or `auto` (dropdown while the nearest container is narrower than 30rem, the group above, the same hand-over `<SiteNav>` tiers use; move it with `display` on `::part(group)` / `::part(menu)`). The dropdown is a native `<select>` over an icon trigger, so phones get their own picker and keyboards get arrow keys. Chromium's picker also shows an icon per option; other engines show their plain native picker.
- **`labels`**: `auto` (default, text from 400px as before), `visible` or `hidden` (icons only).
- **Fixed:** below 400px the button text was `display: none`, which left the buttons with no accessible name. It is now visually hidden instead, so it still names the button; `labels="hidden"` also adds a `title`.
- The pre-upgrade reserved box has a size for each form (`--color-scheme-toggle-reserve-inline` still overrides). All formats (the rule lives in `patterns/color-scheme-toggle.css`).
- The Bricks element exposes both options, and the EmDash template header now uses `variant="auto"`.

Defaults reproduce the previous output. No consumer-facing change in the other packages of the fixed group.
