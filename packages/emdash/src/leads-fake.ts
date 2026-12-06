/** An in-memory `LeadsCollection` for tests: `where` (equality and `lt`), `orderBy`, `limit`, and an
 * offset cursor. Test support only, not shipped (`shipped-imports.test.ts` guards the package's
 * published files, and nothing imports this from them). */
import type { LeadRecord } from '@getvitops/utils/notify';
import type { LeadsCollection } from './leads-core.ts';

export function lead(over: Partial<LeadRecord> = {}): LeadRecord {
  return {
    id: 'l1',
    at: 1_000,
    retainUntil: 10_000_000,
    type: 'form',
    fields: { message: 'Hi' },
    attribution: { utm: {}, clickIds: [] },
    consent: { marketing: 'unasked' },
    delivery: [],
    ...over,
  };
}

export function fakeLeads(records: LeadRecord[] = []): LeadsCollection & { rows: LeadRecord[] } {
  const rows = [...records];
  const match = (r: LeadRecord, where: Record<string, unknown> | undefined) =>
    Object.entries(where ?? {}).every(([key, cond]) => {
      const v = (r as unknown as Record<string, unknown>)[key];
      if (typeof cond === 'object' && cond !== null && 'lt' in cond)
        return typeof v === 'number' && v < (cond as { lt: number }).lt;
      return v === cond;
    });
  return {
    rows,
    async query(options = {}) {
      const all = rows.filter((r) => match(r, options.where));
      if (options.orderBy?.['at'] === 'desc') all.sort((a, b) => b.at - a.at);
      const start = options.cursor ? Number(options.cursor) : 0;
      const limit = options.limit ?? 50;
      const page = all.slice(start, start + limit);
      const hasMore = start + limit < all.length;
      return {
        items: page.map((data) => ({ id: data.id, data })),
        hasMore,
        ...(hasMore ? { cursor: String(start + limit) } : {}),
      };
    },
    async deleteMany(ids) {
      let n = 0;
      for (const id of ids) {
        const i = rows.findIndex((r) => r.id === id);
        if (i >= 0) {
          rows.splice(i, 1);
          n++;
        }
      }
      return n;
    },
    async delete(id) {
      return (await this.deleteMany([id])) === 1;
    },
  };
}
