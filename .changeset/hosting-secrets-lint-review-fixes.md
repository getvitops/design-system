---
'@getvitops/cli': patch
'@getvitops/utils': patch
---

**Fixed**

- **Worker secrets reach every worker of the config you pointed the command at.** `vitops crm connect`, `vitops campaigns connect` and `vitops setup turnstile` chose their workers from `vitops.json` whatever `--input` said, so an alternate config's stage worker got no secrets, and a stage declared only in `vitops.json` got secrets meant for another config. They now read the selected config.
- **A `dev-main` site's `-dev` worker gets its secrets again.** Since prod-first, secrets went to production and stage only, so on a site still deploying a `dev` branch (the static template, older EmDash sites) the `-dev` worker had the Turnstile site key but no secret, and its conversion route refused every form. The `-dev` worker is included whenever `.github/workflows/deploy-dev.yml` exists.
- **`vitops setup hosting` no longer writes an invalid environment.** Recording the workers.dev hostname in a config with no `site.environments.production` created `{ defaultUrl }` alone, which fails validation because `url` is required. The environment now gets `url` too, set to the same hostname until the domain is cut over.
- **`setup hosting` keeps `wrangler.jsonc` parseable when the D1 entry ends in a comment.** With `"database_name": "acme" // production`, the comma before the new `database_id` landed inside the comment. It now goes after the value, and a `//` inside a string is not taken for a comment.
- **`lint.ignore` globs match in a normal `vitops lint` run.** The default scan produced absolute paths, so a documented `src/vendor/**` matched only the relative paths a pre-commit hook passes. Paths are now made relative to the working directory before matching.
