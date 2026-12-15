---
'@getvitops/create': patch
---

**Templates move to current dependencies.** Both templates: `astro` ^7.5.1, `vite-plus` ^1.10.0 with `vite: npm:@voidzero-dev/vite-plus-core@^8.4.2000`, `wrangler` ^4.173.1, `playwright` ^1.66.0, `skills` ^1.10.1 and pnpm 12.29.0 (`packageManager` and `devEngines`). The emdash template also takes `@astrojs/cloudflare` ^14.4.11, `@astrojs/react` ^7.1.10 and `@cloudflare/workers-types` ^5.20261210.1.

`@astrojs/cloudflare` stays on 14: version 15 replaces `wrangler.jsonc` with `cloudflare.config.ts` and deploys with the `cf` CLI, which the toolchain and EmDash do not support yet. TypeScript stays on ^6 because `@astrojs/check` (`astro check`) does not accept TypeScript 7.

**Existing sites:** bump the same ranges. Change `vite` and `vite-plus` together, and in the site's `pnpm-workspace.yaml` catalog if it has one; bumping only one leaves a mismatched pair. Playwright 1.66 downloads a new browser on first use (`npx playwright install chromium`). No pattern CSS changes (no format affected).
