/**
 * The stage worker's wrangler config, derived from the config the Astro adapter emits for prod.
 *
 * `@astrojs/cloudflare` regenerates `dist/server/wrangler.json` at build time and drops any
 * top-level `env` block, so wrangler's native `--env stage` cannot be used. Instead the adapter's
 * generated (prod) config, which already carries the injected ASSETS / SESSION / Durable Object
 * bindings, has only its identity and data targets rewritten so stage is fully isolated:
 *
 *   name    <name>        → <name>-stage
 *   routes  <domain>      → stage.<domain>   (only for custom-domain routes)
 *   D1      binding DB    → <name>-stage     (id supplied by the caller)
 *   R2      binding MEDIA → <bucket>-stage
 *   cron    removed        (stage's database is a copy of prod, so it carries prod's scheduled
 *                           publishes and plugin jobs; a trigger would run them a second time)
 *
 * Pure: the CLI reads and writes the files. Throws on a missing D1 id, never defaulting: falling
 * back to prod's id would bind stage to the PRODUCTION database, the exact thing this split
 * exists to prevent.
 */

interface WranglerConfig {
  name?: string;
  routes?: ({ pattern?: string } & Record<string, unknown>)[];
  d1_databases?: ({ binding?: string } & Record<string, unknown>)[];
  r2_buckets?: ({ binding?: string; bucket_name?: string } & Record<string, unknown>)[];
  triggers?: unknown;
  env?: unknown;
  [key: string]: unknown;
}

export const STAGE_SUFFIX = 'stage';

export function stageWranglerConfig(prod: WranglerConfig, stageD1Id: string): WranglerConfig {
  if (!stageD1Id) {
    throw new Error(
      'a stage D1 database id is required — refusing to fall back to the production database',
    );
  }
  if (!prod.name) throw new Error('the generated wrangler config has no worker name');
  const name = `${prod.name}-${STAGE_SUFFIX}`;
  const next: WranglerConfig = { ...prod, name };

  if (Array.isArray(prod.routes)) {
    next.routes = prod.routes.map((route) =>
      route?.pattern ? { ...route, pattern: `${STAGE_SUFFIX}.${route.pattern}` } : route,
    );
  }
  next.d1_databases = (prod.d1_databases ?? []).map((d) =>
    d.binding === 'DB' ? { ...d, database_name: name, database_id: stageD1Id } : d,
  );
  next.r2_buckets = (prod.r2_buckets ?? []).map((r) =>
    r.binding === 'MEDIA' ? { ...r, bucket_name: `${r.bucket_name}-${STAGE_SUFFIX}` } : r,
  );
  delete next.triggers;
  delete next.env;
  return next;
}
