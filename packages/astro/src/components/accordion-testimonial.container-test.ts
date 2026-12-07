/**
 * `<Accordion />`, `<Testimonial />` and `<TextBody />` render contracts.
 */
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vite-plus/test';
import Accordion from './Accordion.astro';
import Testimonial from './Testimonial.astro';
import TextBody from './TextBody.astro';

const render = async (component: unknown, props: Record<string, unknown>) =>
  (await AstroContainer.create()).renderToString(component as never, { props });

describe('<TextBody />', () => {
  it('renders paragraphs and lists with inline markup', async () => {
    const html = await render(TextBody, {
      text: 'See [this](/a).\n\n- one\n- **two**\n\n1. first',
    });
    expect(html).toBe(
      '<p>See <a class="link" href="/a">this</a>.</p><ul><li>one</li><li><strong>two</strong></li></ul><ol><li>first</li></ol>',
    );
  });
});

describe('<Accordion />', () => {
  it('renders named details with bodies, and FAQ JSON-LD only on request', async () => {
    const items = [
      { summary: 'Weekends?', body: 'Yes, [book](/book).', open: true },
      { summary: '', body: 'dropped' },
    ];
    const html = await render(Accordion, { items, name: 'faq-1' });
    expect(html).toContain('<div class="accordion">');
    expect(html).toMatch(/<details name="faq-1" open>/);
    expect(html).toContain('<span>Weekends?</span>');
    expect(html).toContain('<p>Yes, <a class="link" href="/book">book</a>.</p>');
    expect(html).not.toContain('dropped');
    expect(html).not.toContain('FAQPage');
    const ld = await render(Accordion, { items, schema: true });
    expect(ld).toContain('FAQPage');
    expect(ld).toContain('Yes, book.');
  });
});

describe('<Testimonial />', () => {
  it('renders the quote, stars and attribution; Review JSON-LD only with everything it needs', async () => {
    const props = { quote: 'Great.', author: 'Sam', role: 'Owner', rating: 4 };
    const html = await render(Testimonial, props);
    expect(html).toContain('<figure class="pull-quote-figure">');
    expect(html).toContain('role="img" aria-label="4 out of 5 stars"');
    expect(html).toContain('<footer class="pull-quote__attribution">Sam, Owner</footer>');
    expect(html).not.toContain('"Review"');
    expect(await render(Testimonial, { ...props, schema: true, itemName: 'Lee Bakery' })).toContain(
      '"Review"',
    );
    expect((await render(Testimonial, { quote: '' })).trim()).toBe('');
  });
});
