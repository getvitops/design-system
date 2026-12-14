import { afterEach, describe, expect, it } from 'vite-plus/test';
import { vitopsHosting } from './hosting.ts';

afterEach(() => {
  delete process.env.HOSTING;
});

describe('vitopsHosting', () => {
  // Higher timeout: this is the first test to dynamically import()
  // @astrojs/cloudflare / @emdash-cms/cloudflare, and under a full monorepo
  // test run (many workers cold-loading modules at once) that first-import
  // cost occasionally exceeds vitest's 5s default — every later test in this
  // file reuses the warm module cache and stays fast.
  it('defaults to the cloudflare target with DB/MEDIA bindings', async () => {
    const hosting = await vitopsHosting();
    expect(hosting.target).toBe('cloudflare');
    // @astrojs/cloudflare returns an Astro adapter integration.
    expect(hosting.adapter).toMatchObject({ name: '@astrojs/cloudflare' });
    expect(hosting.database).toBeTruthy();
    expect(hosting.storage).toBeTruthy();
  }, 15000);

  it('ships a route cache provider and rules for the public routes', async () => {
    const hosting = await vitopsHosting();
    expect(hosting.cache.provider).toBeTruthy();
    expect(Object.keys(hosting.routeRules)).toEqual([
      '/',
      '/[...slug]',
      '/landings/[slug]',
      '/_emdash/[...path]',
    ]);
  });

  it('keeps the EmDash admin and API out of the route cache', async () => {
    // `/[...slug]` matches by path, so without this rule it would cache /_emdash responses
    // such as the anonymous sign-in redirect and serve them to signed-in editors.
    const hosting = await vitopsHosting();
    expect(hosting.routeRules['/_emdash/[...path]']).toEqual({ maxAge: 0 });
  });

  it('passes cloudflare binding overrides through', async () => {
    const hosting = await vitopsHosting({
      cloudflare: { dbBinding: 'MY_DB', mediaBinding: 'MY_MEDIA', session: 'first-primary' },
    });
    // The descriptors are opaque to us; assert the overrides landed somewhere
    // in their serialized config rather than depending on emdash internals.
    expect(JSON.stringify(hosting.database)).toContain('MY_DB');
    expect(JSON.stringify(hosting.storage)).toContain('MY_MEDIA');
  });

  it('coalesces D1 reads by default, and lets a site opt out', async () => {
    const on = await vitopsHosting();
    const off = await vitopsHosting({ cloudflare: { coalesce: false } });
    expect(JSON.stringify(on.database)).toContain('"coalesce":true');
    expect(JSON.stringify(off.database)).toContain('"coalesce":false');
  });

  it('node target fails with install instructions while @astrojs/node is absent', async () => {
    await expect(vitopsHosting({ target: 'node' })).rejects.toThrow(
      /needs @astrojs\/node[\s\S]*pnpm add @astrojs\/node better-sqlite3/,
    );
  });

  it('HOSTING env var wins over options.target', async () => {
    process.env.HOSTING = 'node';
    await expect(vitopsHosting({ target: 'cloudflare' })).rejects.toThrow(/@astrojs\/node/);
  });

  it('rejects unknown targets, naming the valid ones', async () => {
    process.env.HOSTING = 'vercel';
    await expect(vitopsHosting()).rejects.toThrow(
      /unknown hosting target 'vercel'.*cloudflare, node/,
    );
  });
});
