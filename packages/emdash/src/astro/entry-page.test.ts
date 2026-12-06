import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';

const getEmDashEntry = vi.fn();
vi.mock('emdash', () => ({ getEmDashEntry }));

const { loadEntry, loadEntryPage } = await import('./entry-page.ts');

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
