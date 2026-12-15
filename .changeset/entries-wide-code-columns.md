---
'@getvitops/core': patch
---

**`<wc-entries>`: the wide table no longer collapses code-only columns to one character (all formats).** Inline `<code>` uses `overflow-wrap: anywhere`, which shrinks its min-content to a single character, and the generated `.entries__table` sizes its columns from min-content: a column holding only code (the row titles, file paths) was squeezed to one character a line while a prose column took the room. In wide mode the row titles no longer wrap, every other column has a floor (`--entries-column-min`, default `6em`), and the wide projection scroller now scrolls instead of overflowing the page if the floors don't fit. No markup or config change needed.
