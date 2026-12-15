/**
 * The EmDash backing for the durable lead log (`site.notifications.persist`).
 *
 * Leads live in a plugin storage collection, not a vitops-owned table: EmDash already migrates
 * `_plugin_storage` and builds the declared indexes, so there is no migration framework for this
 * package to invent, and no schema to drift between a template and a deployed database.
 *
 * Two halves, because two different callers reach the same rows:
 *
 *  - The **write** comes from the site's public `/api/track` Astro route, which has no plugin
 *    context. `createLeadStore()` builds a repository over the request's database handle. That is
 *    the same repository the plugin's own `ctx.storage.leads` is, so both see one set of rows.
 *  - The **read, export and delete** are plugin routes (admin-only), which get `ctx.storage`.
 *
 * `LeadStore` (`@getvitops/utils/notify`) is one method wide on purpose, so the repository
 * satisfies it with no adapter.
 *
 * Imported from the site as `@getvitops/emdash/leads`: plain TypeScript, no `.astro` files, so an
 * API route does not pull the block renderers in with it.
 */
import { PluginStorageRepository } from 'emdash';
import { getDb } from 'emdash/runtime';
import type { LeadRecord, LeadStore } from '@getvitops/utils/notify';
import { LEADS_COLLECTION, LEADS_INDEXES, LEADS_PLUGIN_ID } from './leads-constants.ts';
import { pruneExpiredLeads } from './leads-core.ts';

export { pruneExpiredLeads } from './leads-core.ts';
export {
  LEADS_COLLECTION,
  LEADS_INDEXES,
  LEADS_PLUGIN_ID,
  leadsStorage,
} from './leads-constants.ts';

/**
 * A store over the current request's database. The handle is fetched per `put`, not captured at
 * import, because a Worker's database is request-scoped (and a preview request may be routed to an
 * isolated one).
 *
 * The prune after the write is best effort: its failure must never fail, or even slow the answer
 * to, a submission that was saved.
 */
export function createLeadStore(now: () => number = Date.now): LeadStore {
  return {
    async put(id: string, record: LeadRecord): Promise<void> {
      const db = await getDb();
      const repo = new PluginStorageRepository<LeadRecord>(
        db,
        LEADS_PLUGIN_ID,
        LEADS_COLLECTION,
        LEADS_INDEXES,
      );
      await repo.put(id, record);
      await pruneExpiredLeads(repo, now()).catch(() => 0);
    },
  };
}
