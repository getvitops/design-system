import { describe, expect, it } from 'vite-plus/test';
import { collectionName, entryHref, postLimit, termSlug } from './posts.ts';

describe('vitops_posts decisions', () => {
  it('accepts only slugs for the collection and the category', () => {
    expect(collectionName('posts')).toBe('posts');
    expect(collectionName('../x')).toBeNull();
    expect(collectionName('')).toBeNull();
    expect(termSlug('case-studies')).toBe('case-studies');
    expect(termSlug('a b')).toBeNull();
    expect(termSlug(undefined)).toBeNull();
  });

  it('clamps the limit to 1-24 and defaults to 6', () => {
    expect([postLimit(undefined), postLimit('3'), postLimit(99), postLimit(0)]).toEqual([
      6, 3, 24, 6,
    ]);
  });

  it('builds the URL from the collection pattern and the entry language', () => {
    expect(entryHref({ collection: 'posts', urlPattern: '/blog/{slug}', slug: 'hi' })).toBe(
      '/blog/hi',
    );
    expect(entryHref({ collection: 'posts', slug: 'hi' })).toBe('/posts/hi');
    expect(
      entryHref({
        collection: 'posts',
        urlPattern: '/posts/{slug}',
        slug: 'bonjour',
        locale: 'fr',
        defaultLocale: 'en',
      }),
    ).toBe('/fr/posts/bonjour');
    expect(entryHref({ collection: 'posts', slug: 'hi', locale: 'en', defaultLocale: 'en' })).toBe(
      '/posts/hi',
    );
  });
});
