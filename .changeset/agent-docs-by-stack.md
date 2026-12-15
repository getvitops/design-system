---
'@getvitops/cli': minor
'@getvitops/generator': minor
'@getvitops/skills': minor
'@getvitops/emdash': minor
'@getvitops/create': minor
---

**Agent guidance now matches the site's stack, and `vitops docs` answers lookups.** No CSS change; all formats unaffected.

`@getvitops/cli`:

- **The `AGENTS.md` block holds the two-rung rule instead of a skill list.** For an EmDash site: (1) the pattern's `vitops_*` block, tweaked through `theme`, `className` (existing classes) and `style` (defined CSS variables only); (2) an HTML block of framework classes and `wc-*` elements, only for a bespoke design no block can express. A plain Astro site gets the Astro-component wording and never mentions blocks. The stack is read from `package.json` (`--stack emdash|astro|other` overrides it). Agent harnesses find the skills in `.agents/skills/` and `.claude/skills/` themselves, so the list is gone. Run `vitops agents sync` (the scaffolds' `prepare` does) to rewrite the block.
- **`vitops agents sync` links the `skills/` folder of every installed `@getvitops/*` package** and removes links into `node_modules/@getvitops/` whose target is gone, so a skill that moved or was renamed does not leave a dead link.
- **New lookups:** `vitops docs pattern [name]` prints what a pattern is, its block or component, its HTML and the CSS variables it reads; with no name, one line per pattern. `vitops docs tokens [prefix]` lists every CSS variable the site's design system defines, with its value. `vitops docs classes|config|blocks <name>` print only the matching section. `docs` takes `--json`.
- **The `consent`, `tracking`, `search` and `legal` topics open with a pointer to the skill that now holds their guidance.** The content is unchanged in 9.x; the topics are removed in 10.0.0.
- **The `elements` topic (Bricks) is hidden** unless you pass `--stack bricks`.
- **`SETUP.html` and `vitops setup` are held to one SOP definition** (`sop.ts`), so a step added to one without the other fails the build.

`@getvitops/generator`: exports `TIER_LADDER` and `type Stack`, the one source of the two rungs per stack.

`@getvitops/emdash`: **ships the EmDash skills**, so only a site with the plugin gets them, versioned with the blocks they describe. They are renamed, and the two page skills are merged:

| Was (`@getvitops/skills`)    | Now (`@getvitops/emdash`)              |
| ---------------------------- | -------------------------------------- |
| `emdash-building-pages`      | `vitops-emdash-pages`                  |
| `emdash-custom-blocks`       | `vitops-emdash-pages/custom-blocks.md` |
| `emdash-contact-form`        | `vitops-emdash-contact-form`           |
| `emdash-content-and-deploys` | `vitops-emdash-content-and-deploys`    |

`@getvitops/skills`: the four `emdash-*` skills move to `@getvitops/emdash` (above). New: `vitops-design-system`, now stack-neutral (layout, tokens and the lookups; its EmDash material moved to `vitops-emdash-pages`, legal to `vitops-privacy`, search to the new `vitops-search`). `@getvitops/cli` keeps a copy until 10.0.0.

`@getvitops/create`: the templates gitignore only `vitops-*` skill links (the old `emdash-*` rule also hid EmDash's own `emdash-cli` skill), their `AGENTS.md` blocks carry the new rule, and SETUP.html gains a `campaigns` step and uses `crm setup`. **Migration for an existing site:** delete the `emdash-*` lines from `.gitignore`, then run `vp install` (or `vitops agents sync`) to relink the renamed skills and rewrite the block.
