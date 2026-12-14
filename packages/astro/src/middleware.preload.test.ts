import { describe, expect, it } from 'vite-plus/test';
import { vitopsPreloadElements } from './middleware.ts';
import type { ElementManifest } from './preload-elements.ts';

const manifest: ElementManifest = {
  'wc-tabs': { file: 'elements/wc-tabs.js', imports: ['chunks/lit.js'], dependencies: [] },
};
const page =
  '<html><head><script type="module" src="/vitops/loader.js"></script></head><body><wc-tabs>x</wc-tabs></body></html>';

const run = async (path: string, res: Response) =>
  (await vitopsPreloadElements({ manifest })(
    {
      url: new URL(`https://x.test${path}`),
      request: new Request(`https://x.test${path}`),
      isPrerendered: false,
    } as never,
    async () => res,
  )) as Response;

describe('vitopsPreloadElements', () => {
  it('adds hints for the elements an on-demand page uses, keeping status and headers', async () => {
    const res = await run(
      '/',
      new Response(page, {
        status: 404,
        headers: { 'content-type': 'text/html; charset=utf-8', 'x-a': '1' },
      }),
    );
    const html = await res.text();
    expect(html).toContain('<link rel="modulepreload" href="/vitops/elements/wc-tabs.js">');
    expect(html).toContain('<link rel="modulepreload" href="/vitops/chunks/lit.js">');
    expect(html.indexOf('modulepreload')).toBeLessThan(html.indexOf('</head>'));
    expect(res.status).toBe(404);
    expect(res.headers.get('x-a')).toBe('1');
  });

  it('leaves non-HTML responses and the admin alone', async () => {
    const json = new Response(page, { headers: { 'content-type': 'application/json' } });
    expect(await (await run('/api/x', json)).text()).toBe(page);
    const admin = new Response(page, { headers: { 'content-type': 'text/html' } });
    expect(await (await run('/_emdash/admin', admin)).text()).toBe(page);
  });

  it('leaves a page with no owned element unchanged', async () => {
    const plain =
      '<html><head><script src="/vitops/loader.js"></script></head><body><p>x</p></body></html>';
    const res = await run('/', new Response(plain, { headers: { 'content-type': 'text/html' } }));
    expect(await res.text()).toBe(plain);
  });
});
