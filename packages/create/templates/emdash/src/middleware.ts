import { vitopsHeaders } from '@getvitops/astro/middleware';
// `public/_headers` only reaches files served from the static asset store. Pages render in the
// Worker, so this applies its `/*` rules to them too — one file stays the source of truth
// (.agents/skills/vitops-csp). The EmDash admin (`/_emdash/*`) is skipped.
import headers from '../public/_headers?raw';

export const onRequest = vitopsHeaders(headers);
