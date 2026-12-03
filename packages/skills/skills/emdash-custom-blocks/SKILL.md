---
name: emdash-custom-blocks
description: Decide how to build a section without blocking the editor. Use before creating, renaming or deleting any block type or `src/components/blocks/*` renderer, and when asked to "add a block", "make an editable section" or "add a component the editors can place". Most sections need no new block type and no deploy.
---

# Build a section without blocking the editor

Everything an editor touches is runtime data: content, the design system, widget areas and the
HTML blocks in a page all change from the CMS and are live on the next request, with no rebuild.
A new block type is the most expensive way to get a section onto a page: it needs a renderer, so
it needs a **deploy**, and **a block type cannot be renamed or deleted** once pages use it (see
"Lifecycle"). So work down this ladder and stop at the first rung that fits.

## 1. The ladder

0. **Token override.** The `style` field on an existing block takes CSS custom properties
   (`--p-card: 2rem`), and the design-system editor (`/design-system` in the admin) sets site-wide
   values. If the change is a colour, a size or a spacing, this is all it is.
1. **Compose.** The `vitops_*` blocks from `@getvitops/emdash` (cards, carousel, gallery,
   accordion, details, banner, hero, marquee, image-compare, stats, steps, logos, …) resolve inside
   any block type's `portableText` field, so "a section with a heading, intro and a row of cards"
   is a section whose body holds `vitops_cards`, not a new type. Every block takes `className`
   (classes that exist), `anchor`, `style` and `theme`. `vp exec vitops docs components` lists
   every block and which tier provides it.
2. **HTML block.** For a layout or a look the blocks do not give you, an editor adds an **HTML
   block** in the page and writes the markup and CSS in the admin. It renders with the whole
   framework: Tier 1 classes (`centered`, `rhythm`, `card`, `btn`, …), Tier 2 `wc-*` elements, and
   its CSS tab. No deploy. See "HTML blocks" below.
   - A section that repeats across pages goes in a **widget area** (admin → Widgets) and is placed
     with the `vitops_widgetArea` block, so it is edited once and updates everywhere. Widget
     edits purge every page that shows the area.
3. **Site code**, only when the section needs **server data or logic at render time** (a query, a
   signed-in state, a third-party API). A site-local block type, with its renderer in
   `src/components/blocks/`, or CSS in `src/site.css`. Even then, **ship the rung-2 version now**
   and record the code change in the site's handoff file; never create a block type in the CMS
   before its renderer is deployed (see "Lifecycle"). Sections 2 to 4 below apply from here.
4. **Upstream**, only a missing _primitive_: a generic Tier 1 class or pattern, a Tier 2 element,
   or a field on an existing block. Raise it against the toolchain (`getvitops/design-system`).
   **A bespoke section is never upstreamed**, even if a second site would want one: that site
   composes its own from the same primitives. The toolkit does not grow a component per UI
   pattern. A new block earns its place only when the pattern recurs across many kinds of site,
   its content is structured data editors maintain field by field, hand-written HTML would drift
   between copies, and its CSS stays small (about 1 KB gzipped: framework CSS ships to every site,
   and on-demand CMS pages are never purged). Otherwise it is an option on an existing block, or a
   scoped-CSS recipe: see `recipes.md` in the `emdash-building-pages` skill.

A form, a section container, a stats row, a logo grid, a CTA band and a steps list are already
upstream: compose them (rung 1) rather than rebuilding them.

### HTML blocks

The editor's slash menu has an **HTML** block with `html`, `css` and `js` tabs. The site renders
the inline kind with the framework's allowlist:

- **Kept:** the usual text, list, table, `img`, `a` markup; every shipped `wc-*` element (not the
  admin tooling like `wc-theme-editor`); inline `svg` (shapes, gradients, `use` of a same-page or
  icon-sprite symbol); `button`, `details`, `summary`, `dialog`; `aria-*`, `role`, `hidden`, `lang`,
  `popover`, `command` / `commandfor` / `popovertarget` (so a dialog opens with no script); `class`,
  `id`, `data-*`; and `style=""` limited to **custom properties**.
- **Stripped:** `<script>`, every `on*` handler, `form` and `input`, `foreignObject`, SVG
  `animate`/`set`, any `style=""` declaration that is not a custom property, a `<use>` that points
  off-page, and link schemes other than http(s), ftp, mailto and tel.
- **The CSS tab** is emitted as one `<style>` after the markup and is **unscoped on purpose**, so a
  page-level block can adjust its neighbours. Prefix selectors with the section's `anchor`
  (`#promo .card { … }`) so it stays to one section. A CSS field containing `url(`, `image-set(`,
  `src(`, `@import`, `@font-face`, `@namespace`, any `\` escape or any `<` is **dropped whole** (and
  logged), because those make the visitor's browser fetch an address an editor chose.
  `var(--space-4)` and the framework's tokens work.
- **The `js` tab** is for an **isolated** block (a sandboxed iframe, for third-party embeds only).
  An inline block's `js` is ignored. Reach for a `wc-*` element before script.
- EmDash's admin preview of an inline block uses its own, smaller allowlist, so `wc-*` and `svg`
  do not preview in the editor. **The live page is the truth.**

Tier 1 and Tier 2 vocabulary: `vp exec vitops docs classes` and `vp exec vitops docs components`.

### Don't get blocked

When the CMS cannot reach the design (a mockup needs server data, a selector the allowlist
refuses, a token that does not exist), **publish the closest CMS version, write the exact gap into
the site's handoff file, and move on.** The gap is the selector, the CSS, and why the CMS cannot do
it, so a developer can close it in one change. Do not stop the editor to ask for a block type or a
redeploy, and do not create a block type in the CMS ahead of its renderer.

## 2. Naming: check the framework's vocabulary first (rung 3)

Block types are permanent, so the name has to be right the first time. Before you
name one:

- Run `vp exec vitops docs components` and `vp exec vitops docs classes`. If the
  framework already has a pattern by that name, **use its meaning**: `badge` is a
  _static_ label; `tag` is a label that may be static or dynamic (editable,
  dismissable). Never `chip` or `pill`. A block called `chips` that renders badges
  cost one site a new type, a content migration and a permanently retired type.
- Prefix site-local types with a short site code (`acme_section`), never `vitops.`
  — that namespace belongs to the toolchain.
- Name the thing, not its look: `section`, `steps`, `logos`; not `green-box`.

## 3. Field and renderer conventions (rung 3)

- **Colour: `tone` plus optional `color`.** `tone` takes a **role** name from
  `vitops.json`'s `colors.roles` (preferred), falling back to a semantic name
  (`info` `success` `warning` `danger`); `color` is the escape hatch for a palette
  hue/step and should be rare — a site that sets it on every item is telling you a
  role is missing. A select field can only list static options, so either list the
  roles you actually use or take a validated string. Resolve it in one shared helper
  (`src/components/blocks/tone.ts`) rather than per block.
- **Class names cannot be built from field values.** Tailwind only emits classes it
  can read in source, so `` `bg-${tone}` `` produces nothing. Resolve a tone to CSS
  custom properties (or a lookup table of whole class names) instead.
- **Links are `url` fields**, not `string`: EmDash's `url` type accepts site-relative
  paths. (`string` is a mistake that needs a breaking version to undo.)
- **Repeater sub-fields are scalar-only** (no `portableText`, no links inside text),
  so a checklist is one newline-separated `text` field. Don't fight it; rich item
  bodies need EmDash to lift that limit.
- **Nesting needs a `portableText` field.** A `vitops_*` Portable Text block holds
  only scalars and repeaters, so it can't contain blocks. A block _type_ with a
  `portableText` field can (`vitops_section`'s `body` holds any blocks), so "a
  section containing stats" is a section whose body holds `vitops_stats`. A flat
  sequence of siblings works too, but per-section backdrops don't carry across them.
- **Reach for framework classes** (`centered`, `region`, `rhythm`, `subgrid`,
  `cluster`, `font-*`, `card`, `badge`, `tag`) in the renderer; run
  `vpr lint:design` — hand-written layout CSS in a block is the signal that the
  framework may be missing a _primitive_ worth upstreaming (rung 4), never a whole section.
- A card title is a heading: render a real `<h2>`–`<h4>` with a level prop, not a
  styled `<p>`.

## 4. Lifecycle (rung 3)

- **Create** with the schema tools (the `schema_*` actions on the site's MCP server,
  `/_emdash/api/mcp`) or the admin; commit the matching renderer and the
  `emdash export-seed` output so a fresh environment gets the same model.
- **A breaking change is a new version**, not an edit: add the version, migrate the
  entries that use the old one, then activate it. Two things the tooling does not say:
  `schema_activate_block_type_version`'s `expectedFingerprint` is the fingerprint of
  the **currently active** version, not the one you are activating (a mismatch is a
  `CONFLICT`), and `schema_update_block_type` **replaces the whole `fields` list**, so
  send every field, not just the changed one.
- **Migrating content:** `emdash content update` has no `--migrate-blocks` flag; the
  REST route `PUT /_emdash/api/content/<collection>/<id>` with
  `{ data, _rev, migrateBlocks: true }` does (it takes Portable Text arrays; the CLI
  and MCP take Markdown). Updating a published entry stages a **draft** — a separate
  `content publish` is needed before the live page changes; once published it is live on
  the next request, with no rebuild.
- **Retiring is not deleting.** A type that was renamed or superseded stays in the
  database and the seed permanently; keep its renderer mapping old values so existing
  content still renders, mark it retired, and stop offering it to editors.
- **Typed fields:** `emdash types` does not type `blocks` fields (they come out as
  `unknown[]`); hand-write a value type per renderer until EmDash generates it.
