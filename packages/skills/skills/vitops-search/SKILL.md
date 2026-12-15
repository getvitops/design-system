---
name: vitops-search
description: Use when onboarding a site into Google Search Console, verifying a domain, notifying search engines after a deploy, fixing a sitemap or robots.txt, or when someone asks how to get Google to re-index a page. What the toolchain can and cannot do about indexing.
---

# Search Console and deploy notification

Read `vp exec vitops docs search` and `vp exec vitops docs config site.seo` for the detail.

## Be accurate about what is possible

**Google has no API that requests indexing.** The Search Console button is not exposed anywhere,
URL Inspection is read-only, and the sitemap ping endpoint was removed in 2023. Never tell anyone
the toolchain makes Google re-index faster; it automates the sanctioned steps and makes the result
visible. Google's **Indexing API is deliberately not wired**: it is scoped to `JobPosting` and
`BroadcastEvent`, and using it for ordinary pages violates its terms. Don't suggest it.

## `vitops search setup` and `vitops search check`

Onboards every domain in `site.searchConsole` as a domain property: ensures the apex verification
TXT in Cloudflare, verifies ownership (DNS_TXT, retried while DNS propagates; a still-unverified
domain is PENDING, not failed), adds the `sc-domain:` property, and adds any `delegatedOwners`.
Idempotent; `search check` reports drift without changing anything. DNS is only ever created,
never edited or deleted. Credentials come from the environment (`CLOUDFLARE_API_TOKEN`, and
`VITOPS_GOOGLE_CLIENT_ID`/`_CLIENT_SECRET`/`_REFRESH_TOKEN` or an ADC login), never the config.
Granting a Google Group Full-User access has no API: it is a reminder, so never say the tool did it.
`vitops setup` runs this step when `site.searchConsole` is set.

## `vitops search notify`

Runs after a deploy, from `site.seo.indexing`. Run `--dry` first: it prints the plan and makes no
requests. It resubmits the sitemap through the Search Console API, pings **IndexNow** (Bing,
Yandex, Naver, Seznam, Yep; not Google), and `--check` asks Google whether
`seo.indexing.priorityUrls` are indexed, exiting 1 if not. An environment whose robots policy says
`noindex` is refused.

Two things decide whether it works at all:

- **The sitemap needs real per-page `<lastmod>`.** Plain Astro: wire `gitLastmod()` from
  `@getvitops/astro` into the `sitemap` option. An EmDash site dates CMS entries itself, and
  `vitops({ sitemap })` writes a git-dated `pages-sitemap.xml` for `src/pages` routes only; never
  override EmDash's `/sitemap.xml`. Without dates only added and removed pages are detectable,
  never an edit.
- **`.vitops/` must persist between runs** (a CI cache), or every run submits everything.

`vitops robots` renders `robots.txt` from the same environment directive the `noindex` gate reads.
