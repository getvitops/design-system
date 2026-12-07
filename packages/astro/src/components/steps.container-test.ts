/**
 * `<Steps />` render contract: an ordered list on the steps pattern, headings at their level,
 * inline links in the text, a timeline's dates, and nothing for an empty list.
 */
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vite-plus/test';
import Steps from './Steps.astro';

const render = async (props: Record<string, unknown>) =>
  (await AstroContainer.create()).renderToString(Steps, { props });

describe('<Steps />', () => {
  it('renders an ordered list with headings and inline markup', async () => {
    const html = await render({
      steps: [{ title: 'Call', text: 'See [prices](/prices), **free**.' }, { title: '' }],
      level: 2,
      layout: 'row',
      cards: true,
      itemClass: 'reveal-up',
      class: 'tone',
    });
    expect(html).toMatch(/<ol class="steps steps--row steps--cards tone">/);
    expect(html).toContain('<li class="steps__item reveal-up">');
    expect(html).toContain('<h2 class="steps__title font-heading">Call</h2>');
    expect(html).toContain('<a class="link" href="/prices">prices</a>');
    expect(html).toContain('<strong>free</strong>');
    expect(html.match(/steps__item/g)).toHaveLength(1);
  });

  it('dates a timeline, machine-readable only when ISO', async () => {
    const html = await render({
      timeline: true,
      steps: [
        { title: 'Founded', date: '2019' },
        { title: 'Grew', date: 'Spring 2024' },
      ],
    });
    expect(html).toContain('steps--timeline');
    expect(html).toContain('<time class="steps__date" datetime="2019">2019</time>');
    expect(html).toContain('<span class="steps__date">Spring 2024</span>');
  });

  it('renders nothing without steps', async () => {
    expect((await render({ steps: [] })).trim()).toBe('');
  });
});
