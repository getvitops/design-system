---
name: emdash-content-and-deploys
description: How content, caching and deploys fit together on this EmDash site — where each kind of data is the source of truth, how pages render on demand and are cached, how a publish reaches the live site with no deploy, and refreshing the dev database. Use for any deploy or build problem, stale or missing content, "my publish isn't live", scheduled posts, previews, 404s, cache purging, or refreshing dev from prod.
---

# Content and deploys

## Where the truth lives

Truth runs a different direction per kind of data.

(`vitops.json` was `site.json` before the rename. A site that still has the old name fails its
deploy with the `git mv` to run; rename it and update the imports that name it.)

| Data                                                          | Truth                                        | Moves by                                                                                                                 |
| ------------------------------------------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Code, Astro pages, `vitops.json`, design system, seed, schema | git (`dev`)                                  | promote `dev → main`                                                                                                     |
| Content: entries, media, menus, settings                      | **production** D1/R2                         | editors work there; drafts and "Publish changes" are the staging step                                                    |
| Dev database                                                  | staging site, starts as a copy of production | the `site-sync-dev` workflow (`vitops emdash db`), one way only; keeps dev's schema, refuses to overwrite edited content |

The dev site is where code and schema changes are developed against real content. Never promote
its content back. A sync refuses any target not named `*-dev`, refuses when dev content changed
since the last sync (`force` discards it; a snapshot is taken first), and replays dev's own
collections and fields afterwards (additions only). **Promote never touches dev**: it rehearses
core migrations on a throwaway copy of production (`<db>-rehearse-<run id>`), deletes it, and
puts a schema diff in the PR. It copies no sessions (they are in KV). Set `EMDASH_PREVIEW_SECRET` on the dev worker, or prod preview
links would open drafts there. The dev worker's cron trigger is dropped, so scheduled publishing
can't be exercised on dev.

## Rendering and freshness: on demand, cached at the edge

Public pages render on demand in the Worker and are cached at the edge. **A publish needs no
deploy**: it purges the cache tags of what changed, so the change is live on the next request. A
deploy ships code only.

- **Every public route sets its cache hint.** `index.astro`, `[...slug].astro` and
  `landings/[slug].astro` call `setPageCache(Astro, cacheHint)` (from `@getvitops/emdash/astro`)
  with the `cacheHint` their EmDash query returned (`getEmDashEntry`, `getEmDashCollection`), before
  handling a miss so publishing a missing entry purges its cached 404. A route that skips it is
  cached under its route rule's lifetime with no tags, so a publish does not reach it. Do not
  hand-set a long `Cache-Control` instead.
- **The cache is configured in one place.** `vitopsHosting()` returns `cache` (the provider:
  `cacheCloudflare()` on Workers, `memoryCache()` on Node) and `routeRules` (the lifetimes);
  `astro.config.mjs` passes both to `defineConfig`. The long `maxAge` only bounds staleness if a
  purge fails. `astro dev` never caches, so test caching against a production build. Astro's route
  cache is experimental: pin versions and check a deployed `-dev` worker (`cf-cache-status`) after an
  upgrade.
- **What purges what.**
  - Publishing, editing or deleting an entry: EmDash invalidates its tags (the entry, its
    collection, menus that link to it).
  - A widget or widget-area save: EmDash invalidates the area's tag, which `VitopsWidgetArea` (and so
    the `vitops_widgetArea` block) puts on every page that renders it.
  - A design-system editor save: every page carries the `design` tag and the site's
    `designSavePurge()` middleware (`src/middleware.ts`) invalidates it after a successful save, and
    the `ds-overrides` style is `html:root{…}` so an editor's value beats a token the site restates
    in its own `:root`.
- **Don't prerender a public route.** `export const prerender = true` and `getStaticPaths` freeze
  widget areas, the design-system override and content at build time and bring back "a publish needs
  a rebuild". The scaffold ships none; `404.astro` is on demand so content routes can
  `Astro.rewrite('/404')` to it.
- **No build-time content pull.** Nothing reads production's database at build, so there is no
  `pull-content` or `prepare-local-db` step. (A site scaffolded before the move to on-demand
  rendering may still have them; the reusable workflows run them only when the script exists.
  Remove them, the `prerender` exports and `getStaticPaths`, and add `cache` / `routeRules` and
  `src/middleware.ts` to move such a site over.) `vitops emdash build` still fails the build for a
  block with no renderer, and runs `check-prerender` only if the build wrote pages.
- **Scheduled publishes.** The Worker cron trigger in `wrangler.jsonc` (every minute) is what makes
  content scheduled in the admin publish, and what runs plugin cron and maintenance. Keep it. A
  scheduled publish goes through EmDash's normal publish path, so it purges like any other.
- **Drafts, previews and editors.** A `?_preview=` link, an edit view and anything rendered for a
  signed-in user bypass the route cache (EmDash does this itself). The cache key ignores cookies, so
  an editor browsing the public site is usually served the cached anonymous page; the template sets
  `toolbar: 'client'` on `emdash()` so the edit pill still shows, and the edit view loads from an
  `?_edit` URL that is never cached. Keep it while route caching is on.
- **Fresh per request.** A page that must be personalised opts out with `Astro.cache.set(false)`, or
  reads the data client-side. Don't put per-visitor content in a cached page.
- **Unknown URLs.** A slug with no entry is `Astro.rewrite('/404')` after the cache hint is set, so
  the cached 404 is purged when that entry is published. A cached 404 lives at most 60 seconds.
- **Security headers.** `public/_headers` reaches only static assets. `src/middleware.ts` applies its
  `/*` rules to pages the Worker renders (`vitopsHeaders`), skipping the admin. See `vitops-csp`.

## Sitemap lists `/pages/<slug>`

A collection with no `urlPattern` is listed as `/<collection>/<slug>`, so the sitemap would send
search engines to 404s while the site serves `/<slug>`. The check that used to warn about this ran over prerendered pages, so on an on-demand site look at
`/sitemap.xml` yourself after adding a collection. Set the pattern on the collection (the seed's
`urlPattern`, or Content types in the admin); a database made before the seed set it needs the admin fix.

## EmDash 1.x behaviours

- Passkeys are bound to the hostname they were created on. After a domain cutover use **Settings →
  General → Change domain**, then **Continue on**.
- Link entries by `entry.data.slug`, never `entry.id` (multilingual sites prefix `id` with a locale).
- Submit `/sitemap.xml` to search engines, not a per-collection sitemap.
- **Sitemaps and `<lastmod>`.** EmDash's `/sitemap.xml` dates every CMS entry from `updated_at` but
  cannot list `src/pages` routes, and has no hook to add them. Don't write a `src/pages/sitemap.xml.ts`
  to fix that: it replaces the whole index and drops those dates. Set `vitops({ sitemap: { exclude:
  ['/'] } })` (the template does): a build then writes `public/pages-sitemap.xml` for the routes
  outside the CMS with git dates, and nothing when there are none. `vitops search notify` finds both and
  prints why each is submitted. Needs a full git clone in CI (`fetch-depth: 0`). A second `Sitemap:`
  line can go in Settings → SEO → robots.txt; EmDash only appends its own when none is present.
- Clear a stuck D1 migration lock with `vp exec emdash migrate --take-over-lock <id>` (needs
  `--expected-target-fingerprint` non-interactively).

## Legal pages and the audit

- The sample `/terms` and `/privacy` pages are short placeholders. To replace them, fill in
  `vitops.json`'s `organization`/`site.legal`, run
  `vp exec vitops legal --format portable-text --out ./legal`, and paste each document into the page
  in the admin. The output still needs review before launch.
- `vitops audit` needs optional packages and a browser, checked before it starts a server:
  `vp add -D @axe-core/playwright lighthouse && vp exec playwright install chromium`
  (`playwright` itself is already a devDependency). Its page list is the built sitemap, then the
  seed's menus.
