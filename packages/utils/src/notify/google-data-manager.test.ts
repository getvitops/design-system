/**
 * `events:ingest` request assembly and the failure paths. Asserts what the code sends, per Google's
 * published reference; whether Google accepts it is the live `validateOnly` check the module names.
 */
import { describe, expect, it } from 'vite-plus/test';
import {
  buildIngestBody,
  ingestGoogleConversion,
  normaliseEmailForGoogle,
  sha256Hex,
  toE164,
  type GoogleConversionInput,
} from './google-data-manager.ts';

const creds = { oauth: { clientId: 'i', clientSecret: 's', refreshToken: 'r' } };
const res = (status: number, body: unknown = {}) =>
  new Response(typeof body === 'string' ? body : JSON.stringify(body), { status });
const stub = (fn: (url: string, init?: RequestInit) => Response) =>
  (async (url: string | URL | Request, init?: RequestInit) =>
    String(url).includes('oauth2.googleapis.com')
      ? res(200, { access_token: 'ya29' })
      : fn(String(url), init)) as unknown as typeof fetch;

const base: GoogleConversionInput = {
  customerId: '123-456-7890',
  conversionActionId: '999',
  at: Date.UTC(2026, 11, 6, 15, 7, 1),
  consentGranted: false,
};

describe('normalisation', () => {
  it('lowercases and trims an email', () => {
    expect(normaliseEmailForGoogle('  Ada@Example.COM ')).toBe('ada@example.com');
  });
  it('drops dots and +tag for Gmail only', () => {
    expect(normaliseEmailForGoogle('A.da+x@gmail.com')).toBe('ada@gmail.com');
    expect(normaliseEmailForGoogle('a.da+x@example.com')).toBe('a.da+x@example.com');
  });
  it('rejects a malformed email', () => {
    expect(normaliseEmailForGoogle('nope')).toBeUndefined();
  });
  it('formats North American numbers as E.164', () => {
    expect(toE164('(613) 555-0100')).toBe('+16135550100');
    expect(toE164('1 613 555 0100')).toBe('+16135550100');
    expect(toE164('+44 20 7946 0958')).toBe('+442079460958');
  });
  it('does not guess at an unparseable number', () => {
    expect(toE164('555-0100')).toBeUndefined();
  });
  it('hashes to lowercase hex SHA-256', async () => {
    expect(await sha256Hex('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
  });
});

describe('buildIngestBody', () => {
  it('builds a click-id-only event with no consent claim and no user data', async () => {
    const body = (await buildIngestBody({
      ...base,
      clickId: { param: 'gclid', value: 'G1' },
    })) as any;
    expect(body.destinations[0]).toEqual({
      reference: 'd0',
      operatingAccount: { accountType: 'GOOGLE_ADS', accountId: '1234567890' },
      productDestinationId: '999',
    });
    expect(body.encoding).toBe('HEX');
    expect(body.consent).toBeUndefined();
    expect(body.events[0]).toMatchObject({
      destinationReferences: ['d0'],
      eventTimestamp: '2026-12-06T15:07:01.000Z',
      eventSource: 'WEB',
      adIdentifiers: { gclid: 'G1' },
    });
    expect(body.events[0].userData).toBeUndefined();
  });

  it('hashes identifiers and states consent when granted', async () => {
    const body = (await buildIngestBody({
      ...base,
      consentGranted: true,
      email: 'Ada@Example.com',
      phone: '613-555-0100',
    })) as any;
    expect(body.consent).toEqual({ adUserData: 'CONSENT_GRANTED' });
    expect(body.events[0].userData.userIdentifiers).toEqual([
      { emailAddress: await sha256Hex('ada@example.com') },
      { phoneNumber: await sha256Hex('+16135550100') },
    ]);
    expect(JSON.stringify(body)).not.toContain('ada@example.com');
  });

  it('never hashes identifiers when consent is not granted', async () => {
    const body = (await buildIngestBody({ ...base, email: 'ada@example.com' })) as any;
    expect(body.events[0].userData).toBeUndefined();
  });

  it('adds a login account, a resource-name action, value and transaction id', async () => {
    const body = (await buildIngestBody(
      {
        ...base,
        conversionActionId: 'customers/1/conversionActions/42',
        clickId: { param: 'wbraid', value: 'W' },
        conversionValue: 30.03,
        currencyCode: 'CAD',
        transactionId: 'T1',
        validateOnly: true,
      },
      '987-654-3210',
    )) as any;
    expect(body.destinations[0].loginAccount).toEqual({
      accountType: 'GOOGLE_ADS',
      accountId: '9876543210',
    });
    expect(body.destinations[0].productDestinationId).toBe('42');
    expect(body.events[0]).toMatchObject({
      adIdentifiers: { wbraid: 'W' },
      conversionValue: 30.03,
      currency: 'CAD',
      transactionId: 'T1',
    });
    expect(body.validateOnly).toBe(true);
  });
});

describe('ingestGoogleConversion', () => {
  it('posts to events:ingest with a bearer token and no developer-token header', async () => {
    let seen: { url: string; init: RequestInit | undefined } | undefined;
    const out = await ingestGoogleConversion(
      { ...base, clickId: { param: 'gclid', value: 'G1' } },
      creds,
      stub((url, init) => {
        seen = { url, init };
        return res(200, { requestId: 'r' });
      }),
    );
    expect(out).toEqual({ ok: true });
    expect(seen!.url).toBe('https://datamanager.googleapis.com/v1/events:ingest');
    const headers = seen!.init!.headers as Record<string, string>;
    expect(headers['authorization']).toBe('Bearer ya29');
    expect(Object.keys(headers).map((k) => k.toLowerCase())).not.toContain('developer-token');
  });

  it('refuses without calling Google when there is nothing to attribute to', async () => {
    let called = false;
    const out = await ingestGoogleConversion(
      { ...base, email: 'ada@example.com' },
      creds,
      stub(() => {
        called = true;
        return res(200);
      }),
    );
    expect(out.ok).toBe(false);
    expect(called).toBe(false);
  });

  it('returns a failure for an HTTP error, a token failure and a network error', async () => {
    const input = { ...base, clickId: { param: 'gclid', value: 'G1' } };
    const http = await ingestGoogleConversion(
      input,
      creds,
      stub(() => res(403, 'denied')),
    );
    expect(http).toMatchObject({ ok: false, code: '403' });
    const tok = await ingestGoogleConversion(input, creds, (async () => res(400, 'bad')) as any);
    expect(tok.ok).toBe(false);
    const net = await ingestGoogleConversion(input, creds, (async (u: any) => {
      if (String(u).includes('oauth2')) return res(200, { access_token: 't' });
      throw new Error('offline');
    }) as any);
    expect(net.reason).toContain('offline');
  });
});
