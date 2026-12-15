import { describe, expect, it } from 'vite-plus/test';
import { sanitizeBlockCss, sanitizeInlineHtml } from './html.ts';
import { TIERS } from '@getvitops/generator';

describe('sanitizeInlineHtml: what it keeps', () => {
  it('keeps the framework’s custom elements and their options', () => {
    const out = sanitizeInlineHtml(
      '<wc-tabs variant="pills" data-x="1"><button role="tab" aria-selected="true">A</button></wc-tabs>',
    );
    expect(out).toContain('<wc-tabs variant="pills" data-x="1">');
    expect(out).toContain('role="tab"');
    expect(out).toContain('aria-selected="true"');
  });

  it('keeps accessible attributes and the interactive elements', () => {
    const out = sanitizeInlineHtml(
      '<details open><summary>More</summary><p lang="fr" hidden>x</p></details>' +
        '<button type="button" commandfor="d" command="show-modal" aria-label="Open">Open</button>' +
        '<dialog id="d" aria-labelledby="t"><h2 id="t">T</h2></dialog>',
    );
    for (const kept of [
      '<details open',
      '<summary>',
      'lang="fr"',
      'hidden',
      'commandfor="d"',
      'command="show-modal"',
      'aria-label="Open"',
      '<dialog id="d"',
    ])
      expect(out).toContain(kept);
  });

  it('keeps inline svg and a same-document or sprite <use>', () => {
    const out = sanitizeInlineHtml(
      '<svg viewBox="0 0 8 8" aria-hidden="true" focusable="false"><path d="M0 0h8" fill="none" stroke="currentColor"/>' +
        '<use href="#a"/><use href="/vitops/icons.svg#icon-menu"/></svg>',
    );
    expect(out).toContain('<svg');
    expect(out).toContain('viewbox="0 0 8 8"');
    expect(out).toContain('<path d="M0 0h8"');
    expect(out).toContain('href="#a"');
    expect(out).toContain('href="/vitops/icons.svg#icon-menu"');
  });

  it('keeps custom properties in style and drops every other declaration', () => {
    const out = sanitizeInlineHtml(
      '<div style="--p-card: 2rem; position: fixed; background: url(https://evil.test/x)">x</div>',
    );
    expect(out).toContain('style="--p-card:2rem"');
    expect(out).not.toContain('position');
    expect(out).not.toContain('url(');
  });

  it('drops a style attribute that held no custom property', () => {
    expect(sanitizeInlineHtml('<p style="color: red">x</p>')).toBe('<p>x</p>');
  });
});

describe('sanitizeInlineHtml: what it strips', () => {
  it.each([
    ['a script', '<p>a</p><script>alert(1)</script>', 'script'],
    ['an event handler', '<button onclick="alert(1)">x</button>', 'onclick'],
    ['a javascript: link', '<a href="javascript:alert(1)">x</a>', 'javascript'],
    ['svg foreignObject', '<svg><foreignObject><p>x</p></foreignObject></svg>', 'foreignobject'],
    [
      'svg animate',
      '<svg><a><animate attributeName="href" values="javascript:alert(1)"/></a></svg>',
      'animate',
    ],
    ['svg set', '<svg><set attributeName="onmouseover" to="alert(1)"/></svg>', 'set'],
    ['an svg style element', '<svg><style>*{display:none}</style></svg>', '<style'],
    ['a form', '<form action="https://evil.test"><input name="a"></form>', '<form'],
  ])('removes %s', (_name, input, gone) => {
    expect(sanitizeInlineHtml(input).toLowerCase()).not.toContain(gone.toLowerCase());
  });

  it('removes a <use> that points off-page', () => {
    const out = sanitizeInlineHtml('<svg><use href="https://evil.test/s.svg#x"/></svg>');
    expect(out).not.toContain('evil.test');
  });

  it('removes event handlers and form actions from a wc-* element, keeping its other options', () => {
    const out = sanitizeInlineHtml(
      '<wc-carousel autoplay onmouseover="alert(1)" action="https://evil.test" style="color:red" data-n="2">x</wc-carousel>',
    );
    expect(out).toContain('autoplay');
    expect(out).toContain('data-n="2"');
    for (const gone of ['onmouseover', 'action', 'evil.test', 'style'])
      expect(out).not.toContain(gone);
  });

  it('does not allow editor tooling elements', () => {
    expect(sanitizeInlineHtml('<wc-theme-editor></wc-theme-editor>')).toBe('');
    expect(sanitizeInlineHtml('<wc-config-form></wc-config-form>')).toBe('');
  });

  it('still sanitizes the way EmDash does for what it already allowed', () => {
    const out = sanitizeInlineHtml(
      '<p class="lead">x <a href="https://example.test" target="_blank">y</a></p>' +
        '<img src="https://example.test/a.png" alt="a" onerror="alert(1)">',
    );
    expect(out).toContain('class="lead"');
    expect(out).toContain('<a href="https://example.test"');
    expect(out).toContain('alt="a"');
    expect(out).not.toContain('onerror');
  });
});

describe('sanitizeBlockCss', () => {
  it('passes ordinary CSS through, unscoped, including selectors and at-rules that do not fetch', () => {
    const css =
      '#promo .card { --p-card: 2rem; padding: var(--space-4); }\n@media (width >= 40rem) { #promo { gap: 1rem } }';
    expect(sanitizeBlockCss(css)).toEqual({ css });
  });

  it('returns nothing for an empty or non-string field', () => {
    expect(sanitizeBlockCss('')).toEqual({});
    expect(sanitizeBlockCss('   ')).toEqual({});
    expect(sanitizeBlockCss(undefined)).toEqual({});
    expect(sanitizeBlockCss(42)).toEqual({});
  });

  it.each([
    ['url()', 'a{background:url(https://evil.test/x)}'],
    ['uppercase URL()', 'a{background:URL(https://evil.test/x)}'],
    ['image-set()', 'a{background:image-set("a.png" 1x)}'],
    ['src()', 'a{background:src("a.png")}'],
    ['@import', '@import "https://evil.test/a.css";'],
    ['uppercase @IMPORT', '@IMPORT "a.css";'],
    ['@font-face', '@font-face{font-family:x;src:local(a)}'],
    ['@namespace', '@namespace svg url(http://www.w3.org/2000/svg);'],
    ['a closing style tag', 'a{}</style><script>alert(1)</script>'],
    ['an html comment opener', 'a{}<!-- x'],
    ['a css escape spelling url', 'a{background:\\75 rl(https://evil.test/x)}'],
    ['a css escape spelling @import', '\\40 import "a.css";'],
    ['expression()', 'a{width:expression(alert(1))}'],
    ['behavior', 'a{behavior:url(x.htc)}'],
    ['-moz-binding', 'a{-moz-binding:x}'],
  ])('rejects the whole field for %s', (_name, css) => {
    const result = sanitizeBlockCss(css);
    expect(result.css).toBeUndefined();
    expect(result.rejected).toBeTruthy();
  });
});

describe('TIERS html snippets', () => {
  // `vitops docs pattern` hands these out for rung 2 (an HTML block). A snippet the sanitizer
  // rewrites would be one an agent copies faithfully and an editor then sees change on save.
  it.each(Object.entries(TIERS).filter(([, e]) => e.html))(
    '%s survives the HTML block sanitizer unchanged',
    (_name, entry) => {
      expect(sanitizeInlineHtml(entry.html!)).toBe(entry.html);
    },
  );
});
