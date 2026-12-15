---
'@getvitops/astro': minor
'@getvitops/emdash': minor
'@getvitops/core': minor
'@getvitops/generator': minor
---

**Wrappers for the patterns that only had CSS: split link, dialog, status, tag, comments and a filtered list.**

`@getvitops/astro`, new components (each needs no JS):

- **`<SplitLink label href items />`**: the text is a real link (a landing page, a table of contents) and the caret beside it opens a dropdown of related links. The caret is a native `popovertarget` toggle, so Escape closes the panel and returns focus to the caret, a click outside closes it, and Tab / Shift+Tab move through its links. `area` sets the placement; slot your own panel content instead of `items` if you need it.
- **`<Dialog id title trigger>`**: a trigger and a native modal `<dialog class="dialog">` with a title, a close button, a body and an optional `footer` slot, opened with Invoker Commands. "A form in a modal" is `<ContactForm>` inside it.
- **`<Tag label role removeHref />`**: one editable/dismissable label. Its remove control is a link to the URL without the tag, so it works with no JS.
- **`<Comments comments heading />`**: a `.comment-thread` from plain data; map EmDash's `getComments()` onto it in a post template. The body is escaped text, never HTML.
- **`<FilteredList items />`**: a searchable list filtered on the server from `?q=` by a GET form, so it works with no JS and the filtered view can be linked. Needs an on-demand page.
- **`<Badges kind="status">`**: a row of states, each a coloured dot (`role`: `success`, `danger`, `warning`, `info`) before its label.

`@getvitops/emdash`, new blocks: **`vitops_splitLink`** (a link with a dropdown of links) and **`vitops_dialog`** (a button that opens a modal with text and, optionally, the site's contact form). `vitops_badges` gains a **Status** style, where the tone picks the dot's role. The block `style` field's example is now a token (`--tone-bg: var(--color-bg-surface-muted)`), not a hex colour.

`@getvitops/core` (all formats): a new `.status` rule lays out a dot and its label, and the split-link caret turns while its panel is open. `deferred.js` closes a split-link panel when keyboard focus leaves the group (Escape, light dismiss and the tab order are native and work without it).

`@getvitops/generator`: every TIERS pattern now names its EmDash block or says why it has none (`emdashExempt`), and layout primitives carry an `html` snippet for an HTML block, which `vitops docs pattern` prints and a test holds to the HTML block's sanitizer.
