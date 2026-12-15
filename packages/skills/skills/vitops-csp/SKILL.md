---
name: vitops-csp
description: The Content Security Policy this site ships (Report-Only) and what to check before enforcing it. Use when changing `public/_headers` or `src/middleware.ts`, adding an embed, tracking snippet or third-party script, turning the CSP on, or seeing CSP reports in the console.
---

# Content Security Policy

`public/_headers` ships a **`Content-Security-Policy-Report-Only`** header: it logs violations to
the browser console and blocks nothing, so it can't break a page. Its `script-src` is `'self'` plus
the SHA-256 of each inline script `<Head />` emits (the colour-scheme bootstrap and the
consent-gate stub) — no `'unsafe-inline'`. `contentSecurityPolicy()` and `inlineScriptHashes()` from
`@getvitops/astro` produce the same strings (`templates.test.ts` in the toolchain keeps the file in
step).

**Hashes, not nonces.** Pages are cached at the edge, and a cached response replays the same bytes
to every visitor, so a per-request nonce would be reused and protect nothing. A hash names the
script itself, which is the same on every response.

**How the headers reach a page.** Cloudflare applies `_headers` to files served from the static
asset store only. Pages render in the Worker, so they never get it on their own. The template's
`src/middleware.ts` reads `public/_headers` (a `?raw` import) and re-applies its `/*` rules to every
response the Worker renders, skipping `/_emdash/*`, so the one file stays the source of truth.
Change a header in `_headers`; there is no second copy. A header a route already set is kept.

Know what the policy does not cover before you flip it to enforcing (rename the header to
`Content-Security-Policy`):

- **The admin is left out on purpose.** `/_emdash/*` (the admin and its API) ships its own inline
  scripts and editor HTML, which a site policy would break, so the middleware does not apply the
  policy there. Leave the admin out of an enforced policy.
- **Editor-authored HTML blocks.** An inline HTML block's markup is sanitized (no `<script>`, no
  `on*`), but its **CSS tab is emitted as an inline `<style>`**, and a `style=""` of custom
  properties is an inline style attribute. The scaffold's `style-src` keeps `'unsafe-inline'` for
  this, and for Astro's scoped component styles; a style injection is far less dangerous than a
  script one, and hashing every stylesheet would break on any edit. Keep it unless you move editor CSS
  somewhere you can hash. An **isolated** HTML block is a sandboxed iframe that runs the author's
  JavaScript with its own document, and Astro's `security.csp` blocks its styles and scripts, so don't
  turn that on without allowing for it. Enforcing a strict `script-src` while editors can add isolated
  blocks or paste embeds means removing such blocks or moving embeds to a consent-gated
  `data-consent` tag whose origin you allow explicitly.
- **Third-party tags** the consent gate activates need their origins in `script-src` /
  `connect-src`; anything with `frame` needs `frame-src`. The gate re-creates a tag's inline body as
  a new script, and an inline script needs its own `'sha256-…'`; the console report prints the value.
- **A server island** (`server:defer`) adds an inline loader script and a request to the Worker;
  expect a report for the loader until you hash it. The scaffold uses none: a page that must be
  fresh per request opts out of the cache instead (`vitops-emdash-content-and-deploys`).

Run the site, browse the pages you ship with the console open, fix or allow what is reported, and
only then enforce.
