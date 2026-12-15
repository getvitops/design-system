import { describe, expect, it, vi } from 'vite-plus/test';
import type { LeadRecord } from '@getvitops/utils/notify';
import { fakeLeads, lead } from './leads-fake.ts';

vi.mock('emdash', () => ({
  pluginResponse: (init: Record<string, unknown>) => ({
    status: 200,
    ...init,
    headers: new Headers(init['headers'] as HeadersInit | undefined),
  }),
}));

const { createLeadsRoute, PAGE_SIZE } = await import('./leads-route.ts');

const NOW = 1_000_000;

type Reply = { status: number; headers: Headers; body: { value: string } };

const call = async (
  rows: LeadRecord[],
  req: { method?: string; query?: string; input?: unknown } = {},
  storage?: unknown,
): Promise<{ reply: Reply; json: any; collection: ReturnType<typeof fakeLeads> }> => {
  const collection = fakeLeads(rows);
  const route = createLeadsRoute(() => NOW);
  const reply = (await route.handler({
    request: new Request(`https://x.ca/_emdash/api/plugins/vitops/leads${req.query ?? ''}`, {
      method: req.method ?? 'GET',
    }),
    input: req.input,
    storage: storage ?? { leads: collection },
  } as never)) as unknown as Reply;
  let json: unknown;
  try {
    json = JSON.parse(reply.body.value);
  } catch {
    json = undefined;
  }
  return { reply, json, collection };
};

describe('the leads route', () => {
  it('is admin-only, and takes GET and POST', () => {
    const route = createLeadsRoute();
    expect(route.permission).toBe('plugins:manage');
    expect(route.methods).toEqual(['GET', 'POST']);
  });

  it('lists newest first, with the fields and consent a person needs', async () => {
    const { json } = await call([
      lead({ id: 'old', at: 1, email: 'a@b.ca' }),
      lead({ id: 'new', at: 2, consent: { marketing: 'declined' } }),
    ]);
    expect(json.leads.map((l: { id: string }) => l.id)).toEqual(['new', 'old']);
    expect(json.leads[0].marketing).toBe('declined');
    expect(json.leads[0].fields).toEqual({ message: 'Hi' });
  });

  it('pages, handing back a cursor only when there is more', async () => {
    const rows = Array.from({ length: PAGE_SIZE + 3 }, (_, i) => lead({ id: `r${i}`, at: i }));
    const first = await call(rows);
    expect(first.json.leads).toHaveLength(PAGE_SIZE);
    expect(first.json.hasMore).toBe(true);
    const second = await call(rows, { query: `?cursor=${first.json.cursor}` });
    expect(second.json.leads).toHaveLength(3);
    expect(second.json.cursor).toBeUndefined();
  });

  it('narrows to one person by email, case-insensitively', async () => {
    const { json } = await call(
      [lead({ id: '1', email: 'ada@example.com' }), lead({ id: '2', email: 'bob@example.com' })],
      { query: '?email=ADA%40Example.com' },
    );
    expect(json.leads.map((l: { id: string }) => l.id)).toEqual(['1']);
  });

  it('prunes expired records when the page opens, and never lists one', async () => {
    const { json, collection } = await call([
      lead({ id: 'expired', retainUntil: NOW - 1 }),
      lead({ id: 'live', retainUntil: NOW + 1 }),
    ]);
    expect(json.pruned).toBe(1);
    expect(collection.rows.map((r) => r.id)).toEqual(['live']);
    expect(json.leads.map((l: { id: string }) => l.id)).toEqual(['live']);
  });

  describe('csv export', () => {
    it('downloads a CSV, uncached, with a dated filename', async () => {
      const { reply } = await call([lead({ email: 'a@b.ca' })], { query: '?format=csv' });
      expect(reply.headers.get('content-type')).toMatch(/text\/csv/);
      expect(reply.headers.get('content-disposition')).toBe(
        'attachment; filename="leads-1970-01-01.csv"',
      );
      expect(reply.headers.get('cache-control')).toBe('no-store');
      expect(reply.body.value).toContain('a@b.ca');
    });

    it('filtered to one address, exports only that person and keeps the address out of the filename', async () => {
      const { reply } = await call(
        [lead({ id: '1', email: 'ada@example.com' }), lead({ id: '2', email: 'bob@example.com' })],
        { query: '?format=csv&email=ada%40example.com' },
      );
      expect(reply.body.value).toContain('ada@example.com');
      expect(reply.body.value).not.toContain('bob@example.com');
      expect(reply.headers.get('content-disposition')).toBe(
        'attachment; filename="leads-filtered-1970-01-01.csv"',
      );
    });

    it('says when the export was capped rather than looking complete', async () => {
      const rows = Array.from({ length: 100 * 50 + 1 }, (_, i) => lead({ id: `r${i}`, at: i }));
      const { reply } = await call(rows, { query: '?format=csv' });
      expect(reply.headers.get('x-vitops-truncated')).toBe('1');
    });
  });

  describe('delete', () => {
    it('removes one record', async () => {
      const { json, collection } = await call([lead({ id: 'a' }), lead({ id: 'b' })], {
        method: 'POST',
        input: { action: 'delete', id: 'a' },
      });
      expect(json).toEqual({ deleted: 1 });
      expect(collection.rows.map((r) => r.id)).toEqual(['b']);
    });

    it('404s for a record that is not there, and 400s without an id', async () => {
      expect(
        (await call([], { method: 'POST', input: { action: 'delete', id: 'nope' } })).reply.status,
      ).toBe(404);
      expect((await call([], { method: 'POST', input: { action: 'delete' } })).reply.status).toBe(
        400,
      );
    });
  });

  describe('erase', () => {
    it('removes every record for the address and reports how many', async () => {
      const { json, collection } = await call(
        [
          lead({ id: '1', email: 'ada@example.com' }),
          lead({ id: '2', email: 'ada@example.com' }),
          lead({ id: '3', email: 'bob@example.com' }),
        ],
        { method: 'POST', input: { action: 'erase', email: 'Ada@Example.com' } },
      );
      expect(json).toEqual({ deleted: 2, complete: true });
      expect(collection.rows.map((r) => r.id)).toEqual(['3']);
    });

    it('refuses anything that is not a full email address, so a typo cannot erase', async () => {
      for (const email of ['', 'ada', undefined, 42]) {
        const { reply, collection } = await call([lead({ email: 'ada@example.com' })], {
          method: 'POST',
          input: { action: 'erase', email },
        });
        expect(reply.status).toBe(400);
        expect(collection.rows).toHaveLength(1);
      }
    });
  });

  it('400s an unknown action and 500s when the collection is not declared', async () => {
    expect((await call([], { method: 'POST', input: { action: 'nuke' } })).reply.status).toBe(400);
    expect((await call([], {}, {})).reply.status).toBe(500);
  });
});
