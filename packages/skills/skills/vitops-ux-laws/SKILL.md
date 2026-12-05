---
name: vitops-ux-laws
description: Load when asked whether a design is good, usable or conventional, or to critique or justify one; when a design decision has no answer in the design system or its patterns and needs a principled tie-breaker; or when asked for a deliberately unconventional design and you want to know what it costs users. Not for routine styling with framework patterns. Informs about trade-offs and never enforces them.
---

# Laws of UX

A reference for judging a design decision against the [Laws of UX](https://lawsofux.com). It is
**progressive disclosure**: you reach for it when the design system does not settle a question, or
when someone asks whether a design is any good. It is not a step in ordinary design work.

## When not to use it

- **Routine composition with framework patterns** (`centered`, `rhythm`, `subgrid`, `btn` / `cta`,
  cards, blocks) needs no check. Those patterns are the system's answer already, and `laws.md`
  marks the ones that embody a law.
- **Never use a law to re-question or override a framework pattern or token.** If a law seems to
  conflict with the framework, tell the user about the conflict. Do not work around the framework.

## How to use it

1. Open [laws.md](laws.md) and find the laws the decision touches (the "Applies to" lines).
2. Say briefly which ones the design follows and which it departs from.
3. For each departure, say who it affects (a first-time visitor, a keyboard or touch user, someone
   on a slow connection) and why the departure might still be worth it.

Keep the answer short. A list of thirty laws is noise; the two or three that matter are the answer.

## Inform, do not enforce

A departure from a law is a trade-off to name, not a failure. Clients and designers choose
unconventional designs on purpose, and that is allowed.

- Never refuse the work because of a law.
- Never quietly "fix" a choice someone made on purpose. Report the departure and let them decide.
- Don't present the laws as proof a design works. They are heuristics from research and practice,
  and only testing with real users shows how a design performs.

## Distinctive is not the same as unfamiliar

When asked for a design that stands out or is "not the usual look", most of the distinctiveness
belongs in the **expression**: type, colour, imagery, motion and composition, all of which come from
tokens in `design-system.json`. Keep the **interaction conventions** familiar: where navigation
sits, how links and buttons look, how forms behave (Jakob's Law). Changing the expression costs
users nothing; changing the conventions makes them learn something before they can do their task.

## Currency

`laws.md` records when it was checked against lawsofux.com (`verified:`). If the site has changed
(a law added, renamed or reworded), the site wins. Tell the user the skill needs updating.
