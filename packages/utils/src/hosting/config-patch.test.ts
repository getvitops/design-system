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
  // `EnvironmentSchema` requires `url`, so an environment this creates must carry one or the
  // config stops validating after `setup hosting`.
  test('creates the environment when absent, with url so it still validates', () => {
    expect(patchDefaultUrl({}, 'https://a.t.workers.dev')).toEqual({
      site: {
        environments: {
          production: { url: 'https://a.t.workers.dev', defaultUrl: 'https://a.t.workers.dev' },
        },
      },
    });
  });
  test('fills a missing or empty url and keeps the other keys', () => {
    const out = patchDefaultUrl(
      { site: { environments: { production: { url: '', robots: 'noindex' } } } },
      'https://a.t.workers.dev',
    );
    expect(out).toEqual({
      site: {
        environments: {
          production: {
            url: 'https://a.t.workers.dev',
            robots: 'noindex',
            defaultUrl: 'https://a.t.workers.dev',
          },
        },
      },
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

  /** The D1 entry of a `wrangler.jsonc`, its last member line given. */
  const withLast = (last: string) => `{
  "d1_databases": [
    {
      "binding": "DB",
${last}
    },
  ],
}`;
  /** Strip comments (outside strings) and trailing commas: what a JSONC parser accepts. */
  const parseJsonc = (text: string): unknown =>
    JSON.parse(
      text
        .replace(/("(?:[^"\\]|\\.)*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//g, (m, str) => str ?? '')
        .replace(/,(\s*[}\]])/g, '$1'),
    );
  const d1 = (text: string) =>
    (parseJsonc(text) as { d1_databases: Record<string, string>[] }).d1_databases[0];

  test('puts the separator before a trailing line comment, not inside it', () => {
    const r = setDatabaseId(withLast('      "database_name": "acme" // production database'), id);
    expect(r.source).toContain('"database_name": "acme", // production database\n');
    expect(d1(r.source)).toEqual({ binding: 'DB', database_name: 'acme', database_id: id });
  });
  test('keeps an existing comma before a trailing comment', () => {
    const r = setDatabaseId(withLast('      "database_name": "acme", // production'), id);
    expect(r.source).toContain('"database_name": "acme", // production\n');
    expect(d1(r.source)).toEqual({ binding: 'DB', database_name: 'acme', database_id: id });
  });
  test('looks past a comment on its own line after the last member', () => {
    const r = setDatabaseId(
      withLast('      "database_name": "acme"\n      // the shared database'),
      id,
    );
    expect(r.source).toContain('"database_name": "acme",\n      // the shared database');
    expect(d1(r.source)).toEqual({ binding: 'DB', database_name: 'acme', database_id: id });
  });
  test('does not mistake a // inside a string for a comment', () => {
    const r = setDatabaseId(withLast('      "migrations_dir": "https://x.example/m"'), id);
    expect(d1(r.source)).toEqual({
      binding: 'DB',
      migrations_dir: 'https://x.example/m',
      database_id: id,
    });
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
