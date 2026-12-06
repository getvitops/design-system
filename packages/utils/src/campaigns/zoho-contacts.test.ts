import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { clearZohoTokenCache } from '../crm/zoho-token.ts';
import { subscribeToZohoContacts, verifyZohoContacts, zohoContactsHost } from './zoho-contacts.ts';

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status });

type Call = { url: string; init?: RequestInit | undefined };

/** A fetch that answers by URL substring (first match wins) and records every call. */
function route(answers: [string, () => Response][]): { fetch: typeof fetch; calls: Call[] } {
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

const org = { dataCenter: 'ca', book: 'org' } as const;
const personal = { dataCenter: 'ca', book: 'personal' } as const;
const creds = { clientId: 'id', clientSecret: 'secret', refreshToken: 'refresh' };
const token = (): [string, () => Response] => [
  'accounts.zohocloud.ca/oauth/v2/token',
  () => json({ access_token: 'tok', expires_in: 3600 }),
];
// Zoho answers an empty search as HTTP 200 with a body status_code of 404.
const emptySearch = (): [string, () => Response] => [
  'contacts?q=',
  () => json({ status_code: 404, resource_name: 'contacts', errors: [{ resource: 'contacts' }] }),
];
const created = (): [string, () => Response] => [
  'contacts?source=',
  () =>
    json({
      status_code: 201,
      resource_name: 'contacts',
      message: 'Contact added successfully',
      contacts: { email_id: 'pat@example.com', contact_id: '1' },
    }),
];
const sub = { email: 'Pat@Example.com', firstName: 'Pat', lastName: 'Lee' };

describe('subscribeToZohoContacts', () => {
  beforeEach(() => clearZohoTokenCache());

  it('creates the contact in the org book with the list labels in the notes', async () => {
    const r = route([token(), emptySearch(), created()]);
    const out = await subscribeToZohoContacts(
      sub,
      ['Waitlist', 'Blog'],
      ['w', 'b'],
      org,
      creds,
      r.fetch,
    );
    expect(out).toEqual([
      { key: 'w', ok: true },
      { key: 'b', ok: true },
    ]);
    const post = r.calls.find(
      (c) => c.init?.method === 'POST' && c.url.includes('contacts?source='),
    )!;
    expect(post.url).toBe(
      'https://contacts.zohocloud.ca/api/v1/accounts/org/contacts?source=vitops',
    );
    const body = JSON.parse(String(post.init!.body)) as { contacts: Record<string, unknown>[] };
    expect(body.contacts[0]).toMatchObject({
      first_name: 'Pat',
      last_name: 'Lee',
      emails: [{ is_primary: true, email_id: 'Pat@Example.com' }],
      notes: 'Signed up on the website: Waitlist, Blog',
    });
  });

  it('uses the Zoho-oauthtoken scheme the live probe confirmed', async () => {
    const r = route([token(), emptySearch(), created()]);
    await subscribeToZohoContacts(sub, ['W'], ['w'], org, creds, r.fetch);
    const api = r.calls.filter((c) => c.url.includes('contacts.zohocloud.ca'));
    for (const c of api)
      expect((c.init!.headers as Record<string, string>)['authorization']).toBe(
        'Zoho-oauthtoken tok',
      );
  });

  it('writes to the personal book under accounts/self', async () => {
    const r = route([token(), emptySearch(), created()]);
    await subscribeToZohoContacts(sub, ['W'], ['w'], personal, creds, r.fetch);
    expect(r.calls.some((c) => c.url.includes('/api/v1/accounts/self/contacts?source='))).toBe(
      true,
    );
    expect(r.calls.some((c) => c.url.includes('/accounts/org/'))).toBe(false);
  });

  it('treats the empty-search body 404 as "not there yet", not as a failure', async () => {
    const r = route([token(), emptySearch(), created()]);
    const out = await subscribeToZohoContacts(sub, ['W'], ['w'], org, creds, r.fetch);
    expect(out).toEqual([{ key: 'w', ok: true }]);
  });

  it('leaves an address already in the book alone, matching case-insensitively', async () => {
    const r = route([
      token(),
      [
        'contacts?q=',
        () =>
          json({
            status_code: 200,
            contacts: [{ contact_id: '9', emails: [{ email_id: 'pat@example.com' }] }],
          }),
      ],
    ]);
    const out = await subscribeToZohoContacts(sub, ['W'], ['w'], org, creds, r.fetch);
    expect(out).toEqual([{ key: 'w', ok: true }]);
    expect(
      r.calls.some((c) => c.init?.method === 'POST' && c.url.includes('contacts?source=')),
    ).toBe(false);
  });

  it('does not treat a search hit on a different address as a match', async () => {
    const r = route([
      token(),
      [
        'contacts?q=',
        () =>
          json({
            status_code: 200,
            contacts: [{ contact_id: '9', emails: [{ email_id: 'patrick@example.com' }] }],
          }),
      ],
      created(),
    ]);
    await subscribeToZohoContacts(sub, ['W'], ['w'], org, creds, r.fetch);
    expect(r.calls.some((c) => c.url.includes('contacts?source='))).toBe(true);
  });

  it('judges success on the body: HTTP 200 with status_code 400 is a failure', async () => {
    const r = route([
      token(),
      emptySearch(),
      [
        'contacts?source=',
        () =>
          json({
            status_code: 400,
            message: 'Please enter a valid Categories',
            errors: [{ code: 'PATTERN_NOT_MATCHED' }],
          }),
      ],
    ]);
    const out = await subscribeToZohoContacts(sub, ['W'], ['w'], org, creds, r.fetch);
    expect(out[0]).toMatchObject({ key: 'w', ok: false });
    expect(out[0]!.reason).toContain('PATTERN_NOT_MATCHED');
  });

  it('still creates the contact when the search request fails', async () => {
    const r = route([token(), ['contacts?q=', () => json({ error: 'x' }, 500)], created()]);
    const out = await subscribeToZohoContacts(sub, ['W'], ['w'], org, creds, r.fetch);
    expect(out).toEqual([{ key: 'w', ok: true }]);
  });

  it('falls back to the address local part when the form gave no name', async () => {
    const r = route([token(), emptySearch(), created()]);
    await subscribeToZohoContacts({ email: 'pat@example.com' }, ['W'], ['w'], org, creds, r.fetch);
    const post = r.calls.find((c) => c.url.includes('contacts?source='))!;
    expect(JSON.parse(String(post.init!.body)).contacts[0].first_name).toBe('pat');
  });

  it('fails every list when the token exchange fails', async () => {
    const r = route([['accounts.zohocloud.ca', () => json({ error: 'invalid_client' }, 400)]]);
    const out = await subscribeToZohoContacts(sub, ['W'], ['w'], org, creds, r.fetch);
    expect(out[0]!.reason).toContain('token exchange failed');
  });
});

describe('zohoContactsHost / verifyZohoContacts', () => {
  beforeEach(() => clearZohoTokenCache());

  it('maps the two verified data centres', () => {
    expect(zohoContactsHost('com')).toBe('contacts.zoho.com');
    expect(zohoContactsHost('ca')).toBe('contacts.zohocloud.ca');
  });

  it('accepts an empty book (body 404) and rejects a body error', async () => {
    const ok = route([
      token(),
      ['contacts?per_page=1', () => json({ status_code: 404, errors: [{ resource: 'contacts' }] })],
    ]);
    await expect(verifyZohoContacts(org, creds, ok.fetch)).resolves.toBeUndefined();

    clearZohoTokenCache();
    const bad = route([
      token(),
      ['contacts?per_page=1', () => json({ status_code: 500, errors: [{ code: 'OOPS' }] })],
    ]);
    await expect(verifyZohoContacts(org, creds, bad.fetch)).rejects.toThrow('OOPS');
  });
});
