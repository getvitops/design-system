/**
 * `<Logo />` render contract: where the accessible name comes from for each `nameDisplay`, and
 * the layout classes. Asserted against real rendered HTML (see `container.test.ts`).
 */
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vite-plus/test';
import Logo from './Logo.astro';

const render = async (props: Record<string, unknown>) =>
  (await AstroContainer.create()).renderToString(Logo, { props });

describe('<Logo />', () => {
  it('shows the name and makes the mark decorative by default', async () => {
    const html = await render({ name: 'Acme', image: '/a.svg' });
    expect(html).toContain('class="logo"');
    // Astro serialises an empty `alt=""` as a bare `alt`, which HTML reads the same way.
    expect(html).toMatch(/<img [^>]*\balt(?:=""| )/);
    expect(html).not.toContain('alt="Acme"');
    expect(html).toContain('<span class="logo__name">Acme</span>');
  });

  it('hidden: the alt is the name and there is no visible copy', async () => {
    const html = await render({ name: 'Acme', image: '/a.svg', nameDisplay: 'hidden' });
    expect(html).toContain('alt="Acme"');
    expect(html).not.toContain('logo__name');
  });

  it('tooltip: alt is the name and the visible copy is aria-hidden', async () => {
    const html = await render({ name: 'Acme', image: '/a.svg', nameDisplay: 'tooltip' });
    expect(html).toContain('logo--tooltip');
    expect(html).toContain('alt="Acme"');
    expect(html).toContain('<span class="logo__name" aria-hidden="true">Acme</span>');
  });

  it('name only: always shows the name, whatever nameDisplay says', async () => {
    const html = await render({ name: 'Acme', nameDisplay: 'hidden' });
    expect(html).not.toContain('<img');
    expect(html).toContain('<span class="logo__name">Acme</span>');
  });

  it('renders an anchor when linked', async () => {
    const html = await render({ name: 'Acme', image: '/a.svg', href: '/acme' });
    expect(html).toMatch(/^<a href="\/acme" class="logo"/);
  });

  it('layout: row, overlay, responsive row, name-first, fill and height', async () => {
    expect(await render({ name: 'A', layout: 'row' })).toContain('logo--row');
    expect(await render({ name: 'A', layout: 'overlay', nameFirst: true })).not.toContain(
      'logo--name-first',
    );
    const html = await render({
      name: 'A',
      image: '/a.svg',
      rowFrom: 'md',
      nameFirst: true,
      fill: true,
      height: '3rem',
    });
    expect(html).toContain('md-flex-row');
    expect(html).toContain('logo--name-first');
    expect(html).toContain('logo--fill');
    expect(html).toContain('--logo-height: 3rem');
    // `rowFrom` only applies to a stack.
    expect(await render({ name: 'A', layout: 'row', rowFrom: 'md' })).not.toContain('md-flex-row');
  });
});
