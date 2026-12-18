---
name: vitops-emdash-pages
description: Use when authoring or changing a page's layout or content on this EmDash site — choosing between a `vitops_*` block and an HTML block, block `theme`/`anchor`/`className`/`style`, nesting sections, page openers and heroes, widget areas, heading levels, card grids, the header (`site.chrome`, `<Masthead>`, mega menus), or before creating any block type.
---

# Building pages

## Two rungs, in this order

1. **The pattern's EmDash block** (`vitops_*`). Minor tweaks go through its escape hatches:
   `theme` (a backdrop from the site's colour roles), `className` (classes that already exist) and
   `style` (CSS custom properties the design system defines, never a literal colour).
2. **An HTML block built from the framework**: framework classes and `wc-*` elements. Only for a
   bespoke design no block can express.

A change to how the whole site looks is a design-system edit (`vitops.json`, or the admin's design
system editor), not page work. Templates use the same patterns' Astro components. Never a new CSS
file, a new component or a literal colour for page UI. When neither rung fits, read
`custom-blocks.md` (next to this file) before touching code: it has what comes after the two rungs
(widget areas, site code, upstreaming) and the rules for a block type.

Look up before writing, rendered from this project:

- `vp exec vitops docs pattern <name>`: the block, its fields and escape hatches, the Astro
  component and the HTML-block snippet for one pattern (no name lists them all).
- `vp exec vitops docs tokens [prefix]`: every CSS variable a `style` field may set.
- `vp exec vitops docs blocks [type]`, `vp exec vitops docs classes [group]`,
  `vp exec vitops docs config <path>` (`site.chrome`, for example).

Check after writing: `vp exec vitops emdash lint-content --file <export.json>` reports a `className`
or `style` variable that resolves to nothing, a literal colour, and an HTML block that rebuilds a
pattern which has a block. `vp exec vitops lint` does the same for the site's own code and CSS.

## Blocks

- The editor's insert menu offers the `vitops_*` blocks.
- **Editing through the API or MCP replaces whole fields.** An update that sends a `portableText`
  field (a page's `layout` or `content`, a section's body) or a repeater writes exactly the array
  you send: there is no patch or merge. Sending only the section you changed deletes every other
  section on the page. Always read the entry first, change the one block in the full array (match
  it by `_key`, keep every other block's `_key`), and send the whole array back. Before writing,
  check that the block count and the `_key` list match what you read, apart from the change you
  meant. If the write went wrong, restore from the entry's revision history (collections with revisions on) rather than rebuilding by hand.
- **Nesting.** A block type with a `portableText` field, such as `vitops_section`, holds other
  blocks. A `vitops_*` block holds only scalar fields and repeaters (cards, gallery images,
  accordion items, slides), so it can't. EmDash's built-in `columns` doesn't render `vitops_*`
  children. For layout, nest in a section, use a `blocks` field, or hand-write the template with
  `@getvitops/astro` components (`Subgrid`, `Cards`, `Carousel`, …).
- **Tabs with blocks in the panels.** `vitops_tabs` takes text panels only. For panels that hold
  any blocks, use the markers in the flat body: an optional `vitops_tabsStart` (the tab list's
  `label`, `level`, `orientation`, `variant`, `hash`), then a `vitops_tab` (`label`) before each
  panel's blocks, then `vitops_tabsEnd`. Each tab's panel is every block after it up to the next
  marker; a tab's `anchor` becomes its panel id. They are grouped on the server where the body
  renders through `<VitopsContent>` or a section body; a bare `<PortableText>` shows each tab as
  an `h3` with the content flat after it.
- **Images.** An image field holds a URL: the media library's, or a path under `public/`. Until
  real imagery lands, use the wireframe placeholders at `/placeholder/wireframe-600x400.svg`
  (also `400x400`, `400x600`, and `.png`). `src/assets/placeholder/` holds the same files for
  templates to import, but content cannot name them: the bundler hashes their URLs.
- **Page opener.** Use `vitops_section` at heading level 1 with its button fields (`cta_label`,
  `secondary_label`) and `stack: rhythm`; don't nest a `vitops_hero` or another section wrapper in a
  section body, which renders two layers of `section > .centered`. `vitops_hero` is for a hero
  that stands alone (it carries option cards). When a section exists only for its band (tone,
  backdrop, attach) around blocks that set their own width, set `layout: flat`. That drops the
  `.centered` column and `.section__inner`, keeps the head in the reading column, and ignores
  `width` and `stack`.
- **`<main>` is a landmark, not a layout.** The layout's `<main id="main">` carries no `centered` class: a band owns its own width, so a `.centered` main would hold every band's background to the text column. Plain content takes its own `<div class="centered">` (`<VitopsContent>` wraps the text between bands for you); hand-written page content needs the wrapper added. A site scaffolded before 9.0 that still has `<main class="centered">` gets an error from `vitops lint`, and `vitops lint --fix` removes the class.
- **Width and layout: pick them on purpose.** `width: measure` (about 65ch) and `layout: stack`
  suit running, blog-like text, and they are the defaults, so a section keeps them unless
  something chooses otherwise. A top-level section of a marketing page (services, features, stats,
  pricing, logos, reviews, a call to action) often reads better wider (`spotlight` or `breakout`)
  or with a layout such as `split` (heading beside its content) or `center`; consider that first,
  and keep `measure` where the content is narrow by nature. A full-bleed band with its content in
  the `measure` column shows as a narrow strip on a wide page, and nothing flags it. A section
  nested inside another follows its parent's width.
- **Section, block or widget area?** Copy-and-edit content is an EmDash Section. The same content
  everywhere (announcement bar, pre-footer call to action, sidebar, footer columns) is a **widget
  area**: define it under Widgets in the admin and render it with `<VitopsWidgetArea name="…" />`
  from `@getvitops/emdash/astro` in the layout, or in page content with the `vitops_widgetArea`
  block. Page-specific content is blocks. An area can't hold another area. Saving a widget or area
  purges every cached page that shows it, so the edit is live on the next request, with no deploy.
- **Escape hatches on every block:** `theme` (a backdrop from the site's colour roles, `surface` or
  `brand-primary:solid`, with the readable text for it picked by the design system, so contrast is
  not the editor's judgement), `anchor` (the `id`, for `#links`), `className` (extra classes; under
  the tailwind format only ones the site already uses) and `style` (CSS custom properties only,
  e.g. `--p-card: 2rem`; anything else is dropped). The same backdrop is available on a widget area
  (`<VitopsWidgetArea theme="…">`) and on your own markup (`themeAttrs('surface')` from
  `@getvitops/emdash/astro`, spread on the layout's `<body>`). On an element that has its own
  `class`, pass the classes as the second argument (`{...themeAttrs('brand-primary', 'centered region')}`):
  spreading it beside a literal `class` emits two `class` attributes and the browser keeps only the first.
- **HTML block, for what the blocks don't give you.** The editor's HTML block renders with the whole
  framework and no deploy: Tier 1 classes, shipped `wc-*` elements, inline `svg`, `button` /
  `details` / `dialog`, `aria-*`, `role`, `popover` and `command` / `commandfor`, and `style=""` of
  custom properties only. Its **CSS tab** is emitted unscoped after the markup, so prefix selectors
  with a section `anchor` (`#promo .card { … }`). Never script or `on*`; a CSS field with `url(`,
  `@import`, `@font-face`, a `\` escape or `<` is dropped whole. The admin preview is narrower than
  the live page (no `wc-*`, no `svg`), so check the live page. `custom-blocks.md` has
  the full rules.
- Override a block per site with `<PortableText components={{ type: { 'vitops_cards': MyCards } }} />`;
  hide one with `vitopsEmdash({ blocks: { exclude: [...] } })`. Before adding a block **type**, read
  `custom-blocks.md`: a token override, composing blocks, an HTML
  block or a widget area almost always fit, and none of them needs a deploy. Types can't be renamed
  or deleted once pages use them.
- **One `<h1>` per page.** The template's page routes render the title as an `<h1>`, and a hero's
  heading level defaults to `h1`, so set a hero's level to `2` on those pages (or let the hero own
  the `h1`). Use `p` for a display heading that is not part of the outline. `vitops emdash build`
  warns on any page without exactly one `<h1>`.
- **Tables.** EmDash's own table block is for plain data. `vitops_comparison` compares options: the
  column headings go one per line (the first is the heading over the features, and may be blank), and
  each row is a feature with its values separated by `|`. A `yes` / `no` (`✓`, `-`, `oui`, `non`)
  value becomes a mark with "Included" / "Not included" spoken. `highlight` is the recommended
  option's number. Plan cards with prices and buttons are `vitops_pricing`. A page often uses both:
  the cards, then the comparison under them.
- **Timeline.** A history or a schedule is `vitops_steps` with Marker set to Dots and a date on each
  step. `2019`, `2024-03` and `2024-03-15` are also written as a machine-readable `<time datetime>`;
  any other date ("Spring 2024") is shown as written. Not a separate block.
- **Sub-navigation bar.** A section's own row of pages (Software: Overview, Websites, Integrations,
  Book a demo) is a `vitops_nav` block with layout "Sub-navigation bar". Its heading becomes the section
  name inside the bar, not a heading, so repeating the bar on each page adds nothing to the outline.
  "Last link at the far end" pushes a call to action right. Make one EmDash menu per section and place
  the block at the top of each of its pages, or in a widget area that those pages share.
- **Latest posts.** `vitops_posts` lists the newest published entries of a collection (default
  `posts`) as cards: featured image, title link, excerpt and date. Category narrows it to one
  term's slug, and "Show category" puts the first category above the title. It reads the page's
  language, so a French page lists French posts. Each card links through the collection's URL
  pattern, so set one (`/posts/{slug}`) or the links fall back to `/<collection>/<slug>`.
- Labels: `badge` is static (status, count, category); `tag` may be editable or dismissable, and a
  question answered by picking tags is `.tag-select`. Don't invent `chip` or `pill`. The button class is `btn`.

## Block options and recipes

Before writing CSS or a block type, check `recipes.md` (next to this file): the options blocks
already expose (inline stats, attached sections, split alignment, card title element and marker,
steps variants, flow) and scoped-CSS recipes for status rows, mock window frames and multi-column
flows.

## Layout foundations — the answer, not a starting point

| About to write…                                         | Write instead   |
| ------------------------------------------------------- | --------------- |
| a `wrap`/`wrapper`/`container`/`inner` class            | **`centered`**  |
| `max-width` + `margin-inline: auto`                     | **`centered`**  |
| `padding-block` on a section                            | **`region`**    |
| margins between headings/paragraphs/lists               | **`rhythm`**    |
| `display: grid` + `grid-template-columns: repeat(n, …)` | **`subgrid`**   |
| `repeat(auto-fit, minmax(…))`                           | **`grid-auto`** |
| `display: flex` + `gap` for a row of controls           | **`cluster`**   |

`centered` is a grid of _named tracks_: a child widens itself with `breakout`/`spotlight`/
`fullbleed` without the parent knowing, which a bespoke `.wrap` can't do.

- **More than one card means `subgrid`**, so headings and CTAs align across the set:
  `<ul class="subgrid subgrid-cols-3" role="list">` with `<li class="card subgrid-card">`, or
  `<Subgrid />` (renders the slot verbatim; author the `<li>`s).
- **A card that is a link:** `stretched-link` inside it is zero-JS but kills text selection;
  `<Cards>` keeps selection and falls back to the same link with no JS. Never both. Never
  `<li><a class="card">`: the `li` is the grid item, so the tranches don't align.
- `vpr lint:design` reports all of these and the pre-commit hook fails on them. Fix the class, not
  the CSS.

## The header: `site.chrome`

The header is configuration, not markup. `site.chrome.masthead` sets position
(`static|sticky|fixed`), `surface` (`solid|glass|transparent`), `layout` (`full|inset|floating`),
`height`, `inset` and `elevation`, plus `states`: a partial look per scroll state (`atStart`, `atEnd`,
`scrollingToEnd`, `scrollingToStart`; later wins; animated) taking `layout`, `height`, `inset`,
`surface`, `elevation` and `hidden`. A full-width banner that floats once scrolled is
`layout: "floating"` with `states.atStart: { layout: "full", height: "6rem", surface: "transparent" }`;
hide-on-scroll is `states.scrollingToEnd.hidden`; a bar hidden until first scroll is
`states.atStart.hidden`. A state that hides at the start, or changes size or layout, makes the bar
`fixed`; `site.chrome.nav` sets `compact` (`drawer|dropdown`), `drawerSide`,
breakpoints and depths. A `<Masthead>` prop overrides one field for a layout (a landing page can be
`position="fixed" states={{ atStart: { surface: 'transparent' } }}`). A sticky masthead sets `--top-offset`
itself, so anchors clear it. Nav tiers are menus: `primary`, optional `primary-mobile` and
`primary-mega`. For the mega panel's featured column, create a widget area named
`mega-<item url slug>` (e.g. `mega-services`), or put `mega-area:<name>` in the menu item's CSS
classes.

## Rendering mode

An EmDash site is `output: 'server'` with **route caching and no prerendering.** Public pages
render on demand and are cached at the edge; each route passes its EmDash `cacheHint` to
`setPageCache()` (`@getvitops/emdash/astro`), and a publish purges the tags it changed, so it is
live on the next request with no rebuild. Don't put `export const prerender = true` or
`getStaticPaths()` on a public route: that freezes widget areas, the design-system override and
content at build time. `vitopsHosting()` supplies the adapter and the cache. `@astrojs/sitemap`
lists prerendered routes only; EmDash serves its own sitemap from the database.
