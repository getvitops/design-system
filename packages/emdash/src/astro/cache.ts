/**
 * Route-cache helper for public pages.
 *
 * Every public route passes the `cacheHint` its EmDash queries return, so a publish (or a widget,
 * menu or settings write) purges exactly the pages that rendered the changed content. The route
 * rules in `vitopsHosting()` set the lifetimes; the hints carry only tags.
 *
 * `design` is a tag every page carries so a design-system save can purge them all.
 */

/** The slice of `Astro` this needs. */
export interface CacheContext {
  cache?: { enabled: boolean; set(options: { tags?: string[] } | false): void };
}

export interface CacheHintLike {
  tags?: string[];
}

/** Tag every page carries; saving the design system invalidates it. */
export const DESIGN_TAG = 'design';

/**
 * Attach the hints (and the design tag) to the current response. A no-op when route caching
 * is off (`astro dev`, or no provider), so a route can call it unconditionally.
 */
export function setPageCache(Astro: CacheContext, ...hints: Array<CacheHintLike | undefined>) {
  const cache = Astro.cache;
  if (!cache?.enabled) return;
  const tags = new Set<string>([DESIGN_TAG]);
  for (const hint of hints) for (const tag of hint?.tags ?? []) tags.add(tag);
  cache.set({ tags: [...tags] });
}
