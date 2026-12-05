---
'@getvitops/core': minor
'@getvitops/generator': minor
'@getvitops/astro': minor
'@getvitops/emdash': minor
---

**Added the `.logo` primitive: one brand mark, an image and a name.** Placement-agnostic, so it works in a `.logos` row, a marquee, a banner, a tile or a footer.

- **CSS (`patterns/logo.css`, all formats):** `.logo` > `.logo__mark` + `.logo__name`. Stacked by default; `.logo--row`, `.logo--overlay` (name z-stacked on the mark), `.logo--name-first` (visual order only, DOM order never changes), `.logo--fill` (a wordmark takes its parent's width) and `.logo--tooltip` (name revealed on hover or focus; Escape dismisses it through `deferred.js`). A responsive row is the existing `sm-`/`md-`/`lg-flex-row` utility, so it follows the nearest container.
- **`@getvitops/astro`:** `<Logo name image nameDisplay layout rowFrom nameFirst fill height href />`. `name` is always required; `nameDisplay` (`visible` | `hidden` | `tooltip`) decides where the accessible name comes from so it is never read twice (`hidden` is for wordmarks: the alt is the name).
- **`@getvitops/emdash`:** new `vitops_logo` block. `vitops_logos` now renders each entry through `<Logo>` and gains a per-entry `nameDisplay` (default `hidden`, which is what image entries did before), a block-level name position and a responsive breakpoint.

**Migration:** none. Existing `vitops_logos` content renders as before; bare `img` and `.logos__name` markup keeps working. The only markup change is that a linked entry's `<a>` now carries `class="logo"`.

No consumer-facing change in `@getvitops/config`, `@getvitops/utils`, `@getvitops/cli` or `@getvitops/vite`.
