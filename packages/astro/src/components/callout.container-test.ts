/**
 * `<Callout />` render contract: heading at its level, body in a paragraph, a `.cta` and a link,
 * classes merged after the pattern's own, and nothing when there is no content.
 */
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vite-plus/test';
import Callout from './Callout.astro';

const render = async (props: Record<string, unknown>, body?: string) =>
  (await AstroContainer.create()).renderToString(Callout, {
    props,
    ...(body ? { slots: { default: body } } : {}),
  });

describe('<Callout />', () => {
  it('renders the heading, body and actions on the callout pattern', async () => {
    const html = await render(
      {
        heading: 'Ready?',
        level: 3,
        primary: { label: 'Book', href: '/contact' },
        secondary: { label: 'Prices', href: '/prices' },
        center: true,
        class: 'tone tone--tint',
        style: '--tone-bg: red',
      },
      'Talk to <strong>us</strong>.',
    );
    expect(html).toMatch(
      /<div style="--tone-bg: red" class="callout callout--center tone tone--tint">/,
    );
    expect(html).toContain('<h3 class="callout__title font-title">Ready?</h3>');
    expect(html).toContain('<p class="callout__text">Talk to <strong>us</strong>.</p>');
    expect(html).toContain('<a class="cta" href="/contact">Book</a>');
    expect(html).toContain('<a class="link" href="/prices">Prices</a>');
  });

  it('drops an action without a URL, and renders nothing with no content', async () => {
    const html = await render({ heading: 'Hi', primary: { label: 'Go', href: '' } });
    expect(html).not.toContain('callout__actions');
    expect((await render({})).trim()).toBe('');
  });
});
