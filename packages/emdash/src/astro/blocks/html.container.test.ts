/**
 * Real render of the `htmlBlock` override through Astro's container API: a node in, HTML out.
 * `html.test.ts` covers the allowlist and CSS guard as pure functions; this proves the component
 * wires them together, emits the CSS after the markup, and leaves isolated blocks to EmDash.
 */
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vite-plus/test';
import Html from './Html.astro';

// `emdash/ui` (the isolated path's EmDash `HtmlBlock`) reads these at load. An empty plugin map is
// enough here; `html.merge.container.test.ts` wires the real one.
vi.mock('virtual:emdash/block-components', () => ({ pluginBlockComponents: {} }));
vi.mock('virtual:emdash/config', () => ({ default: {} }));

type Component = Parameters<AstroContainer['renderToString']>[0];
async function render(node: object) {
  const container = await AstroContainer.create();
  return container.renderToString(Html as unknown as Component, {
    props: { node: { _type: 'htmlBlock', _key: 'k1', ...node } },
  });
}

afterEach(() => vi.restoreAllMocks());

describe('htmlBlock', () => {
  it('is registered so EmDash merges it over its own renderer', () => {
    // Read as text: importing the index pulls every block, and with them the icon sprite's
    // virtual module, which the container config does not provide.
    const index = readFileSync(new URL('../index.ts', import.meta.url), 'utf8');
    expect(index).toContain("import Html from './blocks/Html.astro'");
    expect(index).toMatch(/blockComponents = \{[\s\S]*?htmlBlock: Html,/);
  });

  it('keeps wc-*, aria and svg, applies the css field after the markup, and drops script', async () => {
    const html = await render({
      html:
        '<section id="promo"><wc-tabs><button role="tab" aria-label="One">1</button></wc-tabs>' +
        '<svg viewBox="0 0 4 4" aria-hidden="true"><path d="M0 0h4"/></svg>' +
        '<script>alert(1)</script><button onclick="alert(1)">x</button></section>',
      css: '#promo { --p-card: 2rem; padding: 1rem }',
    });
    expect(html).toContain('<wc-tabs>');
    expect(html).toContain('aria-label="One"');
    expect(html).toContain('<svg');
    expect(html).not.toContain('<script');
    expect(html).not.toContain('onclick');
    expect(html).toContain('<style>#promo { --p-card: 2rem; padding: 1rem }</style>');
    expect(html.indexOf('</section>')).toBeLessThan(html.indexOf('<style>'));
  });

  it('sits in the section’s rhythm instead of adding its own margin', async () => {
    const html = await render({ html: '<p>x</p>' });
    expect(html).toContain('class="emdash-html-block"');
    expect(html).toContain('style="margin:0"');
  });

  it('drops a css field that could fetch, keeps the markup, and says so', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const html = await render({
      html: '<p>kept</p>',
      css: 'a { background: url(https://evil.test/x.png) }',
    });
    expect(html).toContain('<p>kept</p>');
    expect(html).not.toContain('<style');
    expect(html).not.toContain('evil.test');
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('css dropped'));
  });

  it('renders nothing for an empty block', async () => {
    expect((await render({ html: '' })).trim()).toBe('');
    expect((await render({ html: '<script>x</script>' })).trim()).toBe('');
  });

  it('leaves an isolated block to EmDash’s sandboxed frame, untouched', async () => {
    const html = await render({
      isolated: true,
      html: '<wc-tabs>x</wc-tabs><script>1</script>',
      css: 'a{background:url(x)}',
      js: 'console.log(1)',
    });
    expect(html).toContain('<iframe');
    expect(html).toContain('sandbox="allow-scripts');
    // Not our inline wrapper, and the iframe's own document keeps the author's css and js.
    expect(html).not.toContain('style="margin:0"');
    expect(html).toContain('console.log(1)');
  });
});
