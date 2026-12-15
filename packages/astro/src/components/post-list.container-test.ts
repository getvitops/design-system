/**
 * `<PostList />` render contract: linked headings, `<time>` in the page language, a plain image
 * fallback, an image component when given, and nothing for an empty list.
 */
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vite-plus/test';
import PostList from './PostList.astro';

const render = async (props: Record<string, unknown>) =>
  (await AstroContainer.create()).renderToString(PostList, { props });

const posts = [
  {
    title: 'Hello',
    href: '/posts/hello',
    excerpt: 'First post',
    date: '2026-03-05T12:00:00Z',
    eyebrow: 'News',
    image: { src: '/a.jpg', alt: 'A van' },
  },
  { title: 'Second', href: '/posts/second' },
  { title: '', href: '/posts/untitled' },
];

describe('<PostList />', () => {
  it('renders cards with linked headings, an excerpt and a date', async () => {
    const html = await render({ posts, level: 2 });
    expect(html).toContain('<wc-cards');
    expect(html).toMatch(
      /<h2 class="card__title font-heading"><a class="link" href="\/posts\/hello">Hello<\/a><\/h2>/,
    );
    expect(html).toContain('<p class="card__eyebrow font-eyebrow">News</p>');
    expect(html).toContain('<time datetime="2026-03-05">March 5, 2026</time>');
    expect(html).toMatch(/<img src="\/a.jpg" alt="A van" loading="lazy"/);
    expect(html).not.toContain('/posts/untitled');
    expect(html).toContain('--subgrid-card-rows: 5');
  });

  it('renders nothing for an empty list', async () => {
    expect((await render({ posts: [] })).trim()).toBe('');
  });
});
