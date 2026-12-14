---
'@getvitops/astro': patch
---

Fix `vitopsPageCss()` and `vitopsPreloadElements()` hanging every page where their manifest is missing, as in `astro dev`. The middleware fetches its manifest from the site's own origin; a missing file made Astro render the 404 page through the same middleware, which then waited on the fetch it was answering. These fetches now carry an `x-vitops-subrequest` header and such requests pass straight through, so a missing manifest is a plain 404 and the page is served untransformed. Production builds, where the manifest is a static asset, were not affected. No CSS change. The `fetch` option of `vitopsPageCss()` now also receives a `RequestInit` as its second argument; a custom fetch should forward it.
