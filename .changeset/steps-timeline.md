---
'@getvitops/core': minor
'@getvitops/emdash': minor
---

A timeline, as a variant of steps.

**`@getvitops/core`** (CSS, all formats):

- `.steps--timeline` replaces the numbered disc with a dot (`--steps-dot-size`, default 0.875rem). The dot sits on the date's line, or above it with `.steps--row`.
- `.steps__date` styles a date at the top of a step's body.
- Both compose with `--row`, `--cards` and `--animated`.

**`@getvitops/emdash`:**

- `vitops_steps` (now labelled "Steps or timeline") gains a Marker select (Numbers or Dots) and an optional Date on each step.
- A date typed as `2019`, `2024-03` or `2024-03-15` renders as `<time datetime>`. Any other date is shown as written.
- Existing blocks render as before.
