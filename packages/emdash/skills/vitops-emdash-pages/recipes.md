# Recipes: block options, and HTML-block patterns the framework deliberately lacks

Read this before reaching for a new block type or bespoke CSS. Framework CSS ships to every site and
CMS pages render on demand, so the purge never trims it; a pattern is a framework class only when it is
generic. Everything else is scoped CSS in an HTML block's CSS tab, with selectors prefixed by the
section's `anchor` so it stays local. (The CSS tab drops `url(`, `@import`, `@font-face`, a `\` escape
and `<`.)

## Options that already exist (set them before writing CSS)

| Want                                                      | Use                                                                                                                  |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| A stat card with the number beside its text               | `vitops_stats` `layout: inline`; `cardWidth: narrow` keeps a lone card narrow, `figureSize` shrinks the figure       |
| A closing call-to-action with a comfortable text line     | `vitops_callout` `measure: comfortable` and `titleSize` (no CSS in the `style` field)                                |
| A link strip or stat card that belongs to the block above | `vitops_section` `attach: close` (a short gap) or `flush`; `--region-attach-keep` is the share of the gap that stays |
| The body of a split section level with the heading        | `vitops_section` `layout: split` + `split_align: title`                                                              |
| `*accent*` in a lead-in                                   | works in `sub` as in the heading                                                                                     |
| A card title that is a label, not a heading               | `vitops_cards` title element `p` or `span` (still styled by the heading role)                                        |
| A label above a card title; a dash instead of a tick      | per-card `eyebrow`; per-card `marker` (one or two characters)                                                        |
| Steps as cards in columns, compact, or filling on scroll  | `vitops_steps` `layout: grid`, `variant: cards`, `size: compact`, `fill: scroll`                                     |
| Boxed steps joined by labelled connectors                 | `vitops_flow` (wraps onto new lines by itself, never a sideways scroll)                                              |
| A native table                                            | EmDash's table block; it scrolls itself and follows the site's surface tokens                                        |
| A different accordion icon colour                         | `--details-marker-color`                                                                                             |

**`--card-title-size` set on a block does nothing if a rule sets it on `.card` itself:** a property
declared on the card element beats the value inherited from the block. Set it on a container, not on `.card`.

## Recipe: status rows (a dot, tick, ×, number or date badge, a tone, a trailing value)

`.list` + `.list--divided` + `.list__item` + `.list__trailing` already give the row. Only the mark is
yours:

```html
<ul class="list list--divided" role="list" id="renewals">
  <li class="list__item">
    <span class="mark mark--date"><small class="font-eyebrow">Dec</small>1</span>
    <span class="list__content">Microsoft 365</span>
    <span class="list__trailing tag">Renews</span>
  </li>
</ul>
```

```css
#renewals .mark {
  display: grid;
  place-content: center;
  inline-size: var(--space-4xl);
  block-size: var(--space-4xl);
  border-radius: var(--br-panel);
  line-height: 1.05;
  font-weight: 600;
  background: var(--color-bg-surface-muted);
}
#renewals .mark small {
  color: var(--color-text-success);
}
```

A mono time column is the same row with `<time>` first and `font-family: var(--font-mono)` on it.

## Recipe: mock window frame (an email, a post, a form or a portal inside browser or app chrome)

```html
<figure class="frame" id="demo">
  <figcaption class="frame__bar font-caption">
    <i></i><i></i><i></i><span>yourbusiness.ca/tips</span>
  </figcaption>
  <div class="frame__body"><!-- headings, paragraphs, a .btn --></div>
</figure>
```

```css
#demo {
  border: var(--b-panel);
  border-radius: var(--br-panel);
  overflow: hidden;
  margin: 0;
}
#demo .frame__bar {
  display: flex;
  align-items: center;
  gap: var(--space-2xs);
  padding: var(--space-xs) var(--space-s);
  background: var(--color-bg-surface-muted);
}
#demo .frame__bar i {
  inline-size: var(--space-2xs);
  block-size: var(--space-2xs);
  border-radius: var(--br-circle);
  background: currentColor;
  opacity: 0.35;
}
#demo .frame__bar span {
  margin-inline-start: var(--space-2xs);
  padding-inline: var(--space-s);
  border-radius: var(--br-badge-group);
  background: var(--color-bg-surface);
}
#demo .frame__body {
  padding: var(--space-l);
}
```

For a mock on a **light** page (an email or a post on white) inside a dark section, give the frame body
its own surface pair (`#demo .frame__body { background: var(--color-bg-surface); color:
var(--color-text-surface); }`): text that inherits the section's light-on-dark colours is unreadable
there, and nothing flags it. Use the pair, never a literal `#fff`: the two tokens pass the contrast
check together and flip together in dark mode.

Every value above is a token (`vp exec vitops docs tokens`). Copy the shape, not literal numbers:
`vitops emdash lint-content` flags a literal colour in a block's `style`.

## Recipe: a multi-column flow (what they search, ad group, where they land)

`vitops_flow` is one row of steps. For columns of chips joined by arrows, use a `subgrid`/`cluster` of
`.tag` chips with a `::after { content: "›"; }` between columns in the CSS tab, and let the columns
wrap (`flex-wrap: wrap`) so it never scrolls sideways.
