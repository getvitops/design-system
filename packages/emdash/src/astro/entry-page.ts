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
import { getEmDashEntry } from 'emdash';
import { setPageCache, type CacheContext } from './cache.ts';

type Loaded = Awaited<ReturnType<typeof getEmDashEntry>>;

/** The entry (or `null`), after the cache hint is set. Throws the query's own error. */
export async function loadEntry(
  Astro: CacheContext,
  collection: string,
  slug: string,
): Promise<{ entry: NonNullable<Loaded['entry']> | null }> {
  const { entry, error, cacheHint } = await getEmDashEntry(collection, slug);
  if (error) throw error;
  setPageCache(Astro, cacheHint);
  return { entry: entry ?? null };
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
export async function loadEntryPage(
  Astro: CacheContext & { rewrite(path: string): Promise<Response> },
  collection: string,
  slug: string | undefined,
  options: { notFound?: string } = {},
): Promise<
  | { entry: NonNullable<Loaded['entry']>; response?: undefined }
  | { entry?: undefined; response: Response }
> {
  const notFound = options.notFound ?? '/404';
  if (!slug) return { response: await Astro.rewrite(notFound) };
  const { entry } = await loadEntry(Astro, collection, slug);
  if (!entry) return { response: await Astro.rewrite(notFound) };
  return { entry };
}
