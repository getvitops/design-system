/**
 * One call for the three things every public EmDash route has to do, in the order that is correct:
 * query the entry, tag the response with the query's cache hint, and decide what a missing entry means.
 *
 * Why this exists: a route that forgets `setPageCache` is cached for the route-rule default and is
 * NOT purged when the entry is published, so an edit in the admin stays invisible until the cache
 * expires. Nothing flags the omission. And the hint must be set BEFORE the not-found check, so that
 * publishing the missing entry later purges the cached 404; written by hand that order is easy to
 * invert. A route that calls these cannot do either wrong.
 */
import { getEmDashEntry, getTranslations } from 'emdash';
import { entryHref } from './blocks/posts.ts';
import { setPageCache, type CacheContext } from './cache.ts';

// Instantiated per collection: `ReturnType<typeof getEmDashEntry>` alone resolves the collection to
// `string`, which types `entry.data` as `unknown` and breaks `entry.data.title` in a route.
type Loaded<T extends string> = Awaited<ReturnType<typeof getEmDashEntry<T>>>;

/**
 * The entry (or `null`), after the cache hint is set. Throws the query's own error.
 *
 * `fallbackLocale` is set when the page's language has no published translation and EmDash served
 * another language's entry instead (its fallback chain always ends at the default language): the
 * route should then mark that content with its real `lang` and point its canonical at the original.
 * The language asked for is `Astro.currentLocale`, set once Astro i18n routing is on.
 */
export async function loadEntry<T extends string>(
  Astro: CacheContext & { currentLocale?: string | undefined },
  collection: T,
  slug: string,
): Promise<{ entry: NonNullable<Loaded<T>['entry']> | null; fallbackLocale?: string }> {
  // Passed explicitly: on a catch-all route EmDash's request context does not carry the page's
  // language, so without it every language would get the default language's entry.
  const locale = Astro.currentLocale;
  const { entry, error, cacheHint, fallbackLocale } = await getEmDashEntry(
    collection,
    slug,
    locale ? { locale } : undefined,
  );
  if (error) throw error;
  setPageCache(Astro, cacheHint);
  return { entry: entry ?? null, ...(entry && fallbackLocale ? { fallbackLocale } : {}) };
}

/**
 * The entry, or a rewrite to the 404 page. Use as:
 *
 *     const loaded = await loadEntryPage(Astro, 'pages', Astro.params.slug);
 *     if (loaded.response) return loaded.response;
 *     const { entry: page } = loaded;
 *
 * A missing slug (`undefined`, empty) is a 404 without a query: there is nothing to tag.
 */
export async function loadEntryPage<T extends string>(
  Astro: CacheContext & { rewrite(path: string): Promise<Response> },
  collection: T,
  slug: string | undefined,
  options: { notFound?: string } = {},
): Promise<
  | { entry: NonNullable<Loaded<T>['entry']>; response?: undefined }
  | { entry?: undefined; response: Response }
> {
  const notFound = options.notFound ?? '/404';
  if (!slug) return { response: await Astro.rewrite(notFound) };
  const { entry } = await loadEntry(Astro, collection, slug);
  if (!entry) return { response: await Astro.rewrite(notFound) };
  return { entry };
}

/**
 * The entry slug a catch-all route (`[...slug].astro`) should look up, without its language prefix.
 *
 * With Astro i18n routing on, `/fr/a-propos` reaches the catch-all as `fr/a-propos`, and
 * `Astro.currentLocale` is already `fr`. EmDash queries read that locale on their own (from the
 * request context), but they want the bare slug: `a-propos`. The default language has no prefix, so
 * its slugs come back unchanged. `/fr` on its own is that language's home page, returned as `''` so
 * the route can serve its `home` entry. Pass the site's default language: its pages have no prefix,
 * so `/en/about` must stay a slug of its own (a 404) rather than a second URL for `/about`.
 */
export function entrySlug(
  Astro: { currentLocale?: string | undefined },
  slug: string | undefined,
  defaultLocale?: string,
): string | undefined {
  if (slug === undefined) return undefined;
  const locale = Astro.currentLocale;
  if (!locale || locale === defaultLocale) return slug;
  if (slug === locale) return '';
  return slug.startsWith(`${locale}/`) ? slug.slice(locale.length + 1) : slug;
}

/**
 * Where an entry's published translations live, for a language switcher: `{ locale, href }` per
 * published sibling with a slug, this entry included. The default language is served at `/<slug>`
 * and every other at `/<locale>/<slug>`, the routing `astroI18nFromSite()` sets up; `homeSlug`
 * (default `home`) is served at `/` and `/<locale>`. `urlPattern` (default `/{slug}`) is the
 * collection's, for one served elsewhere (`/posts/{slug}`). Drafts never appear, so a switcher cannot link to
 * a page that answers 404. A lookup that fails gives `[]`: the switcher then links each language's
 * home page, which is a worse link and not a broken page.
 */
export async function entryTranslations(
  collection: string,
  id: string,
  options: { defaultLocale: string; homeSlug?: string; urlPattern?: string },
): Promise<{ locale: string; href: string }[]> {
  const { defaultLocale, homeSlug = 'home', urlPattern = '/{slug}' } = options;
  try {
    const { translations } = await getTranslations(collection, id);
    return translations
      .filter((t) => t.status === 'published' && t.slug)
      .map((t) => {
        const prefix = t.locale === defaultLocale ? '' : `/${t.locale}`;
        return {
          locale: t.locale,
          href:
            t.slug === homeSlug
              ? prefix || '/'
              : entryHref({
                  collection,
                  urlPattern,
                  slug: t.slug!,
                  locale: t.locale,
                  defaultLocale,
                }),
        };
      });
  } catch {
    return [];
  }
}

/**
 * An entry's meta description: the SEO panel's, else its `excerpt`, else `undefined` (the layout
 * then falls back to the site tagline).
 *
 * A route has to pass this itself. `createPublicPageContext` uses only the `description` it is
 * given and never reads the entry's SEO panel, so a route that omits it gives every page the
 * tagline, and a site audit flags them all as duplicates.
 */
export function entryDescription(data: unknown): string | undefined {
  const d = (data ?? {}) as { seo?: { description?: unknown } | null; excerpt?: unknown };
  const pick = (v: unknown) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);
  return pick(d.seo?.description) ?? pick(d.excerpt);
}
