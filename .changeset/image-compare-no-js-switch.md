---
'@getvitops/core': minor
'@getvitops/emdash': patch
'@getvitops/astro': patch
---

**`<wc-image-compare>` no longer shifts the page when it upgrades.** Its no-JS fallback stacked the two images, twice the height of the slider, so the content below jumped when the element registered (0.06 of the layout shift on the toolchain's own audit page).

- **Core (all formats):** `splitter.css` adds `.image-compare__switch`. Put a `<div class="image-compare__switch" role="radiogroup" aria-label="…">` holding two labelled radios (`value="before"`, `value="after"`, one shared unique `name`) after the slotted images, and without JS the images share one frame while the radios choose which is visible. The switch is unslotted, so the upgraded element never renders it. Markup without a switch keeps the stacked fallback unchanged. An engine without `:has()` keeps the stacked fallback too, with the switch hidden.
- **EmDash:** `vitops_imageCompare` renders the switch, labelled with its before/after label fields (see `block-locale-defaults` for those fields' new empty defaults).
- **Astro:** a new `compareShow` UI string (en "Show", fr "Afficher") names the switch's radio group.
