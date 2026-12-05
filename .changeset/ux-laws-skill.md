---
'@getvitops/skills': minor
'@getvitops/generator': patch
'@getvitops/core': patch
'@getvitops/config': patch
'@getvitops/utils': patch
'@getvitops/cli': patch
'@getvitops/vite': patch
'@getvitops/astro': patch
---

**Added the `vitops-ux-laws` skill: the Laws of UX as a reference for judging a design.** An agent loads it when asked whether a design is good or usable, when a decision has no answer in the design system, or when asked for a deliberately unconventional design and it wants to know what that costs users. It is not a step in ordinary styling work and never sends an agent back to re-question a framework pattern. A departure from a law is reported as a trade-off, never enforced. `laws.md` lists all thirty laws with what each applies to and which toolkit pattern already embodies it.

- `DESIGN.md` (the `design` format only) gains one line in its Do's and Don'ts pointing at lawsofux.com.
- `vitops-design-system` (shipped in `@getvitops/cli`) gains one line pointing at the skill.

No CSS change in any format. No consumer-facing change in `@getvitops/core`, `@getvitops/config`, `@getvitops/utils`, `@getvitops/vite` or `@getvitops/astro`.
