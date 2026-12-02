/**
 * Proves the `htmlBlock` key in `blockComponents` really replaces EmDash's own renderer when
 * EmDash merges the plugin map into `<PortableText>` (core < plugin < user). It wires the real map
 * through the virtual module, the way a built site does, and renders a Portable Text value.
 *
 * If EmDash changes its merge order, this fails and the README's `components={{ type: { htmlBlock } }}`
 * fallback becomes the documented route.
 */
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it, vi } from 'vite-plus/test';

vi.mock('virtual:emdash/block-components', async () => {
  const entry = await import('../index.ts');
  return { pluginBlockComponents: { ...entry.blockComponents } };
});
vi.mock('virtual:emdash/config', () => ({ default: {} }));
vi.mock('virtual:getvitops/reviews', () => ({ default: { locations: {} } }));
vi.mock('virtual:getvitops/organization', () => ({
  default: { defaultLocale: 'en', locations: {} },
}));
vi.mock('virtual:getvitops/icons', () => ({
  default: {
    engine: 'sprite',
    brand: 'simple-icons',
    ui: 'lucide',
    overrides: {},
    weight: null,
    root: '',
  },
}));

type Component = Parameters<AstroContainer['renderToString']>[0];

describe('htmlBlock through <PortableText>', () => {
  it('renders with the framework allowlist and css, not EmDash’s core renderer', async () => {
    const { PortableText } = await import('emdash/ui');
    const container = await AstroContainer.create();
    const html = await container.renderToString(PortableText as unknown as Component, {
      props: {
        value: [
          {
            _type: 'htmlBlock',
            _key: 'h1',
            html: '<wc-tabs aria-label="Plans"><button role="tab">A</button></wc-tabs>',
            css: '.x { --p-card: 1rem }',
          },
        ],
      },
    });
    // EmDash's own renderer strips `wc-tabs` and `aria-label` and ignores `css`.
    expect(html).toContain('<wc-tabs aria-label="Plans">');
    expect(html).toContain('<style>.x { --p-card: 1rem }</style>');
  });
});
