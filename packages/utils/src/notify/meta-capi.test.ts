/**
 * Meta Conversions API plan, body and executor. Asserts what is sent per Meta's published reference;
 * acceptance is the live Test events check the module names.
 */
import { describe, expect, it } from 'vite-plus/test';
import {
  buildMetaBody,
  describeMetaResult,
  fbcFromClickId,
  metaEventName,
  planMetaUpload,
  sendMetaConversion,
  type MetaPlanInput,
} from './meta-capi.ts';
import { sha256Hex } from './hash.ts';
import type { ConversionEvent } from '../tracking/types.ts';

const event = (over: Partial<ConversionEvent> = {}): ConversionEvent => ({
  type: 'form',
  formData: {
    first_name: 'Ada',
    last_name: 'Lovelace',
    email: 'Ada@Example.com',
    phone: '613-555-0100',
  },
  tracking: { fbclid: 'AbC123', ts: 1_700_000_000_000 },
  userAgent: 'UA/1',
  ip: '203.0.113.9',
  at: 1_800_000_000_500,
  ...over,
});

const planIn = (over: Partial<MetaPlanInput> = {}): MetaPlanInput => ({
  event: event(),
  config: { pixelId: '555', reporting: 'server' },
  hasCredentials: true,
  consent: 'granted',
  ...over,
});

describe('planMetaUpload', () => {
  it('enables with identifiers on an explicit grant', () => {
    expect(planMetaUpload(planIn())).toEqual({ enabled: true, sendIdentifiers: true });
  });
  it('enables without identifiers when never asked', () => {
    expect(planMetaUpload(planIn({ consent: 'unasked' }))).toEqual({
      enabled: true,
      sendIdentifiers: false,
    });
  });
  it.each([
    [
      'client reporting',
      { config: { pixelId: '1', reporting: 'client' as const } },
      'not-server-reporting',
    ],
    ['no pixel', { config: { reporting: 'server' as const } }, 'no-pixel'],
    ['declined', { consent: 'declined' as const }, 'consent-declined'],
    ['no credentials', { hasCredentials: false }, 'no-credentials'],
    ['no user agent', { event: event({ userAgent: undefined }) }, 'no-user-agent'],
    ['no match keys', { event: event({ tracking: null, formData: undefined }) }, 'no-match-keys'],
  ])('skips for %s', (_n, over, kind) => {
    const plan = planMetaUpload(planIn(over as Partial<MetaPlanInput>));
    expect(plan).toMatchObject({ enabled: false, skipKind: kind });
  });
  it('does not send identifiers alone unless granted', () => {
    const bare = { event: event({ tracking: null }) };
    expect(planMetaUpload(planIn(bare)).enabled).toBe(true);
    expect(planMetaUpload(planIn({ ...bare, consent: 'unasked' })).enabled).toBe(false);
  });
  it('accepts an _fbp cookie as a match key for an unasked visitor', () => {
    const plan = planMetaUpload(
      planIn({ event: event({ tracking: null }), consent: 'unasked', fbp: 'fb.1.1.2' }),
    );
    expect(plan.enabled).toBe(true);
  });
});

describe('buildMetaBody', () => {
  const base = { pixelId: '555', event: event(), sendIdentifiers: true };

  it('builds a Lead with hashed identifiers, fbc from the fbclid, and raw ip/user agent', async () => {
    const body = (await buildMetaBody({
      ...base,
      pageUri: 'https://x.ca/c',
      eventId: 'E1',
    })) as any;
    const e = body.data[0];
    expect(e).toMatchObject({
      event_name: 'Lead',
      event_time: 1_800_000_000,
      action_source: 'website',
      event_source_url: 'https://x.ca/c',
      event_id: 'E1',
    });
    expect(e.user_data.em).toEqual([await sha256Hex('ada@example.com')]);
    expect(e.user_data.ph).toEqual([await sha256Hex('16135550100')]);
    expect(e.user_data.fn).toEqual([await sha256Hex('ada')]);
    expect(e.user_data.ln).toEqual([await sha256Hex('lovelace')]);
    expect(e.user_data.fbc).toBe('fb.1.1700000000000.AbC123');
    expect(e.user_data.client_ip_address).toBe('203.0.113.9');
    expect(e.user_data.client_user_agent).toBe('UA/1');
    expect(JSON.stringify(body)).not.toContain('ada@example.com');
  });

  it('omits every hashed field when identifiers are not allowed', async () => {
    const u = ((await buildMetaBody({ ...base, sendIdentifiers: false })) as any).data[0].user_data;
    expect(u.em).toBeUndefined();
    expect(u.ph).toBeUndefined();
    expect(u.fbc).toBeDefined();
  });

  it('prefers a real _fbc cookie, passes _fbp, and carries the test code', async () => {
    const body = (await buildMetaBody({
      ...base,
      fbc: 'fb.1.9.REAL',
      fbp: 'fb.1.8.7',
      testEventCode: 'TEST1',
    })) as any;
    expect(body.data[0].user_data.fbc).toBe('fb.1.9.REAL');
    expect(body.data[0].user_data.fbp).toBe('fb.1.8.7');
    expect(body.test_event_code).toBe('TEST1');
  });

  it('names a tap on a number or email link Contact', () => {
    expect(metaEventName('call')).toBe('Contact');
    expect(metaEventName('email')).toBe('Contact');
    expect(fbcFromClickId('Xy', 5)).toBe('fb.1.5.Xy');
  });
});

describe('sendMetaConversion', () => {
  const input = { pixelId: '555', event: event(), sendIdentifiers: false };
  const creds = { accessToken: 'SECRET TOKEN' };
  const res = (status: number, body: unknown = {}) =>
    new Response(JSON.stringify(body), { status });

  it('posts to the pixel events endpoint with the token as a query parameter', async () => {
    let url = '';
    const out = await sendMetaConversion(input, creds, (async (u: string) => {
      url = u;
      return res(200, { events_received: 1 });
    }) as any);
    expect(out).toEqual({ ok: true });
    expect(url).toBe('https://graph.facebook.com/v27.0/555/events?access_token=SECRET%20TOKEN');
  });

  it('fails on an HTTP error with Meta’s message, and never quotes the token', async () => {
    const out = await sendMetaConversion(input, creds, (async () =>
      res(400, { error: { message: 'Invalid parameter' } })) as any);
    expect(out).toMatchObject({ ok: false, code: '400' });
    expect(out.reason).toContain('Invalid parameter');
    expect(out.reason).not.toContain('SECRET');
  });

  it('does not leak the token from a network error that quotes the url', async () => {
    const out = await sendMetaConversion(input, creds, (async (u: string) => {
      throw new Error(`failed ${u}`);
    }) as any);
    expect(out.ok).toBe(false);
    expect(out.reason).not.toContain('SECRET');
  });

  it('treats events_received: 0 as a failure', async () => {
    const out = await sendMetaConversion(input, creds, (async () =>
      res(200, { events_received: 0 })) as any);
    expect(out.ok).toBe(false);
  });

  it('describes outcomes', () => {
    expect(describeMetaResult(null)).toBeNull();
    expect(describeMetaResult({ ok: true })).toContain('Reported to Meta');
    expect(describeMetaResult({ ok: false, reason: 'x' })).toContain('⚠');
  });
});
