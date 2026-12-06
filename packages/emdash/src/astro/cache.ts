/**
 * Route-cache helper for public pages.
 *
 * Every public route passes the `cacheHint` its EmDash queries return, so a publish (or a widget,
 * menu or settings write) purges exactly the pages that rendered the changed content. The route
 * rules in `vitopsHosting()` set the lifetimes; the hints carry only tags.
 *
 * `design` is a tag every page carries so a design-system save can purge them all.
 */

import type { MiddlewareHandler } from 'astro';
import { LEGAL_ROUTE_PATH, LEGAL_TAG } from './legal-constants.ts';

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

/** Where the design-system editor saves (`createDesignSystemRoute`, mounted by the plugin). */
export const DESIGN_SAVE_PATH = '/_emdash/api/plugins/vitops/design-system';

/**
 * Purge cached pages after a plugin save that changes what they show.
 *
 * A plugin route's context carries no route-cache handle, so a save cannot purge by itself.
 * This middleware watches for a successful design-system save and invalidates the `design` tag
 * every page carries (`setPageCache`), so the new tokens show on the next request instead of when
 * the cached copies expire. A successful POST to the legal route (a document marked reviewed or
 * un-reviewed) likewise invalidates the `legal` tag the generated legal pages carry. Compose it
 * ahead of the site's other middleware.
 */
export function designSavePurge(): MiddlewareHandler {
  const handler: MiddlewareHandler = async (context, next) => {
    const response = await next();
    if (context.request.method === 'POST' && response.ok && context.cache?.enabled) {
      if (context.url.pathname === DESIGN_SAVE_PATH)
        await context.cache.invalidate({ tags: [DESIGN_TAG] });
      else if (context.url.pathname === LEGAL_ROUTE_PATH)
        await context.cache.invalidate({ tags: [LEGAL_TAG] });
    }
    return response;
  };
  return handler;
}
