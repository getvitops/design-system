---
'@getvitops/create': patch
---

The emdash and static templates set `<html lang>` from Astro's current locale, then `site.defaultLocale`, instead of the first `site.locales` key. Existing sites: make the same change in `src/layouts/Layout.astro`.
