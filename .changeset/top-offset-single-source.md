---
'@getvitops/core': minor
'@getvitops/generator': patch
'@getvitops/emdash': patch
---

**`--top-offset` is now the one variable for "how much of the viewport's top is covered".** A sticky or fixed `.masthead` sets it to its height plus inset, and everything that has to clear the bar reads it: the page's `scroll-padding` (anchor jumps, focused elements), the navshell's sticky asides, `.toc-sidebar`, `.sticky-sidebar`, `.sticky-nav` and the scrollspy. All formats: css, bricks and tailwind inline the same partials, and the tailwind output now carries the `scroll-padding` rule too (see Fixed).

**Breaking**

- **`--header-offset` is gone.** It was a second name for the same value, and only `.block-anchor` and the scrollspy read it. **Migration:** a page that set `--header-offset` by hand for a non-masthead header sets `--top-offset` instead; a page with a sticky or fixed `.masthead` needs nothing, since the masthead sets `--top-offset` itself. `vitops lint --fix` does not rewrite this: it detects `var(--…)` references, and the usual use here is a declaration.

**Fixed**

- **Tailwind only: anchors and focused elements clear a pinned masthead.** The tailwind output never carried `global.css`'s `html { scroll-padding-block-start: var(--top-offset) }`, so on a Tailwind site (the EmDash template's default) only an EmDash block anchor cleared the bar, through `.block-anchor`'s fallback margin. The rule is now emitted in Tailwind's `@layer base`, so every anchor jump and keyboard-focused element lands below the masthead.
- **An EmDash block anchor no longer lands twice the masthead's height down the page.** `.block-anchor` added `--header-offset` (default `5rem`) as `scroll-margin` on top of the `scroll-padding` that already cleared the bar. It now adds only `--block-anchor-offset` (default `0px`), a hook for extra room.
- **`.sticky-sidebar` and `.sticky-nav` stick below a pinned masthead instead of under it.** Their defaults now start from `--top-offset`; an explicit `--sticky-sidebar-offset` / `--sticky-nav-offset` still wins.

**Added**

- **`--navshell-sticky-gap`** (default `1rem`): the space between `--top-offset` and the navshell's pinned aside at width, kept clear of the viewport's bottom edge as well. It replaces the internal `--_navshell-stick`.

`@getvitops/emdash`: docs-only (the `.block-anchor` comment and the pages skill now name `--top-offset`). No consumer-facing change in this package.
