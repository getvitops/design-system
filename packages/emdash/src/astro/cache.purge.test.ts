import { describe, expect, it, vi } from 'vite-plus/test';
import { DESIGN_SAVE_PATH, DESIGN_TAG, designSavePurge } from './cache.ts';
import { LEGAL_ROUTE_PATH, LEGAL_TAG } from './legal-constants.ts';

interface Run {
  method?: string;
  path?: string;
  status?: number;
  cache?: { enabled: boolean; invalidate: ReturnType<typeof vi.fn> };
}

const run = async (opts: Run) => {
  const context = {
    request: new Request('https://x.test/', { method: opts.method ?? 'POST' }),
    url: new URL(`https://x.test${opts.path ?? DESIGN_SAVE_PATH}`),
    cache: opts.cache,
  };
  await designSavePurge()(
    context as never,
    async () => new Response('', { status: opts.status ?? 200 }),
  );
};

describe('designSavePurge', () => {
  it('invalidates the design tag after a successful save', async () => {
    const invalidate = vi.fn();
    await run({ cache: { enabled: true, invalidate } });
    expect(invalidate).toHaveBeenCalledWith({ tags: [DESIGN_TAG] });
  });

  it('invalidates only the legal tag after a successful review', async () => {
    const invalidate = vi.fn();
    await run({ path: LEGAL_ROUTE_PATH, cache: { enabled: true, invalidate } });
    expect(invalidate).toHaveBeenCalledOnce();
    expect(invalidate).toHaveBeenCalledWith({ tags: [LEGAL_TAG] });
  });

  it.each<[string, Run]>([
    ['a failed save', { status: 400 }],
    ['a read', { method: 'GET' }],
    ['a failed review', { path: LEGAL_ROUTE_PATH, status: 409 }],
    ['another route', { path: '/_emdash/api/plugins/vitops/tones' }],
  ])('does not invalidate for %s', async (_name, opts) => {
    const invalidate = vi.fn();
    await run({ ...opts, cache: { enabled: true, invalidate } });
    expect(invalidate).not.toHaveBeenCalled();
  });

  it('does nothing when route caching is off or absent', async () => {
    const invalidate = vi.fn();
    await run({ cache: { enabled: false, invalidate } });
    expect(invalidate).not.toHaveBeenCalled();
    await run({});
  });
});
