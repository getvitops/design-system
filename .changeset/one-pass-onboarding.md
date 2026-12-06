---
'@getvitops/utils': minor
'@getvitops/cli': minor
'@getvitops/create': minor
'@getvitops/generator': patch
'@getvitops/astro': patch
'@getvitops/core': patch
'@getvitops/vite': patch
'@getvitops/config': patch
---

**Onboarding a site is one command, with credentials minted instead of pasted.** (No CSS change; all formats unaffected.)

**`@getvitops/cli`.** Set `VITOPS_CF_BOOTSTRAP_TOKEN` to a Cloudflare token whose only permission is "API Tokens: Edit" and every command that writes to Cloudflare mints a one-hour token with every scope it needs, uses it as `CLOUDFLARE_API_TOKEN` (so `wrangler login` is no longer required) and revokes it when the run ends, including on a failed exit. `vitops setup hosting` uses the same token to mint the CI token (Workers, D1 and R2 edit, plus zone read, routes and email-sending read once the zone exists) and stores it as the `CLOUDFLARE_API_TOKEN` repo secret; `--refresh-token` mints it again after the zone arrives. Without a bootstrap token nothing changes: an existing `CLOUDFLARE_API_TOKEN` is used and the CI token step stays `blocked`, now naming both ways out. Repo secrets are passed to `gh` on stdin, not argv.

`vitops setup all` now runs repo, hosting, Turnstile, sender email, CRM, search, ads and a domain check in one pass, each as its own process so one failure cannot stop the rest. A step that is waiting for something that arrives later (the client's zone joining the account, the first deploy) is the new **`deferred`** outcome: it never blocks, the run exits 0, the summary lists each with what releases it, and rerunning resumes. This matters when we take over a client whose site still lives on its domain. New: `vitops setup email`, `vitops setup crm`, and `vitops crm connect`.

`vitops crm connect --provider bigin|jobber|hubspot` signs the client's CRM in (Zoho Bigin and Jobber through a browser redirect to `127.0.0.1:8976` against the agency's own OAuth app; HubSpot from a private-app token) and writes the credentials as Worker secrets to production and, when it exists, stage. `--check` reports which secrets each worker holds. The OAuth scopes in `CRM_SCOPES` have not been exercised against a live account; verify them when the agency apps are created.

`vitops setup turnstile` writes the widget secret to every worker the site has, instead of only the one `wrangler` happened to target, and extends an existing widget that lacks a hostname (hostnames are only ever added) instead of telling you to edit it in the dashboard. `vitops email setup --write-from` proposes `noreply@send.<domain>` for a site with no sender, onboards it and writes `site.notifications.email.from`, which the template's magic-link sender now reads too. `setup domain` judges robots as the site will actually serve it, so a site still on its default host is no longer reported as indexable.

**`@getvitops/utils`.** New in `./hosting`: `planToken`, `mintToken`, `revokeToken`, `listPermissionGroups` (Cloudflare token minting; a permission group Cloudflare no longer names that way is reported, not guessed), `putWorkerSecret(s)`, `listWorkerSecretNames`, `deferredSteps`, `patchEmailFrom`, `patchCrm`. `StepAction` gains `deferred` in the hosting and email planners; `findZoneForHost` reports `absent: true` for a zone that is simply not in the account. `./turnstile` gains `addWidgetDomains` and an `update` plan step. `./email` gains `proposeSender`. `ExecImpl` accepts an `input` for stdin.

**`@getvitops/create`.** The EmDash template's `cloudflareEmail({ from })` reads `site.notifications.email.from` from `vitops.json`. `SETUP.html` and the `setup` skill describe the one-pass flow, minted tokens and the `deferred` outcome.

**`@getvitops/generator`, `@getvitops/astro`, `@getvitops/core`, `@getvitops/vite`, `@getvitops/config`.** No consumer-facing change in these packages.
