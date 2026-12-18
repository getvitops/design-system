import { describe, expect, it } from 'vite-plus/test';
import { parseHeadersFile, vitopsHeaders } from './middleware.ts';

const file = `# comment
/*
  X-Content-Type-Options: nosniff
  Content-Security-Policy-Report-Only: default-src 'self'; img-src 'self'
/vitops/*
  Cache-Control: public, max-age=31536000
`;

const run = async (path: string, response = new Response('ok')) =>
  (await vitopsHeaders(file)(
    { url: new URL(`https://x.test${path}`) } as never,
    async () => response,
  )) as Response;

describe('_headers middleware', () => {
  it('reads only the /* rule, keeping values that contain colons and semicolons', () => {
    expect(parseHeadersFile(file)).toEqual({
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy-Report-Only': "default-src 'self'; img-src 'self'",
    });
  });

  it('sets the headers on a rendered page and keeps ones the route set', async () => {
    const res = await run(
      '/about',
      new Response('ok', { headers: { 'X-Content-Type-Options': 'custom' } }),
    );
    expect(res.headers.get('X-Content-Type-Options')).toBe('custom');
    expect(res.headers.get('Content-Security-Policy-Report-Only')).toContain("default-src 'self'");
  });

  it('keeps a Response.redirect() a redirect: its headers are immutable, so it is copied', async () => {
    const res = await run(
      '/api/track',
      Response.redirect('https://x.test/contact#form-error', 303),
    );
    expect(res.status).toBe(303);
    expect(res.headers.get('Location')).toBe('https://x.test/contact#form-error');
    expect(res.headers.get('X-Content-Type-Options')).toBe('nosniff');
  });

  it('leaves the EmDash admin alone', async () => {
    const res = await run('/_emdash/admin');
    expect(res.headers.has('Content-Security-Policy-Report-Only')).toBe(false);
  });
});
