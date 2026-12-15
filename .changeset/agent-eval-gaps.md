---
'@getvitops/core': minor
'@getvitops/astro': minor
'@getvitops/emdash': minor
'@getvitops/create': patch
---

Three gaps found by running page-building prompts through an agent against a scaffolded site.

- **Pricing says which plan is recommended (astro, emdash, core: all formats).** A featured plan was only styled differently, so nothing told a screen-reader or colour-blind visitor which plan was recommended. A featured plan's heading now carries a screen-reader-only "(recommended)" (translated). Plans also take an optional `badge` ("Most popular"), shown above the name as a `.badge` in a new `.pricing-card__badge`; with a badge, the hidden text is dropped. `vitops_pricing` gains a **Badge** field per plan, empty by default: no plan shows a badge until an editor writes one.
- **`.media--reverse` and `.media--stack` (core: all formats).** `--reverse` puts the figure at the inline end (alternate it for a zig-zag list). `--stack` drops the body below the figure when both do not fit, with no breakpoint (`--media-body-min`, default 20rem). Together, the figure still sits on top once stacked.
- **Placeholder images content can name (create).** The emdash template also ships its wireframe placeholders under `public/placeholder/`, so seed content and block image fields can use `/placeholder/wireframe-600x400.svg`. The `src/assets/placeholder/` copies stay, for templates to import. Existing sites can copy the folder in.
