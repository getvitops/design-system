import { describe, expect, it, vi } from 'vitest';

vi.mock('emdash', () => ({
  getCollectionInfo: vi.fn(async () => ({ urlPattern: '/posts/{slug}' })),
  getEmDashCollection: vi.fn(async () => ({
    entries: [
      {
        id: 'launch',
        data: {
          id: 'p1',
          slug: 'launch',
          title: ' Launch ',
          excerpt: '',
          locale: 'fr',
          publishedAt: new Date('2026-03-01T12:00:00Z'),
        },
      },
    ],
    cacheHint: { tags: ['posts'] },
  })),
  getTermsForEntries: vi.fn(async () => new Map([['p1', [{ label: 'News' }]]])),
}));

const { loadPosts, postDetails } = await import('./posts-query.ts');

describe('loadPosts', () => {
  it('maps entries to summaries through the URL pattern and tags the cache', async () => {
    (globalThis as Record<string, unknown>).__vitopsDefaultLocale = 'en';
    const set = vi.fn();
    const posts = await loadPosts({ cache: { enabled: true, set }, currentLocale: 'fr' });
    expect(posts).toHaveLength(1);
    expect(posts[0]).toMatchObject({ title: 'Launch', eyebrow: 'News' });
    expect(posts[0]).not.toHaveProperty('excerpt');
    expect(posts[0]!.href).toMatch(/\/posts\/launch$/);
    expect(set.mock.calls[0]![0].tags).toContain('posts');
  });

  it('refuses a collection name that is not one', async () => {
    expect(await loadPosts({}, { collection: 'Not a name' })).toEqual([]);
  });
});

describe('postDetails', () => {
  it('reads dates, bylines and categories', () => {
    const d = postDetails({
      publishedAt: new Date('2026-03-01T12:00:00Z'),
      updatedAt: '2026-03-04T08:00:00Z',
      bylines: [{ byline: { displayName: 'Sam Lee' } }, { byline: { displayName: 'Ana B' } }],
      terms: { category: [{ slug: 'news', label: 'News' }] },
    });
    expect(d.published).toBe('2026-03-01T12:00:00.000Z');
    expect(d.modified).toBe('2026-03-04T08:00:00.000Z');
    expect(d.authors).toEqual(['Sam Lee', 'Ana B']);
    expect(d.categories).toEqual([{ slug: 'news', label: 'News' }]);
    expect(d.articleMeta).toEqual({
      publishedTime: '2026-03-01T12:00:00.000Z',
      modifiedTime: '2026-03-04T08:00:00.000Z',
      author: 'Sam Lee, Ana B',
    });
  });

  it('does not call a same-day edit an update, and survives an empty entry', () => {
    expect(
      postDetails({ publishedAt: '2026-03-01T08:00:00Z', updatedAt: '2026-03-01T20:00:00Z' })
        .modified,
    ).toBeUndefined();
    expect(postDetails({})).toEqual({
      authors: [],
      categories: [],
      articleMeta: {},
      published: undefined,
      modified: undefined,
    });
  });
});
