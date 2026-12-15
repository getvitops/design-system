---
'@getvitops/emdash': minor
'@getvitops/create': patch
---

`vitops_section` has a `flat` layout. It renders the band (tone, backdrop, spacing, attach) with no `.centered` column and no `.section__inner`, so a hero or cards in its body are not wrapped twice. The head, if there is one, stays in the reading column, and `width` and `stack` have no effect.

No CSS change. The EmDash template's seed lists the new option. A site applies the new option list by adding `flat` to the section's Layout field in the admin, or by reseeding its block types.
