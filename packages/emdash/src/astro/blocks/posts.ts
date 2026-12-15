/**
 * Pure decisions behind the `vitops_posts` block, asserted in `posts.test.ts` without a database.
 */

/** A collection slug, or null: the block never queries a name that is not one. */
export function collectionName(input: unknown): string | null {
  const name = typeof input === 'string' ? input.trim() : '';
  return /^[a-z][a-z0-9_]{0,63}$/.test(name) ? name : null;
}

/** A term slug for the category filter, or null for none. */
export function termSlug(input: unknown): string | null {
  const slug = typeof input === 'string' ? input.trim() : '';
  return /^[a-z0-9][a-z0-9-]{0,99}$/.test(slug) ? slug : null;
}

/** How many posts to show: 1 to 24, default 6. */
export function postLimit(input: unknown): number {
  const n = Math.trunc(Number(input));
  return Number.isFinite(n) && n >= 1 ? Math.min(24, n) : 6;
}

/**
 * The public URL of an entry: the collection's `urlPattern` (`/posts/{slug}`) with the slug filled
 * in, prefixed with the entry's language when that is not the default one (`/fr/posts/…`), the
 * routing `astroI18nFromSite()` sets up. A collection with no pattern is served at
 * `/<collection>/<slug>`.
 */
export function entryHref(input: {
  collection: string;
  urlPattern?: string | null | undefined;
  slug: string;
  locale?: string | null | undefined;
  defaultLocale?: string | undefined;
}): string {
  const pattern = input.urlPattern || `/${input.collection}/{slug}`;
  const path = pattern.replace('{slug}', encodeURIComponent(input.slug));
  const prefixed =
    input.locale && input.defaultLocale && input.locale !== input.defaultLocale
      ? `/${input.locale}${path}`
      : path;
  return prefixed.replace(/\/{2,}/g, '/');
}
