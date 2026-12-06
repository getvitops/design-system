---
'@getvitops/emdash': minor
'@getvitops/skills': patch
---

**Callout and stats sizes are named fields instead of CSS in the `style` box.** `vitops_callout` gains **Text width** (`comfortable`, `narrow`) and **Heading size** (`large`, `medium`); `vitops_stats` gains **Figure size** (`large`, `medium`) and **Widest a single card may grow** (`narrow`, `medium`). Each maps to the custom property the pattern already read (`--callout-text-measure`, `--callout-title-size`, `--stats-figure-size`, `--stats-max-inline-size`), so the rendered CSS is the same as the old recipe. A `style` value still wins over them. The `emdash-building-pages` recipes now point at the fields.

No pattern CSS changed, so no format is affected.
