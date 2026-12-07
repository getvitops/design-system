---
'@getvitops/astro': minor
'@getvitops/emdash': patch
---

Two more `@getvitops/astro` components that the EmDash blocks already rendered:

- `<Pricing plans={[{ name, price, period, yearly, note, features, cta: { label, href }, featured }]} />` (`@getvitops/astro/components/Pricing.astro`): plan cards on the `.pricing-grid` subgrid.
- `<Badges items={[{ label, icon, href, class, style }]} kind="badge|tag" />` (`@getvitops/astro/components/Badges.astro`): a `.cluster` row of labels, each with its own tone.

`vitops_pricing` and `vitops_badges` now render through them, and their markup does not change. `<InlineText>` is listed under the `link` pattern in `vitops docs components`.
