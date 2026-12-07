---
'@getvitops/core': minor
'@getvitops/emdash': minor
---

A sub-navigation bar.

**`@getvitops/emdash`:**

- `vitops_nav` gains the layout "Sub-navigation bar": the block's heading becomes the section name inside a `<nav class="subnav">`, followed by the menu's top-level links in a row.
- A new "last link at the far end" toggle pushes a call to action to the right.
- On a bilingual site, `vitops_nav` now reads the page's language copy of its menu, falling back to the default language's.

**`@getvitops/core`** (CSS, all formats):

- New `.subnav` and `.subnav--end`.
- Fix: `.navlist` items no longer take `.rhythm`'s `li + li` top margin. In an inline navlist inside a rhythm flow, every link after the first used to sit a few pixels lower.
