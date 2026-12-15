# @getvitops/skills

Agent skills for sites built with the Vitops toolchain. A skill is a `skills/<name>/SKILL.md` an
agent loads when its `description` matches the task. They are knowledge about the toolkit, so they
ship here and update with the package instead of being copied into each site at scaffold time.

## Use

```bash
vp add @getvitops/skills
vp add -D skills
vp exec skills experimental_sync -y
```

`skills experimental_sync` links each skill into `.agents/skills/` (and `.claude/skills/` when
Claude Code is selected), records them in `skills-lock.json`, and relinks on every run, so
`vp update` refreshes them. Add it to `prepare` to run it after every install:

```json
{
  "scripts": {
    "prepare": "vp config && skills experimental_sync -y -a claude-code --no-frozen-lockfile"
  }
}
```

`--no-frozen-lockfile` matters on CI: `skills` defaults to a frozen lockfile there, so without it a fresh clone, or any `@getvitops/skills` update, fails the install until `skills-lock.json` is regenerated.

`experimental_sync` is a preview command and may change; pin the `skills` version.

`skills experimental_sync` only links the skills. `vitops agents sync` (the scaffold's `prepare` runs both) links the `skills/` folder of every installed `@getvitops/*` package, removes links whose target is gone, and writes the managed block into the site's `AGENTS.md`. That block holds the one rule every page needs (the two rungs for the site's stack), not a skill list: harnesses discover `.agents/skills/` and `.claude/skills/` themselves, so a skill's `description` is what an agent reads first. Keep it current.

A skill the site installed or wrote itself is never replaced, so a site can override one by name. The `vitops-` prefix is reserved for toolkit skills (the templates gitignore it), so name a site's own skill without it.

## Skills

Every skill here applies to any site built with the toolchain. The EmDash skills (`vitops-emdash-pages`, `vitops-emdash-contact-form`, `vitops-emdash-content-and-deploys`) ship in `@getvitops/emdash`'s `skills/` folder instead, so only a site that installs the EmDash plugin gets them, and they version with the blocks they describe.

| Skill                  | Use it for                                                                                  |
| ---------------------- | ------------------------------------------------------------------------------------------- |
| `vitops-design-system` | Layout foundations, tokens and the `vitops docs pattern` / `docs tokens` lookups, any stack |
| `vitops-csp`           | The Report-Only CSP and what to check before enforcing it                                   |
| `vitops-consent`       | Gating a third-party tag, cookie, embed or `localStorage` write behind the consent banner   |
| `vitops-ads`           | Ad pixels, conversions, attribution and call-tracking numbers (`site.ads`)                  |
| `vitops-search`        | Search Console onboarding and `vitops search notify` after a deploy                         |
| `vitops-see-the-page`  | Looking at a rendered page with `playwright-cli`                                            |
| `vitops-report-issue`  | Reporting a toolchain bug, deprecation or gap to the public tracker, redacted and confirmed |
| `vitops-compliance`    | Intake and routing: which accessibility, privacy and language obligations a client may have |
| `vitops-accessibility` | Everyday accessibility practice plus dated AODA / federal / Quebec / EU topic files         |
| `vitops-privacy`       | CASL, PIPEDA, Quebec Law 25, other provinces and GDPR, plus rendering the legal documents   |
| `vitops-ux-laws`       | Judging whether a design is good, or deciding what the system doesn't cover, via Laws of UX |

`@getvitops/cli` keeps a copy of `vitops-design-system` in its `skill/` folder until 10.0, for sites that do not install this package; `agents.test.ts` fails if the two drift.

### Law skills are dated, not authoritative

`vitops-compliance`, `vitops-accessibility` and `vitops-privacy` describe laws that change. Each topic file records `verified:` and `sources:` (primary sources only), and the skills tell an agent to re-check the source before a legal fact drives a decision, and always when `verified` is over 180 days old. They inform and never block: a client may knowingly accept a lower target, which is recorded in `site.accessibility` (`acceptedRisk`), not overridden.

`node packages/skills/scripts/stale.mjs` lists files past 180 days. Run it as part of the release runbook; it is not a CI test because a build should not fail when the calendar moves.
