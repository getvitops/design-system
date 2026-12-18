/**
 * Which tiers provide each pattern, and which call to make.
 *
 * The toolkit ships three tiers that COMPOSE — CSS framework classes, Lit web
 * components, and the platform wrappers (Astro components, Bricks elements) — and
 * the composition is what a consumer actually needs. For a tree: `.tree` styles it, `<Tree />` generates the
 * markup, `<wc-tree>` enhances it. This file is the single source for that, and
 * `tiers.test.ts` holds it to the files on disk.
 *
 * **Authored, not derived, and that is deliberate.** Name convention carries most
 * of it (`patterns/<name>.css` ↔ `WC<Name>.ts` → `wc-<name>` ↔
 * `bricks/elements/<name>.php`) but breaks where it matters:
 *
 *   - `splitter.css` hosts TWO components (`wc-split-panel`, `wc-image-compare`);
 *   - `anchor-link.css` provides `.link`, whose config pattern is `link`;
 *   - `tag.css` carries parts for THREE config patterns (`badge`, `tag`, `status`);
 *   - `layout.css` (a root partial, not under `patterns/`) provides `.split` and
 *     `.centered`, both of which have Bricks elements;
 *   - `forms.css`, `nav.css`, `navbar.css`, `navshell.css` each serve several tiers.
 *
 * A derivation would need an exceptions table longer than the rule, and a rename
 * would silently drop a link instead of failing. So it is authored, and the guards
 * make omission a build failure rather than a missing docs row.
 *
 * **The composition rule this encodes** (see `AGENTS.md`, tier 3): an Astro
 * component emits the `<wc-*>` tag with the accessible fallback INSIDE it. So
 * `<Tree />` is the whole call — wrapping it in your own `<wc-tree>` nests two
 * elements on one tree. `astro.wraps` records which case each component is, because
 * it varies: `Tree` and `CookieConsent` wrap a web component, while `Details`,
 * `Drawer`, `Popover`, `NavShell` and `Subgrid` emit tier-1 markup with no web
 * component at all. That cannot be inferred from the taxonomy.
 */

/** A pattern's CSS. `generated` means `design-system.json`'s `patterns.items`. */
export interface TierCss {
  /**
   * Hand-written partial, relative to `packages/core/css/` — usually
   * `patterns/<name>.css`, occasionally a root partial such as `layout.css`.
   * Absent when the pattern is generated CSS only.
   */
  partial?: string;
  /** Representative classes. Not exhaustive — the class reference enumerates. */
  classes: string[];
  /**
   * True when the pattern is **config-authored** — its CSS comes from
   * `patterns.items.<name>`, so it gets the token cascade, `states`, role variants
   * and `BASE_HOOK` override vars. False means a purely structural partial with
   * none of those.
   *
   * Note `patterns.items` is CONSUMER-authored: `defaultConfig()` ships only
   * `btn`/`cta`/`card`, and a consumer declares whatever else they need. So this
   * flag records which patterns are *of that kind* — the reference set is this
   * repo's own `src/design-system.json`, which is what the docs render from — not a
   * promise about any particular consumer's config.
   */
  generated: boolean;
}

export interface TierWc {
  tag: string;
  /**
   * Whether it is usable with no JS, from the element's own `@fallback` tag (a drift test keeps
   * the two equal): `full` is complete, `partial` works but is degraded, `none` needs JS.
   */
  fallback: 'full' | 'partial' | 'none';
  /** In `elements.js`. False = its own bundle, or not shipped at all. */
  registered: boolean;
  /** What JS adds over the fallback. The reason the tier exists for this pattern. */
  adds: string;
  /** Set when the element ships somewhere other than `elements.js`. */
  bundle?: string;
}

export interface TierAstro {
  /** Import specifier, e.g. `@getvitops/astro/components/Tree.astro`. */
  component: string;
  /**
   * `wc` — emits the `<wc-*>` tag with the fallback inside, so this one call is the
   * whole composition. `css` — emits tier-1 markup; there is no web component.
   */
  wraps: 'wc' | 'css';
}

export interface TierEntry {
  css: TierCss;
  wc?: TierWc;
  /**
   * Astro components for this pattern. An array because a pattern can ship more
   * than one — `navshell` has both `NavShell` and `NavShellToggle`, since the
   * toggle must be placeable outside the shell.
   */
  astro?: TierAstro[];
  /** Bricks element `$name`, e.g. `vitops-carousel`. */
  bricks?: string;
  /**
   * `@getvitops/emdash` Portable Text block `_type`s that render this pattern, e.g.
   * `vitops_carousel`. An array because one pattern can have several blocks
   * (`details` has a single disclosure and an accordion group) and one block can span
   * patterns (`vitops_actionLink` is `link`, `btn` and `cta`).
   *
   * Tier 3, a sibling of `astro` and `bricks`: a block is a platform wrapper that an
   * editor drops into a page, and each one is an adapter over this entry's Astro
   * component. `@getvitops/emdash`'s `blocks.test.ts` is the drift guard — it lives
   * there because the generator cannot import the plugin (the plugin imports the
   * generator), so the check runs from the side that can see both.
   */
  emdash?: string[];
  /**
   * Why this pattern's web component deliberately has no `emdash` block. A shipped `wc-*`
   * (in `elements.js` or its own bundle) must set `emdash` OR this — `tiers.test.ts`
   * enforces it — so "no block" is always a decision with a reason on the page, never an
   * omission nobody noticed. Meaningless alongside `emdash`; the guard rejects both.
   */
  emdashExempt?: string;
  /**
   * The canonical markup for an exempt pattern that an EmDash HTML block can express: what
   * `vitops docs pattern` hands an agent for rung 2. `@getvitops/emdash`'s `blocks.test.ts` checks
   * that it comes through the HTML block's sanitizer unchanged, so a copied snippet is never
   * silently stripped on save.
   */
  html?: string;
  /** The one line an agent needs: what to actually write. */
  use: string;
}

/** Reasons an exempt pattern has no block, shared so the same case reads the same everywhere. */
const EXEMPT = {
  layout:
    'a layout primitive: an editor composes it inside a section body or an HTML block, and a block per primitive would turn the editor into a page builder',
  hook: 'a styling hook other blocks and the design system apply (a class or custom properties), not something an editor places',
  chrome:
    'site chrome: the layout renders it in the same place on every page, and an editor-placed copy would duplicate it',
  part: 'part of another pattern that has a block; place that block instead',
  tooling: 'developer tooling, not page content',
} as const;

const c = (classes: string[], partial?: string, generated = false): TierCss => ({
  ...(partial ? { partial } : {}),
  classes,
  generated,
});

/**
 * Shorthand for the usual `@getvitops/astro/components/<name>.astro` export.
 *
 * Not every component lives under `components/` — `CookieConsent.astro` is exported
 * from the package root — so those are written out in full. The specifier must be
 * one a consumer can actually import: `tiers.test.ts` checks each against
 * `packages/astro/package.json`'s `exports`, because a wrong one is a copy-pasteable
 * import that fails only in the consumer's project.
 */
const a = (name: string, wraps: 'wc' | 'css'): TierAstro[] => [
  { component: `@getvitops/astro/components/${name}.astro`, wraps },
];

export const TIERS: Record<string, TierEntry> = {
  // ── Patterns that span tiers: the composition actually matters here ────────
  tree: {
    css: c(
      ['tree', 'tree__item', 'tree__content', 'tree__summary', 'tree__toggle', 'tree__label'],
      'patterns/tree.css',
      true,
    ),
    wc: {
      tag: 'wc-tree',
      fallback: 'partial',
      registered: true,
      adds: 'WAI-ARIA tree semantics, roving-tabindex keyboard navigation, filter, expand/collapse all, hash deep-linking',
    },
    astro: a('Tree', 'wc'),
    // Nested data doesn't fit a flat repeater, so the block takes an indented outline instead.
    emdash: ['vitops_tree'],
    use: '`<Tree items={…} />` — it emits `<wc-tree>` itself, so do NOT add your own wrapper. In EmDash, `vitops_tree` takes an indented outline (one node per line, indent to nest, `| badge` for a chip) and builds the tree from it; it never sets `descriptionHtml`.',
  },
  carousel: {
    emdash: ['vitops_carousel'],
    css: c(
      ['carousel', 'carousel__track', 'carousel__slide', 'carousel__media', 'carousel__hint'],
      'patterns/carousel.css',
      true,
    ),
    wc: {
      tag: 'wc-carousel',
      fallback: 'full',
      registered: true,
      adds: 'opt-in cloned loop, autoplay, and real prev/next + dot controls where `::scroll-button()`/`::scroll-marker` are missing',
    },
    astro: a('Carousel', 'wc'),
    bricks: 'vitops-carousel',
    use: '`<Carousel slides={…} label="…" />` — it emits `<wc-carousel>` itself, so do NOT add your own wrapper. `.carousel` is the shell and `.carousel__track` the scroller; add `loop` for the cloned infinite strip (`autoplay` implies it).',
  },
  // TODO — no `bricks` element yet (contrast `carousel`, `entries`, `image-compare`
  // above, which all have one). Not in the immediate plan; the css + wc + astro
  // tiers are the complete, self-consistent deliverable on their own, and a
  // `bricks/elements/gallery.php` + `bricks: 'vitops-gallery'` is a self-contained
  // follow-up whenever it's needed — it only adds a field here, nothing above it
  // has to change.
  gallery: {
    emdash: ['vitops_gallery'],
    css: c(
      ['gallery', 'gallery__item', 'gallery__trigger', 'gallery__thumb'],
      'patterns/gallery.css',
      true,
    ),
    wc: {
      tag: 'wc-gallery',
      fallback: 'full',
      registered: true,
      adds: 'a real `showModal()` open, neighbour preload and the thumbnail→full-image view-transition morph',
    },
    astro: a('Gallery', 'wc'),
    use: '`<Gallery images={…} label="…" />` — it emits `<wc-gallery>` wrapping a `<Carousel />` (which emits its own `<wc-carousel>`) itself, so do NOT add your own wrapper around either. Each thumbnail is a plain `<a href="#slide-id">` into the carousel\'s own `<li id="slide-id">` inside a single `<dialog class="lightbox-dialog">` (see `lightbox`), so it is a working modal lightbox — WITH prev/next — before any script runs. Stepping between images is the carousel\'s job, not the gallery\'s.',
  },
  entries: {
    emdash: ['vitops_entries'],
    css: c(['entries__table', 'entries__scroll', 'entries__nav'], 'patterns/entries.css'),
    wc: {
      tag: 'wc-entries',
      fallback: 'full',
      registered: true,
      adds: 'parses heading + `<dl>` pairs into a table above a breakpoint',
    },
    astro: a('Entries', 'wc'),
    bricks: 'vitops-entries',
    use: '`<Entries entries={[{ heading, pairs: [{ term, value }] }]} />` — it emits `<wc-entries>` itself, so do NOT add your own wrapper. By hand: `<wc-entries>` around `<h3>` + `<dl>` pairs. The tier-2 exemplar: semantic pairs with no JS, a table with it.',
  },
  copy: {
    emdash: ['vitops_copyButton'],
    css: c(['copy', 'copy__button', 'copy__icon', 'copy__tooltip'], 'patterns/copy.css'),
    wc: {
      tag: 'wc-copy',
      fallback: 'partial',
      registered: true,
      adds: 'clipboard write plus success feedback',
    },
    bricks: 'vitops-copy-button',
    use: '`<wc-copy value="…">` around the text to copy; the element renders its own button and announces "Copied" or "Copy failed" (`copied-label` / `failed-label` set the words).',
  },
  dismissable: {
    // The banner block's `dismissible` toggle wraps it.
    emdash: ['vitops_banner'],
    css: c(['banner__close', 'notification__close'], 'patterns/banner.css'),
    wc: {
      tag: 'wc-dismissable',
      fallback: 'partial',
      registered: true,
      adds: 'fade-out + removal, optional auto-dismiss',
    },
    bricks: 'vitops-dismissable',
    astro: a('Banner', 'wc'),
    use: '`<wc-dismissable>` around any banner/notification containing a `[data-dismiss]` control. `<Banner message tone dismissible />` emits it around a `.banner` (do NOT wrap it again).',
  },
  'split-panel': {
    css: c(['splitter', 'splitter__panel', 'splitter__handle'], 'patterns/splitter.css'),
    emdashExempt:
      'app UI (resizable panes), not editorial content; an editor does not drag-resize a published page',
    wc: {
      tag: 'wc-split-panel',
      fallback: 'partial',
      registered: true,
      adds: 'draggable divider between two panels',
    },
    bricks: 'vitops-split-panel',
    use: '`<wc-split-panel>` with two children. Unenhanced they simply stack.',
  },
  'image-compare': {
    emdash: ['vitops_imageCompare'],
    // Same partial as split-panel — one of the reasons this file is authored.
    css: c(
      ['image-compare', 'image-compare__before', 'image-compare__handle'],
      'patterns/splitter.css',
    ),
    wc: {
      tag: 'wc-image-compare',
      fallback: 'full',
      registered: true,
      adds: 'drag handle revealing the before/after image',
    },
    bricks: 'vitops-image-compare',
    use: '`<wc-image-compare>` with two images (`slot="before"`, `slot="after"`). Without JS both are visible, stacked; add a `<div class="image-compare__switch" role="radiogroup" aria-label="…">` of two labelled radios (`value="before"`, `value="after"`, one shared unique `name`) after the images and they share one frame instead, the radios choosing which shows and the size not changing on upgrade. `vitops_imageCompare` renders that switch, labelled with its before/after fields.',
  },
  marquee: {
    emdash: ['vitops_marquee'],
    css: c(['marquee', 'marquee__content', 'marquee__item'], 'patterns/marquee.css'),
    wc: {
      tag: 'wc-marquee',
      fallback: 'full',
      registered: true,
      adds: 'fills the track with enough copies to scroll seamlessly',
    },
    astro: a('Marquee', 'wc'),
    use: '`<Marquee>` around one `.marquee__content`, or `<wc-marquee>` by hand. Scrolls via CSS alone; JS only removes the seam.',
  },
  // ── Editorial patterns the EmDash block library adds (tier 1 only: no JS of their own) ──
  //
  // `section`, `steps`, `stats`, `callout`, `logos` and `embed` are structural partials, so
  // `generated: false`. Colour is NOT theirs: it comes from `tone`, one convention shared by
  // every block that colours anything (see its entry).
  tone: {
    emdashExempt: EXEMPT.hook,
    css: c(['tone', 'tone--solid', 'accent'], 'patterns/tone.css'),
    use: "Add `.tone` and set `--tone-bg` / `--tone-fg` / `--tone-border` / `--tone-solid` / `--tone-on-solid` as custom properties — never a class built from a value, which Tailwind cannot see. `@getvitops/emdash`'s `resolveTone(tone, color)` writes them: role, then semantic fallbacks, then `neutral`, or a palette `color` escape hatch. `.accent` colours a run inside a heading.",
  },
  section: {
    emdash: ['vitops_section', 'vitops_band'],
    css: c(
      [
        'section',
        'section__head',
        'section__kicker',
        'section__title',
        'section__sub',
        'section__body',
        'section--split',
        'section--center',
        'section--backdrop',
        'section__backdrop',
        'block-anchor',
      ],
      'patterns/section.css',
    ),
    use: '`.section.region` > `.centered` > `.section__inner` holding `.section__head` (kicker, heading, sub) and `.section__body`. `.section--split` puts the head beside the body when wide. `.section--backdrop` with a `.section__backdrop` image puts a decorative photo behind the band, darkened by the tone solid. In EmDash it is a block TYPE (`vitops_section`) with a Portable Text body that accepts any other block — see `vitopsBlockTypes()`. In a Portable Text field, where a block cannot hold blocks, `vitops_band` is a marker that opens a section around the blocks after it; render the field with `<VitopsContent>` (`@getvitops/emdash/astro`).',
  },
  steps: {
    emdash: ['vitops_steps'],
    css: c(
      [
        'steps',
        'steps__item',
        'steps__body',
        'steps__title',
        'steps__text',
        'steps--row',
        'steps--cards',
        'steps--animated',
        'steps--timeline',
        'steps__date',
      ],
      'patterns/steps.css',
      true,
    ),
    astro: a('Steps', 'css'),
    use: '`<Steps steps={[{ title, text, date }]} level layout="column|row|grid" cards timeline compact animated />` (not `<Stepper>`, a one-step-at-a-time form), or by hand: `<ol class="steps tone">` of `<li class="steps__item">` each holding a `.steps__body` with a real heading. The number is a CSS counter and the connector line a pseudo-element; `.steps--row` runs it sideways when wide; `.steps--cards` puts each step in a card and `.steps--animated` draws the connector on scroll. `.steps--timeline` swaps the number for a dot, and a `<time class="steps__date">` first in the body dates an item (a history, a project schedule). The marker size and card geometry are the `steps` entry of `patterns.items` (`--steps-marker-size`, the `content` group tokens).',
  },
  stats: {
    emdash: ['vitops_stats'],
    css: c(
      [
        'stats',
        'stats__item',
        'stats__figure',
        'stats__label',
        'stats__group',
        'stats__delta',
        'stats--tiles',
      ],
      'patterns/stats.css',
    ),
    use: '`<ul class="stats">` of `.stats__item`, each figure a `<Counter>`. `.stats--tiles` adds `.stats__group` and `.stats__delta`; `data-state="up|down"` colours the delta through the success/danger roles.',
  },
  callout: {
    emdash: ['vitops_callout'],
    css: c(
      [
        'callout',
        'callout__body',
        'callout__title',
        'callout__text',
        'callout__actions',
        'callout--center',
      ],
      'patterns/callout.css',
    ),
    astro: a('Callout', 'css'),
    use: '`<Callout heading level primary={{ label, href }} secondary={{ label, href }} center class="tone tone--tint">Body</Callout>`, or by hand `.callout.tone` with a `.callout__body` and `.callout__actions`. A call-to-action band that stays on the page — NOT `banner`, which is a dismissible announcement.',
  },
  logos: {
    emdash: ['vitops_logos'],
    css: c(['logos', 'logos__item', 'logos__name', 'logos--grayscale'], 'patterns/logos.css'),
    astro: a('Logos', 'css'),
    use: '`<Logos logos={[{ name, image, href, nameDisplay }]} label grayscale height kicker note link />`, or by hand `<ul class="logos">` of `.logos__item`, each holding a `.logo` (see `logo`); `--logos-height` sizes them. A bare image (alt = the name) or `.logos__name` text still works. A still grid; `marquee` is the scrolling version.',
  },
  // NOT generated, same reasoning as `counter`: a logo is a bare mark with no box, so none of the
  // token-cascade groups fit it. A primitive: placed in `logos`, `marquee`, a banner or a tile.
  logo: {
    emdash: ['vitops_logo', 'vitops_logos'],
    css: c(
      [
        'logo',
        'logo__mark',
        'logo__name',
        'logo--row',
        'logo--overlay',
        'logo--name-first',
        'logo--fill',
        'logo--tooltip',
      ],
      'patterns/logo.css',
    ),
    astro: a('Logo', 'css'),
    use: '`<Logo name image nameDisplay layout rowFrom />`: one brand, image + name. `name` is always required; `nameDisplay` `visible` (alt="" + text), `hidden` (alt = name, for a wordmark) or `tooltip` (alt = name, `aria-hidden` copy on hover/focus). Stacked by default; `layout="row"`, or `rowFrom="md"` (= `md-flex-row`) for a row from a container breakpoint; `layout="overlay"` puts the name on the mark; `nameFirst` reorders visually; `fill` lets a wordmark take its parent width. By hand: `.logo` > `img.logo__mark` + `.logo__name`.',
  },
  // NOT generated: a connector between boxes has no token-cascade group, like `logo` and `counter`.
  flow: {
    emdash: ['vitops_flow'],
    css: c(
      [
        'flow',
        'flow__item',
        'flow__node',
        'flow__label',
        'flow__sub',
        'flow__link',
        'flow--column',
      ],
      'patterns/flow.css',
    ),
    astro: a('Flow', 'css'),
    use: '`<Flow nodes={[{ label, sub }]} links={[…]} column />`, or by hand: `<ol class="flow">` of `<li class="flow__item">`, each a `.flow__node` (`.flow__label`, optional `.flow__sub`) and, except the last, a `.flow__link` whose text is the arrow label. It wraps by itself (no container query), so the connector is a direction-neutral line; `flow--column` forces one node per row and draws a down arrow.',
  },
  embed: {
    emdash: ['vitops_embed'],
    css: c(['embed', 'embed__frame', 'embed__placeholder'], 'patterns/embed.css'),
    astro: a('Embed', 'css'),
    use: '`<Embed provider url title category ratio />` resolves the address through the provider rules and renders all of it. By hand: `.embed` around an `<iframe class="embed__frame" data-consent="marketing" data-consent-src="…">` with NO `src`, and a `.embed__placeholder`. The consent runtime assigns the address after the grant; the placeholder holds a real link. Never give the iframe a live `src`.',
  },
  // NOT generated: a counter is a bare text figure, not a bordered/padded box —
  // none of the token-cascade groups (label/control/panel/area/content/pull)
  // fit it, so it has no `patterns.items` entry, matching `multi-field` below.
  // No `bricks` element yet either, same reasoning as `gallery` above.
  counter: {
    // Each figure of the stats block is a `<Counter>`.
    emdash: ['vitops_stats'],
    css: c(['counter', 'counter__value', 'counter__presentation'], 'patterns/counter.css'),
    wc: {
      tag: 'wc-counter',
      fallback: 'full',
      registered: true,
      adds: 'animates from a start value to the value already in the fallback text, on intersection',
    },
    astro: a('Counter', 'wc'),
    use: '`<Counter value="94%" />` — it emits `<wc-counter>` itself, so do NOT add your own wrapper. The final value is parsed from the fallback text, never passed separately.',
  },
  'multi-field': {
    // NOT generated: the config pattern here is `forms`. This component sits over
    // forms markup, so it has no `patterns.items` entry, no roles and no states.
    emdashExempt:
      'repeats rows a visitor adds at submit time (several phone numbers, guests); `vitops_form` has a fixed, editor-defined field list and no such field type',
    css: c(['form-group', 'input-group', 'fieldset'], 'patterns/forms.css'),
    wc: {
      tag: 'wc-multifield',
      fallback: 'full',
      registered: true,
      adds: 'Add, Remove and Clear for a repeated field or fieldset, with `min`, `max` and `protect-defaults`; a row of a keyed map is an open `<details>` titled by its key',
    },
    bricks: 'vitops-multi-field',
    use: "`<wc-multifield name type placeholder min max protect-defaults>` around the field(s) to repeat (each child is an entry), or around `.field__row` `<details>` fieldsets (what `renderProjectionHtml` writes for a keyed map: the last row blank, so with no JS filling it in adds an entry and emptying a row's key drops it). Light DOM: every control is native and submits with the form. Events `multi-field-change|add|delete|clear`.",
  },
  turnstile: {
    // Rendered by `vitops_form` when `site.security.turnstile.siteKey` is set; the block
    // emits `<wc-turnstile>` itself, with its no-JS explanation inside.
    emdash: ['vitops_form'],
    css: c(['form-group'], 'patterns/forms.css'),
    wc: {
      tag: 'wc-turnstile',
      fallback: 'partial',
      registered: true,
      adds: 'loads Cloudflare Turnstile on first interaction with the form and holds a submit until its token arrives',
    },
    use: '`<wc-turnstile sitekey="…">` inside a `<form>`, around a paragraph saying the spam check needs JavaScript. Pair it with `createConversionRoute({ turnstile })`; the `vitops_form` block does both.',
  },
  'color-scheme-toggle': {
    emdashExempt: 'site chrome (header/footer), not page content; belongs in the nav/layout',
    css: c([], 'patterns/color-scheme-toggle.css'),
    wc: {
      tag: 'wc-color-scheme-toggle',
      fallback: 'partial',
      registered: true,
      adds: 'light/dark/system control as a segmented group, a dropdown, or either by container width, with or without text; persists the choice (consent-gated)',
    },
    bricks: 'vitops-color-scheme-toggle',
    use: '`<wc-color-scheme-toggle></wc-color-scheme-toggle>`. `variant` is `group` (default), `menu` (a native `<select>` under an icon trigger) or `auto` (dropdown while the nearest container is under 30rem, the group above; move the threshold with `display` on `::part(group)` / `::part(menu)`); `labels` is `auto` (text from 400px), `visible` or `hidden` (icons only, the name stays for assistive tech). A header wants `variant="auto"`. Renamed from `<color-scheme-toggle>` in 4.0. Shadow DOM, so it is absent rather than broken without JS. While scripts run and the element has not upgraded yet its box (~15.5rem × 2.3rem for the default group, smaller for the other forms) is reserved (`--color-scheme-toggle-reserve-inline` / `-block` to resize), so it does not shift the header.',
  },
  'contrast-toggle': {
    emdashExempt:
      'site chrome (masthead/footer), not page content: it must be on every page to count as a WCAG G174 alternative, which a per-page editor block cannot guarantee',
    css: c(['contrast-toggle'], 'patterns/contrast-toggle.css'),
    wc: {
      tag: 'wc-contrast-toggle',
      registered: true,
      fallback: 'full',
      adds: 'starts checked under `prefers-contrast: more` and remembers the choice (consent-gated); the checkbox already works with no JS',
    },
    astro: a('ContrastToggle', 'wc'),
    use: '`<ContrastToggle />` — it emits `<wc-contrast-toggle>` itself, so do NOT add your own wrapper. Set `site.accessibility.contrastToggle: true` so a baseline contrast miss warns instead of failing the build (the generated `[data-contrast="more"]` layer is the conforming version it switches to).',
  },
  consent: {
    emdashExempt:
      'site chrome: the layout renders `<CookieConsent />` once; an editor-placed copy would duplicate the gate',
    css: c(
      ['consent', 'consent__body', 'consent__options', 'consent__actions'],
      'patterns/consent.css',
    ),
    wc: {
      tag: 'wc-consent',
      fallback: 'full',
      registered: false,
      bundle: '@getvitops/core/consent',
      adds: 'the permission gate itself — activates `type="text/plain"` tags on grant',
    },
    // Exported from the package root, not `components/`.
    astro: [{ component: '@getvitops/astro/CookieConsent.astro', wraps: 'wc' }],
    use: '`<CookieConsent />`. Its own Lit-free bundle so a site needing consent does not download a rendering framework.',
  },
  'theme-editor': {
    emdashExempt:
      'tooling, not content; it is mounted in the EmDash admin by `designSystemEditor`, never in a page',
    css: c(['ed-panel', 'ed-launch', 'ed-input'], 'patterns/theme-editor.css'),
    wc: {
      tag: 'wc-theme-editor',
      fallback: 'none',
      registered: false,
      bundle: '@getvitops/core/editor',
      adds: 'live `:root` token overrides, export as CSS or a config patch',
    },
    use: '`<wc-theme-editor manifest="…">`. TOOLING, not a page pattern — the one deliberate tier-2 exception, quarantined in its own opt-in bundle.',
  },

  // ── Loaded on demand, in no bundle of its own ─────────────────────────────
  //
  // `customElements.define`d by its own module and imported only by `<wc-color-field>`, so the
  // guards need it accounted for, and a reader needs telling the tag is not something to place.
  // `color-wheel` is the same shape: kept for the design-edit surface (harmony colours), not yet bundled.
  'color-wheel': {
    emdashExempt: EXEMPT.tooling,
    css: c([]),
    wc: {
      tag: 'wc-color-wheel',
      fallback: 'none',
      registered: false,
      adds: 'hue/chroma wheel with harmony strategies (complementary, triad, …)',
      bundle: '(none — not yet bundled)',
    },
    use: 'Not shipped. Registered by its own module and imported by nothing yet, so the tag is inert in a consumer project.',
  },
  'oklch-color-picker': {
    emdashExempt: EXEMPT.tooling,
    css: c([]),
    wc: {
      tag: 'wc-oklch-color-picker',
      fallback: 'none',
      registered: false,
      adds: 'OKLCH L/C/H picker',
      bundle:
        '(none of its own — a dynamic import from @getvitops/core/color-field, on first open)',
    },
    use: 'Not used directly: `<wc-color-field>` imports it when its picker is first opened. It is a canvas control with no meaning without JS.',
  },

  // ── Astro-only conveniences over tier-1 markup (no web component) ──────────
  details: {
    emdash: ['vitops_details', 'vitops_accordion'],
    css: c(['details', 'details-trigger', 'details-icon'], 'patterns/details.css', true),
    astro: [...a('Details', 'css'), ...a('Accordion', 'css')],
    use: '`<Details>` — or hand-write `<details>`. No JS at either tier; `::details-content` animates in CSS. `<Accordion items={[{ summary, body, open }]} name schema />` is a `.accordion` group of them: `name` makes opening one close the others, `schema` adds `FAQPage` JSON-LD.',
  },
  drawer: {
    emdashExempt: EXEMPT.chrome,
    css: c(['drawer', 'drawer--start', 'drawer--end'], 'patterns/drawer.css', true),
    astro: a('Drawer', 'css'),
    use: '`<Drawer>` — `<dialog class="drawer">` plus an Invoker Commands trigger. No JS.',
  },
  popover: {
    emdashExempt: `${EXEMPT.part}: dropdown and split-link use it: \`vitops_splitLink\`, the nav block`,
    css: c(['popover', 'popover-trigger', 'popover-anchor'], 'patterns/popover.css', true),
    astro: a('Popover', 'css'),
    use: '`<Popover>` — native Popover API + CSS Anchor Positioning. No JS.',
  },
  navshell: {
    emdashExempt: EXEMPT.chrome,
    css: c(
      ['navshell', 'navshell__bar', 'navshell__panel', 'navshell-toggle'],
      'patterns/navshell.css',
    ),
    astro: [...a('NavShell', 'css'), ...a('NavShellToggle', 'css')],
    use: '`<NavShell>` with a `nav` slot, plus `<NavShellToggle>` if the toggle must live outside the shell.',
  },
  subgrid: {
    emdash: ['vitops_pricing'],
    css: c(['subgrid', 'subgrid-card', 'pricing-grid'], 'patterns/subgrid.css'),
    astro: [...a('Subgrid', 'css'), ...a('Pricing', 'css')],
    use: '`<Subgrid>` — emits `<ul class="subgrid" role="list">`; author `<li class="card subgrid-card">` items yourself, so tranches align across the set. `<Pricing plans={[{ name, price, period, yearly, note, features, cta: { label, href }, featured }]} />` is the `.pricing-grid` of plan cards on the same subgrid (in EmDash, `vitops_pricing`).',
  },
  card: {
    css: c(['card', 'card__title'], 'patterns/card.css', true),
    wc: {
      tag: 'wc-cards',
      fallback: 'full',
      registered: true,
      adds: 'whole-card click that keeps the card text selectable',
    },
    astro: [...a('Cards', 'wc'), ...a('PostList', 'wc')],
    emdash: ['vitops_cards', 'vitops_posts'],
    use: '`<Cards>` — it emits `<wc-cards>` itself, so do NOT add your own wrapper. `<Subgrid>` is the same grid without the click enhancement. `<PostList posts={[{ title, href, excerpt, date, eyebrow, image }]} image={Image} />` is `<Cards>` for a list of posts: a linked heading, an excerpt and a `<time>` in the page language on shared rows; `image` is a component rendered as `<Image image={post.image} />` (EmDash passes `Image` from `emdash/ui`). In EmDash, `vitops_posts` lists a collection.',
  },
  icon: {
    emdashExempt: `${EXEMPT.part}: icons are fields of the blocks that show them (\`startIcon\`, a badge icon)`,
    css: c(['icon', 'icon-button', 'icon-mask'], 'patterns/icon.css'),
    astro: a('Icon', 'css'),
    bricks: 'vitops-icon',
    use: '`<Icon name="menu" />`. Names are semantic and resolve per configured set; a name containing `:` passes through.',
  },

  // ── Bricks + CSS, no web component ────────────────────────────────────────
  split: {
    emdash: ['vitops_hero'],
    css: c(['split', 'split-1-2', 'split-reverse'], 'layout.css'),
    astro: a('Hero', 'css'),
    bricks: 'vitops-split',
    use: '`.split` plus a ratio class. Pure CSS; `md-split-1-2` for the responsive form. `<Hero heading level body primary secondary split cards scrollCue>` is a page opener on it, with the image in the `media` slot (`.centered` when not split).',
  },
  centered: {
    emdashExempt: EXEMPT.layout,
    html: '<div class="centered"><div class="breakout">…</div></div>',
    css: c(['centered', 'spotlight', 'breakout', 'fullbleed'], 'layout.css'),
    bricks: 'vitops-centered',
    use: '`.centered` as a track grid. Children land in `measure` — give it a track child to lay out inside.',
  },
  sitenav: {
    css: c(
      [
        'sitenav',
        'sitenav__link',
        'sitenav--drawer-start',
        'sitenav--panel-dropdown',
        'sitenav--mega',
        'navlist',
        'navlist--columns',
        'subnav',
        'subnav--end',
      ],
      'patterns/sitenav.css',
    ),
    astro: [...a('SiteNav', 'css'), ...a('SiteFooter', 'css')],
    emdash: ['vitops_nav'],
    bricks: 'vitops-sitenav',
    use: "`.sitenav` with `--bp-*` and a drawer direction. `<details>` + Invoker Commands, no JS. In Astro: `<SiteNav {...await loadNavMenus(getMenu)} />` renders EmDash menu `primary` (the default: dropdowns from `md`, drawer below) and, if they exist, `primary-mobile` (depth-1 nav below `md`) and `primary-mega` (mega panels from `xl`) — adding the menu in the admin is the whole change. An item's `titleAttr` is its description. Per-site behaviour lives in `site.chrome.nav` — `<SiteNav {...nav} {...resolveNavOptions(site)} />` sets `compact` (`drawer` | `dropdown`: an anchored, columnar panel under the toggle), `drawerSide`, the breakpoints and depths. For a mega panel's featured column pass `megaPanel={VitopsMegaPanel}` (`@getvitops/emdash/astro`): it renders the widget area `mega-<item slug>` (or the item's `mega-area:<name>` class) and nothing when there is none. `<SiteFooter sitemap legal name config={site}>` renders `footer-sitemap` + `footer-legal` + the copyright line, plus `organization.logo` and a contact column (address, tel:/mailto: links, one location's hours, profile links) from the same config: nothing to hand-write, `contact={false}` / `logo={false}` to omit, a `brand` slot to replace the logo, `location` to pick whose hours. For a menu inside page content (a site map, a section's links, footer-style columns) use `.navlist` — plain nested lists, `--inline` / `--columns` — or, in EmDash, the `vitops_nav` block (menu, layout `list|inline|columns|subnav|sitenav`, depth 1–3, heading, tone). `.subnav` is a section's sub-navigation bar: `<nav class=\"subnav\">` holding a `.subnav__label` (the section name) and an inline `.navlist`; `.subnav--end` pushes the last link to the far end. Name each `<nav>` uniquely: the header is `Primary` and the footer `Site map` / `Legal`, and the block never reuses those.",
  },
  'split-link': {
    css: c(
      ['split-link', 'split-link__link', 'split-link__toggle', 'split-link__panel'],
      'patterns/split-link.css',
    ),
    astro: a('SplitLink', 'css'),
    emdash: ['vitops_splitLink'],
    bricks: 'vitops-split-link',
    use: '`<SplitLink label href items={[{ label, href }]} />`: the text is a real link (a landing page, a table of contents) and the caret beside it opens a dropdown of related links; slot your own panel content instead of `items` if you need it. Markup: `.split-link` > `a.split-link__link` + `button.split-link__toggle[popovertarget]` + `[popover=auto].split-link__panel`, with a matching `anchor-name` / `position-anchor` pair. No JS: the popover gives Escape (focus returns to the caret), light dismiss and the tab order (Tab enters the panel, Shift+Tab returns); `deferred.js` closes it when focus leaves the group. In EmDash, the `vitops_splitLink` block. `<SiteNav>` composes the same parts with a `<details>` instead, because its items also live in the drawer.',
  },

  // ── CSS-only patterns ─────────────────────────────────────────────────────
  btn: {
    emdash: ['vitops_actionLink'],
    css: c(['btn'], undefined, true),
    use: '`<button>` gets it with no class; `.btn` carries it to other tags. `fill: false`, so states drive `color`.',
  },
  cta: {
    emdash: ['vitops_actionLink'],
    css: c(['cta', 'cta-danger'], undefined, true),
    astro: a('ActionLink', 'css'),
    use: '`.cta` on any element — usually `<a>`, since a CTA navigates. Filled, with role variants. `<ActionLink label href variant="link|btn|cta" role startIcon endIcon newTab />` renders any of the three with sprite icons at either end.',
  },
  link: {
    emdash: ['vitops_actionLink'],
    css: c(['link', 'skip-link', 'stretched-link', 'raised'], 'patterns/anchor-link.css', true),
    astro: [...a('InlineText', 'css'), ...a('TextBody', 'css')],
    use: '`<a>` gets it at zero specificity; `.link` for other tags. `<InlineText text="See the [guide](/guide), **today**." />` turns a plain string (an editor field, a config value) into inline text with safe `.link` links and bold, with no `set:html`; `<TextBody text>` does the same for a multiline string, as paragraphs and `- ` / `1. ` lists. `.stretched-link` makes one link cover its positioned ancestor (whole-card click, no JS — but the card text stops being selectable); `.raised` lifts content back above that overlay.',
  },
  badge: {
    emdash: ['vitops_badges'],
    css: c(['badge', 'badge-indicator'], 'patterns/tag.css', true),
    astro: a('Badges', 'css'),
    use: '`.badge` — a STATIC label. Use `tag` if it is dismissable or editable. `<Badges items={[{ label, icon, href, class, style }]} kind="badge|tag" />` renders a `.cluster` row of them, each with its own tone.',
  },
  'widget-area': {
    emdash: ['vitops_widgetArea'],
    css: c(['widget-area', 'widget__title', 'widget__menu'], 'patterns/widget-area.css'),
    use: 'Editor-managed regions: `<VitopsWidgetArea name="footer-columns" />` (`@getvitops/emdash/astro`) renders an area from Widgets in the admin — titled groups, a menu as a labelled `<nav>`, content as Portable Text. In a page, the `vitops_widgetArea` block places one. An area holding a `core:*` component widget falls back to EmDash\'s own renderer, and an area cannot hold another. Saving a widget or area purges every cached page that shows it, so an edit is live on the next request with no deploy.',
  },
  tag: {
    css: c(['tag', 'tag__remove', 'tag__icon', 'tag-list'], 'patterns/tag.css', true),
    astro: [...a('Tag', 'css'), ...a('Badges', 'css')],
    emdash: ['vitops_badges'],
    use: '`<Tag label role removeHref />` — an editable/dismissable label; `removeHref` makes the remove control a link to the URL without this tag, so it works with no JS. A row of them is `<Badges kind="tag">`, and in EmDash the `vitops_badges` block with the Tag style. Its group is `label`, not `tag`.',
  },
  status: {
    css: c(['status', 'status-dot', 'status-dot--pulse'], 'patterns/tag.css', true),
    astro: a('Badges', 'css'),
    emdash: ['vitops_badges'],
    use: '`.status` > `span.status-dot.status-dot-<role>` + the label: a state said with a coloured dot and words (the dot is `aria-hidden`; the text carries the meaning). `<Badges kind="status" items={[{ label, role }]} />` renders a row; in EmDash, `vitops_badges` with the Status style, where the tone picks the role. `.status-dot--pulse` animates the dot.',
  },
  tooltip: {
    css: c(['tooltip-trigger', 'tooltip--toggle'], 'patterns/tooltip.css', true),
    astro: a('Tooltip', 'css'),
    emdashExempt:
      'an affordance on a control, not content an editor places: a block would need the control it explains',
    use: '`<Tooltip id label>text</Tooltip>` for what a control does, `<Tooltip toggle>` for a "?" that reveals more than a phrase (touch and screen readers). Not an element: the markup is `.tooltip-trigger` + a `.tooltip` popover, linked by `popovertarget` (the no-JS click toggle), and `deferred.js` adds hover, keyboard focus and Escape, a per-pair anchor, `role="tooltip"`, and `aria-describedby` (plain) or `aria-expanded` (toggletip).',
  },
  dialog: {
    css: c(
      ['dialog', 'dialog__header', 'dialog__body', 'dialog__footer'],
      'patterns/dialog.css',
      true,
    ),
    astro: a('Dialog', 'css'),
    emdash: ['vitops_dialog'],
    use: '`<Dialog id title trigger={{ label }}>…</Dialog>` — a trigger and a native `<dialog class="dialog">` with `.dialog__header` (title + close), `.dialog__body` and an optional `footer` slot. No JS: the trigger is `command="show-modal" commandfor`, the close button `command="close"`, and `closedby="any"` adds backdrop dismiss. "A form in a modal" is `<ContactForm notices={false}>` in the body plus `<FormNotices idPrefix>` after the dialog (a no-JS submit reloads with the dialog closed, so its result notice must sit outside it); in EmDash, the `vitops_dialog` block with its form switch on. Hand-written in an HTML block: the same markup, which the sanitizer keeps (`command`, `commandfor`, `closedby`).',
  },
  dropdown: {
    emdashExempt: `${EXEMPT.part}: \`vitops_splitLink\`, or the nav block`,
    css: c(['dropdown--show-on-hover'], 'patterns/dropdown.css', true),
    use: 'Not a component: a dropdown is the native Popover API plus anchor positioning. A trigger with `popovertarget`, a `[popover]` panel, and `anchor-name` / `position-anchor` (`<Popover anchorName positionArea>` sets them). Add `.dropdown--show-on-hover` to the wrapper to reveal on hover as well as click. The `.dropdown-trigger` / `.dropdown-menu` / `.dropdown-icon` helpers live in `patterns/nav.css`.',
  },
  notification: {
    css: c(
      ['notification', 'notification__title', 'notification__actions'],
      'patterns/notification.css',
      true,
    ),
    wc: {
      tag: 'wc-notifications',
      fallback: 'full',
      registered: true,
      adds: "the one labelled, top-layer region a page's notifications stack in: `show()` and a `vitops:notify` event, persistent unless `duration` is set, a countdown that pauses on hover and focus, announced through `ariaNotify()` or the shared live region, held back while a modal dialog is open, focus handed to a neighbour on close",
    },
    astro: a('Notifications', 'wc'),
    emdashExempt:
      'site chrome: the layout renders one `<Notifications />` in the same place on every page, like `<CookieConsent />`; an editor-placed copy would duplicate the region',
    use: '`<Notifications />` once per layout, in the same place on every page; it emits its own `<wc-notifications>`, so do NOT wrap it. Show one with `element.show({ message, title?, tone?, duration?, actions? })` or `document.dispatchEvent(new CustomEvent("vitops:notify", { detail }))`. A server-rendered `<div class="notification" role="status">` inside it is the no-JS fallback and is adopted into the stack on upgrade. `tone` is `info`, `success`, `warning` or `danger`. For something the visitor must act on use a banner or a dialog, not this; for one message that closes itself without a stack use `.notification` in `<wc-dismissable>`.',
  },
  lightbox: {
    emdashExempt: `${EXEMPT.part}: \`vitops_gallery\` opens it`,
    css: c(
      ['lightbox-dialog', 'lightbox-dialog__track', 'lightbox-dialog__close'],
      'patterns/lightbox.css',
      true,
    ),
    use: 'The single `<dialog class="lightbox-dialog">` a gallery opens — it wraps ONE `.carousel` (`lightbox-dialog__track`) of every image, not one dialog per image. Use `gallery` for the thumbnail grid that drives it — `<Gallery />` emits both, and the carousel inside already owns prev/next/dots/keys/swipe.',
  },
  comment: {
    css: c(['comment', 'comment__author', 'comment-thread'], 'patterns/comment.css', true),
    astro: a('Comments', 'css'),
    emdashExempt:
      'visitor comments belong to an entry, not to its content: a post template renders `<Comments>` from `getComments()` under the body, where an editor cannot misplace or duplicate it',
    use: '`<Comments comments={[{ author, date, body, replies }]} heading />` renders a `.comment-thread` of `.comment` articles; with EmDash, map `getComments({ collection, contentId, threaded: true })` onto it in the post template. The body is escaped text, never HTML.',
  },
  review: {
    css: c(
      ['review', 'review__stars', 'review__body', 'review__reply', 'review__source'],
      'patterns/review.css',
      true,
    ),
    astro: a('ReviewCard', 'css'),
    emdash: ['vitops_reviews'],
    use: "`<ReviewCard review={…} />` — one card, from `vitops reviews`' `.vitops/reviews.json` cache. Put several inside `<Carousel>` slides or `<Marquee>` items; there is no group component and no `wc-review`. In EmDash, `vitops_reviews` is that whole row: it reads the cache as a build-time import (`virtual:getvitops/reviews`, served by `vitops()`; empty when the file is absent), picks reviews with `selectReviews()`, and lays them out as a grid, carousel or marquee. A new review appears after `vitops reviews` is re-run, committed and the site rebuilt.",
  },
  'location-pages': {
    // No stylesheet: semantic HTML in the framework's existing vocabulary (`rhythm`, `table`, `cluster`).
    css: c([]),
    astro: [...a('LocationPage', 'css'), ...a('ServicePage', 'css')],
    emdash: ['vitops_location'],
    use: "`<LocationPage location={…} defaultLocale>` and `<ServicePage service={…} defaultLocale providerName>`: one `organization.locations` / `organization.services` entry as a page (name, address, hours table, photos, offers) plus its `LocalBusiness` / `Service` JSON-LD, with a slot for your own copy. In EmDash, `vitops_location` places one location in content (a build-time import of `organization.locations`, `virtual:getvitops/organization`, served by `vitops()`). Nothing scaffolds the route: write `src/pages/locations/[slug].astro` with `getStaticPaths()` over the record and `resolveSlug()` from `@getvitops/astro/schemas/graph-adapters.ts` (the idiom is in LocationPage's docblock). The key of the record, not the `slug`, is the entry's identity.",
  },
  tabs: {
    css: c(
      ['tabs', 'tabs__list', 'tabs__tab', 'tabs__panel', 'tabs--vertical', 'tabs--segmented'],
      'patterns/tabs.css',
      true,
    ),
    wc: {
      tag: 'wc-tabs',
      fallback: 'full',
      registered: true,
      adds: 'a WAI-ARIA tablist (arrow/Home/End keys, automatic activation, roving tabindex) built from the headings, one panel shown at a time, URL-fragment deep links',
    },
    astro: a('Tabs', 'wc'),
    emdash: ['vitops_tabs', 'vitops_tabsStart', 'vitops_tab', 'vitops_tabsEnd'],
    use: '`<Tabs items={[{ label, body }]} />`, or `<Tabs>` around your own `<section><h3>…</h3>…</section>` panels. With no JS every panel is readable under its heading. `orientation="vertical"` runs the list down the side; `variant="segmented"` makes it a joined button bar (`.tabs--segmented`, built on `.group` and `.bordered`); `hash` writes the selected panel into the URL; `selected` sets the first tab. Do NOT wrap it in `<wc-tabs>`: it emits its own. By hand: `<wc-tabs class="tabs">` around `<section>`s that each open with a heading. In EmDash, `vitops_tabs` takes text panels; for panels of any blocks use the markers: `vitops_tabsStart` (optional, the set\'s options), a `vitops_tab` before each panel\'s blocks, then `vitops_tabsEnd`, grouped server-side by `<VitopsContent>` and the section body.',
  },
  nav: {
    emdashExempt: `${EXEMPT.part}: the \`vitops_nav\` block`,
    css: c(
      [
        'menu',
        'navbar',
        'nav-collapse',
        'drawer-nav',
        'dropdown-trigger',
        'dropdown-menu',
        'dropdown-icon',
      ],
      'patterns/nav.css',
      true,
    ),
    use: '`.menu` / `.navbar`. See `navbar` and `navshell` for the newer shells.',
  },
  masthead: {
    emdashExempt: EXEMPT.chrome,
    css: c(
      ['masthead', 'masthead--sticky', 'masthead--glass', 'masthead--floating'],
      'patterns/masthead.css',
    ),
    astro: a('Masthead', 'css'),
    use: '`<Masthead config={site}>` from `site.chrome.masthead` (position `static|sticky|fixed`, surface `solid|glass|transparent`, layout `full|inset|floating`, `inset` and `height` lengths — fluid ones like `clamp(3.5rem, 8cqi, 4.5rem)` are fine — elevation shadow/border, and `states`: a partial look per scroll state — `atStart`, `atEnd`, `scrollingToEnd`, `scrollingToStart`, later wins, animated — taking `layout`, `height`, `inset`, `surface`, `elevation` (or `false`) and `hidden`; e.g. a full-width banner at the top that floats once scrolled, a bar hidden until first scroll, hide-on-scroll). A prop overrides one field for a layout. A state that hides the bar at the start, or changes its size or layout, makes it `fixed`. Slots `brand` (default: `organization.logo` linked to `brandHref`, `logo={false}` to omit), default (the `<SiteNav>`), `actions`. Pure CSS: states are `scroll-state()` queries that only override a settled bar, so a browser without them (Firefox today) shows a visible, solid, elevated one. It never takes `role="banner"`: a body-level `<header>` already is the landmark, and `.banner` means the announcement bar.',
  },
  navbar: {
    emdashExempt: `${EXEMPT.part}: the \`vitops_nav\` block (layout \`sitenav\`)`,
    css: c(['navbar', 'navbar--sticky', 'nav-items'], 'patterns/navbar.css'),
    use: '`.navbar` with `--start/--center/--end`.',
  },
  banner: {
    emdash: ['vitops_banner'],
    css: c(['banner', 'banner__content', 'banner__action'], 'patterns/banner.css', true),
    use: '`.banner`; wrap in `<wc-dismissable>` for a close button that works. `<Banner>` (see `dismissable`) does both.',
  },
  table: {
    css: c(['table', 'table-wrapper'], 'patterns/table.css', true),
    astro: a('ComparisonTable', 'css'),
    emdash: ['vitops_comparison'],
    use: '`.table` inside `.table-wrapper`. See `entries` for the responsive-to-table pattern. `<ComparisonTable columns={[corner, …options]} rows={[{ label, cells }]} highlight={n} />` is `.table--comparison`: options as columns, features as row headers, yes/no cells as a decorative `.table__mark` with "Included"/"Not included" in `.sr-only`, one column `data-highlight`. In EmDash, `vitops_comparison`; EmDash\'s own table block covers a plain table.',
  },
  longform: {
    emdashExempt: EXEMPT.hook,
    css: c(['longform'], 'patterns/longform.css'),
    use: "`.longform` on the wrapper of text an editor wrote (a post body, a Portable Text field): its direct `h2` children take a section-heading size instead of the page-title size of the `title` role, and lists with no class get their markers back (Tailwind's preflight removes them). A block inside keeps its own type and lists. In EmDash, `<VitopsContent>` adds it to every plain run of blocks.",
  },
  list: {
    css: c(['facet-list', 'filtered-list'], 'patterns/list.css', true),
    astro: a('FilteredList', 'css'),
    emdashExempt:
      'the posts block lists entries already; a filter on it needs a query-side search rather than filtering the newest few it loaded, so it waits on that',
    use: '`<FilteredList items={[{ label, href, description }]} />` — a searchable list: a GET search form filtered on the server from `?q=`, so it works with no JS and needs an on-demand page. `.facet-list` is the checkbox list beside it.',
  },
  'pull-quote': {
    css: c(['pull-quote', 'pull-quote__attribution'], 'patterns/pull-quote.css', true),
    emdash: ['vitops_testimonial'],
    astro: a('Testimonial', 'css'),
    use: '`.pull-quote`. Note the type role `quote` is separate. `<Testimonial quote author role rating date schema itemName />` is a quote with attribution and optional stars. In EmDash, `vitops_testimonial` is a quote with attribution and optional stars; its `Review` JSON-LD is opt-in, because Google ignores reviews a business writes about itself.',
  },
  breadcrumbs: {
    emdashExempt: EXEMPT.chrome,
    css: c(['breadcrumbs'], 'patterns/breadcrumbs.css'),
    astro: a('Breadcrumbs', 'css'),
    use: '`<Breadcrumbs items={[{ label, href }, …, { label }]} />`. The last item is the current page (`aria-current`, never a link). Emits the `BreadcrumbList` JSON-LD from the same items unless `schema={false}`. Hand-written: `<nav aria-label="Breadcrumb" class="breadcrumbs"><ol><li>…`. No JS.',
  },
  'language-switcher': {
    // No stylesheet: a `cluster` list of links, styled like any other inline nav.
    css: c([]),
    astro: a('LanguageSwitcher', 'css'),
    emdashExempt: 'site chrome (header/footer), not page content; belongs in the nav/layout',
    use: '`<LanguageSwitcher links={[{ lang, href, label }, …]} />`: links to the other languages of the current page, the current one plain text with `aria-current`. Each link carries `hreflang` and `lang`; write each label in its own language. Renders nothing with fewer than two links. No JS.',
  },
  format: {
    // No stylesheet: it wraps one inline `<time>`/`<data>`, so the default `display: inline` is right.
    css: c([]),
    wc: {
      tag: 'wc-format',
      fallback: 'full',
      registered: true,
      adds: 'replaces the authored text with a locale-aware relative time, date, number, percentage or currency read from the machine value, and keeps a relative time current; `fields` limits a date to parts of it and `now` formats the current date, so a prerendered copyright year stays current',
    },
    astro: a('Format', 'wc'),
    emdashExempt:
      'inline text formatting, used inside other content rather than placed as a block of its own',
    use: '`<Format type="relative" value="2026-11-03T14:05:00Z">November 3, 2026</Format>`: the slot is the no-JS text, and `title` keeps it after upgrade. `type` is `relative`, `date`, `datetime`, `time`, `number`, `percent` or `currency` (needs `currency="CAD"`). `fields="year"` shows only those date parts and `now` formats the current date instead of `value` (`<Format type="date" fields="year" now>2026</Format>`). Anything it cannot format is left as written. Do NOT wrap it in `<wc-format>`: it emits its own. By hand: `<wc-format type="relative"><time datetime="…">text</time></wc-format>`.',
  },
  combobox: {
    css: c(
      ['combobox', 'combobox__input', 'combobox__listbox', 'combobox__option', 'combobox__empty'],
      'patterns/combobox.css',
      true,
    ),
    wc: {
      tag: 'wc-combobox',
      fallback: 'full',
      registered: true,
      adds: 'a filtered ARIA 1.2 listbox (aria-activedescendant, arrow/Enter/Escape keys, a live result count) in place of the browser datalist popup',
    },
    astro: a('Combobox', 'wc'),
    emdashExempt:
      'a form control, composed inside a form (vitops_form) rather than placed as page content',
    use: '`<Combobox name inputId options={[…]} />` with your own `<label for>`. With no JS it is an `<input list>` + `<datalist>`: native autocomplete. What is typed is what is submitted, so it suggests and does not constrain; use `<select>` for a closed set. Do NOT wrap it in `<wc-combobox>`: it emits its own. By hand: `<wc-combobox class="combobox"><input class="combobox__input" list="x"><datalist id="x">…</datalist></wc-combobox>`.',
  },
  range: {
    css: c(['range', 'range--dual', 'range__track'], 'patterns/range.css'),
    wc: {
      tag: 'wc-range',
      fallback: 'full',
      registered: true,
      adds: 'overlays two native range inputs on one track with thumbs that cannot cross and a filled span between them, and keeps an `<output>` current',
    },
    astro: a('Range', 'wc'),
    emdashExempt:
      'a form control, composed inside a form (vitops_form) rather than placed as page content',
    use: 'A single slider needs no element: a bare `<input type="range">` is themed by `forms.css` (accent-color). For its value shown, or for two thumbs, use `<Range name label min max value output />` or `<Range names labels values />`: with no JS those are native range inputs (two submit as two fields). Every input needs a label. Do NOT wrap it in `<wc-range>`: it emits its own.',
  },
  field: {
    css: c(
      ['field', 'field__control', 'field__label', 'field__help', 'field__error', 'field__counter'],
      'patterns/forms.css',
    ),
    wc: {
      tag: 'wc-field',
      fallback: 'full',
      registered: true,
      adds: 'links the help text and the error to the control with `aria-describedby`, writes validation messages under the field once the control is left or a submit reports it, accepts `setError()` from a host that validates against a schema, and adds a `maxlength` counter',
    },
    astro: a('Field', 'wc'),
    emdashExempt:
      'a form control wrapper, composed inside a form (vitops_form) rather than placed as page content',
    use: '`<Field label help error optional><input name … /></Field>`: the label nests the control, so no `id`/`for` is needed. With no JS it is a labelled control and a server `error` is already under it. It is not form-associated: the native control still submits, validates and takes focus. Do NOT wrap it in `<wc-field>`: it emits its own. By hand: `<wc-field class="field"><label class="field__control"><span class="field__label">Name</span><input name="n"></label><small class="field__help">…</small></wc-field>`. Use `.form-group` for a field whose label and control are siblings.',
  },
  'tag-select': {
    css: c(['tag-select', 'tag-select__options', 'tag-select__option'], 'patterns/tag-select.css'),
    astro: a('TagSelect', 'css'),
    emdashExempt:
      'a form control, chosen per field inside vitops_form (a choice row shown as Tags) rather than placed as page content',
    use: '`<TagSelect legend name options={[…]} multiple={false} selected={[…]} />`: a question answered by picking tags, as real checkboxes (default, pick any) or radios (`multiple={false}`). Submits like that group, no JS; a chosen tag shows a tick as well as a colour, and where `:has()` is missing the native box stays visible. By hand: `<fieldset class="tag-select"><legend>…</legend><div class="tag-select__options"><label class="tag-select__option"><input type="checkbox" name value><span>…</span></label></div></fieldset>`. Not `chip`. In `<ContactForm>` and `vitops_form`, a radio or checkboxes row with `look: \'tags\'`.',
  },
  'config-form': {
    css: c([]),
    wc: {
      tag: 'wc-config-form',
      fallback: 'full',
      registered: false,
      bundle: '@getvitops/core/config-form',
      adds: 'validates the form against a JSON Schema as you type and shows each message in its `<wc-field>`, stops a submit that has errors, adds a row to a keyed map as the blank one is used (until `<wc-multifield>` takes over), and exposes the config document the form describes',
    },
    astro: a('ConfigForm', 'wc'),
    emdashExempt:
      'configuration tooling for a site owner, not page content a visitor reads or an editor places',
    use: '`<ConfigForm id schema paths output><form method="post">…</form></ConfigForm>`, with the fields from `renderStepHtml` / `renderProjectionHtml` (`@getvitops/utils/forms`). With no JS it is a plain form posting the names `formToConfig` parses and the server validates. Its own Lit-free bundle (`@getvitops/core/config-form`): the validator and the form codec. Do NOT wrap it in `<wc-config-form>`: it emits its own. `paths` narrows the schema to the fields shown; `novalidate` lets the server decide a submit.',
  },
  'config-preview': {
    css: c([]),
    wc: {
      tag: 'wc-config-preview',
      fallback: 'none',
      registered: false,
      bundle: '@getvitops/core/config-preview',
      adds: 'previews a config form’s edits on the page it is made on: regenerates the design system’s token layers from the document the form describes and injects them after the page stylesheet, with a toggle and a reset',
    },
    astro: a('ConfigPreview', 'wc'),
    emdashExempt:
      'configuration tooling for a site owner, not page content a visitor reads or an editor places',
    use: '`<ConfigPreview for="<wc-config-form id>" base="<script id>" />` beside a `<ConfigForm>`; it emits its own `<wc-config-preview>`, so do NOT wrap it. It loads `@getvitops/generator/preview` (a colour engine) only when the first edit arrives, and no JS means no preview, stated rather than excused. A contrast failure or an unknown palette hue is reported and the last good CSS stays.',
  },
  'color-field': {
    css: c([]),
    wc: {
      tag: 'wc-color-field',
      fallback: 'full',
      registered: false,
      bundle: '@getvitops/core/color-field',
      adds: 'offers the OKLCH picker beside a colour text input: dragging writes the hex into the input, typing a hex moves the picker',
    },
    emdashExempt:
      'configuration tooling for a site owner, emitted by `renderProjectionHtml` rather than placed by an editor',
    use: 'Not written by hand: `renderProjectionHtml` wraps a `color` widget in it. The text input is the whole fallback (and the only submitted control); the picker is `<wc-oklch-color-picker>`, the control the theme editor uses. Load it with `<ConfigForm colorPicker>` or `import "@getvitops/core/color-field"`. Its own bundle: the picker is a Lit element with a canvas, which a form with no colour field should not download.',
  },
  stepper: {
    css: c(
      [
        'stepper',
        'stepper__item',
        'stepper__item--complete',
        'stepper__item--invalid',
        'stepper__actions',
      ],
      'patterns/stepper.css',
    ),
    wc: {
      tag: 'wc-stepper',
      fallback: 'full',
      registered: false,
      bundle: '@getvitops/core/stepper',
      adds: 'shows one section of a long form at a time with Back and Next, stops a forward move at the first invalid step, marks the current link `aria-current="step"`, and follows the URL fragment',
    },
    astro: [
      { component: '@getvitops/astro/components/Stepper.astro', wraps: 'wc' },
      { component: '@getvitops/astro/components/StepperNav.astro', wraps: 'css' },
    ],
    emdashExempt:
      'onboarding and configuration flow for a site owner, not page content an editor places',
    use: '`<Stepper steps>` around one `<form>` of `<section id data-step><h2>…</h2>…</section>`s: with no JS a complete long form with `#anchor` links, with JS one step at a time. `<StepperNav steps current status hrefFor>` is the same `.stepper` list for a flow where each step is its own page (no JS at all). Do NOT wrap `<Stepper>` in `<wc-stepper>`: it emits its own. Its own Lit-free bundle (`@getvitops/core/stepper`, ~1 KB gzipped), outside `elements.js`.',
  },
  forms: {
    css: c(['form-group', 'input-group', 'fieldset', 'custom-check'], 'patterns/forms.css', true),
    astro: [...a('ContactForm', 'css'), ...a('FormNotices', 'css')],
    emdash: ['vitops_form'],
    use: 'Wrap text controls in `.form-group` or `.input-group` — a bare `<input>` gets browser defaults. For a contact or enquiry form use `<ContactForm />` (name, email, phone, message, or `fields={[{ label, type, required }]}`): a real `<form method="post">` to `createConversionRoute()` with the honeypot and, when `site.security.turnstile.siteKey` is set, Turnstile. Do not hand-write that form: the route drops a field named `phone` (it is the tel-click payload) and treats `website`/`honeypot` as bot traps, and `<ContactForm>` submits a phone as `tel`. In EmDash, `vitops_form` is the same form with editor-defined fields.',
  },
  cluster: {
    emdashExempt: EXEMPT.layout,
    html: '<ul class="cluster" role="list"><li>…</li><li>…</li></ul>',
    css: c(['cluster', 'cluster-between', 'cluster-start'], 'patterns/cluster.css'),
    use: '`.cluster` plus an alignment variant.',
  },
  code: {
    emdashExempt: EXEMPT.hook,
    css: c([], 'patterns/code.css'),
    use: 'Element selectors on `pre`/`code`; no class needed.',
  },
  grouped: {
    emdashExempt: EXEMPT.layout,
    html: '<div class="group-inline"><a class="btn" href="#">…</a><a class="btn" href="#">…</a></div>',
    css: c(['group', 'group-inline', 'bordered'], 'patterns/grouped.css'),
    use: '`.group-inline` / `.group-block` to join adjacent controls.',
  },
  'horizontal-scroll': {
    emdashExempt: EXEMPT.layout,
    css: c(['horizontal-scroll'], 'patterns/horizontal-scroll.css'),
    use: '`.horizontal-scroll` for a snap strip.',
  },
  masonry: {
    emdashExempt: EXEMPT.layout,
    html: '<div class="masonry"><div class="masonry__item">…</div><div class="masonry__item">…</div></div>',
    css: c(['masonry', 'masonry__item'], 'patterns/masonry.css'),
    use: '`.masonry` — CSS columns based.',
  },
  media: {
    emdashExempt: EXEMPT.layout,
    html: '<div class="media"><div class="media__figure">…</div><div class="media__body">…</div></div>',
    css: c(
      ['media', 'media__figure', 'media--reverse', 'media--stack', 'tile'],
      'patterns/media.css',
    ),
    use: '`.media` for a figure/body pair; `.tile` for the stacked form. `.media--reverse` puts the figure at the end (alternate it per row for a zig-zag list); `.media--stack` drops the body below the figure when both do not fit (no breakpoint: `--media-body-min`, default 20rem). With both, the figure still sits on top once stacked.',
  },
  overlay: {
    emdashExempt: EXEMPT.hook,
    css: c(['overlay'], 'patterns/overlay.css'),
    use: '`.overlay` for a scrim.',
  },
  reveal: {
    emdashExempt: EXEMPT.hook,
    css: c(['reveal', 'reveal-fade', 'reveal-h'], 'patterns/reveal.css'),
    use: '`.reveal` — scroll-driven, no JS. `.reveal-h` animates `height: auto` through the page-wide `interpolate-size` (set on `:root` by the animation engine).',
  },
  'scroll-based': {
    emdashExempt: EXEMPT.hook,
    css: c(['parallax', 'scroll-progress', 'scroll-spy'], 'patterns/scroll-based.css'),
    use: 'Scroll-timeline driven; no JS.',
  },
  'scroll-target': {
    emdashExempt: EXEMPT.chrome,
    css: c(['scroll-target-group', 'toc-sidebar'], 'patterns/scroll-target.css'),
    astro: a('Toc', 'css'),
    use: '`<Toc headings={headings} />` (Astro\'s `MarkdownHeading[]`) or `.scroll-target-group` by hand. The current section is `:target-current` where `scroll-target-group` exists (Chromium); elsewhere `polyfills.js` loads an IntersectionObserver that sets `.is-current` + `aria-current="location"`.',
  },
  'scroll-edges': {
    emdashExempt: EXEMPT.chrome,
    css: c(
      ['scroll-edges', 'scroll-edges__start', 'scroll-edges__end'],
      'patterns/scroll-edges.css',
    ),
    astro: a('ScrollEdges', 'css'),
    use: "`<ScrollEdges>` (or `.scroll-edges` with the two `aria-hidden` `.scroll-edges__start` / `__end` children by hand) for a horizontally scrolling strip that fades at an edge while there is more that way. The scroll-state vocabulary is the masthead's (`at-start`, `at-end`) on the inline axis; hooks `--scroll-edges-fade`, `--scroll-edges-bg`, `--scroll-edges-<state>-fade-opacity`. `scroll-state()` cannot style the scroller itself, so the fades are sticky child elements. Without it (Firefox today) both fades stay on. Give a strip with nothing focusable in it `focusable` + a `label`.",
  },
  'scroll-button': {
    emdashExempt: EXEMPT.chrome,
    css: c(['back-to-top', 'scroll-cue', 'scroll-cue__end'], 'patterns/scroll-button.css'),
    astro: [...a('BackToTop', 'css'), ...a('ScrollCue', 'css')],
    use: '`<BackToTop />` (or `site.chrome.backToTop`, rendered by `<SiteFooter config>`) for a floating link that shows once the page has scrolled; `<ScrollCue />` as the LAST child of a `position: relative` hero, a chevron to the end of that section that hides once scrolling starts. Plain `<a href="#…">`; hiding is a `scroll-state()` query, so a browser without it (Firefox today) shows both always. The hero block has a `scrollCue` toggle.',
  },
  separator: {
    emdashExempt: EXEMPT.layout,
    html: '<hr class="separator" />',
    css: c(['separator', 'separator__text', 'separator__ornament'], 'patterns/separator.css'),
    use: '`.separator`, optionally with text or an ornament.',
  },
  stack: {
    emdashExempt: EXEMPT.layout,
    css: c(['stack', 'stack__card'], 'patterns/stack.css'),
    use: '`.stack` for overlapping cards.',
  },
  sticky: {
    emdashExempt: EXEMPT.hook,
    css: c(['sticky', 'sticky-header', 'sticky-nav'], 'patterns/sticky.css'),
    use: '`.sticky-header` etc. Pure CSS.',
  },
  svg: {
    emdashExempt: EXEMPT.hook,
    css: c(['svg-container', 'svg-shape', 'svg-animated'], 'patterns/svg.css'),
    use: '`.svg-*` helpers for inline SVG.',
  },
  'text-effects': {
    emdashExempt: EXEMPT.hook,
    css: c(
      ['typing', 'text-highlight', 'text-gradient-animate', 'text-stagger'],
      'patterns/text-effects.css',
    ),
    use: '`.typing`, `.text-highlight`, … CSS animation only.',
  },
};

/** Pattern names, sorted — a stable order for docs and tests. */
export const TIER_NAMES: readonly string[] = Object.keys(TIERS).sort();

/** The kind of site an agent is working in. Decides which rung-one tier applies. */
export type Stack = 'emdash' | 'astro' | 'other';

/**
 * The rule an agent follows for page UI, per stack: two rungs, in order. Rendered into a site's
 * AGENTS.md block (`vitops agents`) and repeated by the page skills, which a test holds to this.
 *
 * Two rungs and no more, on purpose. A longer ladder (token override, compose, HTML, site code,
 * upstream) read as a menu, and agents picked from the middle of it. The first rung is the
 * pattern's own wrapper with its escape hatches; the second is the framework's vocabulary in raw
 * markup, for a design no wrapper can express. Everything else is either a design-system edit (the
 * whole site's look) or code that needs a person.
 */
export const TIER_LADDER: Record<Stack, { rungs: readonly [string, string]; rule: string }> = {
  emdash: {
    rungs: [
      "The pattern's EmDash block (`vitops_*`). Minor tweaks use its escape hatches: `theme`, `className` (existing classes), `style` (defined CSS variables only).",
      'An HTML block built from framework classes and `wc-*` elements, only for a bespoke design no block can express.',
    ],
    rule: "Templates use the same patterns' Astro components. No new CSS files, components or literal colours for page UI.",
  },
  astro: {
    rungs: [
      "The pattern's Astro component (`@getvitops/astro`). Minor tweaks use `class` (existing classes) and `style` (defined CSS variables only).",
      'Markup built from framework classes and `wc-*` elements, only for a bespoke design no component can express.',
    ],
    rule: 'No new CSS files, components or literal colours for page UI.',
  },
  other: {
    rungs: [
      "The pattern's framework classes and `wc-*` element, as `vitops docs pattern <name>` prints them. Minor tweaks use `style` (defined CSS variables only).",
      'Markup built from framework classes, only for a bespoke design no pattern covers.',
    ],
    rule: 'No new CSS files or literal colours for page UI.',
  },
};

/** Every `wc-*` tag the manifest knows, whether shipped in `elements.js` or not. */
export function tierTags(): { tag: string; registered: boolean; pattern: string }[] {
  return Object.entries(TIERS)
    .filter(([, e]) => e.wc)
    .map(([pattern, e]) => ({ tag: e.wc!.tag, registered: e.wc!.registered, pattern }));
}

/**
 * The projection axis: four keys, THREE tiers.
 *
 * `astro`, `bricks` and `emdash` are all the platform-wrapper tier — siblings chosen by
 * platform, not levels 3, 4 and 5. They are separate keys because they are separate
 * packages with separate tables, and no project uses both. Anything rendering a
 * tier NUMBER must map them to the same one; deriving it from this union's order
 * is what put Bricks at "tier 4" on the docsite.
 */
export type Tier = 'css' | 'wc' | 'astro' | 'bricks' | 'emdash';

/** A pattern paired with its entry — what one tier's projection iterates. */
export interface TierProjection {
  name: string;
  entry: TierEntry;
}

/**
 * The patterns one tier provides, in `TIER_NAMES` order.
 *
 * Every renderer goes through this rather than filtering `TIERS` itself: the docs
 * bundle projects every tier into one table for agents, the docsite projects
 * each tier as its own page for humans, and they must agree about which patterns
 * are in a tier. Five copies of `.filter(e => e.wc)` would agree until one of them
 * didn't.
 *
 * `css` needs a predicate rather than a presence check, which is the non-obvious
 * part. `TierEntry.css` is required, so *every* entry has one — including the
 * entries with no stylesheet, which carry `c([])`: no partial, no classes, not
 * generated. Treating the field's presence as membership would list four patterns
 * on the CSS page with nothing to show for them, and `oklch-color-picker` genuinely has
 * no CSS. The other three tiers are optional fields, so presence is the test.
 */
export function tierPatterns(tier: Tier): TierProjection[] {
  const has = (e: TierEntry): boolean => {
    switch (tier) {
      case 'css':
        return !!e.css.partial || e.css.classes.length > 0 || e.css.generated;
      case 'wc':
        return !!e.wc;
      case 'astro':
        return !!e.astro?.length;
      case 'bricks':
        return !!e.bricks;
      case 'emdash':
        return !!e.emdash?.length;
    }
  };
  return TIER_NAMES.filter((name) => has(TIERS[name]!)).map((name) => ({
    name,
    entry: TIERS[name]!,
  }));
}
