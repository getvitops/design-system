# CI/CD

Moved out of AGENTS.md so the root file stays small. Read this before changing the area; the root file keeps only the cross-package rules.

Two unrelated deploy stories live in this repo, and they must not be confused:

- **This repo's own theme deploy** (`lib/deploy.ts`, below) — rsync/symlink of the Bricks
  theme `dist/`. Unrelated to everything in this section.
- **The `dev → main` model** for the static template and older sites this toolchain builds — this repo's own docs
  site (`site/`) and every `@getvitops/create` template — described here. **Partly adopted in
  this repo's own remote:** `origin/dev` exists and carries the reusable workflows
  (`site-*.yml`, `deploy-dev.yml`, `deploy-prod.yml`, …), but `origin/main` does not have them
  until the next `dev → main` promote lands. Check `git branch -a` / each branch's own workflow
  files before assuming either is live.

**Prod-first (the `emdash` template, and the direction for new sites).** One `main` branch deploys
one **production** worker, with no build in the content path: pages render on demand and are cached
at the edge, so an EmDash publish is live on the next request. Production starts on its own
`<name>.<account>.workers.dev` hostname and gets the client's domain at cutover. An optional
**stage** worker (`vitops stage setup`) is pulled from production onto `stage.<domain>` (or
`<name>-stage.<account>.workers.dev`), with its own D1, R2, `stage` branch and `stage` GitHub
Environment. There is no `dev` branch, no `promote` and no `backmerge`: production is the truth for
content and for the schema, and stage is a disposable copy of it.

- **Domains are future targets.** A client's domain often still serves the site we are replacing, so
  `site.environments.<env>.url` records where the environment is _going_ and `defaultUrl` (written by
  `hosting setup` / `stage setup`) where it _is_. Until `onDomain` is `true` the environment is
  served from `defaultUrl`: canonical URLs, the sitemap, `robots.txt`, `search notify` and the image
  origin all use it (`environmentOrigin`, `@getvitops/utils/url`), and robots is forced to
  `noindex,nofollow` (`environmentRobots`), so the new site never competes with the live one. A config
  without `defaultUrl` resolves to `url`, so every site that predates the field is unchanged.
- **One deploy workflow, a `site-env` input.** `site-deploy-emdash.yml` takes `site-env: stage` to
  build with `VITOPS_SITE_ENV=stage` (the template's `astro.config.mjs` passes it to `vitops({ site:
  { siteEnv } })`, so stage gets stage's URL, robots, Turnstile key and analytics instead of
  production's), write the stage config with `vitops emdash wrangler --env stage`
  (`stageWranglerConfig`: name, route, D1, R2; no cron; refuses without a stage database id rather
  than falling back to production's), and deploy it. `is-dev: true` is unchanged for sites that still
  have a `-dev` worker.
- **Stage is synced from production, one way, guarded.** `site-sync-stage.yml` is `site-sync-dev.yml`
  with the stage names (`vitops emdash db copy|guard-stage|mark-synced --target stage`).
  `assertSafeTarget` accepts `*-stage` beside `*-dev` and `*-rehearse-<digits>`, and `stage setup`
  copies production in only when it just created the (empty) database.
- **A copy re-points the copied Site URL.** EmDash builds magic-link, invite and recovery links
  from its `site:url` / `emdash:site_url` settings, so a verbatim copy of production sends a stage
  editor's sign-in link to production, and production's passkeys don't work on the stage host
  either: the editor is locked out. After importing into `-stage` or `-dev`, `copyD1` rewrites both
  to `environmentOrigin(site.environments.<env>)`, or deletes them when the config names no
  address, which makes EmDash use the request's own address (`siteUrlSql`). We deliberately don't
  set `emdash({ siteUrl })` instead: it also pins the passkey origin, so a config that lags a domain
  cutover would lock production out. Copies never target production, so this never touches it.
- **`repo setup` provisions `main` only.** The `production` GitHub Environment is created open;
  `--require-approval` gates it on the admins (Pro/Team on a private repo, reported when it 403s).
- **`hosting setup` pins what `emdash migrate` needs:** the D1 `database_id` in `wrangler.jsonc`, and
  the account's workers.dev hostname as `environments.production.defaultUrl`.

Everything below this block describes the **legacy `dev → main` model**: the static template, and
emdash sites scaffolded before prod-first (their `deploy-dev`, `promote`, `backmerge` and `sync-dev`
callers keep working, because the reusable workflows are pinned to the moving `@v1` tag and were only
added to).

**Branch model.** `dev` is the integration branch: unprotected, so an agent (or anyone
with push access) commits and merges there directly, and every push auto-deploys the
isolated `-dev` worker. `main` is production: branch-protected (PR + the `ci` status
check required) and gated by a `production` GitHub Environment whose required reviewers
are the repo's admin collaborators — so a merge to `main` starts the prod deploy but it
**pauses for an admin's approval** before it runs. Promotion is manual and one-directional:
the `promote` workflow opens a `dev → main` PR with auto-merge; nothing pushes to `main`
directly. `vitops repo setup` (absorbing the old template-local `scripts/init-github.mjs`,
removed in `@getvitops/create` 0.7.0 — see "Client onboarding" above) provisions all of
this (branch protection, both environments) at scaffold time — see
`packages/utils/src/hosting/github.ts` for what it sets and what it can't (branch
protection / environment reviewers need GitHub Pro/Team on a private repo; the command
reports the manual equivalent when it 403s).

**Reusable workflows, not copy-pasted ones.** `.github/workflows/site-ci.yml`,
`site-deploy-static.yml`, `site-deploy-emdash.yml` and `site-promote.yml` in _this_ repo
are `workflow_call` workflows; every `@getvitops/create` template's own
`.github/workflows/{ci,deploy-dev,deploy-prod,promote}.yml` are four-line callers pinned
to `@v1` (e.g. `uses: getvitops/design-system/.github/workflows/site-ci.yml@v1`). A fix to
shared deploy logic lands once here and reaches every scaffolded client repo the next time
its workflow runs — no re-pasting. `v1` is a moving tag, moved deliberately via the
`workflow_dispatch`-only `release-workflows.yml` (never on every push — it is live in every
client repo, so moving it is a decision). Two deploy workflows, not one with a `platform`
input: `site-deploy-emdash.yml` needs a `DEV_D1_ID` secret and a config rewrite
(`scripts/build-dev-wrangler.mjs`, documented on that script) that make no sense for
`site-deploy-static.yml`'s plain static-assets path.

**EmDash 1.0 migrations run before traffic, not on the first visitor's request.**
Pre-1.0, EmDash applied its core migrations and `seed/seed.json` at first boot of the
worker with no separate step — there was no `.sql` file and no `wrangler d1 migrations
apply` anywhere in this toolchain, and `site-deploy-emdash.yml`'s optional
`health-check-url` input turned that into a checked fact by curling the deployed URL after
`wrangler deploy`, forcing first boot inside the job so a broken migration failed the
deploy instead of surfacing to the first real visitor. EmDash 1.0 makes this explicit
instead of implicit: `migrations.runtime` in `emdash()`'s config defaults to `'auto'`
(same first-request behaviour as before) but the documented production pattern is
`'check'` (the worker 503s on pending migrations rather than applying them) plus a real
`emdash migrate` step in CI — `emdash migrate --status`, then `emdash migrate
--expected-target-fingerprint <sha>` before `wrangler deploy`, then `emdash migrate
--check` after. `site-deploy-emdash.yml` runs this sequence explicitly now; the
`health-check-url` boot probe remains as a defence-in-depth check, not the only guard.

**The `dev → main` flow is for code, not content: truth runs a different direction per kind of
data.** Code, Astro pages, `vitops.json` and the design system live in git, so `dev` is their truth
and they promote `dev → main`. EmDash content (entries, media, menus, settings) lives in D1/R2 and
**production is its truth** — editors work there, and drafts, "Publish changes" on a live entry,
signed preview links and scheduling _are_ the staging step. The EmDash **schema** (collections and
fields) lives in the same database, so it travels with a database copy and with nothing in git.

That gives three databases, each with one job, and the design follows from keeping them apart:

| Database      | Job                                                               | Lifetime                     |
| ------------- | ----------------------------------------------------------------- | ---------------------------- |
| **prod**      | content truth                                                     | permanent                    |
| **dev**       | long-lived staging site: schema and code are developed here       | permanent, never wiped blind |
| **rehearsal** | `<db>-rehearse-<run id>`: a copy of prod a promotion rehearses on | one promote run              |

**Promotion never touches dev.** An earlier arrangement used dev for both, so a promote and a
staging session overwrote each other. `site-promote.yml` with `rehearse: true` (the emdash template)
builds dev's code, creates a rehearsal database, copies prod into it (`vitops emdash db copy
--target rehearse`), runs `emdash migrate` against it, diffs dev's schema against prod's into the PR
body, and deletes the database. A core migration that breaks on real data fails the promote, not the
prod deploy. **This is the one place the toolchain deletes anything**, and it is held to a resource
this run created: `rehearseDatabaseName` only produces `<db>-rehearse-<digits>`, so `db rehearsal
drop` cannot name another database. It is EmDash's own "rehearse on a disposable copy" pattern.

**Pulling prod into dev is a separate, guarded sync** (`site-sync-dev.yml`, `vitops emdash db`). A
D1 dump restores a whole database with no row-level merge, so "don't lose dev's work" means:
refuse if dev content changed since the last sync, snapshot dev, capture its schema, reset it to
prod, redeploy so core migrations run, then replay dev's collections and fields (`vitops emdash
schema apply`). A scheduled run only _reports_ drift; it never resets. The unscheduled reset is the
whole point — a weekly blind copy is exactly what wipes someone's staging work.

Load-bearing, in the order they bite:

- **A reset is one-way and guarded, because it drops every table in its target.**
  `assertSafeTarget` (`@getvitops/utils/hosting`, asserted in `d1-copy.test.ts`) refuses a database
  that isn't named `*-dev` (or `*-rehearse-<digits>` for the rehearsal kind), whose id isn't the one
  we were told, or whose id is production's — the same instinct as `build-dev-wrangler.mjs`
  refusing to run without `DEV_D1_ID`. The sync runs in the `dev` GitHub Environment, not
  `production`: it only reads prod, and one waiting on an admin's approval would never get run.
- **The copy is a four-file dump, not `wrangler d1 export`.** That command refuses any database
  with a virtual table, and EmDash keeps its search index in FTS5 tables, so the old script failed as
  soon as a collection had search on. `d1-copy.ts` follows EmDash's backup guide: tables by name
  (the index is rebuilt on first search), `media_folders` before the rows that reference it, indexes
  and triggers last. It scans for a statement D1 would reject as `SQLITE_TOOBIG` and stops before the
  first write rather than leaving a half-imported target.
- **Content is refused, not merged; schema is replayed, additions only.** Content is prod-owned, so
  an edited dev is a reason to stop (`--force` is the explicit discard, and a snapshot is always
  taken first). "Edited since" needs a baseline that survives the reset: a one-row `_vitops_sync`
  table written after each sync (`sync-dev.ts`); with none, the first run needs `--force`, because
  nothing can tell a copy from work in progress. Schema replay (`emdash-schema/plan.ts`) only ever
  plans additions. A field defined differently on both sides is reported, and a field present only
  on the target is information: removing a field deletes its column and values, and nothing can
  restore them. Block types are reported but not replayed (they carry a version history the REST
  API can't be handed back whole).
- **Replay goes through the REST API, not `emdash schema add-field`.** The CLI command carries only
  type, label and required, so a select's options, a repeater's sub-fields, a widget or a validation
  rule would be silently dropped. `client.ts` posts the full field definition the schema export
  returns, over https only (a bearer token is never sent to a remote `http://`). Credentials are
  `EMDASH_TOKEN_*` env vars, never config.
- **Applying dev's schema to production is opt-in and behind the production approval.**
  `site-deploy-emdash.yml`'s `schema-from-url` runs `schema apply` after the core migrations and
  before the deploy (additive first, EmDash's own ordering), in the `production` environment, so it
  waits for the same reviewers. The template wires it to repository variables and restricts it to a
  `push`, so only a code deploy touches the schema (a content publish needs no deploy).
- **The back-merge compares trees, not ancestry.** Promotion merges `dev` into `main` with a merge
  commit, so `main` is never an ancestor of `dev` right after a release even though the content is
  identical; an ancestry check would open a no-op PR on every promote. `git merge-tree
  --write-tree` says whether merging would change `dev`. A merge made with the default
  `GITHUB_TOKEN` triggers no workflows, so without `BACKMERGE_TOKEN` the PR is left for a human —
  otherwise `dev` would take the fix without Deploy dev running and sit silently stale.
- **Sign-in must work on both origins, so the template ships magic link, not just passkeys.** A
  passkey only works at the origin it was registered on, so a synced dev site would lock every
  editor out. Magic link needs only a working email provider — the template registers
  `cloudflareEmail()` and an `EMAIL` `send_email` binding — and the cloned users already exist, so
  the same address signs in on both origins with nothing per-origin to create. It was chosen over
  EmDash's GitHub provider, which needs a separate OAuth app and two secrets for each origin (one
  callback URL each), all by hand. The `from` must be on a domain onboarded with Cloudflare Email
  Sending (`vitops email setup`, and usually the `send.` subdomain — see "Sender-domain
  onboarding"); until it is, magic link answers "Email is not configured" and the only way in on a
  synced dev site is a passkey registered there.
- **No PII scrub on sync.** Dev is the same organisation, platform and access as prod, so the
  copy carries the same handling obligations; it must stay gated like prod and `noindex`. Sessions
  are in the Astro session store (KV), not D1, so none are carried over.
- **Two things in D1 would leak across.** The preview-link secret is stored in the database, so a
  sync copies prod's and prod preview links would open drafts on dev — set
  `EMDASH_PREVIEW_SECRET` on the dev worker. Scheduled publishes and plugin jobs are copied too, so
  `build-dev-wrangler.mjs` drops the cron trigger from the dev config; the cost is that scheduled
  publishing can't be exercised on dev.

`<wc-theme-editor>`'s "Save to source" is the sanctioned prod → git path for design tokens: it
commits to `site.deployment.branch`. With none set, a site that declares a `dev` environment commits
to `dev` (so it rides the next promote, and a prod edit never becomes a hotfix that skips review); a
prod-first site has no `dev` branch, so it commits to `main`, which deploys production (the edit is
already live, so the deploy only brings git in line). Only a worker built for `production` commits:
the template passes `siteEnv: VITOPS_SITE_ENV` to the editor, and a stage worker (or a Worker
Preview) keeps an edit live there and warns instead, because it would otherwise push a rehearsal
edit to the production branch.

Not built: per-PR preview environments, and a deliberate decision not to align EmDash sites with
[Cloudflare Workers Previews](https://developers.cloudflare.com/workers/previews/). A Preview shares
nothing it is not pointed at, so each one needs its own D1 and R2 seeded from production (the
`stage setup` copy repeated per branch, with cleanup and a new name pattern for the destructive-copy
guard); sharing one database does not work either, because EmDash's schema lives in the database
and a branch's schema change would migrate it under every other branch. A stable stage worker also
keeps parity that a hostname per branch breaks: the Turnstile widget's hostnames, CRM OAuth
redirects and secrets, the email sender, `EMDASH_PREVIEW_SECRET`, Access and passkeys are each
configured once against a hostname that does not change, and `putWorkerSecrets` writes only to the
prod and stage workers. Cron triggers and queue consumers do not run on Previews either. Static
sites have no database, so `wrangler versions upload` version URLs could give them per-PR URLs
cheaply. Revisit if two people are regularly blocked on `stage`, or if Cloudflare ships D1
branching with Previews. A persistent stage plus the per-promote rehearsal database covers the
need until then. Also not built: deploying a
Worker Preview during rehearsal and replaying the schema there — it needs per-site preview
infrastructure (a `previews` block, a KV namespace, a site URL) the templates don't carry, so the
schema diff is computed read-only and applied to production only behind its approval.

**This repo's own docs site is the one exception to "thin caller."**
`.github/workflows/deploy-prod.yml` at the repo root deploys `site/` (prod only for now: there is no
dev worker and no promote step) when a release lands on `main` (the version commit, the only one
that touches the packages' `CHANGELOG.md`), or by hand, so the docs never describe an unreleased
feature,
directly through `site/wrangler.jsonc` rather than calling `site-deploy-static.yml` — see
those files' docblocks: `site-deploy-static.yml` assumes a standalone site repo where
`pnpm run build` alone is enough, but `site/`'s build depends on this monorepo's own `vp`
task graph (`build:generator` → `build:astro` → …), so the job runs `vp run docs:build`
from the repo root instead. It still deploys through the identical `wrangler.jsonc` +
environment-gate mechanism every client site uses — that mechanism is what's being
dogfooded, not the specific workflow file. `docs.vitops.ca` moved here from GitHub Pages
for exactly that reason: Pages was a deploy path no client site used, so the toolchain's
real deploy code was never exercised by its own docs build. The old Pages workflow (`docs.yml`) was deleted once the Cloudflare prod deploy had succeeded.

**The `scaffold` CI job is the only thing that installs a template the way a client does.** A
template's `@getvitops/*` deps are `latest` (see `templates.test.ts` for why), so a plain scaffold
resolves the last _release_ and would test nothing new; `scripts/scaffold-check.mjs` (`vp run
verify:scaffold`) instead `pnpm pack`s this checkout's packages, **publishes them to a throwaway
Verdaccio registry** under `latest`, and installs the scaffold from it, then typechecks, builds and
`vitops lint --strict`s it. `@getvitops/*` is served from that registry only (no uplink, so it cannot
fall back to a release) and everything else proxies to npmjs. It replaced `overrides` pointing at
`file:` tarballs, which never resolved the scaffold's own `latest` specifiers and needed
`blockExoticSubdeps` switched off. The template's release cooldown is left in force — the script
throws if a template stops exempting `@getvitops/*` from it — so the install resolves what a client
would today, Astro included. It copies the template directory rather than calling `vp create`,
because `vp create @getvitops:<name>` resolves the _published_ `@getvitops/create` from npm and
refuses `--directory` for a local path. It also drops `packageManager` and `devEngines` (they make
pnpm/Node try to download other versions than the runner has) and fails on EmDash's
adapter-version-mismatch warning, which is how an
upgrade of `emdash` without `@emdash-cms/cloudflare` shows up. It exists because it found real
defects the first time it ran: `resolveOrganizationName` demanded the full `Config`, which a plain
`import site from './vitops.json'` cannot satisfy; `page.data` was `unknown` before `emdash types`
had run; and the templates declared `neutral`/`surface` as chromatic roles while using
`text-neutral-muted`, a class that resolved to nothing.

**Verifying a change to the reusable workflows**, before running `release-workflows.yml`:
`vp check` / `vp test run` (covers `templates.test.ts`); scaffold each template fresh in a
scratch dir and run `vitops repo setup --dry`; push a no-op commit to `dev`
and confirm the dev worker updates; run `promote` and confirm the prod job **pauses** for
approval before publishing.
