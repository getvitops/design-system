---
'@getvitops/emdash': minor
---

**The palette-colour field is now a select of the site's own hues.** Every block that offered a free-text "Palette colour instead" box (the block tone pair and each repeated item's tone) now offers a select listing each palette hue and its steps (`amber`, `amber 300`, …), read from the design system the plugin is given. A typo can no longer produce a colour that silently renders as nothing.

- The values are the same strings the renderer always read, so content saved from the old text field keeps rendering unchanged.
- New plugin route `palette/list`, and a `palette` option on `vitopsEmdash()` for a site that wants to state the list itself. Without either (no `designSystemEditor.config`), the select offers only `None`.

Admin and plugin only; no CSS, so no format is affected.
