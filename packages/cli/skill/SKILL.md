---
name: vitops-design-system
description: Use when styling or authoring pages or components on a Vitops site (choosing pattern, utility or layout classes, colours, spacing, typography), when editing the design system's tokens, palette, patterns, scales or animations, or when generating output with vitops generate. Consent, ads, legal documents, search and EmDash pages have their own skills.
---

# Vitops design system

This project is styled with the Vitops design system (`@getvitops/*`): a variable-driven CSS
framework generated from the design system in `vitops.json` (or a `design-system.json`): semantic
colour roles, fluid type and space scales, component patterns and animation effects.

**Core rule:** use the framework's patterns, components and classes, not hand-written CSS or
ad-hoc values. They encode the tokens, respond to dark mode, and change when the system does.
The AGENTS.md block states the order for this site's stack; for one pattern, run
`vp exec vitops docs pattern <name>` and write exactly what it prints.

## Layout foundations — apply these before fetching anything

Six classes carry the structure of nearly every page. They are stated here rather than
left to `vitops docs classes` because the failure mode is not disagreement, it is **not
knowing there was a decision to make** — writing a container by hand looks like ordinary
CSS competence, so nothing prompts you to go look. Every row below has been found in real
downstream sites.

| About to write…                                         | Write this instead                              |
| ------------------------------------------------------- | ----------------------------------------------- |
| a `wrap` / `wrapper` / `container` / `inner` class      | **`centered`** — never invent a container class |
| `max-width` + `margin-inline: auto`                     | **`centered`**                                  |
| `padding-block` on a section to separate it             | **`region`**                                    |
| margins between headings, paragraphs, lists             | **`rhythm`** on the container                   |
| `display: grid` + `grid-template-columns: repeat(n, …)` | **`subgrid`**                                   |
| `repeat(auto-fit, minmax(…))`                           | **`grid-auto`** (or `subgrid`, below)           |
| `display: flex` + `gap` for a row of buttons/badges     | **`cluster`**                                   |

**`centered` is not a max-width box, which is why hand-rolling it never quite works.** It is
a grid of _named tracks_, so a child widens itself (`breakout`, `spotlight`, `fullbleed`)
without the parent knowing. A bespoke `.wrap` renders identically until the first full-bleed
image, and then the only way out is more hand-written CSS. There is no case where inventing a
container class is correct.

**More than one card means `subgrid`.** This is the most under-used class in the framework,
and the reason it gets skipped is that a plain `grid` _looks_ right — it aligns the outer
boxes. It cannot align the tranches **inside** them, so across three cards the headings sit
at three heights, the bodies start at three points, and the CTAs float wherever the copy
ended. `subgrid` re-declares the parent's row tracks on each item so head / body / footer
share row lines regardless of content length. Write
`<ul class="subgrid subgrid-cols-3" role="list">` with `<li class="card subgrid-card">` items —
a set of cards is a list — and set `--subgrid-row-span` (or `subgrid-rows-<n>`) to the number of
row bands each card holds. In Astro use `<Subgrid />`, which renders the slot verbatim: **author
the `<li>` items yourself.**

**`role="list"` is not optional on a hand-written one.** `subgrid` is markerless on `ul`/`ol`,
and Safari + VoiceOver stop announcing a marker-less `<ul>` as a list — so the marker reset
silently costs the semantics the `<ul>` was chosen for. `<Subgrid />` adds it for you.

**`vitops lint` reports all six of these**, in CSS, in `<style>` blocks and in markup — a
hand-rolled container, a repeated-item grid, and a loop that renders cards outside a
`subgrid`. They report as `suggestion`, so they do not fail the build unless `--strict`.
Run it before considering a page done; if it names one of these, the fix is the class, not a
justification for the CSS.

Linked cards (`stretched-link` versus `<Cards>`), the `<li><a class="card">` trap and
`grid-auto` are in `layout.md`, next to this file.

## Look it up, rendered from this project

Every lookup prints markdown generated from this project's config and the installed version, so it
names the project's real tokens and is never stale. Prefix with `vp exec` (or `pnpm exec`/`npx`).
Each takes `--json`.

| Run                            | When you need                                                      |
| ------------------------------ | ------------------------------------------------------------------ |
| `vitops docs pattern [name]`   | one pattern: its component, block, classes, HTML and CSS variables |
| `vitops docs tokens [prefix]`  | every CSS variable you may set in `style`, with its current value  |
| `vitops docs classes [group]`  | the class vocabulary, as naming rules                              |
| `vitops docs config [path]`    | one field of the config (`site.chrome`, `designSystem.themes`, …)  |
| `vitops docs blocks [type]`    | EmDash blocks and their fields (EmDash sites)                      |
| `vitops docs components`       | which tier provides every pattern                                  |
| `vitops docs color` / `scales` | how the colour system and the fluid scales work                    |

`vitops docs` with no topic lists every topic; `--all` prints everything.

## Commands

- `vitops validate`: check the config. It resolves every `var(--…)` the config authors against
  the tokens it emits, so a reference to a token that does not exist fails here.
- `vitops lint [--fix] [--json]`: framework classes and tokens in your source that resolve to
  nothing, plus hand-built copies of framework primitives. **Run it before calling a page done,
  and after a major bump**: it is the migration tool for anything the changelog renamed. A
  deliberate exception is written down (`vitops-lint-ignore` in a comment, or `site.lint` in
  `vitops.json`), not worked around.
- `vitops generate --format tailwind|css|design`: the platform output. `design` writes
  `DESIGN.md`, a brief for a tool that does not have this skill.
- `vitops agents`: relink the skills and refresh the AGENTS.md block.

The config may be a `design-system.json` or the site config that embeds one, at
`designSystem.themes.<name>` (`--theme`). Point `--input` at the file the project already has;
never create a second one for the tooling. Judging whether a design is good is the
`vitops-ux-laws` skill.

## Tiers compose; write one call

A pattern can have CSS classes (tier 1), a `<wc-*>` web component (tier 2) and a platform
wrapper that emits the markup (tier 3: an Astro component, or an EmDash block over it).

- **Write only the highest tier your stack has.** Where an Astro component wraps a web component
  it emits that tag with the accessible fallback inside, so `<wc-tree><Tree /></wc-tree>` nests
  two elements on one tree.
- **A `<wc-*>` element enhances markup you supply; it never renders from empty.** The slotted
  HTML is the no-JS fallback and must be semantic and usable on its own.

## Astro rendering mode

Nothing vitops emits needs a server. On a plain Astro site keep `output: 'static'` and add
`export const prerender = false` only on routes that need per-request work. An EmDash site
renders on demand with route caching instead (the `vitops-emdash-pages` skill).

## Fonts: vitops names them, it does not load them

`design-system.json`'s `fonts` block holds **stacks only** — each entry emits a
`--font-<name>` token and nothing else: no `@font-face`, no preload, no metrics-matched
fallback. Loading is the host framework's job.

On Astro, load with the **Fonts API** and point the token at the family's `cssVariable`:

```js
// astro.config.mjs
fonts: [
  {
    provider: fontProviders.fontsource(),
    name: 'League Spartan',
    cssVariable: '--font-league-spartan',
    weights: ['100 900'],
    subsets: ['latin'],
  },
];
```

```jsonc
// design-system.json
"fonts": { "display": "var(--font-league-spartan), sans-serif" }
```

Installing `@fontsource*` and importing its CSS in a layout also renders, so it looks
correct — but it gives up subsetting control, preload, and the `size-adjust` /
`ascent-override` fallback metrics, which is a real CLS regression. Reach for it only
where no provider covers the family.

Consent gating: `vitops-consent`. Ad pixels and conversions: `vitops-ads`. Legal documents:
`vitops-privacy`. Search Console and deploy notification: `vitops-search`. A bug or missing
pattern in the toolchain itself: `vitops-report-issue`.
