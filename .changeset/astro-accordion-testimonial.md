---
'@getvitops/astro': minor
'@getvitops/emdash': patch
---

`@getvitops/astro` adds `<Accordion>`, `<Testimonial>` and `<TextBody>`, the markup the `vitops_accordion`, `vitops_testimonial` and rich-body blocks render, so a hand-written Astro page gets the same output. `inline-text.ts` now also exports `bodyBlocks()` and `bodyPlainText()`. No CSS change.

`@getvitops/emdash`: those blocks are now thin adapters over the new components. The rendered markup is unchanged.
