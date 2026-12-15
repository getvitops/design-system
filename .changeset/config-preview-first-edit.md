---
'@getvitops/core': patch
---

**`<wc-config-preview>` waits for the first edit.** It rendered once on page load, which downloaded the in-browser generator on every visit only to repeat the values the page already showed. It also made a refused first edit (a contrast failure, say) look applied, because a refusal keeps the last good CSS and that CSS was the page-load render's. It now renders on the first edit, as `<ConfigPreview>`'s docs already said. Web components only: no CSS changed.
