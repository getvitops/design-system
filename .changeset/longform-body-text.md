---
'@getvitops/core': minor
'@getvitops/emdash': minor
---

Text an editor wrote now gets body-sized headings and list markers.

**`@getvitops/core`** (CSS, all formats): new `.longform` pattern for the wrapper of a post body or any Portable Text field.

- A direct `h2` child takes a section-heading size (`--longform-h2-size`, default `--text-2xl`) instead of the page-title size of the `title` role.
- A list with no class gets its markers back (`disc`, `decimal`, nested `circle`), which Tailwind's preflight removes in the tailwind format.
- A block inside the wrapper (cards, steps, a nav) keeps its own type and lists.

**`@getvitops/emdash`:**

- `<VitopsContent>` adds `.longform` to each plain run of blocks, so a page body's `h2` is smaller than before. Pass `longform={false}` to keep the old sizes.
- The generated legal pages carry `.longform` too.
