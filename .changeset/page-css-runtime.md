---
'@getvitops/utils': minor
'@getvitops/astro': minor
'@getvitops/create': minor
---

Per-page CSS for on-demand pages (tailwind format only). The build now splits the design-system stylesheet into a shared core file (theme, base, utilities, layout patterns) and an index of the remaining pattern rules, and writes `/_vitops/page-css/manifest.json` (`css.pageCss`, on by default; `VITOPS_PAGE_CSS=0` turns it off). The new `vitopsPageCss()` middleware from `@getvitops/astro/middleware` uses them to replace the render-blocking sheet with the core plus an inline `<style>` holding only the pattern rules the rendered page can match. By default the full sheet still loads, without blocking, at the end of the body as a safety net; pass `{ safetyNet: false }` to drop it once your pages are checked.

Nothing changes on a page until the site adds the middleware. The emdash template now does. Existing EmDash sites: add `vitopsPageCss()` to the `sequence(...)` in `src/middleware.ts`, after `designSavePurge()`. The EmDash admin, pages that mount the theme editor, and `astro dev` are left as they were.

`@getvitops/utils/purge` adds `buildPageCss()`, `applyPageCss()`, `linkedSheets()` and `PAGE_CSS_MANIFEST` (the last three are also in the Worker-safe `@getvitops/utils/purge/page`).
