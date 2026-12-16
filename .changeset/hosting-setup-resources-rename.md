---
'@getvitops/utils': major
---

**Breaking (`@getvitops/utils/hosting` API only; no CLI or config change)**

- **`HostingSetup.devResources` is now `resources`, and it is required.** Prod-first sites provision the production D1 and R2 pair, so the old name no longer described them; under `dev-main` it still means the `-dev` pair. **Migration:** a caller of `plan()` that passed `devResources: true` passes `resources: true`. In JavaScript the old key is silently ignored and D1 and R2 are skipped, so search for it rather than waiting for an error. `vitops lint --fix` does not rewrite this, because it rewrites framework classes and tokens, not TypeScript. This shipped in 9.0.0-alpha.17 without a note.
