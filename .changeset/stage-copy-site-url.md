---
'@getvitops/utils': minor
'@getvitops/cli': minor
'@getvitops/create': patch
---

**`@getvitops/cli`: a stage or dev copy no longer locks editors out.** `vitops emdash db copy --target stage|dev` (and so `vitops setup stage` and the sync workflows) copied production's EmDash **Site URL** settings verbatim, so the stage site's magic-link, invite and recovery emails linked to production, while production's passkeys never work on the stage address: nobody could sign in. After importing, the copy now points `site:url` and `emdash:site_url` at the target environment's address from `site.environments.<stage|dev>` in `vitops.json`, or deletes them when the config names no address, so EmDash uses the address the request arrives on. Production is never a copy target, so it is never touched. `--target rehearse` is unchanged.

Existing stage site that is locked out now: rerun the copy, or fix it in place without copying again (rewrite to its address, or delete so the request's address is used):

```sh
npx wrangler d1 execute <name>-stage --remote --command "DELETE FROM options WHERE name IN ('site:url', 'emdash:site_url');"
```

Then sign in on stage with a magic link and register a passkey there; production's passkeys are bound to production's address.

**`@getvitops/utils`:** `siteUrlSql()` and `SITE_URL_OPTIONS` in `./hosting`; `planD1Copy()` takes `targetOrigin` and the plan carries `siteUrl`. **`@getvitops/create`:** the template's `astro.config.mjs` comment explains why `emdash({ siteUrl })` stays unset. No pattern CSS changes (no format affected).
