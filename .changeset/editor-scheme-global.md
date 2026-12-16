---
'@getvitops/core': patch
---

The theme editor (`<wc-theme-editor>`) no longer lets typography, spacing, layout, pattern or shadow edits differ between light and dark: only colour is per-scheme. An edit made while previewing dark mode now applies to every scheme, as it would after saving to source. Overrides an earlier version stored in the browser for dark mode only are discarded on load. Editor bundle only; no generated CSS changes in any format.
