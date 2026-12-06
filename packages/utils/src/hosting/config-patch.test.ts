import { describe, expect, test } from 'vite-plus/test';
import {
  patchCampaigns,
  patchCrm,
  patchDefaultUrl,
  patchEmailFrom,
  setDatabaseId,
} from './config-patch.ts';

describe('patchDefaultUrl', () => {
  test('merges one field and keeps the rest', () => {
    const raw = {
      organization: { name: 'x' },
      site: { environments: { production: { url: 'https://a.ca' } } },
    };
    expect(patchDefaultUrl(raw, 'https://a.t.workers.dev')).toEqual({
      organization: { name: 'x' },
      site: {
        environments: {
          production: { url: 'https://a.ca', defaultUrl: 'https://a.t.workers.dev' },
        },
      },
    });
  });
  test('creates the environment when absent', () => {
    expect(patchDefaultUrl({}, 'https://a.t.workers.dev')).toEqual({
      site: { environments: { production: { defaultUrl: 'https://a.t.workers.dev' } } },
    });
  });
});

describe('setDatabaseId', () => {
  const src = `{
  // comment kept
  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "acme",
    },
  ],
  "r2_buckets": [{ "binding": "MEDIA", "bucket_name": "acme-media" }],
}`;
  const id = '11111111-2222-3333-4444-555555555555';

  test('adds the id to the named binding and keeps comments', () => {
    const r = setDatabaseId(src, id);
    expect(r.changed).toBe(true);
    expect(r.source).toContain(`"database_id": "${id}"`);
    expect(r.source).toContain('// comment kept');
    expect(r.source).toContain('"bucket_name": "acme-media"');
  });
  test('is idempotent', () => {
    const once = setDatabaseId(src, id).source;
    expect(setDatabaseId(once, id)).toEqual({ source: once, changed: false });
  });
  test('replaces a different id', () => {
    const once = setDatabaseId(src, id).source;
    const twice = setDatabaseId(once, 'aaaaaaaa-2222-3333-4444-555555555555');
    expect(twice.changed).toBe(true);
    expect(twice.source.match(/database_id/g)).toHaveLength(1);
  });
  test('reports a missing binding instead of guessing', () => {
    expect(setDatabaseId(src, id, 'NOPE').changed).toBe(false);
  });
});

describe('patchEmailFrom / patchCrm', () => {
  test('upgrades the bare-address shorthand without losing the recipient', () => {
    const out = patchEmailFrom(
      { site: { notifications: { email: 'me@x.ca' } } },
      'noreply@send.x.ca',
    );
    expect(out).toEqual({
      site: {
        notifications: {
          email: { provider: 'cloudflare', to: 'me@x.ca', from: 'noreply@send.x.ca' },
        },
      },
    });
  });
  test('keeps other notification keys and creates the block when absent', () => {
    expect(patchEmailFrom({}, 'a@send.x.ca')).toEqual({
      site: { notifications: { email: { provider: 'cloudflare', from: 'a@send.x.ca' } } },
    });
  });
  test('patchCrm merges over the existing block', () => {
    const out = patchCrm(
      { site: { crm: { provider: 'bigin', fieldMap: { a: 'b' } } } },
      { bigin: { dataCenter: 'ca' } },
    );
    expect(out).toEqual({
      site: { crm: { provider: 'bigin', fieldMap: { a: 'b' }, bigin: { dataCenter: 'ca' } } },
    });
  });
});

describe('patchCampaigns', () => {
  test('records an id on one list without touching the others or the slot beside it', () => {
    const out = patchCampaigns(
      {
        site: {
          campaigns: {
            provider: 'google-contacts',
            lists: {
              news: { label: 'News' },
              blog: { label: 'Blog', googleContacts: { group: 'contactGroups/b' } },
            },
          },
        },
      },
      { lists: { news: { googleContacts: { group: 'contactGroups/n' } } } },
    );
    expect(out).toEqual({
      site: {
        campaigns: {
          provider: 'google-contacts',
          lists: {
            news: { label: 'News', googleContacts: { group: 'contactGroups/n' } },
            blog: { label: 'Blog', googleContacts: { group: 'contactGroups/b' } },
          },
        },
      },
    });
  });

  test('adds the block when there is none yet', () => {
    expect(patchCampaigns({}, { provider: 'sendfox' })).toEqual({
      site: { campaigns: { provider: 'sendfox', lists: {} } },
    });
  });
});
