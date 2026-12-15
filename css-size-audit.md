# CSS size audit (2026-12-06)

Measured against `dist/styles.min.css` (bricks) and `site/src/styles/styles.css` (css format) on `dev` at e273a2d. Status: proposals, nothing implemented yet. Re-run the measurements before acting on a number.

## Context

The question was whether the framework CSS (about 40 kB compressed) should be stripped down. Three ideas were on the table: drop the named font and colour classes, add a Tailwind-style pruner, or wait for CSS `@function`/`if()`. I measured before choosing:

| Sheet                                                  | Raw    | gzip                     |
| ------------------------------------------------------ | ------ | ------------------------ |
| `dist/styles.min.css` (bricks)                         | 214 kB | 39.5 kB (brotli 32.4 kB) |
| `site/src/styles/styles.css` (css format)              | 284 kB | 46.0 kB                  |
| Same sheet after `filterCss()`, home page              | 98 kB  | **14.6 kB**              |
| Same sheet after `filterCss()`, empty page (the floor) | 79 kB  | **10.8 kB**              |

Where the full css-format sheet's gzip goes: component pattern rules take 27 kB (about 60%). All `--color-*` declarations take 2.9 kB, because 45 kB of raw text compresses well. The eight `:root` scheme and contrast blocks take about 4.8 kB. The `bg`, `text` and `border` utilities together take 2.3 kB, and the `font-*` utilities 0.8 kB.

For comparison (from memory, approximate): full Bootstrap 5 is about 30 kB gzipped, Bulma about 27 kB, and a typical purged Tailwind site 8–15 kB. So the full sheet is heavier than Bootstrap. A purged page (about 15 kB) is in Tailwind's range. The number that counts is the per-page size, and the floor below it.

## Verdict on the three ideas

- **Dropping the named classes: no.** Per-page gain is about 0, because the purge already removes unused classes. Even unpurged they are under 2 kB, and dropping them costs authoring ergonomics and a `lint --fix` migration.
- **A pruner: it already exists.** `compileIndex()`/`filterCss()` are in `packages/utils/src/purge/`, and the per-page middleware is roadmap Phase 2. Wiring it in is the biggest lever: 46 kB becomes about 15 kB. The work left is lowering its 10.8 kB floor (items 1–3 below).
- **`@function`/`if()`: no.** Both are Chromium-only, so the support policy requires a full fallback, and shipping both versions makes the sheet bigger. The saving is also mostly raw bytes: the token cascade's repetition is what gzip already removes, so it is worth about 2.9 kB at most. Revisit in years, not now.

## Recommended work (ordered by bytes saved per page)

### 1. Collapse the scheme and contrast blocks with `light-dark()` (about 3.5 kB gzip off every page)

The floor carries eight `:root` variant blocks of about 4.3 kB raw each:

- dark, twice (a media query and an attribute);
- contrast, crossed with dark (four blocks);
- plus two more.

If the `--color-*` values become `light-dark(a, b)`, and `:root[data-theme=dark]` and `data-brx-theme` set only `color-scheme`, both dark blocks go away and the contrast blocks drop from about 6 to 2 (media and attribute).

- Files: `packages/generator/src/shared.ts` (`DARK_SEL`), the colour emitter, and `packages/generator/src/contrast-more.ts`.
- `light-dark()` became Baseline widely available in about November 2026. **Before relying on it, check it against the 95% usage rule.** If it falls short, it needs an `@supports` fallback and a `TODO(support):` comment, which would cancel the saving. In that case, defer this item.
- The theme editor writes `:root` overrides. Make sure it writes `light-dark()` pairs, or that its patch still wins (see `internals/theme-editor.md`).

### 2. Teach the purge to drop unreferenced tokens and keyframes (about 2–4 kB gzip off the floor)

- 230 of 818 custom properties (143 of them `--color-*`) are never referenced with `var()` inside the sheet. They exist as API for authors.
- In `compile.ts`/`page.ts`, record for each `:root` declaration the custom property it defines. Keep the declaration only if one of these references it:
  - a kept rule (resolved transitively);
  - a `var(--x)` in the page's `style=""` attributes or inline `<style>`, which `collectTokens` must start reading.
- Do the same for `@keyframes`, which are currently `ALWAYS`-kept (1.3 kB gzip). Keep one when its name appears in a kept declaration value, including custom-property values, because the animation engine sets names through variables.
- Opt-out: pages that mount `<wc-theme-editor>` keep the whole token set.

### 3. Take the theme-editor CSS out of the shared bundle (1.1 kB gzip off every page)

- `wc-theme-editor` rules are in `dist/styles.min.css` and survive an empty-page purge. This contradicts "quarantined, opt-in" in AGENTS.md.
- Move them into the existing `editor.css` that ships with `@getvitops/core/editor`.
- Also find out why the purge keeps a `wc-theme-editor` tag selector on a page without that tag. It may be a selector `compile.ts` cannot reason about, kept whole. Fix that general case too.

### 4. Ship per-page CSS (roadmap Phase 2) and serve brotli

- This is the change that moves the number: about 46 kB becomes about 11–15 kB gzip. It is already planned, so this item only marks it as the priority.
- Brotli is 18% smaller than gzip on the same sheet. Cloudflare serves it by default. The WordPress/Bricks hosts should be checked.

### 5. Smaller cuts found in the second pass

- **Contrast-and-dark blocks repeat dark values.** 22 of their 80 tokens have the same value as the plain dark block, which the cascade already supplies. Emit only the tokens that differ: about 0.3 kB gzip. This falls out of item 1 for free; do it even if `light-dark()` is deferred. The place is `packages/generator/src/contrast-more.ts`.
- **Popover polyfill class.** `:is(:popover-open,.\:popover-open)` appears 45 times. `popover` reached Baseline widely available around October 2026. If it passes the 95% usage rule, drop the `.\:popover-open` class and its polyfill entry. The CSS gain is small (45 B gzip); the real gain is a polyfill removed from the JS.
- **Inline data-URI icons (12) cost 2.1 kB gzip**, because SVG data URIs compress badly. Each one is already gated by its own pattern or modifier, so the purge drops it when unused. The three in `anchor-link.css` repeat the same 8-declaration icon setup; hoist that into one shared rule (less than 0.1 kB). Keep the data URIs: an external sprite reference would add a request.
- **Bricks selectors in the css format.** `data-brx-theme` appears in non-Bricks output. It costs only 3 B gzip, but it belongs to the Bricks format: gate it on format for tidiness, not size.

### Checked and found not to be bloat (the expressiveness the library is for)

- **`var()` fallbacks** (1,223 of them, 2.6 kB gzip). Almost all are knob chains such as `--br-card → --br-card-group → --br-default`. Only 39 fall back after a token that is always defined, and removing those saves 98 B.
- **Component-scoped custom properties** (665 declarations, 4.2 kB gzip). They are the per-component override API.
- **`@supports` branches** (1.4 kB) are required by the support policy. **Vendor prefixes** cost 83 B. **Repeated declarations** such as `display:flex`: gzip already handles them.
- **Responsive `sm-`/`md-`/`lg-`/`xl-` families** (2.8 kB): the purge removes them per page.

### To investigate: CSS that travels with the block (a complement to item 4)

The idea: each EmDash block declares the patterns it needs in a block → patterns manifest. When it renders, it emits an in-body `<link rel="stylesheet">` for each per-pattern chunk, de-duplicated per request through a set in `Astro.locals`. This covers content added through the CMS after a deploy, with no HTML buffering and no loss of streaming.

- **Why not Astro's own component `<style>`:** Astro picks CSS at build time from the module graph. The block renderer imports every block component, so every page would ship every block's CSS, which is the full sheet again. It would also move pattern CSS out of `@getvitops/core`, which other formats and hand-written rich-text classes depend on, and it would bypass the generator's control of formats, variants and `LAYER_CONTRACT`.
- **Gap:** classes written by hand in rich text or the HTML escape hatch are not covered. The middleware `filterCss` covers them because it reads the real HTML.
- **Questions to answer:**
  - How browsers block rendering for a `<link>` in the body today: confirm that only the content after it is held back, in Chromium, WebKit and Gecko.
  - Whether this causes a flash or a layout shift when the CSS arrives after content above it.
  - Whether the manifest can be derived (from `TIERS` or the block's rendered classes) rather than written by hand.
  - How it composes with the middleware: as safelist and warm-up hints, or as the fallback for sites that can't buffer the response (Node sites without an edge cache, pages that must stream).
- **Expected role:** secondary. The middleware filter stays the main mechanism, and the CSS stays in core with the block only pointing to it.

### Not worth doing

- Trimming the responsive `sm-`/`md-`/`lg-`/`xl-` variants (2.8 kB) or the `hover-*` utilities (2 kB): the purge removes them when a page doesn't use them.
- Trimming components one by one: the largest (sitenav, forms, carousel, animation) are 2–2.7 kB each and are only paid for on pages that use them, once the purge is wired in.

## Verification

- Measure with the same method: `compileIndex(styles.css)`, then `filterCss` on the built `site/dist` pages, then gzip (`packages/utils/dist/purge/*`). Record full, home and floor sizes before and after each item.
- Add a floor-size budget test beside `packages/utils/src/purge/build-output.test.ts`.
- Item 1: `contrast-more.test.ts`, then `vp run docs:e2e`, including `forced-colors.e2e.ts`. Screenshot the dark, light and contrast-more combinations with `playwright-cli`.
- Item 2: `page.test.ts` cases for a token used only in a `style` attribute, a keyframe named through a variable, and an unused token being dropped.
- Run `vp check` and `vp test`.
