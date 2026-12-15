<!-- vitops:start -->

Built with Vitops (`@getvitops/*`); tokens and site facts live in `vitops.json`.
Page UI, in this order:

1. The pattern's EmDash block (`vitops_*`). Minor tweaks use its escape hatches: `theme`, `className` (existing classes), `style` (defined CSS variables only).
2. An HTML block built from framework classes and `wc-*` elements, only for a bespoke design no block can express.
   Templates use the same patterns' Astro components. No new CSS files, components or literal colours for page UI.
   Look up before writing: `vp exec vitops docs pattern <name>`, `vp exec vitops docs tokens`.

<!-- vitops:end -->

This is an EmDash CMS website (Astro on Cloudflare Workers, D1 + R2: public pages rendered on demand and
cached at the edge, the Worker serving the admin and API) styled by the Vitops design system.

## Ground rules

- `vitops.json` is the single source of truth: organization + site facts, and the design system under
  `designSystem.themes.default`. Never edit the generated stylesheet (`src/styles/tailwind.css`,
  rebuilt from `vitops.json` on every dev/build, gitignored); put your own CSS in `src/site.css`
  (already imported from the layout), with tokens rather than literal values, and commit it.
- Content lives in the EmDash database, not the repo. Read it with `getEmDashCollection` /
  `getEmDashEntry` from `emdash`; render Portable Text with `<PortableText />` from `emdash/ui`.
- **Where truth lives:** content (entries, media, menus) is **production's**, edited there; code,
  `vitops.json` and schema are **git's** (`main`). A stage database, if the site has one, is a
  disposable copy refreshed from prod, never promoted back.
- `seed/seed.json` applies only to an empty database. To change a running site's content model, use
  the admin (`/_emdash/admin`) or its MCP server (`/_emdash/api/mcp`).
- Hosting comes from `vitopsHosting()` in `astro.config.mjs`; never hard-code an adapter or
  d1/r2/sqlite. Keep the Worker cron trigger in `wrangler.jsonc`: it publishes scheduled content.
- Prefer framework classes (utilities, patterns, type roles like `font-heading`) over bespoke CSS.
  `vpr lint:design` fails the pre-commit hook on unresolvable classes and layout primitives you
  hand-rolled (`centered`, `region`, `rhythm`, `subgrid`, `grid-auto`, `cluster` exist for those).
- `src/assets/placeholder/` (for templates to import) and `public/placeholder/` (for content: a
  block image field or the seed names `/placeholder/wireframe-600x400.svg`) are the same wireframe
  stand-in imagery; delete both once real assets land.
- `/privacy`, `/terms`, `/cookies` and `/accessibility` are generated from `site.legal` in
  `vitops.json` (`[...slug].astro` → `<LegalPage>`); there is nothing to write or paste. Change the
  facts in the config, not the prose. They show a review notice until an admin marks them reviewed
  under **Legal pages** in the admin; never mark one reviewed for the client. An EmDash page at the
  same slug overrides the generated one.
- `SETUP.html` is the onboarding checklist (the `setup` skill). Tick a box only for a step you
  completed, never for a human-only one (the Cloudflare API token, domain cutover, legal documents).

## Branches

Work on a feature branch and open a PR into **`main`**, which deploys production on merge, so never
merge it unless the user explicitly asks. If the site has a stage worker (`vpr init:stage` adds one),
push to the `stage` branch to try a change on `stage.<domain>` first. Shipping is not a package
release: no changeset or version bump.

## Commands

This is a **Vite+** project: use `vp` (and `vpr` for scripts), not `pnpm`/`npm`/`npx`. Scripts that
wrap Astro go through `vpr` (`vpr dev`, `vpr build`), because `vp dev`/`vp build` skip Astro.
`vpr dev` returns immediately (the server runs in the background): check it with
`vp exec astro dev status`, read `vp exec astro dev logs --follow`, stop with
`vp exec astro dev stop`; the site is at <http://localhost:4321>. `package.json` lists the scripts;
`vp check` and `vpr typecheck` verify a change. `vpr init:github` and `vpr init:hosting` are one-time
setup, only when the user asks.

## Where to look

- **Skills** are listed in the block at the top; load the one matching the task before starting.
- **Reference** for this project's own tokens, classes, blocks and config: `vp exec vitops docs`.
- `.mcp.json` preconfigures the Astro and EmDash docs MCP servers; search them before relying on
  pre-trained knowledge. The EmDash skills (`building-emdash-site`, `emdash-cli`, …) are installed
  per project to match the pinned `emdash`; if `.agents/skills/building-emdash-site/` is missing:
  `vp dlx skills add emdash-cms/skills --skill '*' -y`.
- **Improving the toolkit:** when you work around a framework built-in, add bespoke CSS or a
  site-local block, or find a doc wrong or missing, and the need is **not** unique to this site,
  record it in `UPSTREAM.md` at the repo root: what you tried, what failed or was missing, the
  workaround (file path), the change you'd propose, and the package. Mention new entries in your
  end-of-task summary. Never patch `node_modules`.
