---
'@getvitops/utils': minor
'@getvitops/cli': minor
'@getvitops/skills': minor
---

**`vitops ads setup` and `vitops ads lint` now explain server-side reporting.** For a property with `reporting: "server"` they name the Worker secrets the site's `/api/track` route reads and what to do on the platform side (Google: a `datamanager`-scoped refresh token and an imported-conversions action; Meta: a Conversions API token and the Test events code). `lint` now fails `reporting: "server"` on a platform that cannot report from the server (anything but Google and Meta).

`@getvitops/utils/ads`: `AdPlatform.server` (`ServerReportingSpec`) and `serverReportingSteps()`. `@getvitops/skills`: the `vitops-ads` skill gains a `server-reporting.md` topic.

CLI and docs only; no CSS, so no format is affected. Other fixed-group packages: no consumer-facing change.
