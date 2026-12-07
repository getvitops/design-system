import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';

const getEmDashEntry = vi.fn();
const getTranslations = vi.fn();
vi.mock('emdash', () => ({ getEmDashEntry, getTranslations }));

const { entrySlug, entryTranslations, loadEntry, loadEntryPage } = await import('./entry-page.ts');

function astro() {
  const set = vi.fn();
  const rewrite = vi.fn(async (path: string) => new Response(path, { status: 404 }));
  return { set, rewrite, ctx: { cache: { enabled: true, set }, rewrite } };
}

beforeEach(() => getEmDashEntry.mockReset());

describe('loadEntry', () => {
  it('tags the response with the hint, plus the design tag, and returns the entry', async () => {
    getEmDashEntry.mockResolvedValue({ entry: { id: 'a' }, cacheHint: { tags: ['page:a'] } });
    const { ctx, set } = astro();
    expect(await loadEntry(ctx, 'pages', 'a')).toEqual({ entry: { id: 'a' } });
    expect(set).toHaveBeenCalledWith({ tags: ['design', 'page:a'] });
  });

  it('tags a MISSING entry too, so publishing it later purges the cached 404', async () => {
    getEmDashEntry.mockResolvedValue({ entry: null, cacheHint: { tags: ['page:missing'] } });
    const { ctx, set } = astro();
    expect((await loadEntry(ctx, 'pages', 'missing')).entry).toBeNull();
    expect(set).toHaveBeenCalledWith({ tags: ['design', 'page:missing'] });
  });

  it('throws the query’s own error, before tagging', async () => {
    getEmDashEntry.mockResolvedValue({ error: new Error('boom') });
    const { ctx, set } = astro();
    await expect(loadEntry(ctx, 'pages', 'a')).rejects.toThrow('boom');
    expect(set).not.toHaveBeenCalled();
  });
});

describe('loadEntryPage', () => {
  it('returns the entry when there is one', async () => {
    getEmDashEntry.mockResolvedValue({ entry: { id: 'a' }, cacheHint: {} });
    const { ctx, rewrite } = astro();
    const r = await loadEntryPage(ctx, 'pages', 'a');
    expect(r.entry).toEqual({ id: 'a' });
    expect(r.response).toBeUndefined();
    expect(rewrite).not.toHaveBeenCalled();
  });

  it('rewrites to the 404 page, after tagging, when there is none', async () => {
    getEmDashEntry.mockResolvedValue({ entry: null, cacheHint: { tags: ['page:x'] } });
    const { ctx, set, rewrite } = astro();
    const r = await loadEntryPage(ctx, 'pages', 'x');
    expect(r.response?.status).toBe(404);
    expect(rewrite).toHaveBeenCalledWith('/404');
    expect(set).toHaveBeenCalledOnce();
  });

  it('is a 404 without a query for a missing slug, and honours another not-found page', async () => {
    const { ctx, rewrite } = astro();
    await loadEntryPage(ctx, 'pages', undefined, { notFound: '/nope' });
    expect(getEmDashEntry).not.toHaveBeenCalled();
    expect(rewrite).toHaveBeenCalledWith('/nope');
  });
});

describe('loadEntry fallbackLocale', () => {
  it('reports the language EmDash fell back to', async () => {
    getEmDashEntry.mockResolvedValueOnce({ entry: { id: 'a' }, fallbackLocale: 'en' });
    expect(await loadEntry({}, 'pages', 'contact')).toEqual({
      entry: { id: 'a' },
      fallbackLocale: 'en',
    });
    getEmDashEntry.mockResolvedValueOnce({ entry: { id: 'a' } });
    expect(await loadEntry({}, 'pages', 'contact')).toEqual({ entry: { id: 'a' } });
  });
});

describe('loadEntry locale', () => {
  it('asks EmDash for the page language when i18n routing sets one', async () => {
    getEmDashEntry.mockResolvedValue({ entry: null });
    await loadEntry({ currentLocale: 'fr' }, 'pages', 'contact');
    expect(getEmDashEntry).toHaveBeenLastCalledWith('pages', 'contact', { locale: 'fr' });
    await loadEntry({}, 'pages', 'contact');
    expect(getEmDashEntry).toHaveBeenLastCalledWith('pages', 'contact', undefined);
  });
});

describe('entrySlug', () => {
  it('returns the slug unchanged without i18n routing', () => {
    expect(entrySlug({}, 'about')).toBe('about');
    expect(entrySlug({}, undefined)).toBeUndefined();
  });

  it('strips the language prefix of a non-default locale', () => {
    expect(entrySlug({ currentLocale: 'fr' }, 'fr/a-propos', 'en')).toBe('a-propos');
    expect(entrySlug({ currentLocale: 'fr' }, 'fr/services/web', 'en')).toBe('services/web');
  });

  it('reads the bare prefix as that language home page', () => {
    expect(entrySlug({ currentLocale: 'fr' }, 'fr', 'en')).toBe('');
  });

  it('leaves the default language alone', () => {
    expect(entrySlug({ currentLocale: 'en' }, 'about', 'en')).toBe('about');
    expect(entrySlug({ currentLocale: 'en' }, 'en/about', 'en')).toBe('en/about');
  });
});

describe('entryTranslations', () => {
  it('links published siblings, the default language unprefixed and home at the root', async () => {
    getTranslations.mockResolvedValueOnce({
      translations: [
        { locale: 'en', slug: 'about', status: 'published' },
        { locale: 'fr', slug: 'a-propos', status: 'published' },
        { locale: 'es', slug: 'acerca', status: 'draft' },
      ],
    });
    expect(await entryTranslations('pages', 'x', { defaultLocale: 'en' })).toEqual([
      { locale: 'en', href: '/about' },
      { locale: 'fr', href: '/fr/a-propos' },
    ]);
    getTranslations.mockResolvedValueOnce({
      translations: [
        { locale: 'en', slug: 'home', status: 'published' },
        { locale: 'fr', slug: 'home', status: 'published' },
      ],
    });
    expect(await entryTranslations('pages', 'x', { defaultLocale: 'en' })).toEqual([
      { locale: 'en', href: '/' },
      { locale: 'fr', href: '/fr' },
    ]);
  });

  it('follows the collection URL pattern', async () => {
    getTranslations.mockResolvedValueOnce({
      translations: [
        { locale: 'en', slug: 'launch', status: 'published' },
        { locale: 'fr', slug: 'lancement', status: 'published' },
      ],
    });
    expect(
      await entryTranslations('posts', 'x', {
        defaultLocale: 'en',
        urlPattern: '/posts/{slug}',
        homeSlug: '',
      }),
    ).toEqual([
      { locale: 'en', href: '/posts/launch' },
      { locale: 'fr', href: '/fr/posts/lancement' },
    ]);
  });

  it('gives nothing when the lookup fails', async () => {
    getTranslations.mockRejectedValueOnce(new Error('no db'));
    expect(await entryTranslations('pages', 'x', { defaultLocale: 'en' })).toEqual([]);
  });
});
