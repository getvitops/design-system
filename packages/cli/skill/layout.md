# Layout details: linked cards and auto-fit grids

**When the whole card is a link, the card is still the grid item** — and there are two ways to
do it, both keeping the accessible name on real text rather than on a whole card of it:

| Want                                 | Use                                        |
| ------------------------------------ | ------------------------------------------ |
| no JS at all                         | `stretched-link` — **text not selectable** |
| selectable text and a clickable card | `<Cards>` / `<wc-cards>` — needs JS        |

- `stretched-link` goes on a link **inside** the card (usually the heading); its `::after`
  covers it. `subgrid-card` already carries the required `position: relative`; on a bare `card`
  add `relative`. Anything else interactive in the card needs **`raised`** — `relative` alone
  does not work, because a positioned element at `z-index: auto` cannot rise above an explicit
  one. The cost is inherent to the technique: the overlay takes the pointer-drag, so the card's
  text can no longer be selected.
- `<Cards>` wraps the list in `<wc-cards>`, which adds no overlay and instead distinguishes a
  click from the end of a drag. Text stays selectable; with no JS the card's own link still
  works, and the pointer cursor appears only once the element upgrades. It emits its own
  `<wc-cards>` — do not add your own wrapper.
- **Never layer the two.** The overlay wins, so you lose selection _and_ the JS never runs.
  `vitops lint` reports the combination.

`<li><a class="card">` is the wrong shape and **it renders fine**, which is why it keeps being
written: the `<li>` is the grid item, so the anchor is an ordinary block inside it and the
tranches within the anchor never reach the parent's shared row lines — the alignment is
silently absent, and the anchor does not fill the cell either. Putting the anchor in the
grid's place (`<ul><a></ul>`) is invalid HTML. `vitops lint` reports this shape.

The one honest alternative is **`grid-auto`** — an auto-fit track (`--grid-min`, `--grid-gap`)
for items with **no internal tranches to align**: a gallery, a logo wall, a row of icons. Never
hand-write `repeat(auto-fit, minmax(…))`; that is `grid-auto`. The moment an item has an
eyebrow and a heading and a footer, `subgrid` is the one that lines them up.
