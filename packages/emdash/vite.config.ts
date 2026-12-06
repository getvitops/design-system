import { defineConfig } from 'vite-plus';

// Node library build for @getvitops/emdash (the plugin descriptor + runtime).
// The ./astro entry ships as .astro/.ts source — EmDash compiles plugin Astro
// components in the consumer's build. Packed: the plugin itself (src/index.ts) and ./leads
// (src/leads.ts), the plain-TS lead store a site's /api/track route imports. It is built, not
// shipped as source, because it reaches ./leads-core.ts and ./leads-constants.ts, which sit outside
// the shipped src/astro and src/admin folders.
export default defineConfig({
  pack: {
    entry: ['src/index.ts', 'src/leads.ts'],
    outDir: 'dist',
    format: ['es'],
    platform: 'node',
    dts: true,
    clean: true,
    minify: false,
    deps: {
      // tsdown <0.23 compatibility: resolve external dependency subpaths.
      // Remove to preserve subpath imports as written (the new default).
      // https://tsdown.dev/options/dependencies#deps-resolvedepsubpath
      resolveDepSubpath: true,
      neverBundle: ['emdash', 'astro'],
    },
  },
});
