/**
 * The `vitops.leads` plugin route, mounted at `/_emdash/api/plugins/vitops/leads`. It is the admin's
 * whole view of the lead log (`site.notifications.persist`).
 *
 * - `GET` lists leads newest first, 25 to a page (`?cursor=`). `?email=` narrows to one person.
 * - `GET ?format=csv` exports as a spreadsheet, the same `?email=` filter applying. Filtered to one
 *   address, this is the answer to an access request: everything held about that person, in a file.
 * - `POST { action: 'delete', id }` removes one record.
 * - `POST { action: 'erase', email }` removes every record for one address (an erasure request).
 *
 * Admin-only (`plugins:manage`). The log holds names, addresses, phone numbers and IPs, so it is not
 * an editor's to read by default, and erasure is irreversible.
 *
 * **A `GET` prunes.** Expired records (past `retainUntil`) are deleted when the page opens, because
 * pruning on write alone leaves a site that has stopped receiving submissions holding data past its
 * stated period. It is a write behind a `GET`, on purpose, and bounded (`pruneAllExpiredLeads`).
 *
 * What erasure here does **not** reach is stated in the admin page and not hidden: the copy in the
 * CRM, in an email-list tool, and in the notification emails already sent. Those are other systems.
 */
import { pluginResponse } from 'emdash';
import type { PluginRoute, RouteContext } from 'emdash';
import { LEADS_COLLECTION } from './leads-constants.ts';
import {
  eraseLeadsByEmail,
  leadsToCsv,
  looksLikeEmail,
  normaliseEmail,
  pruneAllExpiredLeads,
  summariseLead,
  type LeadsCollection,
} from './leads-core.ts';

/** List page size. */
export const PAGE_SIZE = 25;
/** An export reads at most this many pages of 100, so one request cannot read the whole table. */
const EXPORT_PAGE = 100;
const EXPORT_MAX_PAGES = 50;

function json(status: number, body: unknown) {
  return pluginResponse({
    status,
    headers: { 'content-type': 'application/json' },
    body: { kind: 'text', value: JSON.stringify(body) },
  });
}

/** A filename-safe stem for an export, so a person's address is not left in a stray download name. */
const exportName = (email: string | undefined, now: number): string =>
  `leads${email ? '-filtered' : ''}-${new Date(now).toISOString().slice(0, 10)}.csv`;

export function createLeadsRoute(now: () => number = Date.now): PluginRoute {
  return {
    methods: ['GET', 'POST'],
    response: 'raw',
    permission: 'plugins:manage',
    handler: async (ctx: RouteContext) => {
      const leads = (ctx.storage as unknown as Record<string, LeadsCollection | undefined>)[
        LEADS_COLLECTION
      ];
      if (!leads) return json(500, { error: 'The leads collection is not available.' });
      const at = now();

      if (ctx.request.method === 'GET') {
        const params = new URL(ctx.request.url).searchParams;
        const rawEmail = params.get('email')?.trim() ?? '';
        const where = rawEmail ? { email: normaliseEmail(rawEmail) } : undefined;
        const pruned = await pruneAllExpiredLeads(leads, at).catch(() => 0);

        if (params.get('format') === 'csv') {
          const records = [];
          let cursor: string | undefined;
          let more = false;
          for (let page = 0; page < EXPORT_MAX_PAGES; page++) {
            const res = await leads.query({
              ...(where ? { where } : {}),
              orderBy: { at: 'desc' },
              limit: EXPORT_PAGE,
              ...(cursor ? { cursor } : {}),
            });
            records.push(...res.items.map((i) => i.data).filter((r) => r.retainUntil > at));
            more = res.hasMore;
            cursor = res.cursor;
            if (!more || !cursor) break;
          }
          return pluginResponse({
            status: 200,
            headers: {
              'content-type': 'text/csv; charset=utf-8',
              'content-disposition': `attachment; filename="${exportName(rawEmail || undefined, at)}"`,
              // The export is capped; a truncated one says so rather than looking complete.
              ...(more ? { 'x-vitops-truncated': '1' } : {}),
              'cache-control': 'no-store',
            },
            body: { kind: 'text', value: leadsToCsv(records) },
          });
        }

        const res = await leads.query({
          ...(where ? { where } : {}),
          orderBy: { at: 'desc' },
          limit: PAGE_SIZE,
          ...(params.get('cursor') ? { cursor: params.get('cursor') as string } : {}),
        });
        return json(200, {
          leads: res.items
            .map((i) => i.data)
            .filter((r) => r.retainUntil > at)
            .map(summariseLead),
          cursor: res.hasMore ? res.cursor : undefined,
          hasMore: res.hasMore,
          pruned,
        });
      }

      const body = ctx.input as { action?: unknown; id?: unknown; email?: unknown } | undefined;

      if (body?.action === 'delete') {
        if (typeof body.id !== 'string' || !body.id) return json(400, { error: 'id is required.' });
        const deleted = await leads.delete(body.id);
        return json(deleted ? 200 : 404, deleted ? { deleted: 1 } : { error: 'No such lead.' });
      }

      if (body?.action === 'erase') {
        if (typeof body.email !== 'string' || !looksLikeEmail(body.email))
          return json(400, { error: 'A full email address is required to erase.' });
        const { deleted, complete } = await eraseLeadsByEmail(leads, body.email);
        return json(200, { deleted, complete });
      }

      return json(400, { error: 'action must be "delete" or "erase".' });
    },
  };
}
