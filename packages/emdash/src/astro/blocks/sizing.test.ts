import { describe, expect, it } from 'vite-plus/test';
import { BLOCKS } from '../../blocks.ts';
import { CARD_WIDTHS, SIZE_STEPS, TEXT_MEASURES, sizeDecl } from './sizing.ts';

describe('sizeDecl', () => {
  it('maps a chosen option to its declaration', () => {
    expect(sizeDecl('--callout-text-measure', TEXT_MEASURES, 'comfortable')).toBe(
      '--callout-text-measure: 38.75rem',
    );
  });
  it('ignores an unset or unknown option, and never a prototype key', () => {
    expect(sizeDecl('--x', TEXT_MEASURES, '')).toBeUndefined();
    expect(sizeDecl('--x', TEXT_MEASURES, 'huge')).toBeUndefined();
    expect(sizeDecl('--x', TEXT_MEASURES, 'toString')).toBeUndefined();
  });
});

describe('block fields offer exactly the tables', () => {
  const options = (type: string, id: string) => {
    const field = BLOCKS.find((b) => b.type === type)!.fields!.find(
      (f) => (f as { action_id?: string }).action_id === id,
    ) as { options: { value: string }[] };
    return field.options
      .map((o) => o.value)
      .filter(Boolean)
      .sort();
  };
  it.each([
    ['vitops_callout', 'measure', TEXT_MEASURES],
    ['vitops_callout', 'titleSize', SIZE_STEPS],
    ['vitops_stats', 'figureSize', SIZE_STEPS],
    ['vitops_stats', 'cardWidth', CARD_WIDTHS],
  ])('%s.%s', (type, id, table) => {
    expect(options(type, id)).toEqual(Object.keys(table).sort());
  });
});
