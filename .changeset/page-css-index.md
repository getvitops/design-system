---
'@getvitops/utils': minor
---

**Per-page CSS filter: `compileIndex()` and `filterCss()` in `@getvitops/utils/purge`, plus a Worker-safe `@getvitops/utils/purge/page` entry.** The existing purge runs once after the build and only helps prerendered pages. `compileIndex(css, extraTokens?)` (Node, postcss) parses a stylesheet once into a compact index: an ordered rule tree where each rule carries the tokens a page needs for it to matter, with the safelist and dynamic attributes baked in. `collectTokens(html)` and `filterCss(index, tokens)` (no Node builtins, no parser) then print only the rules one rendered page can match, in under a millisecond on the sites measured, so the filter can run in a Worker on a cache miss. Matching follows PurgeCSS (one flat token set), keeps whole any rule it cannot reason about, and never drops a rule PurgeCSS keeps on the real pages tested. Nothing consumes it yet; the Astro middleware and the core/patterns split come next.

`@getvitops/utils` gains `postcss` and `postcss-selector-parser` as dependencies.
