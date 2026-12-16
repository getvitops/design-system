---
'@getvitops/core': patch
---

**Fixed (all formats)**

- **The selected tab's indicator shows again in forced-colors mode.** With the segmented-tabs change, the underlined look's selected-tab rule outranked the forced-colors override, so in Windows High Contrast the selected tab's bottom border flattened to `CanvasText` like every other tab's. The selected tab was still underlined, but its `Highlight` border was gone. The override now uses the same selector and wins.
