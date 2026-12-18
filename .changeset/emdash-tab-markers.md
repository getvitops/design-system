---
'@getvitops/emdash': minor
---

**Tabs whose panels hold any blocks.** The existing Tabs block (`vitops_tabs`) only takes text, because an EmDash plugin block's fields can't hold other blocks (and a repeater can't hold rich text). Three new marker blocks cover the rest, the same idea as the Band block:

- **Tabs: start** (`vitops_tabsStart`, optional): the tab list's name for screen readers, the panel heading level, orientation, style (underlined or joined buttons) and the page-address switch. Its anchor and escape hatches go on the tabs.
- **Tab** (`vitops_tab`): the tab's label, which is also the panel's heading. Every block after it, up to the next Tab or Tabs: end, is that panel, so a panel can hold cards, images, a form or any other block. Its anchor becomes the panel's id, so `#anchor` opens that tab.
- **Tabs: end** (`vitops_tabsEnd`): closes the set. Another Tabs: start, or the end of the content, also closes it.

The grouping happens on the server, so the page's HTML is already one headed section per panel for `<wc-tabs>` to enhance, and every panel reads in order without JavaScript. It applies wherever the content renders through `<VitopsContent>` (the scaffolded pages and posts already do) and in a Section block's body, a band's included. Content rendered with a bare `<PortableText>` shows each Tab as an `h3` with its content after it, ungrouped.
