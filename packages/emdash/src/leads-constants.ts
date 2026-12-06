/**
 * The shape of the lead log's storage collection, with no runtime imports.
 *
 * Kept apart from `./leads.ts` (which imports `emdash/runtime` to reach the database) because the
 * plugin definition in `./index.ts` is evaluated at Astro config time, in Node, where the runtime
 * entry's virtual modules do not exist.
 */

/** The plugin id this collection belongs to. Mirrors `PLUGIN_ID` in `./index.ts`. */
export const LEADS_PLUGIN_ID = 'vitops';
export const LEADS_COLLECTION = 'leads';

/**
 * What the admin list and the retention prune range over, and what an erasure request looks up by:
 * `at` (newest first), `retainUntil` (everything past its date) and `email` (everything for one
 * person). Only indexed fields can be queried, so a new access pattern has to be listed here.
 */
export const LEADS_INDEXES = ['at', 'retainUntil', 'email'];

/** Spread into `definePlugin({ storage })`. */
export const leadsStorage = { [LEADS_COLLECTION]: { indexes: LEADS_INDEXES } };
