---
'@getvitops/core': patch
---

**`<wc-tabs>` layout fixes** (all formats: css, bricks and tailwind).

- Inactive panels no longer push the selected one down. They are `hidden="until-found"`, which keeps the box in the flow, so each one's block padding stacked above the active panel; a hidden panel now has no padding.
- The tab list no longer shows a vertical scrollbar. The rule under the tabs is now an inset `box-shadow` rather than a border the tabs overlapped with a negative margin; forced-colors mode gets a `CanvasText` border instead.
- The keyboard focus ring on a tab is square, matching the indicator under it, instead of a rounded box on a straight bar.
- A panel's first visible block no longer takes a rhythm gap after the heading that the upgrade hides.

No markup or API change.
