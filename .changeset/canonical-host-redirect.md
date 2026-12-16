---
'@getvitops/utils': minor
'@getvitops/cli': minor
'@getvitops/generator': minor
'@getvitops/create': patch
---

**`vitops domain setup` redirects the www/apex twin and plain HTTP to the canonical host** with a Cloudflare Redirect Rule. No CSS change; all formats unaffected.

`site.domains.canonical` is now also the site's primary hostname: write `https://example.com` (the apex, the default the templates use) or `https://www.example.com`. Once the site is live on it (the custom-domain route deployed and `site.environments.production.onDomain` true), `domain setup` adds one Redirect Rule so `http(s)://www.example.com` and `http://example.com` answer 301 to `https://example.com`, path and query kept, matching the `<link rel="canonical">` the site already prints. Choosing `www` reverses it. A canonical on any other subdomain gets only the HTTP-to-HTTPS redirect.

- **It only adds or patches its own rule** (`ref: vitops_canonical_host`) and never replaces the zone's redirect ruleset, so redirects made in the Cloudflare dashboard are kept. It warns when another rule names the same hosts.
- **The twin host needs proxied traffic.** With no address records it gets a proxied `AAAA 100::` placeholder; with DNS-only records the step is blocked and the records are left alone.
- **Changing the canonical host warns.** When the previous canonical (from the existing rule, or from probing the live hosts) is the other one, it says rankings can dip while Google moves its signals and how to keep the old one.
- **`domain check` exits 1** when the rule or the placeholder is missing on a live site.
- **Token:** the session token minted from `VITOPS_CF_BOOTSTRAP_TOKEN` now includes Zone > Single Redirect > Edit. A `CLOUDFLARE_API_TOKEN` used instead needs it too, or the step reports blocked.

`@getvitops/generator`: `validateConfig` now rejects a `site.domains.canonical` that is not `https:` or has a path, query or port. **Migration:** change an `http://` canonical to `https://`, and remove any path (`https://example.com/en` becomes `https://example.com`).

`@getvitops/create`: `SETUP.html` and the setup skill gain the redirect step after cutover.
