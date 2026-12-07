/**
 * What a comparison-table cell holds: an included mark, a not-included mark, or text.
 *
 * Editors type cells as words, so the common ways of saying yes and no in English and French
 * become marks with a spoken label, rather than a "✓" a screen reader reads as "check mark" or
 * skips. Anything else is shown as written ("Up to 5", "$20").
 */
export type ComparisonCell = { kind: 'yes' } | { kind: 'no' } | { kind: 'text'; text: string };

const YES = new Set(['yes', 'y', 'true', '✓', '✔', '✅', 'included', 'oui', 'inclus']);
const NO = new Set(['no', 'n', 'false', '✗', '✕', '×', '❌', '-', '—', 'non', 'not included']);

export function comparisonCell(raw: string): ComparisonCell {
  const value = raw.trim();
  const key = value.toLowerCase();
  if (YES.has(key)) return { kind: 'yes' };
  if (NO.has(key)) return { kind: 'no' };
  return { kind: 'text', text: value };
}

export interface ComparisonRow {
  /** The feature: the row header. */
  label: string;
  /** One value per option column, in column order. */
  cells: string[];
}

/**
 * Every row padded or cut to the option columns, so a row with a missing value still lines up
 * (the missing cell is blank) and an extra one never adds a column with no heading.
 */
export function normalizeRows(rows: ComparisonRow[], optionCount: number): ComparisonRow[] {
  return rows
    .filter((row) => row.label.trim())
    .map((row) => ({
      label: row.label.trim(),
      cells: Array.from({ length: optionCount }, (_, i) => row.cells[i]?.trim() ?? ''),
    }));
}
