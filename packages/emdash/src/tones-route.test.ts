import { describe, expect, it } from 'vite-plus/test';
import { BLOCKS, PALETTE_ROUTE } from './blocks.ts';
import { PALETTE_STEPS, paletteItems, paletteOf, toneItems } from './tones-route.ts';

describe('palette select', () => {
  it('lists each hue, then its steps, with values resolveTone reads', () => {
    const items = paletteItems({ amber: ['300', '600'] });
    expect(items).toEqual([
      { id: '', name: 'None' },
      { id: 'amber', name: 'amber' },
      { id: 'amber-300', name: 'amber 300' },
      { id: 'amber-600', name: 'amber 600' },
    ]);
  });

  it('reads seeded hues as the full ladder and a fixed kit as its own steps', () => {
    const palette = paletteOf({
      colors: {
        palette: {
          sky: { seed: '#0ea5e9' },
          brand: { tones: { '500': '#123456', '700': '#0a1b2c' } },
        },
      },
    });
    expect(palette['sky']).toEqual(PALETTE_STEPS);
    expect(palette['brand']).toEqual(['500', '700']);
  });

  it('is empty for a config it cannot read', () => {
    expect(paletteOf(undefined)).toEqual({});
    expect(paletteOf({ nonsense: true })).toEqual({});
  });

  it('no block offers a free-text colour field any more', () => {
    const textColour = (fields: unknown[]): boolean =>
      fields.some((f) => {
        const field = f as { type: string; action_id?: string; fields?: unknown[] };
        if (field.type === 'repeater' && field.fields) return textColour(field.fields);
        return field.action_id === 'color' && field.type !== 'select';
      });
    for (const block of BLOCKS) expect(textColour(block.fields ?? []), block.type).toBe(false);
  });

  it('every colour select asks the palette route', () => {
    const selects = BLOCKS.flatMap((b) => b.fields ?? []).filter(
      (f) => (f as { action_id?: string }).action_id === 'color',
    );
    expect(selects.length).toBeGreaterThan(0);
    for (const s of selects)
      expect((s as { optionsRoute?: string }).optionsRoute).toBe(PALETTE_ROUTE);
  });
});

describe('tone select', () => {
  it('lists the site roles first, then semantic names it lacks', () => {
    const items = toneItems(['brand-primary']);
    expect(items[0]).toEqual({ id: '', name: 'None' });
    expect(items[1]).toEqual({ id: 'brand-primary', name: 'brand primary' });
  });
});
