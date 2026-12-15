---
name: vitops-emdash-content-and-deploys
description: How content, caching and deploys fit together on this EmDash site — where each kind of data is the source of truth, how pages render on demand and are cached, how a publish reaches the live site with no deploy, and refreshing the stage database. Use for any deploy or build problem, stale or missing content, "my publish isn't live", scheduled posts, previews, 404s, cache purging, or refreshing stage from production.
---

# Content and deploys

## Where the truth lives

Truth runs a different direction per kind of data.

(`vitops.json` was `site.json` before the rename. A site that still has the old name fails its
deploy with the `git mv` to run; rename it and update the imports that name it.)

| Data                                                          | Truth                           | Moves by                                                                                                        |
| ------------------------------------------------------------- | ------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| Code, Astro pages, `vitops.json`, design system, seed, schema | git (`main`)                    | a feature branch and a PR into `main`, which deploys production                                                 |
| Content: entries, media, menus, settings                      | **production** D1/R2            | editors work there; drafts and "Publish changes" are the staging step                                           |
| Stage database (optional)                                     | a disposable copy of production | `vitops stage setup` creates it; the `site-sync-stage` workflow (`vitops emdash db`) refreshes it, one way only |

Production is the truth for content and for the schema. The optional stage site (`vitops setup
stage`, on `stage.<domain>` or `<name>-stage.<account>.workers.dev`) is where code and schema
changes are tried against real content. Never promote its content back. A sync refuses any target
not named `*-stage` (or `*-dev` on older sites), refuses when stage content changed since the last
sync (`force` discards it; a snapshot is taken first), and replays stage's own collections and
fields afterwards (additions only). It copies no sessions (they are in KV). Set
`EMDASH_PREVIEW_SECRET` on the stage worker, or production preview links would open drafts there.
The stage worker's cron trigger is dropped, so scheduled publishing can't be exercised on stage.

A site scaffolded before the prod-first layout has a `dev` branch, a `-dev` worker and a `promote`
workflow instead; the same rules apply with `dev` in place of `stage`.

## Rendering and freshness: on demand, cached at the edge

Public pages render on demand in the Worker and are cached at the edge. **A publish needs no
deploy**: it purges the cache tags of what changed, so the change is live on the next request. A
deploy ships code only.

- **Every public route sets its cache hint.** Use `loadEntryPage(Astro, 'pages', slug)` (single
  entry, rewrites a miss to `/404`) or `loadEntry(Astro, collection, slug)` (entry or `null`) from
  `@getvitops/emdash/astro`: each queries, tags the response and handles a miss in the one order that
  works, setting the hint before the miss so publishing a missing entry purges its cached 404. A
  route that lists entries (`getEmDashCollection`) passes that query's `cacheHint` to
  `setPageCache(Astro, cacheHint)` itself. A route that skips the hint is cached under its route
  rule's lifetime with no tags, so a publish does not reach it. Do not hand-set a long
  `Cache-Control` instead.
- **The cache is configured in one place.** `vitopsHosting()` returns `cache` (the provider:
  `cacheCloudflare()` on Workers, `memoryCache()` on Node) and `routeRules` (the lifetimes);
  `astro.config.mjs` passes both to `defineConfig`. The long `maxAge` only bounds staleness if a
  purge fails. `astro dev` never caches, so test caching against a production build. Astro's route
  cache is experimental: pin versions and check a deployed stage or production worker (`cf-cache-status`) after an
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
- **There is no cache warming.** The first visitor after a publish pays one on-demand render.
  `content:afterPublish` is not a place to warm it: EmDash runs that hook deferred from inside the
  publish handler and purges the tags after the handler returns (and a scheduled publish purges from
  the cron driver's `onPublished`), so a warm request from the hook can land before the purge and
  re-cache the stale page. A real warm step would sit after the purge, on both the REST and the
  scheduled path; nobody has measured a first-render cost worth that.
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
- **`robots.txt` is EmDash's, not `public/`'s.** EmDash serves `/robots.txt` from a route that
  follows the database's `staging` setting, so a stage worker is `Disallow: /` and production is not,
  from the same build. A `public/robots.txt` is served before any route and pins one answer into
  both workers, so `vitops()` writes none on an EmDash site and warns when one exists. Extra rules go
  in Settings → SEO → robots.txt. `vitops domain setup --check` fetches `/robots.txt` and the home
  page and warns when the config, the file and the robots meta disagree.
- **First deploy stops at `EMDASH_TARGET_FINGERPRINT`.** The migration step refuses a target nobody
  has confirmed. The preflight step before it fails early and prints the exact
  `gh variable set EMDASH_TARGET_FINGERPRINT --env <environment> --body <fingerprint>`; check that the
  account and database in the inspect step above it are the ones you expect before running it.
- Clear a stuck D1 migration lock with `vp exec emdash migrate --take-over-lock <id>` (needs
  `--expected-target-fingerprint` non-interactively).

## A second language

- **Turn it on.** Add the language to `site.locales` in `vitops.json`, for example
  `"fr": { "name": "Français" }`. Use the bare code (`fr`, not `fr-CA`): it becomes the URL prefix.
  Rebuild and deploy.
- **What visitors get:**
  - The default language stays at `/about`, and French is served at `/fr/a-propos`.
  - The header shows a language switcher.
  - Each page's `<html lang>`, the component text and the legal documents follow the URL.
- **Translate an entry.** Open the entry in the admin and use "Translate" in the Translations panel.
  Then edit the slug (`a-propos`), translate the text and publish.
- **Translate a menu.** Use Menus, then "Translate". Until a translation is published:
  - a French URL shows the English entry, marked `lang="en"`, with its canonical pointing at the
    English page;
  - a menu with no French copy shows the English one.
- **Footer legal links.** The legal documents need no entry: `/fr/confidentialite`, `/fr/conditions-utilisation`,
  `/fr/temoins` and `/fr/accessibilite` exist as soon as French is in `site.locales`. Point the French
  copy of the `footer-legal` menu at those paths.
- **Checks.** The French legal text and component strings were written by the toolkit. Have a fluent
  reader check them before launch, and review each legal document per language under Legal pages.

## Posts

- **Where they live.** The `posts` collection (title, excerpt, featured image, content; a
  `category` taxonomy; bylines from the editor's side panel). A post is served at
  `/posts/<slug>`, and the archive of the newest 48 at `/posts`. On a bilingual site the French
  ones are at `/fr/posts/…`, from each post's translation.
- **A list on a page.** Place a `vitops_posts` block ("Latest posts") rather than linking to the
  archive. It can narrow to one category.
- **What the post page emits.** `og:type` article and a `BlogPosting` with `datePublished`,
  `dateModified` and `author` (the bylines), from `postDetails()`. The header shows the category,
  the excerpt as a lead, the bylines and the date; an edit on a later day adds "Updated".
- **A site scaffolded before posts.** Copy `src/pages/[...lang]/posts/` and
  `src/layouts/Layout.astro` from a fresh scaffold, then add the `posts` collection and the
  `category` taxonomy in the admin (or from the template's `seed/seed.json`). Seeding a live
  database again is not needed.

## Legal pages and the audit

- `/privacy`, `/terms`, `/cookies` and `/accessibility` are generated from `vitops.json`'s
  `organization` and `site.legal` on every request: there is nothing to paste. Fix a wrong policy by
  correcting the config. An EmDash page at the same slug replaces the generated one.
- Each shows a review notice until an admin marks it reviewed under **Legal pages** in the admin;
  editing the config so the text changes takes the mark off. Never mark one reviewed on a client's
  behalf: the point is that a person has read it.
- `vitops audit` needs optional packages and a browser, checked before it starts a server:
  `vp add -D @axe-core/playwright lighthouse && vp exec playwright install chromium`
  (`playwright` itself is already a devDependency). Its page list is the built sitemap, then the
  seed's menus.
