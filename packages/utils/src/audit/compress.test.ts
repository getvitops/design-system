import { createServer, get as httpGet } from 'node:http';
import { gunzipSync, brotliDecompressSync } from 'node:zlib';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { chooseEncoding, startCompressingProxy, type CompressingProxy } from './compress.ts';

describe('chooseEncoding', () => {
  const html = { 'content-type': 'text/html; charset=utf-8' };

  it('prefers brotli, falls back to gzip, and respects q=0', () => {
    expect(chooseEncoding('gzip, deflate, br', html)).toBe('br');
    expect(chooseEncoding('gzip', html)).toBe('gzip');
    expect(chooseEncoding('br;q=0, gzip', html)).toBe('gzip');
    expect(chooseEncoding(undefined, html)).toBeUndefined();
    expect(chooseEncoding('identity', html)).toBeUndefined();
  });

  it('compresses text types the edge would, and nothing else', () => {
    for (const type of ['text/css', 'application/javascript', 'image/svg+xml', 'application/json'])
      expect(chooseEncoding('br', { 'content-type': type })).toBe('br');
    for (const type of ['image/png', 'image/avif', 'font/woff2', 'video/mp4', undefined])
      expect(chooseEncoding('br', { 'content-type': type })).toBeUndefined();
  });

  it('leaves an already encoded, no-transform or HEAD response alone', () => {
    expect(chooseEncoding('br', { ...html, 'content-encoding': 'gzip' })).toBeUndefined();
    expect(
      chooseEncoding('br', { ...html, 'cache-control': 'public, no-transform' }),
    ).toBeUndefined();
    expect(chooseEncoding('br', html, 'HEAD')).toBeUndefined();
  });
});

describe('startCompressingProxy', () => {
  const body = '<!doctype html><p>' + 'hello '.repeat(2000) + '</p>';
  let upstream: ReturnType<typeof createServer>;
  let proxy: CompressingProxy;

  beforeAll(async () => {
    upstream = createServer((req, res) => {
      if (req.url === '/img') {
        res.writeHead(200, { 'content-type': 'image/png' });
        res.end(Buffer.from([1, 2, 3]));
        return;
      }
      res.writeHead(200, {
        'content-type': 'text/html',
        'x-seen-encoding': String(req.headers['accept-encoding']),
      });
      res.end(body);
    });
    await new Promise<void>((r) => upstream.listen(0, '127.0.0.1', r));
    const { port } = upstream.address() as { port: number };
    proxy = await startCompressingProxy(`http://127.0.0.1:${port}`);
  });

  afterAll(async () => {
    await proxy.stop();
    await new Promise((r) => upstream.close(r));
  });

  // node:http, not fetch: fetch would decode the body and hide what was on the wire.
  const get = (path: string, encoding: string) =>
    new Promise<{ headers: Record<string, string | string[] | undefined>; body: Buffer }>(
      (resolve, reject) => {
        httpGet(`${proxy.url}${path}`, { headers: { 'accept-encoding': encoding } }, (res) => {
          const chunks: Buffer[] = [];
          res.on('data', (c: Buffer) => chunks.push(c));
          res.on('end', () => resolve({ headers: res.headers, body: Buffer.concat(chunks) }));
        }).on('error', reject);
      },
    );

  it('serves HTML brotli-compressed, asking the upstream for identity', async () => {
    const res = await get('/', 'gzip, br');
    expect(res.headers['content-encoding']).toBe('br');
    expect(res.headers['vary']).toMatch(/Accept-Encoding/);
    expect(res.headers['x-seen-encoding']).toBe('identity');
    expect(res.body.length).toBeLessThan(body.length / 10);
    expect(brotliDecompressSync(res.body).toString()).toBe(body);
  });

  it('serves gzip to a client that only takes gzip', async () => {
    const res = await get('/', 'gzip');
    expect(res.headers['content-encoding']).toBe('gzip');
    expect(gunzipSync(res.body).toString()).toBe(body);
  });

  it('passes an image through untouched', async () => {
    const res = await get('/img', 'gzip, br');
    expect(res.headers['content-encoding']).toBeUndefined();
    expect([...res.body]).toEqual([1, 2, 3]);
  });
});
