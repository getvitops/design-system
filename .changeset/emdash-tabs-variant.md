---
'@getvitops/emdash': minor
---

**The Tabs block has a "Tab style" setting**: "Underlined" (the default, and what every existing block keeps) or "Joined buttons", which renders `<Tabs variant="segmented">`, the joined button bar built from `.group` and `.bordered`. Any other stored value falls back to underlined.

**Peer ranges raised:** `@getvitops/astro` and `@getvitops/core` are now `>=9.0.0-alpha.20`, the release that adds `<Tabs variant>` and the segmented `<wc-tabs>`. Against an older toolchain the setting would be silently ignored, so the mismatch is an install-time warning instead. Migration: update the toolchain packages together (they are versioned as one).
