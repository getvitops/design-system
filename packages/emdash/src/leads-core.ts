/**
 * The lead log's logic with no EmDash runtime import: pruning, CSV export, erasure and the list
 * summary. Kept apart from `./leads.ts` (which imports `emdash/runtime` to reach the database) for
 * the same reason `./leads-constants.ts` is: the plugin definition imports the route, and the route
 * imports this, and all of it is evaluated at Astro config time in Node, where the runtime entry's
 * virtual modules do not exist.
 *
 * Everything takes a `LeadsCollection`, the three-method slice of EmDash's `StorageCollection` it
 * uses, so each function is tested against a plain fake.
 */
import type { LeadRecord } from '@getvitops/utils/notify';

export interface LeadsCollection {
  query(options?: {
    where?: Record<string, string | number | { lt?: number; gt?: number }>;
    orderBy?: Record<string, 'asc' | 'desc'>;
    limit?: number;
    cursor?: string;
  }): Promise<{
    items: Array<{ id: string; data: LeadRecord }>;
    cursor?: string;
    hasMore: boolean;
  }>;
  deleteMany(ids: string[]): Promise<number>;
  delete(id: string): Promise<boolean>;
}

/** What pruning and erasure use: they never delete a single row by id. */
export type LeadsBulk = Pick<LeadsCollection, 'query' | 'deleteMany'>;

/** How many expired rows one prune pass may delete. Bounded so a backlog (a long-idle site, or a
 * shortened retention period) is cleared over several passes and never makes one request slow. */
export const PRUNE_BATCH = 50;

/**
 * Delete up to `PRUNE_BATCH` leads whose `retainUntil` has passed. Returns how many went.
 *
 * Runs after a write and when the admin page opens, not on a schedule, so it needs no scheduler.
 * The limit of that is stated, not hidden: a site that stops receiving submissions and whose admin
 * nobody opens keeps its last expired rows.
 */
export async function pruneExpiredLeads(collection: LeadsBulk, now: number): Promise<number> {
  const { items } = await collection.query({
    where: { retainUntil: { lt: now } },
    limit: PRUNE_BATCH,
  });
  if (items.length === 0) return 0;
  return collection.deleteMany(items.map((item) => item.id));
}

/** Prune until nothing expired is left or `maxPasses` is reached. The admin page's version. */
export async function pruneAllExpiredLeads(
  collection: LeadsBulk,
  now: number,
  maxPasses = 20,
): Promise<number> {
  let total = 0;
  for (let pass = 0; pass < maxPasses; pass++) {
    const removed = await pruneExpiredLeads(collection, now);
    total += removed;
    if (removed < PRUNE_BATCH) break;
  }
  return total;
}

/** The form a stored email takes, so a lookup and an erasure match what `buildLeadRecord` wrote. */
export const normaliseEmail = (value: string): string => value.trim().toLowerCase();

/** A deliberately loose shape check: this guards an irreversible action against a typo, it is not
 * address validation. */
export const looksLikeEmail = (value: string): boolean => /^[^\s@]+@[^\s@]+$/.test(value.trim());

/**
 * Delete every lead stored for one email address. Returns how many were deleted.
 *
 * Bounded (`maxPasses` of 100) so a pathological address cannot spin the request. Anything left
 * after the bound is reported by the caller, which asks the person to run it again, rather than
 * silently claiming a complete erasure.
 */
export async function eraseLeadsByEmail(
  collection: LeadsBulk,
  email: string,
  maxPasses = 50,
): Promise<{ deleted: number; complete: boolean }> {
  const where = { email: normaliseEmail(email) };
  let deleted = 0;
  for (let pass = 0; pass < maxPasses; pass++) {
    const { items } = await collection.query({ where, limit: 100 });
    if (items.length === 0) return { deleted, complete: true };
    deleted += await collection.deleteMany(items.map((item) => item.id));
  }
  const rest = await collection.query({ where, limit: 1 });
  return { deleted, complete: rest.items.length === 0 };
}

/** What the admin list shows, and everything it needs to show a record's detail. */
export interface LeadSummary {
  id: string;
  at: number;
  retainUntil: number;
  name?: string | undefined;
  email?: string | undefined;
  phone?: string | undefined;
  pageUri?: string | undefined;
  marketing: LeadRecord['consent']['marketing'];
  optIn?: LeadRecord['consent']['optIn'];
  /** Channels whose delivery failed, so a person sees a lead the CRM never received. */
  failedDeliveries: string[];
  fields: Record<string, string>;
}

export function summariseLead(record: LeadRecord): LeadSummary {
  return {
    id: record.id,
    at: record.at,
    retainUntil: record.retainUntil,
    name: record.name,
    email: record.email,
    phone: record.phone,
    pageUri: record.pageUri,
    marketing: record.consent.marketing,
    optIn: record.consent.optIn,
    failedDeliveries: record.delivery.filter((d) => !d.ok).map((d) => d.channel),
    fields: record.fields,
  };
}

/**
 * One CSV cell. Two things matter beyond quoting:
 *
 *  - **Formula injection.** A submitted field is untrusted text that a person will open in a
 *    spreadsheet, where a leading `=`, `+`, `-` or `@` (or a tab or carriage return) is run as a
 *    formula. Prefixing a single quote makes the spreadsheet read it as text. This is the one
 *    place the export changes a value, and it is why the column is "as exported", not "as typed".
 *  - Quote any cell with a comma, quote or newline, doubling inner quotes (RFC 4180).
 */
export function csvCell(value: string | number | null | undefined): string {
  let text = value == null ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export const CSV_COLUMNS = [
  'id',
  'received',
  'name',
  'email',
  'phone',
  'page',
  'marketing_consent',
  'list_opt_in',
  'list_opt_in_time',
  'list_opt_in_ip',
  'ip',
  'delivery',
  'keep_until',
  'fields',
] as const;

const iso = (ms: number): string => new Date(ms).toISOString();

/** The records as CSV, header first. The submitted fields share one column (`key: value; …`)
 * because their names vary form to form and a ragged set of columns is worse to open. */
export function leadsToCsv(records: readonly LeadRecord[]): string {
  const rows = records.map((r) =>
    [
      r.id,
      iso(r.at),
      r.name,
      r.email,
      r.phone,
      r.pageUri,
      r.consent.marketing,
      r.consent.optIn?.lists.join('; '),
      r.consent.optIn ? iso(r.consent.optIn.at) : undefined,
      r.consent.optIn?.ip,
      r.ip,
      r.delivery
        .map((d) => `${d.channel}: ${d.ok ? 'ok' : `failed (${d.reason ?? 'no reason'})`}`)
        .join('; '),
      iso(r.retainUntil),
      Object.entries(r.fields)
        .map(([k, v]) => `${k}: ${v}`)
        .join('; '),
    ]
      .map(csvCell)
      .join(','),
  );
  return [CSV_COLUMNS.join(','), ...rows].join('\r\n') + '\r\n';
}
