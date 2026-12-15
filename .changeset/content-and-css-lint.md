---
'@getvitops/cli': minor
'@getvitops/emdash': minor
'@getvitops/create': patch
---

**Lint what an agent or editor writes against the design system.** No CSS change.

`@getvitops/cli`:

- **New `vitops emdash lint-content --file <json> | --url <url>`** checks saved content (an entry, a content export or a seed) for: a `className` the framework does not define, a `style` variable the design system does not read, a literal colour in `style`, an HTML block that builds a pattern which has a block, a field that is mostly HTML blocks, and an HTML block with a large stylesheet. Warn-only: it always exits 0. `--json` prints `{ ok, issues }`.
- **`vitops lint` flags two more drifts, as suggestions** (they fail only under `--strict`): a `var(--name)` that neither the design system nor the site declares, and a literal colour (`#…`, `rgb()`, `oklch()`, …) in site CSS, a `<style>` block or a `style` attribute. Generated files are skipped. If your site runs `lint --strict`, replace literal colours with tokens (`vitops docs tokens color`) or mark a deliberate one with `/* vitops-lint-ignore */`.
- **`vitops lint` reads Astro's `class:list={[…]}`** (its string literals), so a typo there is no longer invisible.
- **`vitops lint` ends with a count of the escape hatches it saw** (style attributes, `<style>` blocks, site CSS files); `--json` carries it as `escapeHatches`.
- **`vitops docs tokens` lists the space scale** (`--space-*`) and every other variable the stylesheet declares, not only those with a config path.

`@getvitops/emdash`: exports `lintContent()`, the pure, Worker-safe check behind the command.

`@getvitops/create`: the EmDash template ships `src/site.css` (imported from the layout), and its layout and post page use space tokens instead of literal sizes.
