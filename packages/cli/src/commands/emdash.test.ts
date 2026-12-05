import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vite-plus/test';
import { astroDevArgs, hasPrerenderedPages } from './emdash.js';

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
