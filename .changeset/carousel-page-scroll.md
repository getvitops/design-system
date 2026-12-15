---
'@getvitops/core': patch
---

**Fixed: a looping or autoplaying `<wc-carousel>` no longer scrolls the page.** Positioning itself on its first real slide, autoplay, the fallback prev/next buttons and the dots used `scrollIntoView`, which scrolls every scrollable ancestor, the page included. A carousel partly below the fold pulled the window down on load (a 0.2 layout shift in the toolchain's own audit) and again on every autoplay tick. They now scroll the carousel's track and nothing else. Web components only: no CSS changed, so no stylesheet format is affected.
