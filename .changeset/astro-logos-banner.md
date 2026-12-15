---
'@getvitops/astro': minor
'@getvitops/emdash': patch
---

Two more `@getvitops/astro` components that the EmDash blocks already rendered:

- `<Logos logos={[{ name, image, href, nameDisplay }]} label grayscale height layout rowFrom kicker note link />` (`@getvitops/astro/components/Logos.astro`): a still row of partner marks on `.logos`.
- `<Banner message tone dismissible />` (`@getvitops/astro/components/Banner.astro`): a `.banner` announcement. When dismissible, it is wrapped in `<wc-dismissable>` with a close button.

`vitops_logos` and `vitops_banner` now render through them, and their markup does not change.
