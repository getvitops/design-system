/**
 * Reconciles `site.locales`/`site.defaultLocale` against Astro's own `i18n`
 * config block.
 *
 * The two are a second, currently-disconnected locale list — EmDash reads
 * locales straight from `astro.config.mjs`'s `i18n` block (see AGENTS.md's
 * "i18n is Astro-config-driven, not `Config`-driven" note), while our own
 * SEO/legal code reads `site.locales`/`defaultLocale`. Nothing here merges
 * them into one source: `generate()`/`resolveConfig()` stay pure and
 * filesystem-only (see AGENTS.md's "Config records facts" framing — teaching
 * the generator to parse a consumer's `astro.config.mjs` would cost that),
 * so this only says when the two disagree, at the one layer that already
 * legitimately reads both — the Astro integration's `astro:config:setup`
 * hook, which has Astro's resolved `config.i18n` in hand alongside whatever
 * `vitops.json` `readSiteAds`/`readSiteConsentTracking` beside it already read.
 *
 * A **warning**, not the hard error `consentTrackingConflicts` throws for a
 * consent contradiction: plenty of legitimate sites configure `site.locales`
 * (for `<Seo>`/legal prose) with no Astro i18n routing at all, and the
 * reverse — i18n routing with no `site`/`css` option wired up here — is
 * equally legitimate. Either absence is silence, not a mismatch.
 */

/** Astro's own `i18n` config shape, narrowed to what this needs. */
export interface AstroI18nLike {
  defaultLocale: string;
  locales: (string | { path: string; codes: string[] })[];
}

function codesOf(entry: string | { path: string; codes: string[] }): string[] {
  return typeof entry === 'string' ? [entry] : entry.codes;
}

/** Every BCP-47 code Astro's `i18n` block actually recognises. */
export function astroLocaleCodes(i18n: AstroI18nLike): Set<string> {
  return new Set(i18n.locales.flatMap(codesOf));
}

/**
 * Warning strings for a mismatch — `[]` when either side is absent (nothing
 * to reconcile) or the two agree.
 */
export function localeConsistencyWarnings(
  site: { locales: Record<string, unknown>; defaultLocale: string } | null | undefined,
  i18n: AstroI18nLike | undefined,
): string[] {
  if (!site || !i18n) return [];
  const warnings: string[] = [];
  const astroCodes = astroLocaleCodes(i18n);
  const siteCodes = new Set(Object.keys(site.locales));
  const onlyInSite = [...siteCodes].filter((c) => !astroCodes.has(c));
  const onlyInAstro = [...astroCodes].filter((c) => !siteCodes.has(c));

  if (onlyInSite.length || onlyInAstro.length)
    warnings.push(
      `i18n: site.locales and astro.config.mjs's i18n.locales disagree` +
        (onlyInSite.length
          ? ` — site.locales has ${onlyInSite.map((c) => `"${c}"`).join(', ')} that astro's i18n doesn't`
          : '') +
        (onlyInAstro.length
          ? `${onlyInSite.length ? ', and' : ' —'} astro's i18n has ${onlyInAstro.map((c) => `"${c}"`).join(', ')} that site.locales doesn't`
          : '') +
        `. EmDash reads locales from astro.config.mjs directly, so a locale missing there never ` +
        `reaches its admin regardless of what site.locales says.`,
    );
  if (i18n.defaultLocale !== site.defaultLocale)
    warnings.push(
      `i18n: astro.config.mjs's i18n.defaultLocale ("${i18n.defaultLocale}") does not match ` +
        `site.defaultLocale ("${site.defaultLocale}") — SEO/legal prose renders in one locale by ` +
        `default while EmDash's own routing defaults to the other.`,
    );
  return warnings;
}

/** The `i18n` block `astroI18nFromSite` hands to Astro's `updateConfig`. */
export interface DerivedAstroI18n {
  defaultLocale: string;
  locales: string[];
  routing: { prefixDefaultLocale: false; redirectToDefaultLocale: false; fallbackType: 'redirect' };
}

/**
 * Astro's `i18n` block, derived from `site.locales`, for a site with more than one language.
 *
 * `undefined` for a one-language site: Astro i18n routing would only add a middleware and change
 * nothing a visitor sees, and `pageLocale()` already falls back to `site.defaultLocale`. With two or
 * more, the default language stays at the bare route and every other one is prefixed (`/fr/…`), which
 * is what `legalPath()` and the template's routes assume. `Astro.currentLocale` then follows the URL,
 * so the components' default text (`ui-strings.ts`) and `<html lang>` change with the page, and EmDash
 * reads the same list for its per-entry `locale`.
 */
export function astroI18nFromSite(
  site: { locales: Record<string, unknown>; defaultLocale: string } | null | undefined,
): DerivedAstroI18n | undefined {
  if (!site) return undefined;
  const locales = Object.keys(site.locales);
  if (!locales.includes(site.defaultLocale)) locales.unshift(site.defaultLocale);
  if (locales.length < 2) return undefined;
  return {
    defaultLocale: site.defaultLocale,
    // The default first, so anything that reads the list in order starts with it.
    locales: [site.defaultLocale, ...locales.filter((code) => code !== site.defaultLocale)],
    // Astro's default strategy (`prefix-other-locales`), the one EmDash supports: prefixing the
    // default language makes `/_emdash/admin` answer 404. Spelled out because a block passed to
    // `updateConfig` does not get the schema's defaults, and Astro's validator reads `routing`.
    routing: {
      prefixDefaultLocale: false,
      redirectToDefaultLocale: false,
      fallbackType: 'redirect',
    },
  };
}

/**
 * {@link astroI18nFromSite} from a raw site config (`vitops.json`), for `astro.config.mjs`:
 *
 *     export default defineConfig({ i18n: i18nFromConfig(config), … });
 *
 * The integration derives the same block itself, but only integrations listed after `vitops()` see a
 * block set from its `astro:config:setup`. EmDash reads `i18n` in its own setup hook and comes first,
 * so an EmDash site states it here. Reads `site.locales` and `site.defaultLocale` as written, without
 * resolving an `extends` chain.
 */
export function i18nFromConfig(config: unknown): DerivedAstroI18n | undefined {
  const site = (config as { site?: { locales?: Record<string, unknown>; defaultLocale?: string } })
    ?.site;
  if (!site?.locales) return undefined;
  const defaultLocale = site.defaultLocale ?? Object.keys(site.locales)[0] ?? 'en';
  return astroI18nFromSite({ locales: site.locales, defaultLocale });
}
