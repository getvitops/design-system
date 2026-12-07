/**
 * The query behind the `vitops_posts` block and a site's post archive: the newest published entries
 * of a collection, in the page's language, as `<PostList>` summaries.
 *
 * The query's cache hint is added to the page's (Astro merges the tags of every `cache.set()`), so
 * publishing a post purges each cached page that lists it. A collection that does not exist, a
 * failed query or an empty result gives `[]`: a list must not take the page down.
 */
import { getCollectionInfo, getEmDashCollection, getTermsForEntries } from 'emdash';
import type { PostSummary } from '@getvitops/astro/components/posts.ts';
import { DEFAULT_LOCALE_GLOBAL } from '@getvitops/astro/ui-strings';
import { collectionName, entryHref, termSlug } from './blocks/posts.ts';
import { setPageCache, type CacheContext } from './cache.ts';

export interface LoadPostsOptions {
  /** Collection slug. Default `posts`. */
  collection?: string;
  /** A `category` term slug to narrow to. */
  category?: string | null;
  /** How many, newest first: 1 to 100. Default 6. */
  limit?: number;
  /** Put each post's first category in `eyebrow`. Default true. */
  eyebrow?: boolean;
}

const str = (v: unknown) => (typeof v === 'string' ? v : '');

export async function loadPosts(
  Astro: CacheContext & { currentLocale?: string | undefined },
  options: LoadPostsOptions = {},
): Promise<PostSummary[]> {
  const collection = collectionName(options.collection ?? 'posts');
  if (!collection) return [];
  const category = termSlug(options.category);
  const limit = Math.min(100, Math.max(1, Math.trunc(options.limit ?? 6) || 6));
  const locale = Astro.currentLocale;
  const defaultLocale = str((globalThis as Record<string, unknown>)[DEFAULT_LOCALE_GLOBAL]);
  try {
    const [info, result] = await Promise.all([
      getCollectionInfo(collection),
      getEmDashCollection(collection, {
        limit,
        orderBy: { published_at: 'desc' },
        ...(category ? { where: { category } } : {}),
        ...(locale ? { locale } : {}),
      }),
    ]);
    setPageCache(Astro, result.cacheHint);
    const entries = info && !result.error ? result.entries : [];
    const ids = entries.map((e) => str((e.data as Record<string, unknown>).id));
    const categories: Map<string, { label: string }[]> =
      options.eyebrow === false || entries.length === 0
        ? new Map()
        : await getTermsForEntries(collection, ids, 'category').catch(() => new Map());
    return entries.map((entry, i): PostSummary => {
      const data = entry.data as Record<string, unknown>;
      const excerpt = str(data.excerpt).trim();
      const date = data.publishedAt as Date | string | null | undefined;
      const eyebrow = categories.get(ids[i]!)?.[0]?.label;
      return {
        title: str(data.title).trim(),
        href: entryHref({
          collection,
          urlPattern: info?.urlPattern,
          slug: str(data.slug) || String(entry.id),
          locale: str(data.locale) || undefined,
          defaultLocale: defaultLocale || undefined,
        }),
        ...(excerpt ? { excerpt } : {}),
        ...(date ? { date } : {}),
        ...(eyebrow ? { eyebrow } : {}),
        ...(data.featured_image ? { image: data.featured_image } : {}),
      };
    });
  } catch {
    // No database or request context (a unit test, a prerender): the same quiet nothing.
    return [];
  }
}

const iso = (v: unknown): string | undefined => {
  if (!(v instanceof Date) && typeof v !== 'string' && typeof v !== 'number') return undefined;
  const d = v instanceof Date ? v : new Date(v);
  return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
};

/**
 * What a post page shows around its body, read from an entry's `data`: the publication and update
 * times, the credited names (EmDash hydrates `data.bylines` in order) and the categories. `articleMeta`
 * is the shape `createPublicPageContext()` takes, so `<EmDashHead>`'s `BlogPosting` gets
 * `datePublished`, `dateModified` and `author`. An update on the same day as publication is not
 * reported as one.
 */
export function postDetails(data: Record<string, unknown>): {
  published: string | undefined;
  modified: string | undefined;
  authors: string[];
  categories: { slug: string; label: string }[];
  articleMeta: { publishedTime?: string; modifiedTime?: string; author?: string };
} {
  const published = iso(data.publishedAt);
  const updated = iso(data.updatedAt);
  const modified =
    updated && published && updated.slice(0, 10) > published.slice(0, 10) ? updated : undefined;
  const credits = Array.isArray(data.bylines) ? data.bylines : [];
  const authors = credits
    .map((c) => str((c as { byline?: { displayName?: unknown } })?.byline?.displayName).trim())
    .filter(Boolean);
  const terms = (data.terms as Record<string, unknown> | undefined)?.category;
  const categories = (Array.isArray(terms) ? terms : [])
    .map((t) => ({
      slug: str((t as { slug?: unknown }).slug),
      label: str((t as { label?: unknown }).label),
    }))
    .filter((t) => t.slug && t.label);
  return {
    published,
    modified,
    authors,
    categories,
    articleMeta: {
      ...(published ? { publishedTime: published } : {}),
      ...(updated ? { modifiedTime: updated } : {}),
      ...(authors.length ? { author: authors.join(', ') } : {}),
    },
  };
}
