import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import type { LeadRecord } from '@getvitops/utils/notify';

const put = vi.fn().mockResolvedValue(undefined);
const query = vi.fn().mockResolvedValue({ items: [] });
const deleteMany = vi.fn().mockResolvedValue(0);
const construct = vi.fn();
const db = { __db: true };

vi.mock('emdash', () => ({
  PluginStorageRepository: class {
    constructor(...args: unknown[]) {
      construct(...args);
    }
    put = put;
    query = query;
    deleteMany = deleteMany;
  },
}));
vi.mock('emdash/runtime', () => ({ getDb: vi.fn(async () => db) }));

const { createLeadStore, pruneExpiredLeads } = await import('./leads.ts');
const { LEADS_COLLECTION, LEADS_INDEXES, LEADS_PLUGIN_ID, leadsStorage } =
  await import('./leads-constants.ts');

const record = { id: 'lead-1', at: 1 } as unknown as LeadRecord;

beforeEach(() => {
  put.mockClear();
  query.mockClear().mockResolvedValue({ items: [] });
  deleteMany.mockClear().mockResolvedValue(0);
  construct.mockClear();
});

describe('createLeadStore', () => {
  it('writes through a repository over the request database, under the plugin and collection', async () => {
    await createLeadStore().put('lead-1', record);
    expect(construct).toHaveBeenCalledWith(db, LEADS_PLUGIN_ID, LEADS_COLLECTION, LEADS_INDEXES);
    expect(put).toHaveBeenCalledWith('lead-1', record);
  });

  it('surfaces a database failure to the caller, which turns it into a stated result', async () => {
    put.mockRejectedValueOnce(new Error('D1 down'));
    await expect(createLeadStore().put('lead-1', record)).rejects.toThrow('D1 down');
  });
});

describe('retention', () => {
  it('prunes expired leads after a write, by retainUntil, in a bounded batch', async () => {
    query.mockResolvedValueOnce({ items: [{ id: 'old-1' }, { id: 'old-2' }] });
    await createLeadStore(() => 5_000).put('lead-1', record);
    expect(query).toHaveBeenCalledWith({ where: { retainUntil: { lt: 5_000 } }, limit: 50 });
    expect(deleteMany).toHaveBeenCalledWith(['old-1', 'old-2']);
  });

  it('deletes nothing when nothing has expired', async () => {
    await createLeadStore().put('lead-1', record);
    expect(deleteMany).not.toHaveBeenCalled();
  });

  it('a failed prune never fails the write that was already saved', async () => {
    query.mockRejectedValueOnce(new Error('index missing'));
    await expect(createLeadStore().put('lead-1', record)).resolves.toBeUndefined();
    expect(put).toHaveBeenCalledTimes(1);
  });

  it('reports how many it removed', async () => {
    query.mockResolvedValueOnce({ items: [{ id: 'a' }] });
    deleteMany.mockResolvedValueOnce(1);
    expect(await pruneExpiredLeads({ query, deleteMany }, 1)).toBe(1);
  });
});

describe('the plugin storage declaration', () => {
  it('declares the one collection with the indexes the admin list, prune and erasure need', () => {
    expect(leadsStorage).toEqual({ leads: { indexes: ['at', 'retainUntil', 'email'] } });
  });

  it('uses the same plugin id the plugin registers under', async () => {
    const src = await import('node:fs').then((fs) =>
      fs.readFileSync(new URL('./index.ts', import.meta.url), 'utf8'),
    );
    expect(src).toContain(`const PLUGIN_ID = '${LEADS_PLUGIN_ID}'`);
  });
});
