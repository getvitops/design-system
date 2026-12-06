---
'@getvitops/emdash': minor
---

New `vitopsEmdash({ editorMode: 'client' })` hides the `className` and `style` fields from every block, the site's own `blocks.extra` included, so a client editing their own site cannot type raw classes or CSS that break the layout or contrast. `theme`, `anchor` and the tone fields stay. Values saved before the switch still render. The default, `'developer'`, changes nothing. Also exported: `DEVELOPER_ONLY_FIELDS`, `forClient()`, type `EditorMode`.
