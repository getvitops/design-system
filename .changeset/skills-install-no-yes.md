---
'@getvitops/create': patch
---

Scaffolded sites install again with `skills` 1.11. The `prepare` script passed `-y` to `skills experimental_install`, which `skills` 1.11.0 now rejects with `SKILLS_UNKNOWN_OPTION`, so `npm install` failed on every new site. The flag is gone; the command never prompted without it, so nothing else changes. An existing site fixes it by deleting `-y` after `experimental_install` in its own `package.json` `prepare` script. Not CSS; no format affected.
