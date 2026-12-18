/**
 * `vitopsAbTesting()` — the assignment half of runtime A/B experiments (see
 * `site.experiments` in `@getvitops/generator`). A consumer wires this into
 * their own `src/middleware.ts`:
 *
 * ```ts
 * import { defineConfig } from 'astro:config';
 * import { vitopsAbTesting } from '@getvitops/astro/middleware';
 * import config from '../vitops.json' with { type: 'json' };
 *
 * export const onRequest = vitopsAbTesting({ experiments: config.site.experiments ?? {} });
 * ```
 *
 * The first Astro middleware this toolchain ships, and the first place it
 * calls `Astro.cookies.set()` — every existing cookie write elsewhere is
 * client-side `document.cookie`. Both are deliberate: assigning a visitor a
 * variant, once, before the page renders, is exactly what a middleware is for.
 *
 * **What this does NOT do**: check consent before setting the assignment
 * cookie. Every other demand in this toolchain (`_ac`, the ad-click
 * attribution cookie) is raised by a client-side `require()` call — a
 * concept that doesn't have a server-side equivalent here yet. The
 * *reporting* half (`@getvitops/astro/analytics`'s per-provider bootstrap
 * extensions) already piggybacks on each provider's own existing consent
 * gate, so nothing about this ships ungated data to a third party — but the
 * cookie itself is set unconditionally on first visit. `experiment.category`
 * is validated and carried through the config for when this gets a real
 * answer; treat its absence here as a known, stated gap, not an oversight.
 */
import type { MiddlewareHandler } from 'astro';
import {
  PAGE_CSS_MANIFEST,
  applyPageCss,
  linkedSheets,
  type CssIndex,
  type PageCssManifest,
} from '@getvitops/utils/purge/page';
import { injectElementPreloads, type ElementManifest } from './preload-elements.ts';

// `astro:middleware`'s `defineMiddleware()` is an identity helper meant for
// inference inside a real Astro project's own `src/middleware.ts` — that
// virtual module isn't resolvable from a library package's own build. Typing
// the returned function directly against the real `MiddlewareHandler` type
// (imported from `astro` itself, not the virtual module) does the same job.

export interface AbTestingExperiment {
  /** The cookie this experiment is assigned/pinned through. */
  cookieName: string;
  /** Seconds. Omitted means a session cookie. */
  cookieMaxAge?: number;
  /** Fraction of new visitors auto-assigned to `variants[1]` (default 0.5). */
  splitRatio?: number;
  /** Exactly two variant names — `variants[0]` is the default/control. */
  variants: readonly [string, string];
}

export interface VitopsAbTestingOptions {
  /** Keyed the same way as `site.experiments` — pass only the enabled entries. */
  experiments: Record<string, AbTestingExperiment>;
}

/**
 * Picks `variants[1]` with probability `splitRatio`, else `variants[0]`.
 * Exported so the assignment policy itself — not just its wiring — is
 * directly testable without going through a request.
 */
export function assignVariant(
  experiment: Pick<AbTestingExperiment, 'splitRatio' | 'variants'>,
  random = Math.random,
): string {
  return random() < (experiment.splitRatio ?? 0.5)
    ? experiment.variants[1]
    : experiment.variants[0];
}

export function vitopsAbTesting(opts: VitopsAbTestingOptions): MiddlewareHandler {
  const handler: MiddlewareHandler = (context, next) => {
    const secure = context.url.protocol === 'https:';

    for (const experiment of Object.values(opts.experiments)) {
      const cookieOpts = {
        path: '/',
        sameSite: 'lax' as const,
        secure,
        ...(experiment.cookieMaxAge != null ? { maxAge: experiment.cookieMaxAge } : {}),
      };

      // A recognized query param (named after the cookie itself) is checked
      // FIRST, regardless of whether a cookie already exists — this is what
      // makes a shared preview link ("?<cookieName>=<variant>") reliably force
      // that variant, even for a visitor already pinned to the other one.
      // Combined with `splitRatio: 0` (nobody auto-assigned), this is the
      // blue/green-style "100% on control, but a manual link reveals the
      // other variant" mode with no special-cased logic of its own.
      const queryValue = context.url.searchParams.get(experiment.cookieName);
      if (queryValue && (experiment.variants as readonly string[]).includes(queryValue)) {
        context.cookies.set(experiment.cookieName, queryValue, cookieOpts);
        continue;
      }

      // Otherwise: assign only when nothing is set yet. Never inspect or
      // "correct" an existing value against the current splitRatio — that's
      // what keeps an existing assignment (manual or random) pinned.
      if (context.cookies.get(experiment.cookieName)?.value) continue;
      context.cookies.set(experiment.cookieName, assignVariant(experiment), cookieOpts);
    }

    return next();
  };
  return handler;
}

/**
 * The headers a Cloudflare `_headers` file applies to every path (`/*`).
 *
 * `_headers` only reaches files served from the static asset store. A page the Worker renders on
 * demand never gets it, so a site that renders on demand re-applies the same file from middleware
 * and keeps one source of truth. Only the `/*` rule is read; path-specific rules still apply to
 * the static assets they name.
 */
export function parseHeadersFile(file: string): Record<string, string> {
  const out: Record<string, string> = {};
  let inGlobal = false;
  for (const line of file.split('\n')) {
    if (!line.trim() || line.trimStart().startsWith('#')) continue;
    if (!/^\s/.test(line)) {
      inGlobal = line.trim() === '/*';
      continue;
    }
    if (!inGlobal) continue;
    const at = line.indexOf(':');
    if (at < 0) continue;
    out[line.slice(0, at).trim()] = line.slice(at + 1).trim();
  }
  return out;
}

/**
 * Middleware that sets the `/*` headers of a `_headers` file on responses the Worker renders.
 *
 * ```ts
 * // src/middleware.ts
 * import { vitopsHeaders } from '@getvitops/astro/middleware';
 * import headers from '../public/_headers?raw';
 *
 * export const onRequest = vitopsHeaders(headers);
 * ```
 *
 * A header the route already set is kept. `/_emdash/*` (the admin and its API) is skipped: the
 * admin ships its own inline scripts and editor HTML, which a site policy would break.
 */
export function vitopsHeaders(file: string): MiddlewareHandler {
  const headers = parseHeadersFile(file);
  const handler: MiddlewareHandler = async (context, next) => {
    let response = await next();
    if (context.url.pathname.startsWith('/_emdash')) return response;
    const missing = Object.entries(headers).filter(([name]) => !response.headers.has(name));
    if (!missing.length) return response;
    try {
      for (const [name, value] of missing) response.headers.set(name, value);
    } catch {
      // `Response.redirect()` (and a fetched response) has immutable headers: setting one throws,
      // and the throw became a 404 in place of the redirect, so a refused no-JS form post never
      // reached its error notice. Copy the response and set them on the copy.
      response = new Response(response.body, response);
      for (const [name, value] of missing) response.headers.set(name, value);
    }
    return response;
  };
  return handler;
}

export interface VitopsPreloadElementsOptions {
  /** Where the element bundle is served. Default `/vitops`. */
  base?: string;
  /**
   * The element manifest, when the site has it in hand. Omitted, it is fetched once per isolate
   * from `<base>/elements/manifest.json` (a static asset) and kept.
   */
  manifest?: ElementManifest;
}

/**
 * Marks the asset fetches `vitopsPreloadElements` and `vitopsPageCss` make to their own origin.
 *
 * Where a manifest is missing, as in `astro dev`, that fetch reaches Astro, which renders the 404
 * page (as `/404`, keeping the request's headers) through the same middleware. Awaiting the shared
 * manifest promise there would wait on the very fetch it is answering, and every page would hang.
 * A marked request passes straight through instead, so the missing file is a plain 404. A visitor
 * sending the header only gets the page untransformed.
 */
const SUBREQUEST = 'x-vitops-subrequest';
const SUBREQUEST_INIT: RequestInit = { headers: { [SUBREQUEST]: '1' } };
const isSubrequest = (context: Parameters<MiddlewareHandler>[0]) =>
  !context.isPrerendered && context.request.headers.has(SUBREQUEST);

/**
 * `modulepreload` hints for the `<wc-*>` elements an **on-demand** page uses.
 *
 * The integration adds these to prerendered HTML at build time; a page rendered in the Worker
 * would otherwise load an element as loader, element, then Lit, one round trip each. This applies
 * the same transform to the rendered HTML. With route caching it runs on a cache miss only, so a
 * cached page pays it once. Any failure (no manifest, a non-HTML response, the admin) leaves the
 * response untouched.
 *
 * ```ts
 * export const onRequest = sequence(vitopsPreloadElements(), …);
 * ```
 */
export function vitopsPreloadElements(opts: VitopsPreloadElementsOptions = {}): MiddlewareHandler {
  const base = opts.base ?? '/vitops';
  let loaded: Promise<ElementManifest | null> | undefined;
  const load = (origin: string) =>
    (loaded ??= opts.manifest
      ? Promise.resolve(opts.manifest)
      : fetch(new URL(`${base}/elements/manifest.json`, origin), SUBREQUEST_INIT)
          .then((r) => (r.ok ? (r.json() as Promise<ElementManifest>) : null))
          .catch(() => null));
  const handler: MiddlewareHandler = async (context, next) => {
    if (isSubrequest(context)) return next();
    const response = await next();
    if (context.url.pathname.startsWith('/_emdash')) return response;
    if (!response.headers.get('content-type')?.includes('text/html')) return response;
    const manifest = await load(context.url.origin);
    if (!manifest) {
      // Don't pin a failed fetch for the isolate's life: try again on the next miss.
      if (!opts.manifest) loaded = undefined;
      return response;
    }
    const html = await response.text();
    const out = injectElementPreloads(html, manifest, base);
    const headers = new Headers(response.headers);
    headers.delete('content-length');
    return new Response(out, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  };
  return handler;
}

export interface VitopsPageCssOptions {
  /**
   * Also load the full stylesheet at the end of `<body>` (default true), so a rule the build could
   * not attribute to a page (a class only the site's own script adds) still arrives. It does not
   * block rendering. Turn it off once a site's pages are checked to render without it.
   */
  safetyNet?: boolean;
  /** The manifest, when the site has it in hand. Omitted, it is fetched once per isolate. */
  manifest?: PageCssManifest;
  /** Fetch for the manifest and indexes (default the global). A Worker can pass `env.ASSETS.fetch`. */
  fetch?: (input: URL, init?: RequestInit) => Promise<Response>;
}

/**
 * Per-page CSS for **on-demand** pages: the render-blocking stylesheet becomes the shared core
 * (theme, base, layout patterns, utilities, tokens; one cached file for the whole site) plus an inline
 * `<style>` holding only the pattern rules this page's HTML can match.
 *
 * The integration writes what this needs at build time (`css.pageCss`, on by default with the
 * tailwind format): the core file, an index per sheet and `/_vitops/page-css/manifest.json`.
 * With route caching it runs on a cache miss only. Anything missing (no manifest in `astro dev`,
 * a non-HTML response, the EmDash admin, a page that mounts the theme editor) leaves the response
 * as it was, so the worst case is today's full sheet.
 *
 * ```ts
 * export const onRequest = sequence(vitopsPageCss(), vitopsPreloadElements(), …);
 * ```
 */
export function vitopsPageCss(opts: VitopsPageCssOptions = {}): MiddlewareHandler {
  const get = opts.fetch ?? ((input: URL, init?: RequestInit) => fetch(input, init));
  let manifest: Promise<PageCssManifest | null> | undefined;
  const indexes = new Map<string, Promise<CssIndex | null>>();
  const json = <T>(url: URL): Promise<T | null> =>
    get(url, SUBREQUEST_INIT)
      .then((r) => (r.ok ? (r.json() as Promise<T>) : null))
      .catch(() => null);

  const handler: MiddlewareHandler = async (context, next) => {
    if (isSubrequest(context)) return next();
    const response = await next();
    if (context.url.pathname.startsWith('/_emdash')) return response;
    if (!response.headers.get('content-type')?.includes('text/html')) return response;
    const loaded = await (manifest ??= opts.manifest
      ? Promise.resolve(opts.manifest)
      : json<PageCssManifest>(new URL(PAGE_CSS_MANIFEST, context.url.origin)));
    if (!loaded || loaded.v !== 1) {
      // Don't pin a failed fetch for the isolate's life: try again on the next miss.
      if (!opts.manifest) manifest = undefined;
      return response;
    }
    const html = await response.text();
    const rebuild = (body: string) => {
      const headers = new Headers(response.headers);
      headers.delete('content-length');
      return new Response(body, {
        status: response.status,
        statusText: response.statusText,
        headers,
      });
    };
    // The theme editor renders its own markup at runtime, which no index can see.
    if (html.includes('<wc-theme-editor')) return rebuild(html);
    const found = new Map<string, CssIndex>();
    for (const href of linkedSheets(html, loaded)) {
      let pending = indexes.get(href);
      if (!pending) {
        pending = json<CssIndex>(new URL(loaded.sheets[href]!.index, context.url.origin));
        indexes.set(href, pending);
      }
      const index = await pending;
      if (index && index.v === 2) found.set(href, index);
      else indexes.delete(href);
    }
    if (!found.size) return rebuild(html);
    return rebuild(applyPageCss(html, loaded, found, { safetyNet: opts.safetyNet !== false }));
  };
  return handler;
}
