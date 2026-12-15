---
'@getvitops/core': minor
'@getvitops/utils': minor
'@getvitops/astro': minor
'@getvitops/emdash': minor
---

Questions answered by picking tags.

**`@getvitops/core`** (CSS, all formats): new `.tag-select` pattern, for a `<fieldset>` of real checkboxes or radios drawn as outlined tags (`.tag-select__options`, `.tag-select__option`).

- It submits like the group it is and needs no JavaScript.
- A chosen tag shows a tick as well as a colour, and the tick survives forced colours.
- In a browser without `:has()`, the native box stays visible beside each label.
- Custom properties: `--tag-select-gap`, `--tag-select-radius`, `--tag-select-border-color`, `--tag-select-checked-bg`, `--tag-select-checked-color` and `--tag-select-checked-border-color`.

**`@getvitops/astro`:**

- New `<TagSelect legend name options multiple selected required help />` (`@getvitops/astro/components/TagSelect.astro`). It uses checkboxes by default; with `multiple={false}` it uses radios.
- `<ContactForm>` draws a `radio` or `checkboxes` row with `look: 'tags'` as tags.

**`@getvitops/utils`:** `resolveFields()` keeps a row's `look: 'tags'` for radio and checkboxes groups.

**`@getvitops/emdash`:** `vitops_form` rows have a "Show choices as" field (Tick boxes or Tags).
