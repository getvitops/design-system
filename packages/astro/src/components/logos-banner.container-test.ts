/**
 * `<Logos />` and `<Banner />` render contracts.
 */
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vite-plus/test';
import Banner from './Banner.astro';
import Logos from './Logos.astro';

const render = async (component: unknown, props: Record<string, unknown>) =>
  (await AstroContainer.create()).renderToString(component as never, { props });

describe('<Logos />', () => {
  it('renders a named list, bare without extras', async () => {
    const html = await render(Logos, {
      logos: [{ name: 'Acme', image: '/acme.svg' }, { name: '' }],
      height: '2.5rem',
      grayscale: true,
    });
    expect(html).toMatch(/^<ul/);
    expect(html).toContain('class="logos logos--grayscale"');
    expect(html).toContain('--logos-height: 2.5rem');
    expect(html).toContain('aria-label="Partners"');
    expect(html).toContain('alt="Acme"');
    expect(html.match(/logos__item/g)).toHaveLength(1);
  });

  it('wraps the list when it has a kicker, note or link', async () => {
    const html = await render(Logos, {
      logos: [{ name: 'Acme', nameDisplay: 'visible' }],
      kicker: 'Trusted by',
      link: { label: 'All clients', href: '/clients' },
    });
    expect(html).toMatch(
      /^<div class="logos-block"><p class="logos__kicker font-eyebrow">Trusted by/,
    );
    expect(html).toContain('<a class="link" href="/clients">All clients</a>');
  });
});

describe('<Banner />', () => {
  it('wraps a dismissible banner in wc-dismissable with a close button', async () => {
    const html = await render(Banner, { message: 'Closed Monday', tone: 'warning', class: 'x' });
    expect(html).toMatch(
      /<wc-dismissable class="x"><div class="banner bg-warning banner--dismissible">/,
    );
    expect(html).toContain('<div class="banner__content">Closed Monday</div>');
    expect(html).toContain('data-dismiss aria-label="Dismiss"');
  });

  it('renders a fixed banner without the element, and nothing without a message', async () => {
    const html = await render(Banner, { message: 'Hi', dismissible: false, tone: 'nope' });
    expect(html).toContain('<div class="banner bg-info">');
    expect(html).not.toContain('wc-dismissable');
    expect((await render(Banner, {})).trim()).toBe('');
  });
});
