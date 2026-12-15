---
'@getvitops/utils': minor
'@getvitops/vite': minor
'@getvitops/astro': minor
'@getvitops/generator': minor
'@getvitops/create': patch
---

The generated `site.webmanifest` no longer makes a site installable by default. It now says `display: "browser"`, so it still gives supporting browsers the name, icons and theme colours, but Chromium and Edge no longer show an install prompt or an address-bar install icon. To get the old behaviour (`display: "standalone"`), set `site.webmanifest.installable: true` in `vitops.json`, or pass `webmanifest: { installable: true }` to `vitops()` (Astro or Vite); the option wins over the config. `faviconManifest()` / `writeFaviconManifest()` take a matching `installable` option. No service worker is shipped either way.

**Upgrading:** a site that relied on being installable must set `site.webmanifest.installable: true`.
