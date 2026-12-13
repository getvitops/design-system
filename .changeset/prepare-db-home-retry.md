---
'@getvitops/cli': patch
---

**`@getvitops/cli`: `vitops emdash prepare-db` no longer fails on a dev server that is restarting.** On a first run, Vite re-optimises dependencies after the setup request and reloads the dev server, dropping the home-page check's request: the command failed with "fetch failed" and refused to build. The check now retries a dropped connection or a 5xx for up to 30 seconds, and still fails when the runtime keeps answering 5xx or the page reports pending migrations.
