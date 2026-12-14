import { describe, expect, it, vi } from 'vite-plus/test';
import { compileIndex } from '@getvitops/utils/purge';
import type { PageCssManifest } from '@getvitops/utils/purge/page';
import { vitopsPageCss } from './middleware.ts';

const manifest: PageCssManifest = {
  v: 1,
  sheets: {
    '/_astro/a.css': { core: '/_astro/a.core.1.css', index: '/_vitops/page-css/a.1.json' },
  },
};
const index = compileIndex('.carousel{display:grid}.tree{display:block}');
const page = (body: string) =>
  `<html><head><link rel="stylesheet" href="/_astro/a.css"></head><body>${body}</body></html>`;
const html = (body: string, status = 200) =>
  new Response(page(body), {
    status,
    headers: { 'content-type': 'text/html; charset=utf-8', 'x-a': '1', 'content-length': '9' },
  });

function assets(files: Record<string, unknown>) {
  return vi.fn(async (url: URL) =>
    url.pathname in files
      ? new Response(JSON.stringify(files[url.pathname]))
      : new Response('no', { status: 404 }),
  );
}

const run = async (
  mw: ReturnType<typeof vitopsPageCss>,
  path: string,
  res: Response,
  init?: RequestInit,
) => {
  const url = new URL(`https://x.test${path}`);
  const context = { url, request: new Request(url, init), isPrerendered: false };
  return (await mw(context as never, async () => res)) as Response;
};

describe('vitopsPageCss', () => {
  it('inlines the rules a page uses after the core link, keeping status and headers', async () => {
    const fetch = assets({
      '/_vitops/page-css/manifest.json': manifest,
      '/_vitops/page-css/a.1.json': index,
    });
    const res = await run(vitopsPageCss({ fetch }), '/', html('<div class="carousel"></div>', 404));
    const out = await res.text();
    expect(out).toContain(
      '<link rel="stylesheet" href="/_astro/a.core.1.css"><style data-vitops-page-css>.carousel{display:grid}</style>',
    );
    expect(out).not.toContain('.tree{');
    expect(out).toContain('data-vitops-page-css="rest"');
    expect(res.status).toBe(404);
    expect(res.headers.get('x-a')).toBe('1');
    expect(res.headers.has('content-length')).toBe(false);
  });

  it('fetches the manifest and each index once per isolate', async () => {
    const fetch = assets({
      '/_vitops/page-css/manifest.json': manifest,
      '/_vitops/page-css/a.1.json': index,
    });
    const mw = vitopsPageCss({ fetch });
    await run(mw, '/', html(''));
    await run(mw, '/b', html(''));
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('leaves the page as it was without a manifest, and tries again on the next request', async () => {
    const fetch = assets({});
    const mw = vitopsPageCss({ fetch });
    expect(await (await run(mw, '/', html('<p>x</p>'))).text()).toBe(page('<p>x</p>'));
    await run(mw, '/', html(''));
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('does not wait on itself when its manifest request falls through to a rendered 404', async () => {
    // `astro dev` has no manifest file, so the request reaches Astro, which renders the 404 page
    // as `/404`, with the request's headers, through this same middleware. That nested request
    // must not await the manifest it is serving.
    let mw!: ReturnType<typeof vitopsPageCss>;
    const fetch = vi.fn(async (_url: URL, init?: RequestInit) =>
      run(mw, '/404', html('not found', 404), init),
    );
    mw = vitopsPageCss({ fetch });
    const res = await Promise.race([
      run(mw, '/', html('<div class="carousel"></div>')),
      new Promise<'hung'>((r) => setTimeout(() => r('hung'), 1000)),
    ]);
    expect(res).not.toBe('hung');
    expect(await (res as Response).text()).toContain('class="carousel"');
  });

  it('leaves the page as it was when the index is missing', async () => {
    const fetch = assets({ '/_vitops/page-css/manifest.json': manifest });
    const out = await (await run(vitopsPageCss({ fetch }), '/', html('<p>x</p>'))).text();
    expect(out).toBe(page('<p>x</p>'));
  });

  it('leaves the admin, non-HTML responses and a page with the theme editor alone', async () => {
    const fetch = assets({
      '/_vitops/page-css/manifest.json': manifest,
      '/_vitops/page-css/a.1.json': index,
    });
    const mw = vitopsPageCss({ fetch, safetyNet: false });
    expect(await (await run(mw, '/_emdash/admin', html(''))).text()).toBe(page(''));
    const json = new Response(page(''), { headers: { 'content-type': 'application/json' } });
    expect(await (await run(mw, '/api', json)).text()).toBe(page(''));
    const editor = page('<wc-theme-editor></wc-theme-editor>');
    expect(await (await run(mw, '/', html('<wc-theme-editor></wc-theme-editor>'))).text()).toBe(
      editor,
    );
  });
});
