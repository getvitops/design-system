---
'@getvitops/cli': minor
'@getvitops/create': minor
'@getvitops/emdash': patch
---

**`vitops` commands are noun-first, and every command is declared once in a registry.** No CSS change; all formats unaffected.

`@getvitops/cli`:

- **Each onboarding tool is its own command group with the same two verbs.** `<tool> setup` creates what is missing (idempotent, takes `--dry`); `<tool> check` is read-only and exits 1 on drift. The tools: `repo`, `hosting`, `stage`, `turnstile`, `email`, `crm`, `campaigns`, `search`, `ads`, `domain`. `vitops setup` (was `setup all`) runs every `<tool> setup` in order under one Cloudflare session, skips a tool whose block is not in `vitops.json`, and with `--check` runs every `<tool> check`. It takes `--json` and prints `{ ok, steps, deferred, issues }`.
- **Renamed, with the old spelling kept as an alias until 10.0.0.** Using an alias prints one deprecation line naming the new spelling. `setup repo|hosting|stage|domain|turnstile` → `<tool> setup`; `setup email` → `email setup --write-from`; `setup crm` → `crm setup`; `setup campaigns` → `campaigns setup`; `setup search` → `search setup`; `setup ads` → `ads setup`; `setup all` → `setup`; `ads lint` → `ads check` (`ads lint` itself stays, as the lint half); `emdash db guard-dev` / `guard-stage` → `emdash db guard [--target stage]` (no warning for these two, because the pinned `@v1` workflows call them). `favicon --input` → `favicon --source` (the old flag still parses). Not reachable by `vitops lint --fix`: these are commands in scripts, not classes or tokens. Update a site's `package.json` scripts with the table above; the scaffolded templates already use the new spellings.
- **`crm setup` and `campaigns setup` now connect first when needed.** Each runs `connect --check`, runs `connect` if the Worker lacks the secrets, then creates the missing HubSpot properties or contact groups/folders. `campaigns setup` replaces `setup all`'s separate connect and list steps.
- **`crm check` and `campaigns check` check the Worker's secrets as well as the live fields or lists.** A part with no credential to run with now reports "not checked" and passes, as `crm connect --check` and `email check` already did, instead of failing. `ads check` is the lint plus the verification-record drift check.
- **Strict, consistent parsing.** Flags are zod/mini schemas: a closed list (`--provider`, `--format`, `--target`, …) rejects a bad value with `[INVALID_ARGUMENT] --provider: expected one of …`; an unknown command prints `[UNKNOWN_COMMAND]`. `emdash` subcommands used to ignore unknown flags; they now reject them. `--dry-run` is accepted wherever `--dry` is. `--site-env` falls back to `VITOPS_SITE_ENV` on every command that reads a site config.
- **Help is generated.** `vitops --help` lists commands by area (CI plumbing appears with `--all`); `vitops <group>` lists its subcommands; `--help --json` prints the same as data for agents. `validate --json` and `lint --json` print `{ ok, issues }`.
- **`--format bricks` prints a deprecation warning.** Bricks gets fixes only until it is removed in 10.0.0.

`@getvitops/create`: the templates' `setup`, `init:github`, `init:hosting` and `init:stage` scripts use the new spellings, as do SETUP.html and the `setup` skill.

`@getvitops/emdash`: comment-only references updated. No consumer-facing change in this package.
