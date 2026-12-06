/**
 * The `tones/list` plugin route: what fills every block's `tone` select with the site's own
 * colour roles (UPSTREAM 21 — "role names the admin never offered").
 *
 * EmDash's Block Kit `select` takes an `optionsRoute` for exactly this, and falls back to the
 * field's static options if the route fails or answers with no `items`, so a site that
 * configures nothing still gets the semantic names from `STATIC_TONE_OPTIONS`.
 *
 * **Where the roles come from.** Plugin code has no site config at runtime, so the site hands
 * it over: `tones: [...]` verbatim, or — if the design-system editor is already wired with the
 * site's `Config` — the `colors.roles` keys of that config, so there is nothing to keep in
 * step. A role is listed under its own name (`brand-primary`), because that is what
 * `resolveTone()` and the token names (`--color-bg-brand-primary-muted`) both use.
 */
import { resolveInput } from '@getvitops/generator/config';
import type { PluginRoute } from 'emdash';
import { SEMANTIC_TONES } from './astro/blocks/tone.ts';

export interface ToneItem {
  id: string;
  name: string;
}

/** Role names of a design system or full config, or `[]` if it cannot be resolved. */
export function rolesOf(config: unknown): string[] {
  if (!config || typeof config !== 'object') return [];
  try {
    const { designSystem } = resolveInput(config as never, { siteEnv: 'production' });
    return Object.keys(designSystem.colors?.roles ?? {});
  } catch {
    // A config the editor cannot resolve is the editor's error to report; here it just
    // means the select keeps its static options.
    return [];
  }
}

/** The items the select shows: the site's roles first, then any semantic name it lacks. */
export function toneItems(roles: readonly string[]): ToneItem[] {
  const names = [...new Set([...roles, ...SEMANTIC_TONES])];
  return [{ id: '', name: 'None' }, ...names.map((id) => ({ id, name: id.replace(/-/g, ' ') }))];
}

export function createTonesRoute(roles: () => readonly string[]): PluginRoute {
  return {
    // An editor opening a block needs this; it reads names, never content.
    permission: 'content:read',
    handler: async () => ({ items: toneItems(roles()) }),
  };
}

/** The `theme` select's items: `None`, then each role tinted and filled (`role`, `role:solid`). */
export function themeItems(roles: readonly string[]): ToneItem[] {
  const names = [...new Set([...roles, ...SEMANTIC_TONES])];
  const label = (id: string) => id.replace(/-/g, ' ');
  return [
    { id: '', name: 'None' },
    ...names.flatMap((id) => [
      { id, name: label(id) },
      { id: `${id}:solid`, name: `${label(id)} (filled)` },
    ]),
  ];
}

export function createThemesRoute(roles: () => readonly string[]): PluginRoute {
  return {
    permission: 'content:read',
    handler: async () => ({ items: themeItems(roles()) }),
  };
}

/** The numeric steps a seeded hue is expanded to (the generator's 11-step ladder, 50…950). */
export const PALETTE_STEPS = [
  '50',
  '100',
  '200',
  '300',
  '400',
  '500',
  '600',
  '700',
  '800',
  '900',
  '950',
];

/**
 * Each palette hue with the steps it actually has: every ladder step for a seeded hue, the
 * numeric keys of a fixed `tones` kit. `{}` when the config cannot be resolved.
 */
export function paletteOf(config: unknown): Record<string, string[]> {
  if (!config || typeof config !== 'object') return {};
  try {
    const { designSystem } = resolveInput(config as never, { siteEnv: 'production' });
    const palette = (designSystem.colors?.palette ?? {}) as Record<string, unknown>;
    return Object.fromEntries(
      Object.entries(palette).map(([hue, def]) => {
        const tones = (def as { tones?: Record<string, unknown> } | undefined)?.tones;
        const steps = tones ? Object.keys(tones).filter((k) => /^\d{2,3}$/.test(k)) : PALETTE_STEPS;
        return [hue, steps];
      }),
    );
  } catch {
    return {};
  }
}

/**
 * The palette select's items: `None`, then each hue (its default fill) followed by its steps. The
 * values are exactly what `resolveTone()` reads (`amber`, `amber-300`), so a value typed into the old
 * free-text field is still one of the options.
 */
export function paletteItems(palette: Record<string, readonly string[]>): ToneItem[] {
  return [
    { id: '', name: 'None' },
    ...Object.entries(palette).flatMap(([hue, steps]) => [
      { id: hue, name: hue },
      ...steps.map((step) => ({ id: `${hue}-${step}`, name: `${hue} ${step}` })),
    ]),
  ];
}

export function createPaletteRoute(palette: () => Record<string, readonly string[]>): PluginRoute {
  return {
    permission: 'content:read',
    handler: async () => ({ items: paletteItems(palette()) }),
  };
}
