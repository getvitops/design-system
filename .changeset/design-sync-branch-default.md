---
'@getvitops/emdash': patch
'@getvitops/create': patch
'@getvitops/config': patch
'@getvitops/generator': patch
'@getvitops/core': patch
'@getvitops/utils': patch
'@getvitops/cli': patch
'@getvitops/vite': patch
'@getvitops/astro': patch
---

**The design-system editor's git sync no longer targets a `dev` branch a prod-first site doesn't have.** With no `site.deployment.branch`, the sync committed to `dev`, which only exists on the older `dev → main` flow, so every client edit on a prod-first site warned "sync failed". It now commits to `dev` when `site.environments.dev` exists and to `main` otherwise; an explicit `site.deployment.branch` still wins. Only a worker built for `production` commits now: `designSystemEditor` takes a `siteEnv` (the scaffold passes `VITOPS_SITE_ENV`), and a stage worker keeps an edit live there with a warning instead of pushing a rehearsal edit to `main`. A site scaffolded earlier passes no `siteEnv` and behaves as before. (`@getvitops/emdash` and the `site.deployment.branch` description in `@getvitops/config`; no CSS change. No consumer-facing change in core, generator, utils, cli, vite or astro, which are bumped only by the fixed group.)

**`loadEntry` and `loadEntryPage` now type `entry.data` per collection.** Both resolved the collection to `string`, which made `entry.data` `unknown`, so a scaffolded route reading `page.data.title` failed `astro check`. They are generic over the collection name again, as a direct `getEmDashEntry('pages', …)` call is.

**`generate()` no longer rewrites an output file whose content is unchanged.** A dev server watches the output directory, and rewriting every legal document on startup fired change events that made Astro's dev server restart mid-startup, which on some runs left `vitops emdash prepare-db` waiting until its timeout. (`@getvitops/generator`; no CSS change.)
