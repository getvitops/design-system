import { describe, expect, it } from 'vite-plus/test';
import { plainImage, postDate, postRows } from './posts.ts';

describe('postDate', () => {
  it('labels a date in the page language and keeps the ISO day in the same zone', () => {
    expect(postDate('2026-03-05T12:00:00Z', 'en-CA')).toEqual({
      iso: '2026-03-05',
      label: 'March 5, 2026',
    });
    expect(postDate(new Date('2026-03-05T12:00:00Z'), 'fr-CA')?.label).toBe('5 mars 2026');
    // 01:00 UTC is still the 4th in Ottawa.
    expect(postDate('2026-03-05T01:00:00Z', 'en-CA', 'America/Toronto')?.iso).toBe('2026-03-04');
  });

  it('gives nothing for a missing or unreadable date', () => {
    expect(postDate(null, 'en')).toBeUndefined();
    expect(postDate('not a date', 'en')).toBeUndefined();
  });
});

describe('plainImage / postRows', () => {
  it('takes only an image with a src', () => {
    expect(plainImage({ src: '/a.jpg', alt: 'A' })).toEqual({ src: '/a.jpg', alt: 'A' });
    expect(plainImage({ id: 'x' })).toBeUndefined();
    expect(plainImage('nope')).toBeUndefined();
  });

  it('sizes the rows to the busiest post', () => {
    const posts = [
      { title: 'A', href: '/a' },
      { title: 'B', href: '/b', excerpt: 'x', date: '2026-01-01', eyebrow: 'Guide' },
    ];
    expect(postRows(posts, () => false)).toBe(4);
    expect(postRows(posts, () => true)).toBe(5);
  });
});
