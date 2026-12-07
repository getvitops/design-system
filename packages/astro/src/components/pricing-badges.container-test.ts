/**
 * `<Pricing />` and `<Badges />` render contracts.
 */
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vite-plus/test';
import Badges from './Badges.astro';
import Pricing from './Pricing.astro';

const render = async (component: unknown, props: Record<string, unknown>) =>
  (await AstroContainer.create()).renderToString(component as never, { props });

describe('<Pricing />', () => {
  it('renders plan cards on four shared rows, the featured one with the filled button', async () => {
    const html = await render(Pricing, {
      plans: [
        {
          name: 'Basic',
          price: '$49',
          period: '/ month',
          features: ['One page'],
          cta: { label: 'Start', href: '/a' },
        },
        { name: 'Pro', price: '$99', featured: true, cta: { label: 'Start', href: '/b' } },
        { name: '', price: '' },
      ],
      style: '--x: 1',
    });
    expect(html).toContain('style="--pricing-columns: 2; --pricing-card-rows: 4; --x: 1"');
    expect(html).toContain('<h3 class="font-title">Basic</h3>');
    expect(html).toContain('<small class="font-caption"> / month</small>');
    expect(html).toContain('<li class="pricing-card__feature">One page</li>');
    expect(html).toMatch(/<a class="btn" href="\/a">Start<span class="sr-only"> — Basic<\/span>/);
    expect(html).toMatch(/<a class="cta" href="\/b">Start/);
    expect(html).toContain('pricing-card pricing-card--featured');
  });

  it('renders nothing without plans', async () => {
    expect((await render(Pricing, { plans: [] })).trim()).toBe('');
  });
});

describe('<Badges />', () => {
  it('renders labels with their own tone, an icon, and a link', async () => {
    const html = await render(Badges, {
      items: [
        { label: 'New', class: 'tone tone--tint', style: '--tone-bg: red' },
        { label: 'Ottawa', icon: 'map-pin', href: '/ottawa' },
        { label: 'Bad', icon: 'x"><script>' },
      ],
      kind: 'tag',
    });
    expect(html).toMatch(/<ul class="cluster" role="list">/);
    expect(html).toContain('<span style="--tone-bg: red" class="tag tone tone--tint">New</span>');
    expect(html).toContain('<a href="/ottawa" class="tag link">');
    expect(html).toContain('/vitops/icons.svg#icon-map-pin');
    expect(html).not.toContain('<script>');
  });
});
