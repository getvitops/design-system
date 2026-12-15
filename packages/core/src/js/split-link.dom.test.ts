/**
 * @vitest-environment happy-dom
 *
 * `js/split-link.ts`: tabbing out of a `.split-link` closes its panel; moving focus within the
 * group, or out of the window, does not. happy-dom has no Popover API, so a stand-in provides
 * `showPopover`, `hidePopover` and the `:popover-open` match.
 */
import { beforeAll, beforeEach, describe, expect, it } from 'vite-plus/test';
import { initSplitLinks } from './split-link.ts';

const open = new WeakSet<Element>();
const realMatches = Element.prototype.matches as (this: Element, selector: string) => boolean;

beforeAll(() => {
  (Element.prototype as { matches: unknown }).matches = function (
    this: Element,
    selector: string,
  ): boolean {
    if (selector === ':popover-open') return open.has(this);
    return realMatches.call(this, selector);
  };
  HTMLElement.prototype.showPopover = function (this: HTMLElement) {
    open.add(this);
  };
  HTMLElement.prototype.hidePopover = function (this: HTMLElement) {
    open.delete(this);
  };
  initSplitLinks();
});

beforeEach(() => {
  document.body.innerHTML = `
    <div class="split-link">
      <a class="split-link__link" href="/services">Services</a>
      <button class="split-link__toggle" popovertarget="p">more</button>
      <div id="p" popover="auto" class="split-link__panel"><a id="first" href="/a">A</a></div>
    </div>
    <a id="outside" href="/x">Elsewhere</a>`;
  document.getElementById('p')!.showPopover();
});

const blur = (from: string, to: string | null) =>
  document.getElementById(from)!.dispatchEvent(
    new FocusEvent('focusout', {
      bubbles: true,
      relatedTarget: to ? document.getElementById(to) : null,
    }),
  );

describe('split-link focus', () => {
  it('closes the panel when focus leaves the group', () => {
    blur('first', 'outside');
    expect(document.getElementById('p')!.matches(':popover-open')).toBe(false);
  });

  it('keeps it open while focus moves inside the group', () => {
    blur('first', 'p');
    expect(document.getElementById('p')!.matches(':popover-open')).toBe(true);
  });

  it('keeps it open when the window loses focus', () => {
    blur('first', null);
    expect(document.getElementById('p')!.matches(':popover-open')).toBe(true);
  });
});
