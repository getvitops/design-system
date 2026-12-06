/**
 * URL safety for values that end up in an `href`/`src`.
 *
 * Worker-safe, dependency-free: used by the EmDash blocks, the Astro components that render
 * data from outside the repo (Google reviews), and `nodesToHtml`. It is an allowlist rather
 * than a sanitizer on purpose — nothing here takes HTML, and the only dangerous input is a URL
 * whose scheme runs script when followed.
 */

const SAFE_SCHEMES = new Set(['http:', 'https:', 'mailto:', 'tel:']);

/**
 * Return `href` only when it is safe to put in an anchor or image, otherwise `undefined`.
 *
 * Editors are semi-trusted, but `javascript:` and `data:` URLs run script on click, so only
 * web/mail/phone schemes and scheme-less (relative, `#`, `?`) values pass. Browsers ignore
 * ASCII whitespace and control characters inside a scheme (`java\tscript:`), so they are
 * stripped before the check rather than trusted to be absent.
 */
export function safeHref(href: unknown): string | undefined {
  if (typeof href !== 'string') return undefined;
  const trimmed = href.trim();
  // eslint-disable-next-line no-control-regex
  const probe = trimmed.replace(/[\u0000- ]/g, '');
  const scheme = /^([a-z][a-z0-9+.-]*:)/i.exec(probe)?.[1]?.toLowerCase();
  if (scheme && !SAFE_SCHEMES.has(scheme)) return undefined;
  return trimmed || undefined;
}

/**
 * The slice of a `site.environments.<env>` entry that decides where the environment is served.
 * Structural (not imported from the generator, which depends on this package).
 */
export interface EnvironmentOriginFacts {
  /** The **target** origin: the domain this environment will be served on. */
  url?: string | undefined;
  /** The worker's own hostname (`<name>.<account>.workers.dev`). */
  defaultUrl?: string | undefined;
  /** Whether the target `url` is live. Only meaningful when `defaultUrl` is set. */
  onDomain?: boolean | undefined;
}

/**
 * Where an environment is actually served right now.
 *
 * A client's domain is often still pointing at the site we are replacing, so `url` records
 * where the environment is *going* and `defaultUrl` where it *is*. With a `defaultUrl` and
 * `onDomain` not set to `true`, the site is on its worker hostname; otherwise it is on `url`.
 * A config with no `defaultUrl` (every site that predates the field) always resolves to `url`.
 */
export function environmentOrigin(env: EnvironmentOriginFacts | undefined): string | undefined {
  if (!env) return undefined;
  if (env.defaultUrl && env.onDomain !== true) return env.defaultUrl;
  return env.url ?? env.defaultUrl;
}

/** Whether the environment is being served from its worker hostname instead of its domain. */
export function isOnDefaultHost(env: EnvironmentOriginFacts | undefined): boolean {
  return Boolean(env?.defaultUrl) && env?.onDomain !== true;
}

/**
 * The robots directive an environment should carry. An environment still on its worker hostname
 * is never indexable: it would compete with the live site on the real domain, or show up as a
 * second copy of it once the domain is cut over.
 */
export function environmentRobots(
  env: (EnvironmentOriginFacts & { robots?: string | undefined }) | undefined,
  siteRobots?: string,
): string | undefined {
  if (isOnDefaultHost(env)) return 'noindex,nofollow';
  return env?.robots ?? siteRobots;
}
