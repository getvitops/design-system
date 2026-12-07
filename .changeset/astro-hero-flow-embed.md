---
'@getvitops/astro': minor
'@getvitops/emdash': patch
---

`@getvitops/astro` adds `<Hero>`, `<Flow>`, `<Embed>` and `<ActionLink>`, the markup the `vitops_hero`, `vitops_flow`, `vitops_embed` and `vitops_actionLink` blocks render, so a hand-written Astro page gets the same output. `<Hero>` takes its image in a `media` slot. `<Embed>` keeps the consent gate: the iframe never gets a live `src`, and `resolveEmbed()` (now exported from `@getvitops/astro/components/embed.ts`) refuses any address outside the provider's own hosts. `inline-text.ts` also exports `accentRuns()`. No CSS change.

`@getvitops/emdash`: those four blocks are now thin adapters over the new components. The markup is the same apart from the order of classes and inline styles on the root element. `blocks/embed.ts` re-exports `resolveEmbed` from its new home.
