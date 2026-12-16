import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { clearGoogleContactsTokenCache, subscribeToGoogleContacts } from './google-contacts.ts';
import { clearMicrosoft365TokenCache, subscribeToMicrosoft365 } from './microsoft-365.ts';
import { describeCampaignsResult } from './index.ts';
import { missingLists } from './lists.ts';
import type { CampaignsConfig } from './types.ts';

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status });

type Call = { url: string; init?: RequestInit | undefined };

/** A fetch that answers by URL substring, in order, and records every call. */
function route(answers: [string, () => Response][]): {
  fetch: typeof fetch;
  calls: Call[];
} {
  const calls: Call[] = [];
  const impl = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    calls.push({ url, init });
    const hit = answers.find(([needle]) => url.includes(needle));
    if (!hit) throw new Error(`unexpected request: ${url}`);
    return hit[1]();
  });
  return { fetch: impl as unknown as typeof fetch, calls };
}

const google = { clientId: 'id', clientSecret: 'secret', refreshToken: 'refresh' };
const subscriber = { email: 'Pat@Example.com', firstName: 'Pat', lastName: 'Lee' };

describe('subscribeToGoogleContacts', () => {
  beforeEach(() => clearGoogleContactsTokenCache());

  it('creates the contact, then joins each group', async () => {
    const r = route([
      ['oauth2.googleapis.com/token', () => json({ access_token: 'tok', expires_in: 3600 })],
      ['people:searchContacts', () => json({ results: [] })],
      ['people:createContact', () => json({ resourceName: 'people/c1' })],
      ['members:modify', () => json({})],
    ]);
    const out = await subscribeToGoogleContacts(
      subscriber,
      ['contactGroups/a', 'contactGroups/b'],
      ['news', 'blog'],
      google,
      r.fetch,
    );
    expect(out).toEqual([
      { key: 'news', ok: true },
      { key: 'blog', ok: true },
    ]);
    const modify = r.calls.filter((c) => c.url.includes('members:modify'));
    expect(modify.map((c) => c.url)).toEqual([
      'https://people.googleapis.com/v1/contactGroups/a/members:modify',
      'https://people.googleapis.com/v1/contactGroups/b/members:modify',
    ]);
    expect(JSON.parse(String(modify[0]!.init!.body))).toEqual({
      resourceNamesToAdd: ['people/c1'],
    });
  });

  it('warms the search cache before searching', async () => {
    const r = route([
      ['oauth2.googleapis.com/token', () => json({ access_token: 'tok' })],
      ['people:searchContacts', () => json({ results: [] })],
      ['people:createContact', () => json({ resourceName: 'people/c1' })],
      ['members:modify', () => json({})],
    ]);
    await subscribeToGoogleContacts(subscriber, ['contactGroups/a'], ['news'], google, r.fetch);
    const searches = r.calls.filter((c) => c.url.includes('people:searchContacts'));
    expect(searches[0]!.url).toContain('query=&');
    expect(searches[1]!.url).toContain('query=Pat%40Example.com');
  });

  it('reuses an existing contact, matching the address case-insensitively', async () => {
    const r = route([
      ['oauth2.googleapis.com/token', () => json({ access_token: 'tok' })],
      [
        'people:searchContacts',
        () =>
          json({
            results: [
              {
                person: {
                  resourceName: 'people/old',
                  emailAddresses: [{ value: 'pat@example.com' }],
                },
              },
            ],
          }),
      ],
      ['members:modify', () => json({})],
    ]);
    const out = await subscribeToGoogleContacts(
      subscriber,
      ['contactGroups/a'],
      ['news'],
      google,
      r.fetch,
    );
    expect(out).toEqual([{ key: 'news', ok: true }]);
    expect(r.calls.some((c) => c.url.includes('createContact'))).toBe(false);
  });

  it('still creates the contact when the search fails — a duplicate beats a lost signup', async () => {
    const r = route([
      ['oauth2.googleapis.com/token', () => json({ access_token: 'tok' })],
      ['people:searchContacts', () => json({ error: 'nope' }, 500)],
      ['people:createContact', () => json({ resourceName: 'people/c1' })],
      ['members:modify', () => json({})],
    ]);
    const out = await subscribeToGoogleContacts(
      subscriber,
      ['contactGroups/a'],
      ['news'],
      google,
      r.fetch,
    );
    expect(out).toEqual([{ key: 'news', ok: true }]);
  });

  it('reports a partial failure per list', async () => {
    let n = 0;
    const r = route([
      ['oauth2.googleapis.com/token', () => json({ access_token: 'tok' })],
      ['people:searchContacts', () => json({ results: [] })],
      ['people:createContact', () => json({ resourceName: 'people/c1' })],
      ['members:modify', () => (n++ === 0 ? json({}) : json({ error: 'gone' }, 404))],
    ]);
    const out = await subscribeToGoogleContacts(
      subscriber,
      ['contactGroups/a', 'contactGroups/b'],
      ['news', 'blog'],
      google,
      r.fetch,
    );
    expect(out[0]).toEqual({ key: 'news', ok: true });
    expect(out[1]).toMatchObject({ key: 'blog', ok: false });
    expect(out[1]!.reason).toContain('404');
  });

  it('fails every list when the token exchange fails', async () => {
    const r = route([['oauth2.googleapis.com/token', () => json({ error: 'invalid_grant' }, 400)]]);
    const out = await subscribeToGoogleContacts(
      subscriber,
      ['contactGroups/a'],
      ['news'],
      google,
      r.fetch,
    );
    expect(out[0]).toMatchObject({ key: 'news', ok: false });
    expect(out[0]!.reason).toContain('token exchange failed');
  });

  it('refuses a group name that is not a contactGroups resource, never putting it in a URL', async () => {
    const r = route([
      ['oauth2.googleapis.com/token', () => json({ access_token: 'tok' })],
      ['people:searchContacts', () => json({ results: [] })],
      ['people:createContact', () => json({ resourceName: 'people/c1' })],
    ]);
    const out = await subscribeToGoogleContacts(
      subscriber,
      ['../../people/me'],
      ['news'],
      google,
      r.fetch,
    );
    expect(out[0]).toMatchObject({ key: 'news', ok: false });
    expect(r.calls.some((c) => c.url.includes('members:modify'))).toBe(false);
  });

  it('caches the access token across calls', async () => {
    const r = route([
      ['oauth2.googleapis.com/token', () => json({ access_token: 'tok', expires_in: 3600 })],
      ['people:searchContacts', () => json({ results: [] })],
      ['people:createContact', () => json({ resourceName: 'people/c1' })],
      ['members:modify', () => json({})],
    ]);
    await subscribeToGoogleContacts(subscriber, ['contactGroups/a'], ['n'], google, r.fetch);
    await subscribeToGoogleContacts(subscriber, ['contactGroups/a'], ['n'], google, r.fetch);
    expect(r.calls.filter((c) => c.url.includes('oauth2.googleapis.com')).length).toBe(1);
  });
});

const m365Config = { tenantId: 'acme.onmicrosoft.com', mailbox: 'news@acme.example' };
const m365 = { clientId: 'id', clientSecret: 'secret' };

describe('subscribeToMicrosoft365', () => {
  beforeEach(() => clearMicrosoft365TokenCache());

  it('creates the contact in each folder of the configured mailbox', async () => {
    const r = route([
      ['login.microsoftonline.com', () => json({ access_token: 'tok', expires_in: 3600 })],
      ['$filter', () => json({ value: [] })],
      ['/contacts', () => json({ id: 'x' }, 201)],
    ]);
    const out = await subscribeToMicrosoft365(
      subscriber,
      ['AAMk=', 'BBMk='],
      ['news', 'blog'],
      m365Config,
      m365,
      r.fetch,
    );
    expect(out).toEqual([
      { key: 'news', ok: true },
      { key: 'blog', ok: true },
    ]);
    const posts = r.calls.filter((c) => c.init?.method === 'POST' && c.url.includes('/contacts'));
    expect(posts.map((c) => c.url)).toEqual([
      'https://graph.microsoft.com/v1.0/users/news%40acme.example/contactFolders/AAMk=/contacts',
      'https://graph.microsoft.com/v1.0/users/news%40acme.example/contactFolders/BBMk=/contacts',
    ]);
    expect(JSON.parse(String(posts[0]!.init!.body))).toMatchObject({
      givenName: 'Pat',
      surname: 'Lee',
      emailAddresses: [{ address: 'Pat@Example.com', name: 'Pat Lee' }],
    });
  });

  it('requests an app-only token for the configured tenant', async () => {
    const r = route([
      ['login.microsoftonline.com', () => json({ access_token: 'tok' })],
      ['$filter', () => json({ value: [] })],
      ['/contacts', () => json({}, 201)],
    ]);
    await subscribeToMicrosoft365(subscriber, ['AAMk='], ['n'], m365Config, m365, r.fetch);
    const token = r.calls[0]!;
    expect(token.url).toBe(
      'https://login.microsoftonline.com/acme.onmicrosoft.com/oauth2/v2.0/token',
    );
    expect(String(token.init!.body)).toContain('grant_type=client_credentials');
    expect(String(token.init!.body)).toContain(
      'scope=https%3A%2F%2Fgraph.microsoft.com%2F.default',
    );
  });

  it('skips the create when the folder already holds the address', async () => {
    const r = route([
      ['login.microsoftonline.com', () => json({ access_token: 'tok' })],
      ['$filter', () => json({ value: [{ id: 'existing' }] })],
    ]);
    const out = await subscribeToMicrosoft365(
      subscriber,
      ['AAMk='],
      ['news'],
      m365Config,
      m365,
      r.fetch,
    );
    expect(out).toEqual([{ key: 'news', ok: true }]);
    expect(r.calls.some((c) => c.init?.method === 'POST' && c.url.includes('/contacts'))).toBe(
      false,
    );
  });

  it('creates anyway when Graph rejects the dedupe filter', async () => {
    const r = route([
      ['login.microsoftonline.com', () => json({ access_token: 'tok' })],
      ['$filter', () => json({ error: { code: 'ErrorInvalidProperty' } }, 400)],
      ['/contacts', () => json({}, 201)],
    ]);
    const out = await subscribeToMicrosoft365(
      subscriber,
      ['AAMk='],
      ['news'],
      m365Config,
      m365,
      r.fetch,
    );
    expect(out).toEqual([{ key: 'news', ok: true }]);
  });

  it('creates anyway when the dedupe lookup itself throws (network failure, timeout)', async () => {
    const r = route([
      ['login.microsoftonline.com', () => json({ access_token: 'tok' })],
      [
        '$filter',
        () => {
          throw new TypeError('fetch failed');
        },
      ],
      ['/contacts', () => json({}, 201)],
    ]);
    const out = await subscribeToMicrosoft365(
      subscriber,
      ['AAMk='],
      ['news'],
      m365Config,
      m365,
      r.fetch,
    );
    expect(out).toEqual([{ key: 'news', ok: true }]);
    expect(r.calls.some((c) => c.init?.method === 'POST' && c.url.includes('/contacts'))).toBe(
      true,
    );
  });

  it('escapes a quote in the address inside the filter', async () => {
    const r = route([
      ['login.microsoftonline.com', () => json({ access_token: 'tok' })],
      ['$filter', () => json({ value: [] })],
      ['/contacts', () => json({}, 201)],
    ]);
    await subscribeToMicrosoft365(
      { email: "o'neil@example.com" },
      ['AAMk='],
      ['n'],
      m365Config,
      m365,
      r.fetch,
    );
    const lookup = r.calls.find((c) => c.url.includes('$filter'))!;
    expect(decodeURIComponent(lookup.url)).toContain("o''neil@example.com");
  });

  it('explains a 403 as a consent or mailbox-policy problem', async () => {
    const r = route([
      ['login.microsoftonline.com', () => json({ access_token: 'tok' })],
      ['$filter', () => json({ value: [] })],
      ['/contacts', () => json({ error: 'denied' }, 403)],
    ]);
    const out = await subscribeToMicrosoft365(
      subscriber,
      ['AAMk='],
      ['news'],
      m365Config,
      m365,
      r.fetch,
    );
    expect(out[0]).toMatchObject({ key: 'news', ok: false });
    expect(out[0]!.reason).toContain('Contacts.ReadWrite');
  });

  it('refuses a folder id that is not a plain id, never putting it in a URL', async () => {
    const r = route([['login.microsoftonline.com', () => json({ access_token: 'tok' })]]);
    const out = await subscribeToMicrosoft365(
      subscriber,
      ['../me/contacts'],
      ['news'],
      m365Config,
      m365,
      r.fetch,
    );
    expect(out[0]).toMatchObject({ key: 'news', ok: false });
    expect(r.calls.length).toBe(1);
  });

  it('fails every list when the token exchange fails', async () => {
    const r = route([['login.microsoftonline.com', () => json({ error: 'invalid_client' }, 401)]]);
    const out = await subscribeToMicrosoft365(
      subscriber,
      ['AAMk='],
      ['news'],
      m365Config,
      m365,
      r.fetch,
    );
    expect(out[0]!.reason).toContain('token exchange failed');
  });
});

describe('contact-list providers in the shared surface', () => {
  it('adds the CASL manual-unsubscribe notice to the notification line', () => {
    const line = describeCampaignsResult({
      ok: true,
      provider: 'google-contacts',
      lists: [{ key: 'news', ok: true }],
      consent: { at: Date.UTC(2026, 0, 1), pageUri: 'https://acme.example/' },
    });
    expect(line).toContain('Added to news on Google Contacts');
    expect(line).toContain('unsubscribe requests must be honoured by hand');
  });

  it('does not add the notice for a real campaign tool', () => {
    const line = describeCampaignsResult({
      ok: true,
      provider: 'sendfox',
      lists: [{ key: 'news', ok: true }],
    });
    expect(line).toContain('Subscribed to news on SendFox');
    expect(line).not.toContain('by hand');
  });

  it('checks configured ids against the live set for the new providers', () => {
    const config = {
      provider: 'google-contacts',
      lists: {
        news: { label: 'News', googleContacts: { group: 'contactGroups/a' } },
        blog: { label: 'Blog', googleContacts: { group: 'contactGroups/gone' } },
      },
    } as CampaignsConfig;
    const problems = missingLists(config, [{ id: 'contactGroups/a', name: 'News' }]);
    expect(problems.map((p) => p.key)).toEqual(['blog']);
  });
});
