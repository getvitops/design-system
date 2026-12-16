# Client onboarding

Moved out of AGENTS.md so the root file stays small. Read this before changing the area; the root file keeps only the cross-package rules.

Standing up a new client site is the one job every other subsystem above assumes has already
happened — a `vitops.json`, a GitHub repo with the right branch policy, hosting resources, a domain
decision. `SETUP.html` (`packages/create/assets/sop/`, mirrored byte-identically into both
`@getvitops/create` templates) is the checklist; `vitops setup` (`packages/cli/src/commands/setup.ts`
→ `@getvitops/utils/hosting`) is what most of it runs.

**Every scaffolded template ships a `vitops.json`, not a bare `design-system.json`.**
`ConfigSchema` requires `designSystem` and there is no file-level `extends`, so a config that
merely referenced a sibling design-system file was never expressible — the token set has to be
embedded, under `designSystem.themes.default`. `defaultSiteConfig()`
(`packages/generator/src/index.ts`, beside `defaultConfig()`) is what `vitops init --site` writes.
This is what turns on `legal`/`robots`/`search`/`ads`/`reviews`/`icons` for a fresh scaffold — all
six default to reading `vitops.json` and previously had nothing to read.

**`vitops setup` absorbs what used to be template-local `init-github.mjs`/`init-hosting.mjs`
scripts**, so the capability reaches every consumer, not just a fresh `vp create` scaffold — the
templates' own `pnpm run init:github`/`init:hosting`/`sop` scripts are now one-line callers.
`repo`/`hosting` follow the same pure-planner/executor split as `onboarding/`, `ads/` and
`indexing/`: `@getvitops/utils/hosting/plan.ts` decides everything (idempotent — a step whose
desired state already holds resolves to `skip`, so a re-run is all skips by construction) and
`wrangler.ts`/`github.ts` execute a plan and decide nothing, shelling out to `wrangler`/`gh` for
the same reason `@getvitops/utils/media` shells to `ffmpeg` — an external tool, not an npm
dependency, with no token-free API alternative. `search`/`ads` are **not** reimplemented inside
`setup` — it forwards to the CLI's own `search setup`/`ads setup` as child processes, so there is
exactly one implementation of each and no risk of the two drifting.

**Never destructive, and credentials are minted, not pasted.** No `setup` step deletes a
database, bucket, branch, protection rule or DNS record — matching `onboarding/cloudflare.ts`'s
DNS verbs, which have no update or delete either. Cloudflare can mint tokens through
`POST /user/tokens`, so the one manual credential is the agency **bootstrap** token
(`VITOPS_CF_BOOTSTRAP_TOKEN`), whose only permission is "API Tokens: Edit". It may also be an
account-owned token (Account API Tokens: Edit), which Cloudflare refuses on every `/user/*`
endpoint with 9109; `listPermissionGroups` then falls back to `/accounts/<id>/tokens` when
`CLOUDFLARE_ACCOUNT_ID` is known, and minting and revoking reuse whichever base worked. Each run that writes
to Cloudflare (`cli/src/auth/session.ts`) mints from it a one-hour session token covering every
scope onboarding needs, publishes it as `CLOUDFLARE_API_TOKEN` so `wrangler` and every child
command use it with no `wrangler login`, and revokes it on the way out (including on
`process.exit`, which the wrapper turns into a throw while a session is open; the one-hour expiry
is the backstop for a killed process). The same bootstrap token mints the **CI** token
(`hosting/cf-token.ts`: Workers, D1, R2 edit, plus zone read, routes and email-sending read), which
has no expiry because CI keeps it, and is stored with `gh secret set` on stdin. `planToken` decides
the policies from the live permission group list and _reports_ a group Cloudflare no longer names
that way instead of guessing, so a rename surfaces as "missing: X". Without a bootstrap token an
existing `CLOUDFLARE_API_TOKEN` is used as before, and the CI token step is `blocked` with both ways
out. Branch protection and the `production` environment 403 on a private repo without GitHub
Pro/Team — also `blocked`, carrying the manual Settings path, never a failure.

**`deferred` is a third outcome, and `vitops setup` never blocks on a domain we do not control.** A
new client often arrives with a live site on a domain that is not in our Cloudflare account.
`blocked` means a person must act; `deferred` means the step needs a fact that arrives on its own
(the zone joining the account, the first deploy creating the worker, the account's workers.dev
subdomain becoming readable). `vitops setup` runs each step as a child process, so one failure cannot
stop the rest; a deferral crosses the boundary through `VITOPS_DEFERRED_FILE` (and exit 75 under
`vitops setup`, 0 alone), and the summary lists each with the condition that releases it. Exit is 1
only when a step failed, and a rerun resumes. Steps that need no domain (repo, hosting, Turnstile,
CRM, ads facts) always run; those that need the zone (sender email, DNS checks, Search Console TXT,
routes) defer. Turnstile covers the production domain, `stage.<domain>` and both workers.dev
hostnames from the start, so cutover never edits the widget; an existing widget missing a hostname is
_extended_ (`addWidgetDomains` reads the widget, PUTs the union, never removes). Its secret is the
exception to "adopt, don't recreate": Cloudflare shows it only at creation or rotation, and a
Worker secret cannot be read back, so a stage worker added after the widget can only get it
through `turnstile setup --rotate-secret`. That is the one rotate verb, never implicit, always with
the two-hour grace period (`invalidate_immediately: false`) so production keeps verifying until the
new value lands. `--dry`/`--check` mint no session and read with `CLOUDFLARE_API_TOKEN` alone, so an
unreadable account is a blocked row in the plan, not a crash. Known gap: a
`workers.dev`-only site has no zone, so the email sender that form notifications and magic link use
stays unset until the zone exists; there is no agency fallback sender.

**The domain-strategy decision has no schema field of its own, and that is deliberate.** The
workers.dev-vs-custom-domain choice is expressed by three facts an environment already carries:
`url` is the **target** (`https://<domain>`, written before the client's domain is under our
control), `defaultUrl` is where the worker is served now (`https://<name>.<sub>.workers.dev`,
written by `hosting setup`), and `onDomain` (default `false`) says whether the target is live. Until
`onDomain` is `true` the site uses `defaultUrl` for canonical, sitemap and OG URLs and is `noindex`
(`isOnDefaultHost`), so it never competes with the site it replaces. A separate `workersDev` flag
would be a second source of truth for something derivable, and `site.deployment` is documented as
"informational for tooling": it declines to model platform mechanics. Instead `vitops domain setup`
plans and checks the _consistency_ between `wrangler.jsonc`'s `workers_dev`/`routes` state and the
config (`planDomainConsistency`), catching a live workers.dev site whose `<link rel=canonical>`
points at a domain it is not on yet, and a cut-over site still advertising the workers.dev origin.
With `--check` it also reads the live site: it warns when `/robots.txt`, the home page's robots
meta and the config disagree (`robotsDisagreements`), warns about generated legal pages nobody has
reviewed, and lists the zone's `A`/`AAAA`/`CNAME` records at the target hostname (`planHostConflicts`)
so the person doing the cutover knows which to delete and which (`MX`, `TXT`) to leave. That is
read-only, and a zone that is not in the account yet is `deferred`, not an error.

**After cutover, `vitops domain setup` owns one Cloudflare Redirect Rule: the canonical host.**
`site.domains.canonical` is the primary hostname: `https://example.com` (apex, the default) or
`https://www.example.com`. The rule (`ref: vitops_canonical_host`, phase
`http_request_dynamic_redirect`) sends the `www`/apex twin on either scheme, and the canonical host
over plain HTTP, to `https://<canonical>` with a 301, keeping path and query, so the redirects and
`<link rel=canonical>` name the same origin. Decisions, all in `hosting/canonical.ts` (pure) and
`hosting/redirect-rules.ts` (the calls):

- **A Redirect Rule, never a Page Rule** (deprecated by Cloudflare). The phase's rules share one
  ruleset and a `PUT` replaces all of them, deleting redirects a person made in the dashboard, so
  the executor only creates the ruleset when the zone has none, adds its rule, or patches it by id.
  It never deletes, and it warns when another rule names the same hosts.
- **Applied only once the site is live there** (`routes` names the canonical host and
  `onDomain` is true). Before that the old site answers at the apex, and an old apex→www redirect
  plus our www→apex would loop.
- **A redirect needs proxied traffic.** A twin with no address records gets a proxied
  `AAAA 100::` placeholder; one with DNS-only records is `blocked` and never edited.
- **Changing the canonical host warns, it does not refuse.** The previous host is read from our own
  rule's target, or, before the first run, from probing both hosts (which one redirects to the
  other, or what the home page's `<link rel=canonical>` names). A change is legitimate (a rebrand),
  but rankings can dip for weeks while Google moves its signals, so the person sees it first.
- **Plain HTTP is handled by the same rule**, not the zone's Always Use HTTPS setting, so the whole
  policy lives in one place a person can read in the dashboard. HSTS is already sent by the
  templates' `public/_headers`.

**`vitops domain setup` never performs the cutover itself** — it only plans and checks. Setting
`routes[].custom_domain: true` in `wrangler.jsonc` makes Cloudflare create/overwrite the zone's DNS
record on the next deploy, which is the instant an existing live site at that domain goes dark.
That is the one irreversible-feeling step in the whole sequence, and it stays a human's call, made
by working `SETUP.html`'s "Domain strategy" stage — never something a command applies as one part
of a bigger batch. `vitops search setup` is safe to run _before_ cutover regardless: it only ever
_creates_ an apex TXT record, never touching the zone's routing.

**Two audiences read the same checklist.** `SETUP.html` is canonical — one copyable command per
step in plain language, what it does, how to tell it worked. `.agents/skills/setup/SKILL.md`
(mirrored into both templates, modelled on the existing `promote` skill) lets an agent work the
same list autonomously; it adds only sequencing and the human-only stops (the API token, the
domain cutover, publishing any generated legal document) and does not restate the steps — two
copies of the same content would drift. `SETUP.html`'s checkbox state persists in `localStorage`
today, behind one named seam (`window.__vitopsSopStore`) so a later EmDash-backed store is a
swap, not a rewrite — that store does not exist yet; don't build it speculatively.
