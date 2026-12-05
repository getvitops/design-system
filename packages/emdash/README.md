# @getvitops/emdash

EmDash CMS **native plugin** for the Vitops design system. It gives content
editors Vitops patterns as Portable Text blocks in the EmDash admin
(`/_emdash/admin`) — inserted from the slash menu, edited with simple forms,
and rendered on the public site with the design-system web components and CSS
framework (accessible no-JS fallbacks included).

## Install

The plugin **composes with** the `vitops()` Astro integration from
`@getvitops/astro` — the integration generates the design-system CSS and copies
the web-component bundles into `public/vitops/`; this plugin adds the
editor-facing layer. You need both:

```js
// astro.config.mjs
import react from '@astrojs/react';
import vitops from '@getvitops/astro';
import { vitopsEmdash } from '@getvitops/emdash';
import emdash, { local } from 'emdash/astro';
import { sqlite } from 'emdash/db';

export default defineConfig({
  output: 'server',
  adapter: /* node/cloudflare */,
  integrations: [
    react(),
    vitops({ css: { input: 'design-system.json', format: 'tailwind', out: 'src/styles' } }),
    emdash({
      database: sqlite({ url: 'file:./data.db' }),
      storage: local({ directory: './uploads', baseUrl: '/_emdash/api/media/file' }),
      plugins: [vitopsEmdash()],
    }),
  ],
});
```

Tested against `emdash@1.5.x`.

## Rendering mode

An EmDash site runs `output: 'server'` with an adapter (`vitopsHosting()` supplies it), and its
**public pages render on demand and are cached at the edge**. A publish purges the cache tags of
what changed, so it is live on the next request: **no rebuild, no deploy.** (A plain Astro site is
the opposite and should stay `output: 'static'` — see
[`@getvitops/astro`](../astro/README.md#rendering-mode).)

```js
// astro.config.mjs
const { adapter, database, storage, cache, routeRules } = await vitopsHosting();
export default defineConfig({ output: 'server', adapter, cache, routeRules /* … */ });
```

`cache` is the route-cache provider for the target (`cacheCloudflare()` on Workers, `memoryCache()`
on Node) and `routeRules` sets lifetimes for the scaffold's public routes. Astro's route cache is
experimental: pin versions. `astro dev` never caches, so test caching against a production build.
Set `toolbar: 'client'` on `emdash()` too: the cache key ignores cookies, so a server-injected editor
toolbar would come and go with whoever primed the cache.

Each public route passes the `cacheHint` its EmDash query returned to `setPageCache`, **before**
handling a miss:

```astro
---
// src/pages/[...slug].astro — on demand, no `prerender`, no `getStaticPaths`
import { getEmDashEntry } from 'emdash';
import { VitopsContent, setPageCache } from '@getvitops/emdash/astro';
import Layout from '../layouts/Layout.astro';

const { entry: page, error, cacheHint } = await getEmDashEntry('pages', Astro.params.slug!);
if (error) throw error;
setPageCache(Astro, cacheHint);
if (!page) return Astro.rewrite('/404');
---

<Layout title={page.data.title as string}>
  <VitopsContent value={page.data.content as never} />
</Layout>
```

`setPageCache` merges the hint's tags with a `design` tag every page carries, and does nothing when
caching is off. What purges what:

- **An entry publish, edit or delete:** EmDash invalidates its tags (entry, collection, menus).
- **A widget or widget-area save:** `VitopsWidgetArea` (and the `vitops_widgetArea` block) tag their
  page with the area's tag via `getWidgetAreaWithCacheHint`, and EmDash purges it on every save.
- **A design-system editor save:** mount `designSavePurge()` in `src/middleware.ts`. A plugin route
  has no cache handle, so the middleware invalidates the `design` tag after a successful save. The
  saved tokens are emitted as `html:root{…}`, so they beat a token the site restates in its own
  `:root`.

Keep a route **off** the cache with `Astro.cache.set(false)` when it is personalised. Don't add
`export const prerender = true` to a public route: it freezes widget areas, the design-system
override and content at build time and brings back the rebuild-on-publish model.

If you are building a **distributable EmDash theme** rather than a site, the same applies: content
pages stay server-rendered, since a theme's users edit content in the admin and expect it live.

## The `htmlBlock` renderer

`blockComponents` includes `htmlBlock`, which EmDash merges **over its own** HTML-block renderer
(core < plugin < your `components`). EmDash's renderer keeps a small allowlist and ignores the block's
`css` field; this one renders the inline kind with what the framework's tiers need:

- **Allowed:** EmDash's own allowlist plus every shipped `wc-*` element (not admin tooling such as
  `wc-theme-editor`), inline `svg` (shapes, gradients, `use` of a same-page or icon-sprite symbol),
  `button`, `details`, `summary`, `dialog`, `aria-*`, `role`, `hidden`, `lang`, `popover`, `command` /
  `commandfor` / `popovertarget`, and `style=""` limited to **custom properties** (the same line
  `rootAttrs` draws).
- **Never:** `<script>`, `on*` handlers, `form`/`input`, `foreignObject`, SVG `animate`/`set`, a
  `<use>` that points off-page.
- **The `css` field** is emitted as one `<style>` after the markup, **unscoped on purpose** so a
  page-level block can adjust its neighbours: prefix selectors with a section `anchor`
  (`#promo .card { … }`). A field containing `url(`, `image-set(`, `src(`, `@import`, `@font-face`,
  `@namespace`, a `\` escape or `<` is dropped whole and logged, because those make the browser fetch
  an editor-chosen address. Anyone who can edit content can write it, as in EmDash; restrict the
  block in the admin if that is too wide.
- **Isolated** blocks (a sandboxed iframe for third-party embeds) go to EmDash's own renderer
  unchanged, with their `html`, `css` and `js`.

EmDash's admin preview of an inline block uses the core allowlist, so `wc-*` and `svg` do not preview
in the editor; **the live page is the truth.** If you render `<PortableText>` with your own
`components`, pass `{ type: { htmlBlock } }` (`import { blockComponents } from
'@getvitops/emdash/astro'`) to keep it. `@emdash-cms/admin` (for EmDash's allowlist) is a peer.

## Hosting seam: `vitopsHosting()`

One call resolves the Astro adapter + EmDash database/storage for a hosting
target, so a site can start on Cloudflare and later move to a Node host
(VPS / docker-compose / k8s) — or back — by flipping one value:

```js
// astro.config.mjs
import { vitopsEmdash, vitopsHosting } from '@getvitops/emdash';

const { adapter, database, storage } = await vitopsHosting();

export default defineConfig({
  output: 'server',
  adapter,
  integrations: [react(), emdash({ database, storage, plugins: [vitopsEmdash()] })],
});
```

| Target                 | Adapter                      | Database                                | Storage                  | Install                                               |
| ---------------------- | ---------------------------- | --------------------------------------- | ------------------------ | ----------------------------------------------------- |
| `cloudflare` (default) | `@astrojs/cloudflare`        | D1 (`binding: 'DB'`, `session: 'auto'`) | R2 (`binding: 'MEDIA'`)  | `pnpm add @astrojs/cloudflare @emdash-cms/cloudflare` |
| `node`                 | `@astrojs/node` (standalone) | SQLite (`file:./data/emdash.db`)        | local (`./data/uploads`) | `pnpm add @astrojs/node better-sqlite3`               |

- Target precedence: `HOSTING` env var > `options.target` > `'cloudflare'`.
- Adapter packages are resolved lazily — install only the stack you use; a
  missing one fails with install instructions.
- Overrides: `vitopsHosting({ cloudflare: { dbBinding, mediaBinding, session } })`
  or `vitopsHosting({ node: { databaseUrl, uploadsDir, database, storage } })` —
  the `database`/`storage` escape hatches take full descriptors, e.g.
  `postgres()` from `emdash/db` or `s3()` from `emdash/astro` for production
  Node hosts.
- On Node, scheduled publishing runs in-process — no worker/cron trigger.
- Switching an existing site is a data migration, not a rewrite: content lives
  in the database (D1 export / EmDash seed round-trip), media in the storage
  backend (bucket/directory copy). Both directions work.

## Editor blocks

| Slash-menu entry | `_type`               | Renders                                                    |
| ---------------- | --------------------- | ---------------------------------------------------------- |
| Link or button   | `vitops_actionLink`   | sprite-icon `<a>`, styled `.link`/`.btn`/`.cta`            |
| Image compare    | `vitops_imageCompare` | `<wc-image-compare>` before/after slider                   |
| Copy snippet     | `vitops_copyButton`   | `<wc-copy>` with code/inline fallback                      |
| Banner           | `vitops_banner`       | `<wc-dismissable>` banner with tone colours                |
| Disclosure       | `vitops_details`      | native `<details>`/`<summary>`                             |
| Accordion        | `vitops_accordion`    | a group of `<details>`; optionally one-open-at-a-time      |
| Carousel         | `vitops_carousel`     | `@getvitops/astro`'s `<Carousel />` over a Slides repeater |
| Gallery          | `vitops_gallery`      | `<Gallery />` — thumbnail grid opening a lightbox carousel |
| Cards            | `vitops_cards`        | `<Cards />` — a grid of `.card`s, whole-card click with JS |
| Marquee          | `vitops_marquee`      | `<Marquee />` — a continuously scrolling row               |
| Logo             | `vitops_logo`         | `<Logo />` — one brand: an image and a name                |
| Flow             | `vitops_flow`         | `.flow` — boxed steps joined by labelled arrows            |

All blocks render accessible markup that works without JavaScript; the
web components progressively enhance it. Each is a thin adapter over the matching
`@getvitops/astro` component, so the markup exists once. `@getvitops/generator`'s `TIERS`
manifest lists which block renders which pattern (its `emdash` key, the `vitops docs components`
"EmDash blocks" table), and `blocks.test.ts` fails if a block and the manifest disagree.

Repeating data (cards, gallery images, accordion items, marquee items, carousel slides) is a
**repeater** field; images can be a media-library URL or any `http(s)`/relative URL. Link and image
URLs with any other scheme (`javascript:`, `data:`) are dropped at render time.

### Choosing and extending the blocks

```js
vitopsEmdash({
  blocks: {
    exclude: ['vitops_marquee'], // or `include: [...]` as an allowlist
    extra: [
      {
        type: 'acme.pricing',
        label: 'Pricing table',
        fields: [/* Block Kit */],
      },
    ],
  },
});
```

`extra` adds **editor** definitions only. This plugin cannot render a block it has never heard of,
so the site maps each of its own types to a component, and can replace a `vitops_*` renderer the same way:

```astro
<PortableText
  value={page.data.content}
  components={{ type: { 'acme.pricing': PricingTable, vitops_cards: MyCards } }}
/>
```

EmDash merges renderers as built-ins, then plugin `blockComponents`, then this `components` prop, so
the site's entry wins.

## Script delivery

The web-component runtime (`/vitops/{polyfills,elements,deferred}.js`) must be
loaded on pages that render these blocks. Pick **one**:

- **`scripts: 'integration'` (default)** — your layout renders `<Head />` from
  `@getvitops/astro`, which emits the script tags.
- **`vitopsEmdash({ scripts: 'fragments' })`** — for layouts built on EmDash's
  `<EmDashHead/>`/`<EmDashBodyEnd/>` components: the plugin injects the tags
  via the `page:fragments` hook (requires the `hooks.page-fragments:register`
  capability, which the descriptor declares automatically).

Enabling both would load the scripts twice (harmless — element registration is
guarded — but wasteful).

## Patterns that contain other blocks

A `vitops_*` Portable Text block holds only scalar fields and repeaters, so it cannot hold other
blocks. A block _type_ with a `portableText` field can: `vitops_section`'s `body` holds any blocks,
so a section containing cards or stats is a section whose body holds `vitops_cards` or
`vitops_stats`. For a hero or a card holding a button, two routes:

- A **`blocks` field** (EmDash's typed page-composition field): define block types such as `hero` or
  `split` in the seed, and map each to an Astro component built from `@getvitops/astro`
  (`Subgrid`, `Cards`, the `.split` classes) with `defineBlockComponents`.
- **Sections** (`/section`): compose the pattern once as reusable content and let editors insert copies.

EmDash's built-in `columns` block renders its children with marks only, so a `vitops_*` block placed
inside one does not render. Use a `blocks` field for layout instead.

**Landing pages.** A new `@getvitops/create` emdash site ships this wired up: a `landings` collection
whose `layout` is a `blocks` field of `vitops_section`, the `vitops_section` block type in its seed,
and `src/pages/landings/[slug].astro` to render it (on demand and cache-tagged, like `pages`). Create a landing in
the admin and stack sections, each holding any Vitops block. An existing site adds the same with
`vitops emdash schema apply` from a site that has it, or by hand: put `...vitopsBlockTypes()` in the
seed's `blockTypes` (applied at first boot only), add the collection with
`emdash schema create landings` and a `blocks` field, and copy the route.

Not yet blocks: dialog (no component yet). Tree takes an indented outline, because Block Kit fields
can't nest: one node per line, indent to nest, `| badge` for a chip (`vitops_tree`). Entries and
reviews are blocks (`vitops_entries`, `vitops_reviews`; reviews read `.vitops/reviews.json` through
the build-time `virtual:getvitops/reviews` import). Form controls (`<wc-combobox>`, `<wc-range>`) and
inline formatting (`<wc-format>`) have no block: they belong inside a form or other content, not as a
block of their own.

## Changelog

This package's history: [`CHANGELOG.md`](./CHANGELOG.md) (shipped in the npm tarball, so it
also reads from `node_modules/@getvitops/emdash/CHANGELOG.md`). This package versions
independently of the `@getvitops` toolchain (`core`/`generator`/`utils`/`cli`/`vite`/`astro`,
which share one version).
