/**
 * `<Hero />`, `<Flow />`, `<Embed />` and `<ActionLink />` render contracts.
 */
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it, vi } from 'vite-plus/test';
import ActionLink from './ActionLink.astro';
import Embed from './Embed.astro';
import Flow from './Flow.astro';
import Hero from './Hero.astro';

// ScrollCue renders an <Icon>, which reads the integration's icon config.
vi.mock('virtual:getvitops/icons', () => ({
  default: { ui: 'ph', brand: 'ph', overrides: {}, engine: 'none' },
}));

const render = async (
  component: unknown,
  props: Record<string, unknown>,
  slots?: Record<string, string>,
) =>
  (await AstroContainer.create()).renderToString(component as never, {
    props,
    ...(slots ? { slots } : {}),
  });

describe('<Hero />', () => {
  it('renders a centred opener with accent runs, buttons and option cards', async () => {
    const html = await render(Hero, {
      heading: 'Two services. *One team.*',
      body: 'Lead.',
      primary: { label: 'Book', href: '/book' },
      secondary: { label: 'More', href: '/more' },
      cards: [
        { title: 'A', body: 'See [x](/x).', href: '/a' },
        { title: 'B', cta: { label: 'Go', href: '/b' } },
        { title: '', body: '' },
      ],
    });
    expect(html).toContain('<div class="centered">');
    expect(html).toContain(
      '<h1 class="font-display">Two services. <em class="accent">One team.</em></h1>',
    );
    expect(html).toContain('<a class="cta" href="/book">Book</a>');
    expect(html).toContain('<a class="link" href="/more">More</a>');
    expect(html).toContain('style="--subgrid-cols: 2"');
    expect(html).toContain('<h2 class="font-heading">A</h2>');
    expect(html).toContain('Learn more<span class="sr-only">: A</span>');
    expect(html).toContain('<p class="subgrid-card__footer"><a class="cta" href="/b">Go</a></p>');
  });

  it('splits only with media, and renders nothing with no heading or body', async () => {
    const noMedia = await render(Hero, { heading: 'H', split: true, spotlight: true });
    expect(noMedia).not.toContain('split');
    const split = await render(
      Hero,
      { heading: 'H', level: 2, split: true, spotlight: true, alignStart: true, scrollCue: true },
      { media: '<img src="/a.jpg" alt="">' },
    );
    expect(split).toContain('class="spotlight hero--spotlight hero--start"');
    expect(split).toContain('style="position: relative"');
    expect(split).toContain('<div class="split split-responsive">');
    expect(split).toContain('<img src="/a.jpg" alt="">');
    expect(split).toContain('<h2 class="font-display">H</h2>');
    expect(await render(Hero, {})).toBe('');
  });
});

describe('<Flow />', () => {
  it('renders nodes with a labelled connector between each pair', async () => {
    const html = await render(Flow, {
      nodes: [{ label: 'Site' }, { label: '' }, { label: 'CMS', sub: 'EmDash' }],
      links: ['Built by Vitops'],
      column: true,
    });
    expect(html).toContain('class="flow flow--column"');
    expect(html.match(/flow__item/g)).toHaveLength(2);
    expect(html).toContain('<span class="flow__link">Built by Vitops</span>');
    expect(html).toContain('<span class="flow__sub">EmDash</span>');
    expect(await render(Flow, { nodes: [] })).toBe('');
  });
});

describe('<Embed />', () => {
  it('gates the frame behind consent with no live src', async () => {
    const html = await render(Embed, {
      provider: 'youtube',
      url: 'https://youtu.be/abc123',
      title: 'Tour',
      category: 'bogus',
      ratio: '4 / 3',
    });
    expect(html).toContain('style="--embed-ratio: 4 / 3"');
    expect(html).toContain('data-consent="marketing"');
    expect(html).toContain('data-consent-src="https://www.youtube-nocookie.com/embed/abc123"');
    expect(html).not.toMatch(/<iframe[^>]* src=/);
    expect(html).toContain('<span class="sr-only">: Tour</span>');
  });

  it('renders nothing for a refused address or a missing title', async () => {
    expect(
      await render(Embed, { provider: 'youtube', url: 'https://evil.example/x', title: 'T' }),
    ).toBe('');
    expect(
      await render(Embed, { provider: 'youtube', url: 'https://youtu.be/abc', title: '' }),
    ).toBe('');
  });
});

describe('<ActionLink />', () => {
  it('renders the variant, role, icons and new-tab attributes', async () => {
    const html = await render(ActionLink, {
      label: 'Delete',
      href: '/x',
      variant: 'cta',
      role: 'danger',
      endIcon: 'arrow-right',
      newTab: true,
    });
    expect(html).toContain('class="cta cta-danger link--external"');
    expect(html).toContain('target="_blank" rel="noopener noreferrer"');
    expect(html).toContain('<use href="/vitops/icons.svg#icon-arrow-right"></use>');
    expect(await render(ActionLink, { label: 'X', href: undefined })).toBe('');
  });
});
