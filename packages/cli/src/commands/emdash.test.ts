import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vite-plus/test';
import { astroDevArgs, fetchSettled, hasPrerenderedPages } from './emdash.js';

describe('prepare-db', () => {
  // Astro 7 only detaches `astro dev` by itself when it detects an AI agent. In CI it ran in the
  // foreground and the 5-minute spawn timeout killed it, so the flag has to be explicit.
  it('starts the dev server with --background', () => {
    expect(astroDevArgs(4321)).toEqual([
      'dev',
      '--background',
      '--port',
      '4321',
      '--host',
      '127.0.0.1',
    ]);
  });
});

describe('fetchSettled', () => {
  const clock = () => {
    let t = 0;
    return { now: () => t, sleep: async (ms: number) => void (t += ms) };
  };

  it('retries a dropped connection and a 5xx until the dev server answers', async () => {
    const answers: Array<Response | Error> = [
      new TypeError('fetch failed'),
      new Response('restarting', { status: 503 }),
      new Response('ok', { status: 200 }),
    ];
    const res = await fetchSettled('http://x/', 30_000, {
      ...clock(),
      fetchImpl: (async () => {
        const next = answers.shift()!;
        if (next instanceof Error) throw next;
        return next;
      }) as unknown as typeof fetch,
    });
    expect(res.status).toBe(200);
    expect(answers).toHaveLength(0);
  });

  it('returns a 4xx at once, and the last 5xx or error at the deadline', async () => {
    let calls = 0;
    const notFound = await fetchSettled('http://x/', 30_000, {
      ...clock(),
      fetchImpl: (async () => {
        calls += 1;
        return new Response('', { status: 404 });
      }) as unknown as typeof fetch,
    });
    expect([notFound.status, calls]).toEqual([404, 1]);

    const broken = await fetchSettled('http://x/', 3_000, {
      ...clock(),
      fetchImpl: (async () => new Response('', { status: 500 })) as unknown as typeof fetch,
    });
    expect(broken.status).toBe(500);

    await expect(
      fetchSettled('http://x/', 3_000, {
        ...clock(),
        fetchImpl: (async () => {
          throw new TypeError('fetch failed');
        }) as unknown as typeof fetch,
      }),
    ).rejects.toThrow('fetch failed');
  });
});

describe('build', () => {
  const out = () => mkdtempSync(join(tmpdir(), 'vitops-build-'));

  it('sees no prerendered pages in an on-demand build, even with the editor asset page', () => {
    const root = out();
    mkdirSync(join(root, 'vitops'));
    writeFileSync(join(root, 'vitops', 'design-system-editor.html'), '<html></html>');
    expect(hasPrerenderedPages(root)).toBe(false);
    expect(hasPrerenderedPages(join(root, 'missing'))).toBe(false);
  });

  it('sees a prerendered page', () => {
    const root = out();
    writeFileSync(join(root, 'index.html'), '<html></html>');
    expect(hasPrerenderedPages(root)).toBe(true);
  });
});
