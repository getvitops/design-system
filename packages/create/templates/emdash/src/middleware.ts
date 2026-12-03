import { vitopsHeaders, vitopsPreloadElements } from '@getvitops/astro/middleware';
import { designSavePurge } from '@getvitops/emdash/astro';
import { sequence } from 'astro:middleware';
// `public/_headers` only reaches files served from the static asset store. Pages render in the
// Worker, so this applies its `/*` rules to them too — one file stays the source of truth
// (.agents/skills/vitops-csp). The EmDash admin (`/_emdash/*`) is skipped.
import headers from '../public/_headers?raw';

// `designSavePurge` invalidates every cached page when the design-system editor saves, so a token
// edit is live on the next request (pages carry the `design` tag via `setPageCache`).
// `vitopsPreloadElements` adds `modulepreload` hints for the `<wc-*>` elements a page uses, which
// the build only does for prerendered pages. It runs on a cache miss, so a cached page pays once.
export const onRequest = sequence(
  designSavePurge(),
  vitopsPreloadElements(),
  vitopsHeaders(headers),
);
