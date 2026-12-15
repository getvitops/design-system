---
'@getvitops/core': patch
'@getvitops/utils': patch
'@getvitops/generator': patch
'@getvitops/emdash': patch
---

Dependency refresh. **No pattern CSS changes and no colour changes (no format affected):** the generated CSS and tokens are byte-identical before and after, for both the css and tailwind formats.

- **`@getvitops/core`**: the bundled CSS anchor positioning polyfill moves to `@oddbird/css-anchor-positioning` 0.10.2. It is loaded only on browsers without native anchor positioning, and now also handles constructed stylesheets, shadow roots and fixed-position elements. The web components' inline styles are minified by cssnano 10, which writes the same rules shorter (`#0000` for `transparent`, merged selectors and shorthands).
- **`@getvitops/utils`**: colour maths moves to `colorjs.io` 0.7 (from 0.5), and `sharp`, `postcss` and `postcss-selector-parser` move to their latest minor or patch releases. A colour with no hue still maps to hue 0, as before.
- **`@getvitops/generator`**: `@iconify/utils` 3.1.8.
- **`@getvitops/emdash`**: `sanitize-html` 2.18.

No code changes are needed in a site.
