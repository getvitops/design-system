---
'@getvitops/core': minor
'@getvitops/astro': minor
'@getvitops/emdash': minor
---

A comparison table: options as columns, features as rows.

**`@getvitops/astro`:** new `<ComparisonTable columns={[corner, …options]} rows={[{ label, cells }]} />` (`@getvitops/astro/components/ComparisonTable.astro`):

- Features are row headers (`<th scope="row">`).
- A yes/no cell (`yes`, `✓`, `oui`, `no`, `-`, `non`) becomes a decorative mark with "Included" / "Not included" (French: "Inclus" / "Non inclus") read to screen readers.
- `highlight={n}` emphasises one option and names it "recommended" for screen readers.
- `bordered` and `striped` use the existing table variants.
- It sits in a `.table-wrapper`, so a wide table scrolls sideways.

**`@getvitops/emdash`:** new `vitops_comparison` block. The column headings are one per line, and each row's values are separated by `|`.

**`@getvitops/core`** (CSS, all formats):

- `.table--comparison` centres the option columns.
- `[data-highlight]` tints a column (`--table-highlight-bg`).
- `.table__mark--yes` / `--no` style the marks (`--table-yes-color`).
- A row header (`<th>` in `<tbody>`) now gets the same padding and row line as the cells beside it. Before, it had none.
