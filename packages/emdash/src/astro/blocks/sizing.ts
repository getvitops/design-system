/**
 * Named size options for blocks, in place of CSS custom properties typed into the `style` field.
 *
 * The callout and stats patterns read `--callout-text-measure`, `--callout-title-size`,
 * `--stats-max-inline-size` and `--stats-figure-size`. Editors used to be told to write those into
 * the escape-hatch `style` field (the `emdash-building-pages` recipes), which is CSS in a text box: a
 * typo renders as nothing and a client cannot be expected to know the variable names. Each option
 * here is a word an editor can choose, mapped to one value the pattern already accepts. The `style`
 * field still wins when set, because `rootAttrs` appends it after these.
 *
 * The keys are the stored values, so they are a contract with saved content: add, never rename.
 */

/** How wide a callout's text runs. */
export const TEXT_MEASURES = {
  comfortable: '38.75rem',
  narrow: '30rem',
} as const;

/** A smaller title or figure, on the site's own type scale. */
export const SIZE_STEPS = {
  large: 'var(--text-xl)',
  medium: 'var(--text-l)',
} as const;

/** How wide a lone stat card may grow. */
export const CARD_WIDTHS = {
  narrow: '20rem',
  medium: '28rem',
} as const;

const pick = <T extends Record<string, string>>(table: T, key: unknown): string | undefined =>
  typeof key === 'string' && Object.hasOwn(table, key) ? table[key as keyof T] : undefined;

/** `--prop: value` for a chosen option, or nothing when the option is unset or unknown. */
export function sizeDecl(
  prop: string,
  table: Record<string, string>,
  key: unknown,
): string | undefined {
  const value = pick(table, key);
  return value ? `${prop}: ${value}` : undefined;
}
