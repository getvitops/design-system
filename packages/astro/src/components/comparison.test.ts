import { describe, expect, it } from 'vite-plus/test';
import { comparisonCell, normalizeRows } from './comparison.ts';

describe('comparisonCell', () => {
  it('reads yes and no in English and French, and marks', () => {
    for (const v of ['yes', 'Yes', '✓', 'oui', 'Included'])
      expect(comparisonCell(v).kind).toBe('yes');
    for (const v of ['no', 'Non', '✗', '-', '—']) expect(comparisonCell(v).kind).toBe('no');
  });

  it('keeps anything else as text', () => {
    expect(comparisonCell(' Up to 5 ')).toEqual({ kind: 'text', text: 'Up to 5' });
    expect(comparisonCell('')).toEqual({ kind: 'text', text: '' });
  });
});

describe('normalizeRows', () => {
  it('pads and cuts each row to the option columns, and drops unlabelled rows', () => {
    expect(
      normalizeRows(
        [
          { label: 'Support', cells: ['yes'] },
          { label: ' ', cells: ['yes', 'no'] },
          { label: 'Users', cells: ['1', '5', '20'] },
        ],
        2,
      ),
    ).toEqual([
      { label: 'Support', cells: ['yes', ''] },
      { label: 'Users', cells: ['1', '5'] },
    ]);
  });
});
