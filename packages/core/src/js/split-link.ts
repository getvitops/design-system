/**
 * Closes a `.split-link` panel when keyboard focus leaves the group.
 *
 * Markup (from `<SplitLink>`, the `vitops_splitLink` block or the Bricks element):
 *
 *   <div class="split-link">
 *     <a class="split-link__link" href="/services">Services</a>
 *     <button class="split-link__toggle" popovertarget="p">…</button>
 *     <div id="p" popover="auto" class="split-link__panel">…links…</div>
 *   </div>
 *
 * @fallback full. Everything else a dropdown needs is native to `popover="auto"` and works with no
 * JS: the caret toggles it, Escape closes it and returns focus to the caret, a click outside closes
 * it, and the panel sits right after the caret in the tab order. What the platform does not do is
 * close a popover when focus moves on, so tabbing past the last link would leave it open over the
 * page. One delegated `focusout` listener fixes that.
 */
export function initSplitLinks(root: Document = document): void {
  root.addEventListener('focusout', (event) => {
    const group = (event.target as Element | null)?.closest?.('.split-link');
    if (!group) return;
    const next = (event as FocusEvent).relatedTarget as Node | null;
    // Focus that left the window (`relatedTarget` null) is not a move on the page: keep it open.
    if (!next || group.contains(next)) return;
    const panel = group.querySelector<HTMLElement>(':scope > .split-link__panel[popover]');
    if (panel?.matches(':popover-open')) panel.hidePopover();
  });
}
