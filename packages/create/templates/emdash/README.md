# My EmDash Site

An [EmDash CMS](https://docs.emdashcms.com) website on Cloudflare Workers,
styled by the [Vitops design system](https://www.npmjs.com/org/getvitops).

Scaffolded from `vp create @getvitops:emdash --directory <client-slug>` (pass a directory: `vp create` derives the package name from it and invents a random slug otherwise).

## Stack

- **Astro** (SSR) on **Cloudflare Workers** — D1 database, R2 media storage
- **EmDash** — the admin lives at `/_emdash/admin`; content is queried with
  `getEmDashCollection` / `getEmDashEntry` (Astro live content collections)
- **`@getvitops/astro`** — generates the design-system CSS from `vitops.json`
  (Tailwind v4 format), generates favicons/PWA assets from
  `src/assets/logo.svg`, and serves the web-component runtime
- **`@getvitops/emdash`** — design-system Portable Text blocks in the editor
  slash menu (hero, cards, accordion, carousel, gallery, marquee, banner, …);
  `vp exec vitops docs blocks` lists every block and field

`src/assets/placeholder/` ships neutral wireframe images for layout work
before real imagery exists, and `public/placeholder/` the same files for
content (a block image field takes `/placeholder/wireframe-600x400.svg`) —
delete both once real assets land (separate from `src/assets/logo.svg`, the
brand asset).

## Local development

```bash
vp install
vpr dev
```

Once this is its own repo (not sitting inside the `getvitops/design-system`
monorepo), uncomment `lint.options` in `vite.config.ts` for type-aware
`vp check`/`vp lint` — it ships commented out because vite-plus 1.0 only
honours that option at a project's actual root, and errors on it otherwise.

No Cloudflare account needed: `astro dev` runs the Worker locally with local
D1/R2 emulation (state in `.wrangler/`). On first boot EmDash runs its
migrations and applies the structure from `seed/seed.json` — a `pages`
collection, three menus (`primary`, `footer-sitemap`, `footer-legal`), and the site
settings.

- Site: <http://localhost:4321>
- Admin: <http://localhost:4321/_emdash/admin>

Open the admin and complete the setup wizard — it creates your first account,
and choosing to **include sample content** publishes the starter pages from
the seed: home, about and contact (`/contact`). The legal pages (`/privacy`, `/terms`,
`/cookies`, `/accessibility`) are not seeded: they are generated from `site.legal` in `vitops.json`,
and carry a review notice until an admin marks each one reviewed under **Legal pages** — every
link in the seeded menus resolves. Until then the home route shows a friendly empty state. Unknown paths
get `src/pages/404.astro` with a real 404 status.

**Pages render on demand and are cached at the edge.** Each public route loads its entry with
`loadEntry`/`loadEntryPage` (which tag the response with the query's `cacheHint`), so a publish in the admin purges exactly the pages it changed and the
change is live on the next request — no rebuild. A deploy ships code only. See
`.agents/skills/vitops-emdash-content-and-deploys`. `astro dev` never caches, so test caching against a
production build.

The two legal pages are placeholders. To generate real ones from what your site
actually does, fill in `vitops.json`'s `organization`/`site.legal` fields and run:

```sh
vp exec vitops legal --format portable-text --out ./legal
```

Then paste each document's blocks into the matching page in the admin. The
output is generated from your config, not legal advice — have it reviewed
before you publish.

## Deploy

```bash
vp exec wrangler login
vpr deploy
```

Wrangler provisions the D1 database and R2 bucket named in `wrangler.jsonc`
on the first deploy; EmDash migrates + applies the seed structure on first
boot (sample content again comes from the setup wizard). Later deploys leave
existing content alone. The cron trigger in `wrangler.jsonc` drives
scheduled publishing — don't remove it. For a custom domain, uncomment the
`routes` block in `wrangler.jsonc` and set your apex.

## Environments: production first

One worker, one branch:

- **`main`** is production. Every push auto-deploys it
  (`.github/workflows/deploy.yml`) to `<name>.<account>.workers.dev` until you
  assign the client's domain, then to the domain. Content never needs a deploy:
  pages render on demand and are cached at the edge, so a publish in the EmDash
  admin is live on the next request.
- **`stage`** is optional. Run `vpr init:stage` (`vitops stage setup`) when you
  want somewhere to try a change: it creates a second worker with its own D1
  database and R2 bucket (served at `stage.<domain>`, or
  `<name>-stage.<account>.workers.dev`), copies production into it, and adds
  `deploy-stage.yml` (push to the `stage` branch) and `sync-stage.yml`
  (pull production into stage again, guarded so stage's own edits are never
  wiped blind).

`site.environments.<env>.url` in `vitops.json` is the domain an environment is
going to be served on, and `defaultUrl` is where it is served now. Until
`onDomain` is `true` the site uses `defaultUrl` for its canonical URLs and is
`noindex`, so it never competes with the site it replaces.

One-time setup — see [Start a new EmDash site](https://docs.vitops.ca/guides/new-emdash-site) for the whole
procedure, then work through the checklist:

```bash
vpr sop && open SETUP.html   # or: xdg-open SETUP.html
```

It covers host choice, GitHub + branch policy, hosting resources, going live
safely on `*.workers.dev` before any custom-domain cutover, configuration,
Search Console/GCP/ads connections, legal documents, and launch gates — one
command per step. An AI agent can work the same list autonomously via
`.agents/skills/setup/`; it stops at the steps that genuinely need a human
(the Cloudflare API token, the domain cutover, publishing legal documents).

`vpr deploy:stage` reproduces the stage deploy locally: `vitops emdash wrangler
--env stage` rewrites the adapter-generated wrangler config so the stage worker
never touches prod data — it refuses to run without a stage database, on
purpose. Schema/content changes live in the EmDash database, not git; production
is their truth.

## Hosting

The adapter and EmDash database/storage come from one call in
`astro.config.mjs` — `vitopsHosting()` from `@getvitops/emdash` — so hosting
is a configurable dimension of the project, not a rewrite:

- **`cloudflare`** (default) — Workers + D1 + R2. `wrangler.jsonc`,
  `src/worker.ts` (fetch + scheduled handlers), and the deploy workflows
  belong to this target.
- **`node`** — `@astrojs/node` (standalone) + SQLite file + local uploads,
  for a VPS / docker-compose / k8s host. Not installed by default; to switch:
  `vp add @astrojs/node better-sqlite3`, then `vitopsHosting({ target:
  'node' })` (or set `HOSTING=node` — the env var wins). Run the built site
  with `node ./dist/server/entry.mjs`; data lives in `./data/` (gitignored) —
  persist it as a volume. Scheduled publishing runs in-process on Node, so
  the worker/cron pieces aren't needed. For production, move storage to
  S3-compatible and/or the database to Postgres via `vitopsHosting({ node:
  { database, storage } })`. CI deploy for Node hosts is TBD — the shipped
  workflows are Cloudflare-specific.

Moving an existing site between targets (either direction) is a data
migration: content lives in the database (D1 export / EmDash seed round-trip)
and media in the storage backend (bucket/directory copy).

## AI tooling

- **MCP servers** (`.mcp.json`): the Astro docs (`mcp.docs.astro.build`) and
  EmDash docs (`docs.emdashcms.com/mcp`) servers are preconfigured, so coding
  agents answer from current documentation. Your running site also exposes its
  own content MCP server at `/_emdash/api/mcp` (authenticated).
- **Skills** (`.agents/skills/`): the short block at the top of `AGENTS.md` (fenced by
  `<!-- vitops:start -->`) lists the toolkit skills; `vp install` refreshes it (`vitops agents sync`).
- **EmDash skills** are installed per project so they match the pinned `emdash`
  version: `vp dlx skills add emdash-cms/skills --skill '*' -y`,
  then commit `.agents/skills/`, the `.claude/skills/` symlinks and `skills-lock.json`. Update with
  `vp dlx skills update` after an `emdash` bump.
- **Claude Code on the web**: the SessionStart hook
  (`.claude/hooks/session-start.sh`) installs Node 26 (matching
  `devEngines`), activates the pinned pnpm, and installs dependencies in the
  remote container automatically. Point the remote environment at a feature
  branch; merging to `main` deploys production.

## The design system

`vitops.json`'s `designSystem.themes.default` is the single source of truth for
colors, type, spacing, shadows, patterns, and animations — there is no
separate `design-system.json`, since a scaffolded config can't merely
reference a sibling file. The `vitops()` integration regenerates
`src/styles/tailwind.css` from it on dev/build (the file is gitignored — edit
the JSON, not the CSS). `Layout.astro` imports the stylesheet so the admin
routes stay unstyled by it.

Useful commands (via `@getvitops/cli`):

```bash
vp exec vitops validate vitops.json   # check the config against the schema
vp exec vitops agents sync          # refresh the managed block at the top of AGENTS.md and link the skills
vpr build:css                  # regenerate the CSS manually
```

## Project map

| Path                                  | Purpose                                                                                               |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `vitops.json`                         | Org + site config; design tokens/patterns at `designSystem.themes.default` → generated CSS            |
| `seed/seed.json`                      | First-boot content model + starter content                                                            |
| `src/worker.ts`                       | Worker entry (fetch + EmDash scheduled handler)                                                       |
| `src/live.config.ts`                  | Astro live content collections wiring for EmDash                                                      |
| `src/layouts/Layout.astro`            | Site chrome: EmDash + Vitops head tags, nav from the CMS menu                                         |
| `src/pages/index.astro`               | Home — rendered on demand from the `home` page entry                                                  |
| `src/pages/[...slug].astro`           | Any published `pages` entry, by slug, rendered on demand                                              |
| `src/pages/404.astro`                 | Not-found page, served with a 404 status for any unmatched URL                                        |
| `public/_headers`                     | Report-Only CSP for the static pages (see `.agents/skills/vitops-csp`)                                |
| `wrangler.jsonc`                      | Cloudflare bindings (D1/R2) + cron trigger                                                            |
| `SETUP.html`                          | Client-onboarding checklist — run `vpr sop` first (see "One-time setup")                              |
| `.github/workflows/`                  | ci (pull requests) and deploy (push to `main`); `vitops stage setup` adds deploy-stage and sync-stage |
| `.agents/skills/vitops-emdash-pages/` | Agent skill: when (and how) to add a block type — compose, extend, local, upstream                    |
| `.mcp.json`                           | Astro + EmDash docs MCP servers for coding agents                                                     |
| `.claude/hooks/`                      | Claude Code web: Node 26 + pnpm setup on session start                                                |
