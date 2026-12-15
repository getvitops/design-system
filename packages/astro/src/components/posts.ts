/**
 * Pure helpers behind `<PostList>`, asserted without rendering.
 */

/** One post as a list shows it. Every field but `title` and `href` is optional. */
export interface PostSummary {
  title: string;
  href: string;
  excerpt?: string;
  /** Publication date: a `Date` or anything `new Date()` reads. */
  date?: Date | string | null;
  /** A small label above the title: the category, the type ("Guide", "Case study"). */
  eyebrow?: string;
  /**
   * The image, as the `image` component prop expects it. Without that prop, an object with a `src`
   * (and optional `alt`) renders as a plain lazy `<img>`.
   */
  image?: unknown;
}

/** `{ iso, label }` for a `<time>`, or undefined for a missing or unreadable date. */
export function postDate(
  date: PostSummary['date'],
  locale: string,
  timeZone = 'UTC',
): { iso: string; label: string } | undefined {
  if (!date) return undefined;
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return undefined;
  const label = new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeZone }).format(d);
  // The calendar date in the same zone as the label, so the two never name different days.
  const parts = new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone,
  }).format(d);
  return { iso: parts, label };
}

/** An image value with a usable `src`, for the built-in `<img>`. */
export function plainImage(image: unknown): { src: string; alt: string } | undefined {
  if (!image || typeof image !== 'object') return undefined;
  const { src, alt } = image as { src?: unknown; alt?: unknown };
  return typeof src === 'string' && src
    ? { src, alt: typeof alt === 'string' ? alt : '' }
    : undefined;
}

/**
 * How many subgrid rows a card needs: one per part the busiest post shows, so every card's title,
 * excerpt and date land on shared lines.
 */
export function postRows(posts: PostSummary[], hasImage: (post: PostSummary) => boolean): number {
  return Math.max(
    1,
    ...posts.map(
      (p) =>
        Number(hasImage(p)) +
        Number(Boolean(p.eyebrow)) +
        1 +
        Number(Boolean(p.excerpt)) +
        Number(Boolean(p.date)),
    ),
  );
}
