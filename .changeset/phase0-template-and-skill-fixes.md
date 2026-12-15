---
'@getvitops/create': patch
'@getvitops/skills': patch
'@getvitops/cli': patch
'@getvitops/config': patch
---

**Template, skill and message fixes.** No CSS change; all formats unaffected.

**Fixed**

- **The static template's `init:hosting` and `setup` scripts failed.** They passed `--no-dev-resources`, a flag `vitops setup hosting` never accepted. They now pass `--no-resources`. **Migration for a static site scaffolded earlier:** replace `--no-dev-resources` with `--no-resources` in `package.json`.
- **The Claude Code web session hook installed Node 24, but the templates pin Node `^26`.** The hook now installs Node 26. **Migration:** in `.claude/hooks/session-start.sh`, replace `24` with `26` in the `nvm install`, `nvm alias default` and `nvm which` lines.
- **`emdash-content-and-deploys` described the old `dev → main` model.** It now describes production-first sites (git `main`, an optional stage site refreshed from production) and says the same rules apply with `dev` in place of `stage` on older sites.
- **Skills no longer point at files that exist only in the toolkit repo.** The accessibility, compliance, privacy, contact-form and ads skills now point at `vitops docs config <path>`, `vitops legal` or the toolkit's end-to-end suite.
- **The design-system skill's editor ladder was numbered "(0), (2)".** It now states the two rungs: the pattern's block, tweaked through its escape hatches, then an HTML block for a bespoke design.
- **`vitops emdash` error messages named a removed script** (`vpr prepare-local-db`). They now name `vitops emdash prepare-db`.
- **The `vitops agents` block cut a skill summary at a `.` inside a filename** (`middleware.ts`).
- **`site.deployment.repo`'s description pointed at a removed AGENTS.md section.**
- The `@getvitops/skills` README now lists `vitops-consent`.

No consumer-facing change in `@getvitops/config` beyond the corrected field description.
