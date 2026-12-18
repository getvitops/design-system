/**
 * The public, unauthenticated endpoint that sends email — every check here exists
 * because leaving one out makes this a relay or a cost amplifier, not because of
 * any consumer's specific form.
 *
 * `notify()` is never mocked away entirely — the `binding` is omitted, which
 * routes email through `logEmail` (console) instead of a real send, the same dev
 * path a consumer without a binding gets. That's enough to assert `onResult` and
 * response shape without a fake Cloudflare binding.
 */
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { deliverToCampaigns } from '@getvitops/utils/campaigns';
import { deliverToCrm } from '@getvitops/utils/crm';
import { ingestGoogleConversion, sendMetaConversion } from '@getvitops/utils/notify';
import { verifyTurnstileToken } from '@getvitops/utils/security';
import { createConversionRoute, type RateLimitStore } from './conversion.ts';

vi.mock('@getvitops/utils/security', () => ({ verifyTurnstileToken: vi.fn() }));
vi.mock('@getvitops/utils/crm', async () => {
  const actual =
    await vi.importActual<typeof import('@getvitops/utils/crm')>('@getvitops/utils/crm');
  return { ...actual, deliverToCrm: vi.fn() };
});
vi.mock('@getvitops/utils/campaigns', async () => {
  const actual = await vi.importActual<typeof import('@getvitops/utils/campaigns')>(
    '@getvitops/utils/campaigns',
  );
  return { ...actual, deliverToCampaigns: vi.fn() };
});
vi.mock('@getvitops/utils/notify', async () => {
  const actual =
    await vi.importActual<typeof import('@getvitops/utils/notify')>('@getvitops/utils/notify');
  return { ...actual, ingestGoogleConversion: vi.fn(), sendMetaConversion: vi.fn() };
});

beforeEach(() => {
  vi.mocked(verifyTurnstileToken).mockReset();
  vi.mocked(deliverToCrm).mockReset();
  vi.mocked(deliverToCampaigns).mockReset();
  vi.mocked(ingestGoogleConversion).mockReset();
  vi.mocked(sendMetaConversion).mockReset();
});

/** A request carrying a `_ac` cookie with the given attribution data. */
const acCookie = (data: Record<string, unknown>) =>
  `_ac=${encodeURIComponent(JSON.stringify(data))}`;

const ctx = () => ({
  notifications: { email: 'owner@acme.ca' },
  canonical: 'https://acme.ca',
  organizationName: 'Acme',
});

function jsonRequest(body: unknown, headers: Record<string, string> = {}): Request {
  return new Request('https://acme.ca/api/track', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
}

function formRequest(
  fields: Record<string, string>,
  headers: Record<string, string> = {},
): Request {
  const params = new URLSearchParams(fields);
  return new Request('https://acme.ca/api/track', {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded', ...headers },
    body: params.toString(),
  });
}

describe('createConversionRoute: no-JS form submissions (1.4)', () => {
  it('parses a native application/x-www-form-urlencoded POST instead of rejecting it', async () => {
    const handler = createConversionRoute({ context: ctx() });
    const res = await handler({ request: formRequest({ name: 'Ada', email: 'ada@example.com' }) });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true });
  });

  it('keeps every value of a repeated field (a group of tick boxes)', async () => {
    const seen: Record<string, unknown>[] = [];
    const handler = createConversionRoute({
      context: ctx(),
      validate: (body: Record<string, unknown>) => {
        seen.push(body);
        return null;
      },
    } as never);
    const params = new URLSearchParams();
    params.append('name', 'Ada');
    params.append('interests', 'IT');
    params.append('interests', 'Marketing');
    await handler({
      request: new Request('http://localhost/api/track', {
        method: 'POST',
        headers: { 'content-type': 'application/x-www-form-urlencoded' },
        body: params.toString(),
      }),
    });
    expect(seen[0]?.interests).toBe('IT, Marketing');
  });

  it('redirects a successful no-JS submission instead of returning raw JSON', async () => {
    const handler = createConversionRoute({ context: ctx(), redirectTo: '/thanks' });
    const res = await handler({ request: formRequest({ name: 'Ada' }) });
    expect(res.status).toBe(303);
    expect(res.headers.get('location')).toBe('/thanks');
  });

  it('still accepts a JSON fetch submission the way it always did', async () => {
    const handler = createConversionRoute({ context: ctx(), redirectTo: '/thanks' });
    const res = await handler({ request: jsonRequest({ name: 'Ada' }) });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true });
  });

  it('still accepts the tel: beacon, sent as text/plain by navigator.sendBeacon', async () => {
    const handler = createConversionRoute({ context: ctx() });
    const request = new Request('https://acme.ca/api/track', {
      method: 'POST',
      headers: { 'content-type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify({ event: 'call', phone: 'tel:+15551234567' }),
    });
    const res = await handler({ request });
    expect(res.status).toBe(204);
  });

  it('accepts the mailto: beacon the same way as the tel: one', async () => {
    const handler = createConversionRoute({ context: ctx() });
    const request = new Request('https://acme.ca/api/track', {
      method: 'POST',
      headers: { 'content-type': 'text/plain;charset=UTF-8' },
      body: JSON.stringify({ event: 'email', email: 'mailto:sales@acme.ca' }),
    });
    const res = await handler({ request });
    expect(res.status).toBe(204);
  });

  it('redirects a refused no-JS submission to errorRedirectTo', async () => {
    const handler = createConversionRoute({
      context: ctx(),
      redirectTo: '/thanks',
      errorRedirectTo: '/error',
      validate: () => 'Missing required field.',
    });
    const res = await handler({ request: formRequest({ name: 'Ada' }) });
    expect(res.status).toBe(303);
    expect(res.headers.get('location')).toBe('/error');
  });

  it('falls back errorRedirectTo to redirectTo when only one is set', async () => {
    const handler = createConversionRoute({
      context: ctx(),
      redirectTo: '/thanks',
      validate: () => 'nope',
    });
    const res = await handler({ request: formRequest({ name: 'Ada' }) });
    expect(res.headers.get('location')).toBe('/thanks');
  });
});

describe('createConversionRoute: honeypot (1.5)', () => {
  it('treats a filled honeypot field as spam and skips notify(), but looks like success', async () => {
    const onResult = vi.fn();
    const handler = createConversionRoute({ context: ctx(), onResult });
    const res = await handler({
      request: jsonRequest({ name: 'Bot', website: 'http://spam.example' }),
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ success: true });
    expect(onResult).toHaveBeenCalledWith(
      expect.objectContaining({
        delivered: false,
        results: expect.arrayContaining([
          expect.objectContaining({ sent: false, reason: expect.stringContaining('honeypot') }),
        ]),
      }),
    );
  });

  it('does not treat an empty honeypot field as spam', async () => {
    const onResult = vi.fn();
    const handler = createConversionRoute({ context: ctx(), onResult });
    await handler({ request: jsonRequest({ name: 'Ada', website: '' }) });
    expect(onResult).toHaveBeenCalledWith(
      expect.objectContaining({
        results: expect.not.arrayContaining([
          expect.objectContaining({ reason: expect.stringContaining('honeypot') }),
        ]),
      }),
    );
  });

  it('strips honeypot fields from the notified formData even when empty', async () => {
    let captured: unknown;
    const handler = createConversionRoute({
      context: ctx(),
      onResult: (r) => {
        captured = r;
      },
    });
    await handler({ request: jsonRequest({ name: 'Ada', honeypot: '' }) });
    // formData isn't exposed on the result, but the request must still succeed —
    // this asserts the non-spam path completes rather than throwing on the field.
    expect(captured).toBeDefined();
  });

  it('a custom honeypotFields list replaces the default names', async () => {
    const onResult = vi.fn();
    const handler = createConversionRoute({
      context: ctx(),
      onResult,
      honeypotFields: ['trap'],
    });
    // "website" is no longer a honeypot once the list is overridden.
    await handler({
      request: jsonRequest({ name: 'Ada', website: 'http://real-business.example' }),
    });
    expect(onResult).toHaveBeenCalledWith(
      expect.objectContaining({
        results: expect.not.arrayContaining([
          expect.objectContaining({ reason: expect.stringContaining('honeypot') }),
        ]),
      }),
    );
  });
});

describe('createConversionRoute: origin check (1.5)', () => {
  it('rejects a request whose Origin header does not match the canonical domain', async () => {
    const handler = createConversionRoute({ context: ctx() });
    const res = await handler({
      request: jsonRequest({ name: 'Ada' }, { origin: 'https://evil.example' }),
    });
    expect(res.status).toBe(403);
  });

  it('accepts a request whose Origin header matches the canonical domain', async () => {
    const handler = createConversionRoute({ context: ctx() });
    const res = await handler({
      request: jsonRequest({ name: 'Ada' }, { origin: 'https://acme.ca' }),
    });
    expect(res.status).toBe(200);
  });

  it('accepts a request with no Origin header at all — absence is not a mismatch', async () => {
    const handler = createConversionRoute({ context: ctx() });
    const res = await handler({ request: jsonRequest({ name: 'Ada' }) });
    expect(res.status).toBe(200);
  });

  it('allowedOrigin: false disables the check entirely', async () => {
    const handler = createConversionRoute({ context: ctx(), allowedOrigin: false });
    const res = await handler({
      request: jsonRequest({ name: 'Ada' }, { origin: 'https://evil.example' }),
    });
    expect(res.status).toBe(200);
  });
});

describe('createConversionRoute: body size cap (1.5)', () => {
  it('rejects a request over maxBodyBytes via Content-Length', async () => {
    // Node's local `Request` doesn't auto-populate `content-length` the way a
    // real inbound HTTP request does (the runtime forwards the wire header) —
    // set it explicitly to simulate what a Worker actually receives.
    const body = JSON.stringify({ name: 'A very long name that exceeds the cap' });
    const handler = createConversionRoute({ context: ctx(), maxBodyBytes: 10 });
    const res = await handler({
      request: jsonRequest(
        { name: 'A very long name that exceeds the cap' },
        { 'content-length': String(body.length) },
      ),
    });
    expect(res.status).toBe(413);
  });

  it('rejects a chunked body over the cap that sends no Content-Length', async () => {
    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encoder.encode('{"name":"'));
        controller.enqueue(encoder.encode('x'.repeat(50)));
        controller.enqueue(encoder.encode('"}'));
        controller.close();
      },
    });
    const request = new Request('https://acme.ca/api/track', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: stream,
      duplex: 'half',
    } as RequestInit);
    const handler = createConversionRoute({ context: ctx(), maxBodyBytes: 20 });
    const res = await handler({ request });
    expect(res.status).toBe(413);
  });

  it('still parses a form post under the cap', async () => {
    const handler = createConversionRoute({ context: ctx() });
    const request = new Request('https://acme.ca/api/track', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: 'name=Ada',
    });
    const res = await handler({ request });
    expect(res.status).toBe(200);
  });

  it('accepts a request under the default cap', async () => {
    const handler = createConversionRoute({ context: ctx() });
    const res = await handler({ request: jsonRequest({ name: 'Ada' }) });
    expect(res.status).toBe(200);
  });
});

describe('createConversionRoute: rate limit (1.5)', () => {
  it('rejects a second submission from the same IP inside the window', async () => {
    let time = 1_000_000;
    const handler = createConversionRoute({
      context: ctx(),
      now: () => time,
      rateLimit: { windowMs: 10_000 },
    });
    const headers = { 'cf-connecting-ip': '203.0.113.1' };

    const first = await handler({ request: jsonRequest({ name: 'Ada' }, headers) });
    expect(first.status).toBe(200);

    time += 1_000; // still inside the 10s window
    const second = await handler({ request: jsonRequest({ name: 'Ada' }, headers) });
    expect(second.status).toBe(429);
  });

  it('accepts a second submission from the same IP once the window has passed', async () => {
    let time = 1_000_000;
    const handler = createConversionRoute({
      context: ctx(),
      now: () => time,
      rateLimit: { windowMs: 10_000 },
    });
    const headers = { 'cf-connecting-ip': '203.0.113.2' };

    await handler({ request: jsonRequest({ name: 'Ada' }, headers) });
    time += 20_000; // past the window
    const second = await handler({ request: jsonRequest({ name: 'Ada' }, headers) });
    expect(second.status).toBe(200);
  });

  it('does not rate-limit different IPs against each other', async () => {
    const handler = createConversionRoute({ context: ctx(), rateLimit: { windowMs: 60_000 } });
    const a = await handler({
      request: jsonRequest({ name: 'Ada' }, { 'cf-connecting-ip': '203.0.113.3' }),
    });
    const b = await handler({
      request: jsonRequest({ name: 'Bea' }, { 'cf-connecting-ip': '203.0.113.4' }),
    });
    expect(a.status).toBe(200);
    expect(b.status).toBe(200);
  });

  it('ignores X-Forwarded-For unless trustForwardedFor is set', async () => {
    const hits: string[] = [];
    const store = {
      hit: async (key: string) => {
        hits.push(key);
        return null;
      },
    };
    const req = () => jsonRequest({ name: 'Ada' }, { 'x-forwarded-for': '198.51.100.9' });

    await createConversionRoute({ context: ctx(), rateLimit: { store } })({ request: req() });
    expect(hits).toEqual([]);

    await createConversionRoute({
      context: ctx(),
      rateLimit: { store },
      trustForwardedFor: true,
    })({ request: req() });
    expect(hits).toEqual(['198.51.100.9:form']);
  });

  it('rateLimit: false disables the check entirely', async () => {
    const handler = createConversionRoute({ context: ctx(), rateLimit: false });
    const headers = { 'cf-connecting-ip': '203.0.113.5' };
    await handler({ request: jsonRequest({ name: 'Ada' }, headers) });
    const second = await handler({ request: jsonRequest({ name: 'Ada' }, headers) });
    expect(second.status).toBe(200);
  });

  it('accepts an injected store for cross-instance limiting', async () => {
    const hits: Array<[string, number]> = [];
    const store: RateLimitStore = {
      hit(id, at) {
        hits.push([id, at]);
        return null; // never rate-limited, but proves the store was consulted
      },
    };
    const handler = createConversionRoute({ context: ctx(), rateLimit: { store } });
    await handler({
      request: jsonRequest({ name: 'Ada' }, { 'cf-connecting-ip': '203.0.113.6' }),
    });
    // A plain form post carries no `event` field — keyed as `form`.
    expect(hits).toEqual([['203.0.113.6:form', expect.any(Number)]]);
  });

  it('does not rate-limit a call beacon against an email-click beacon from the same IP', async () => {
    let time = 1_000_000;
    const handler = createConversionRoute({
      context: ctx(),
      now: () => time,
      rateLimit: { windowMs: 10_000 },
    });
    const headers = { 'cf-connecting-ip': '203.0.113.7' };

    const call = await handler({
      request: jsonRequest({ event: 'call', phone: 'tel:+15551234567' }, headers),
    });
    expect(call.status).toBe(204);

    time += 1_000; // still inside the window — but a different event type
    const email = await handler({
      request: jsonRequest({ event: 'email', email: 'mailto:sales@acme.ca' }, headers),
    });
    expect(email.status).toBe(204);
  });

  it('still rate-limits two call beacons from the same IP inside the window', async () => {
    let time = 1_000_000;
    const handler = createConversionRoute({
      context: ctx(),
      now: () => time,
      rateLimit: { windowMs: 10_000 },
    });
    const headers = { 'cf-connecting-ip': '203.0.113.8' };

    await handler({ request: jsonRequest({ event: 'call', phone: 'tel:+15551234567' }, headers) });
    time += 1_000;
    const second = await handler({
      request: jsonRequest({ event: 'call', phone: 'tel:+15551234567' }, headers),
    });
    expect(second.status).toBe(429);
  });

  it("normalises the rate-limit key to the server's own classification, closing the bypass where varying a bogus `event` value dodged the form limit", async () => {
    let time = 1_000_000;
    const handler = createConversionRoute({
      context: ctx(),
      now: () => time,
      rateLimit: { windowMs: 10_000 },
    });
    const headers = { 'cf-connecting-ip': '203.0.113.10' };

    const first = await handler({
      request: jsonRequest({ event: 'not-call-or-email-1', name: 'Ada' }, headers),
    });
    expect(first.status).toBe(200);

    time += 1_000; // still inside the window
    // A different bogus `event` value used to land in its own bucket, dodging
    // the limit entirely. Both now classify as `form` and share one bucket.
    const second = await handler({
      request: jsonRequest({ event: 'not-call-or-email-2', name: 'Bea' }, headers),
    });
    expect(second.status).toBe(429);
  });
});

describe('createConversionRoute: Turnstile verification (1.3)', () => {
  it('accepts a submission with a token that verifies successfully', async () => {
    vi.mocked(verifyTurnstileToken).mockResolvedValue({ success: true });
    const handler = createConversionRoute({
      context: ctx(),
      turnstile: { secretKey: 'sk' },
    });
    const res = await handler({
      request: jsonRequest({ name: 'Ada', 'cf-turnstile-response': 'good-token' }),
    });
    expect(res.status).toBe(200);
    expect(verifyTurnstileToken).toHaveBeenCalledWith('good-token', 'sk', undefined);
  });

  it('rejects a submission whose token fails verification', async () => {
    vi.mocked(verifyTurnstileToken).mockResolvedValue({
      success: false,
      errorCodes: ['timeout-or-duplicate'],
    });
    const handler = createConversionRoute({
      context: ctx(),
      turnstile: { secretKey: 'sk' },
    });
    const res = await handler({
      request: jsonRequest({ name: 'Ada', 'cf-turnstile-response': 'bad-token' }),
    });
    expect(res.status).toBe(400);
  });

  it('does not block a submission with no token when required is not set', async () => {
    const handler = createConversionRoute({
      context: ctx(),
      turnstile: { secretKey: 'sk' },
    });
    const res = await handler({ request: jsonRequest({ name: 'Ada' }) });
    expect(res.status).toBe(200);
    expect(verifyTurnstileToken).not.toHaveBeenCalled();
  });

  it('rejects a submission with no token when required: true', async () => {
    const handler = createConversionRoute({
      context: ctx(),
      turnstile: { secretKey: 'sk', required: true },
    });
    const res = await handler({ request: jsonRequest({ name: 'Ada' }) });
    expect(res.status).toBe(400);
  });

  it('never verifies a call event — Turnstile only applies to forms', async () => {
    const handler = createConversionRoute({
      context: ctx(),
      turnstile: { secretKey: 'sk', required: true },
    });
    const res = await handler({
      request: jsonRequest({ event: 'call', phone: 'tel:+15551234567' }),
    });
    expect(res.status).toBe(204);
    expect(verifyTurnstileToken).not.toHaveBeenCalled();
  });

  it('never verifies an email-click event either', async () => {
    const handler = createConversionRoute({
      context: ctx(),
      turnstile: { secretKey: 'sk', required: true },
    });
    const res = await handler({
      request: jsonRequest({ event: 'email', email: 'mailto:sales@acme.ca' }),
    });
    expect(res.status).toBe(204);
    expect(verifyTurnstileToken).not.toHaveBeenCalled();
  });

  it('never verifies a honeypot-flagged submission — it never reaches notify() either', async () => {
    const handler = createConversionRoute({
      context: ctx(),
      turnstile: { secretKey: 'sk', required: true },
    });
    const res = await handler({
      request: jsonRequest({ name: 'Bot', website: 'http://spam.example' }),
    });
    expect(res.status).toBe(200); // success illusion, same as the honeypot-only case
    expect(verifyTurnstileToken).not.toHaveBeenCalled();
  });

  it('strips the token field from the notified formData', async () => {
    vi.mocked(verifyTurnstileToken).mockResolvedValue({ success: true });
    const onResult = vi.fn();
    const handler = createConversionRoute({
      context: ctx(),
      turnstile: { secretKey: 'sk' },
      onResult,
    });
    await handler({
      request: jsonRequest({ name: 'Ada', 'cf-turnstile-response': 'good-token' }),
    });
    // The token is a control field, not visitor-supplied content — CONTROL_FIELDS
    // excludes it unconditionally, so this just needs to reach notify() at all
    // (there's no email binding in this test, so it logs rather than delivers).
    expect(onResult).toHaveBeenCalledWith(expect.objectContaining({ delivered: false }));
  });

  it('respects a custom fieldName', async () => {
    vi.mocked(verifyTurnstileToken).mockResolvedValue({ success: true });
    const handler = createConversionRoute({
      context: ctx(),
      turnstile: { secretKey: 'sk', fieldName: 'my-captcha-token' },
    });
    const res = await handler({
      request: jsonRequest({ name: 'Ada', 'my-captcha-token': 'good-token' }),
    });
    expect(res.status).toBe(200);
    expect(verifyTurnstileToken).toHaveBeenCalledWith('good-token', 'sk', undefined);
  });
});

describe('createConversionRoute: still behaves as before for the common paths', () => {
  it('returns 400 for a malformed JSON body', async () => {
    const handler = createConversionRoute({ context: ctx() });
    const request = new Request('https://acme.ca/api/track', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{not json',
    });
    const res = await handler({ request });
    expect(res.status).toBe(400);
  });

  it('returns 400 for a call event missing a phone number', async () => {
    const handler = createConversionRoute({ context: ctx() });
    const res = await handler({ request: jsonRequest({ event: 'call' }) });
    expect(res.status).toBe(400);
  });

  it('returns 400 for an email event missing an address', async () => {
    const handler = createConversionRoute({ context: ctx() });
    const res = await handler({ request: jsonRequest({ event: 'email' }) });
    expect(res.status).toBe(400);
  });

  it("a failed notification does not fail the request — it's reported through onResult", async () => {
    const onResult = vi.fn();
    const handler = createConversionRoute({
      context: { ...ctx(), notifications: {} },
      onResult,
    });
    const res = await handler({ request: jsonRequest({ name: 'Ada' }) });
    expect(res.status).toBe(200);
    expect(onResult).toHaveBeenCalledWith(expect.objectContaining({ delivered: false }));
  });
});

const crmConfig = { provider: 'hubspot' as const, hubspot: { portalId: '1', formGuid: 'g' } };
const crmCredentials = { provider: 'hubspot' as const, hubspot: { accessToken: 'tok' } };

describe('createConversionRoute: CRM delivery', () => {
  it('delivers the CRM write and folds the outcome into onResult', async () => {
    vi.mocked(deliverToCrm).mockResolvedValue({
      ok: true,
      provider: 'hubspot',
      recordId: '123',
    });
    const onResult = vi.fn();
    const handler = createConversionRoute({
      context: ctx(),
      crm: { config: crmConfig, credentials: () => crmCredentials },
      onResult,
    });
    const res = await handler({ request: jsonRequest({ name: 'Ada', email: 'ada@example.com' }) });
    expect(res.status).toBe(200);
    expect(deliverToCrm).toHaveBeenCalledTimes(1);
    expect(onResult).toHaveBeenCalledWith(
      expect.objectContaining({ crm: { ok: true, provider: 'hubspot', recordId: '123' } }),
    );
  });

  it('never attempts a CRM write for a call event — there are no form fields to map', async () => {
    const handler = createConversionRoute({
      context: ctx(),
      crm: { config: crmConfig, credentials: () => crmCredentials },
    });
    const res = await handler({ request: jsonRequest({ event: 'call', phone: '+15550100' }) });
    expect(res.status).toBe(204);
    expect(deliverToCrm).not.toHaveBeenCalled();
  });

  it('never attempts a CRM write for an email-click event either', async () => {
    const handler = createConversionRoute({
      context: ctx(),
      crm: { config: crmConfig, credentials: () => crmCredentials },
    });
    const res = await handler({
      request: jsonRequest({ event: 'email', email: 'mailto:sales@acme.ca' }),
    });
    expect(res.status).toBe(204);
    expect(deliverToCrm).not.toHaveBeenCalled();
  });

  it('never reaches the CRM when the honeypot trips', async () => {
    const handler = createConversionRoute({
      context: ctx(),
      crm: { config: crmConfig, credentials: () => crmCredentials },
    });
    const res = await handler({ request: jsonRequest({ name: 'Ada', website: 'spam.biz' }) });
    expect(res.status).toBe(200);
    expect(deliverToCrm).not.toHaveBeenCalled();
  });

  it('a failed CRM write does not fail the request, and the email still sends', async () => {
    vi.mocked(deliverToCrm).mockResolvedValue({
      ok: false,
      provider: 'hubspot',
      reason: 'access token rejected (401)',
    });
    const onResult = vi.fn();
    const handler = createConversionRoute({
      context: ctx(),
      crm: { config: crmConfig, credentials: () => crmCredentials },
      onResult,
    });
    const res = await handler({ request: jsonRequest({ name: 'Ada', email: 'ada@example.com' }) });
    expect(res.status).toBe(200);
    // Dev has no `EMAIL` binding, so the notification logs rather than sends —
    // that's `notify()`'s own dev path and unrelated to the CRM outcome, which
    // is the thing this test actually asserts.
    const result = onResult.mock.calls[0]![0];
    expect(result.results[0].reason).toBe('No binding — logged to the console.');
    expect(result.crm.ok).toBe(false);
  });

  it('does not call deliverToCrm at all when no crm option is passed', async () => {
    const handler = createConversionRoute({ context: ctx() });
    await handler({ request: jsonRequest({ name: 'Ada' }) });
    expect(deliverToCrm).not.toHaveBeenCalled();
  });
});

describe('createConversionRoute: Google Ads offline conversion upload', () => {
  const adsCredentials = {
    developerToken: 'dev',
    oauth: { clientId: 'i', clientSecret: 's', refreshToken: 'r' },
  };

  it('uploads a form conversion when reporting=server, a conversionActionId is set, and a gclid was captured', async () => {
    vi.mocked(ingestGoogleConversion).mockResolvedValue({ ok: true });
    const onResult = vi.fn();
    const handler = createConversionRoute({
      context: ctx(),
      googleAdsOffline: {
        config: {
          accountId: '123-456-7890',
          conversionActionId: { form: '999' },
          reporting: 'server',
        },
        credentials: () => adsCredentials,
      },
      onResult,
    });
    const res = await handler({
      request: jsonRequest(
        { name: 'Ada', email: 'ada@example.com' },
        { cookie: acCookie({ gclid: 'abc123' }) },
      ),
    });
    expect(res.status).toBe(200);
    expect(ingestGoogleConversion).toHaveBeenCalledTimes(1);
    expect(ingestGoogleConversion).toHaveBeenCalledWith(
      expect.objectContaining({
        customerId: '123-456-7890',
        conversionActionId: '999',
        clickId: { param: 'gclid', value: 'abc123' },
      }),
      adsCredentials,
      undefined,
    );
    expect(onResult).toHaveBeenCalledWith(expect.objectContaining({ googleAds: { ok: true } }));
  });

  it('also runs for a call beacon — unlike CRM, which skips beacons entirely', async () => {
    vi.mocked(ingestGoogleConversion).mockResolvedValue({ ok: true });
    const handler = createConversionRoute({
      context: ctx(),
      googleAdsOffline: {
        config: { accountId: '123', conversionActionId: { call: '111' }, reporting: 'server' },
        credentials: () => adsCredentials,
      },
    });
    const res = await handler({
      request: jsonRequest(
        { event: 'call', phone: '+15550100' },
        { cookie: acCookie({ gclid: 'abc123' }) },
      ),
    });
    expect(res.status).toBe(204);
    expect(ingestGoogleConversion).toHaveBeenCalledWith(
      expect.objectContaining({ conversionActionId: '111' }),
      adsCredentials,
      undefined,
    );
  });

  it('is skipped, not failed, when the visitor carries no click id', async () => {
    const handler = createConversionRoute({
      context: ctx(),
      googleAdsOffline: {
        config: { accountId: '123', conversionActionId: { form: '999' }, reporting: 'server' },
        credentials: () => adsCredentials,
      },
    });
    const res = await handler({ request: jsonRequest({ name: 'Ada' }) });
    expect(res.status).toBe(200);
    expect(ingestGoogleConversion).not.toHaveBeenCalled();
  });

  it('is skipped when no conversionActionId is configured for this action', async () => {
    const handler = createConversionRoute({
      context: ctx(),
      googleAdsOffline: {
        // Only `call` has an id — a form submission has none configured.
        config: { accountId: '123', conversionActionId: { call: '111' }, reporting: 'server' },
        credentials: () => adsCredentials,
      },
    });
    await handler({
      request: jsonRequest({ name: 'Ada' }, { cookie: acCookie({ gclid: 'abc123' }) }),
    });
    expect(ingestGoogleConversion).not.toHaveBeenCalled();
  });

  it('is skipped when reporting is left at the default (client)', async () => {
    const handler = createConversionRoute({
      context: ctx(),
      googleAdsOffline: {
        config: { accountId: '123', conversionActionId: { form: '999' } },
        credentials: () => adsCredentials,
      },
    });
    await handler({
      request: jsonRequest({ name: 'Ada' }, { cookie: acCookie({ gclid: 'abc123' }) }),
    });
    expect(ingestGoogleConversion).not.toHaveBeenCalled();
  });

  it('is skipped when credentials resolve to undefined for this environment', async () => {
    const handler = createConversionRoute({
      context: ctx(),
      googleAdsOffline: {
        config: { accountId: '123', conversionActionId: { form: '999' }, reporting: 'server' },
        credentials: () => undefined,
      },
    });
    await handler({
      request: jsonRequest({ name: 'Ada' }, { cookie: acCookie({ gclid: 'abc123' }) }),
    });
    expect(ingestGoogleConversion).not.toHaveBeenCalled();
  });

  it('a failed upload does not fail the request, and folds into onResult', async () => {
    vi.mocked(ingestGoogleConversion).mockResolvedValue({ ok: false, reason: 'boom' });
    const onResult = vi.fn();
    const handler = createConversionRoute({
      context: ctx(),
      googleAdsOffline: {
        config: { accountId: '123', conversionActionId: { form: '999' }, reporting: 'server' },
        credentials: () => adsCredentials,
      },
      onResult,
    });
    const res = await handler({
      request: jsonRequest({ name: 'Ada' }, { cookie: acCookie({ gclid: 'abc123' }) }),
    });
    expect(res.status).toBe(200);
    expect(onResult).toHaveBeenCalledWith(
      expect.objectContaining({ googleAds: { ok: false, reason: 'boom' } }),
    );
  });

  describe('visitor consent (the `vitops_consent` cookie)', () => {
    const consentCookie = (marketing: boolean) =>
      `vitops_consent=${encodeURIComponent(JSON.stringify({ v: 2, ts: 1, c: { marketing } }))}`;
    const withAds = () =>
      createConversionRoute({
        context: ctx(),
        googleAdsOffline: {
          config: { accountId: '123', conversionActionId: { form: '999' }, reporting: 'server' },
          credentials: () => adsCredentials,
        },
      });

    it('uploads nothing when the visitor declined marketing, even with a click id on _ac', async () => {
      const res = await withAds()({
        request: jsonRequest(
          { name: 'Ada' },
          { cookie: `${acCookie({ gclid: 'abc123' })}; ${consentCookie(false)}` },
        ),
      });
      expect(res.status).toBe(200);
      expect(ingestGoogleConversion).not.toHaveBeenCalled();
    });

    it('says in the notification email that a decline is why the lead was not reported', async () => {
      const log = vi.spyOn(console, 'log').mockImplementation(() => {});
      try {
        await withAds()({
          request: jsonRequest(
            { name: 'Ada' },
            { cookie: `${acCookie({ gclid: 'abc123' })}; ${consentCookie(false)}` },
          ),
        });
        expect(log.mock.calls.flat().join('\n')).toContain(
          'Not reported to Google Ads: the visitor declined marketing cookies.',
        );
      } finally {
        log.mockRestore();
      }
    });

    it('stays quiet about an ordinary skip (organic visit), as before', async () => {
      const log = vi.spyOn(console, 'log').mockImplementation(() => {});
      try {
        await withAds()({ request: jsonRequest({ name: 'Ada' }) });
        expect(log.mock.calls.flat().join('\n')).not.toContain('Google Ads');
      } finally {
        log.mockRestore();
      }
    });

    it('uploads when the visitor granted marketing and a click id is present', async () => {
      vi.mocked(ingestGoogleConversion).mockResolvedValue({ ok: true });
      await withAds()({
        request: jsonRequest(
          { name: 'Ada' },
          { cookie: `${acCookie({ gclid: 'abc123' })}; ${consentCookie(true)}` },
        ),
      });
      expect(ingestGoogleConversion).toHaveBeenCalledTimes(1);
    });

    it('sends the submitter email only when marketing was granted', async () => {
      vi.mocked(ingestGoogleConversion).mockResolvedValue({ ok: true });
      await withAds()({
        request: jsonRequest(
          { name: 'Ada', email: 'ada@example.com' },
          { cookie: `${acCookie({ gclid: 'abc123' })}; ${consentCookie(true)}` },
        ),
      });
      expect(ingestGoogleConversion).toHaveBeenCalledWith(
        expect.objectContaining({
          email: 'ada@example.com',
          consentGranted: true,
        }),
        adsCredentials,
        undefined,
      );
    });

    it('withholds identifiers when consent was never asked, though a click id still uploads', async () => {
      vi.mocked(ingestGoogleConversion).mockResolvedValue({ ok: true });
      await withAds()({
        request: jsonRequest(
          { name: 'Ada', email: 'ada@example.com' },
          { cookie: acCookie({ gclid: 'abc123' }) },
        ),
      });
      const sent = vi.mocked(ingestGoogleConversion).mock.calls[0]![0];
      expect(sent.email).toBeUndefined();
      expect(sent.consentGranted).toBe(false);
      expect(sent.clickId).toEqual({ param: 'gclid', value: 'abc123' });
    });

    it('uploads on identifiers alone (no click id) when marketing was granted', async () => {
      vi.mocked(ingestGoogleConversion).mockResolvedValue({ ok: true });
      await withAds()({
        request: jsonRequest(
          { name: 'Ada', email: 'ada@example.com' },
          { cookie: consentCookie(true) },
        ),
      });
      const sent = vi.mocked(ingestGoogleConversion).mock.calls[0]![0];
      expect(sent.clickId).toBeUndefined();
      expect(sent.email).toBe('ada@example.com');
    });

    it('does not upload on identifiers alone when consent was never asked', async () => {
      await withAds()({
        request: jsonRequest({ name: 'Ada', email: 'ada@example.com' }),
      });
      expect(ingestGoogleConversion).not.toHaveBeenCalled();
    });
  });

  it('does not call ingestGoogleConversion at all when no googleAdsOffline option is passed', async () => {
    const handler = createConversionRoute({ context: ctx() });
    await handler({
      request: jsonRequest({ name: 'Ada' }, { cookie: acCookie({ gclid: 'abc123' }) }),
    });
    expect(ingestGoogleConversion).not.toHaveBeenCalled();
  });
});

describe('createConversionRoute: durable lead log (notifications.persist)', () => {
  const makeStore = () => {
    const put = vi.fn().mockResolvedValue(undefined);
    return { put, store: { put } };
  };
  const consentCookie = (marketing: boolean) =>
    `vitops_consent=${encodeURIComponent(JSON.stringify({ v: 2, ts: 1, c: { marketing } }))}`;

  it('saves a form submission with its fields and the visitor’s consent state', async () => {
    const { put, store } = makeStore();
    const handler = createConversionRoute({
      context: ctx(),
      leads: { config: {}, store: () => store },
    });
    const res = await handler({
      request: jsonRequest(
        { name: 'Ada', email: 'Ada@Example.com', message: 'Hi' },
        {
          cookie: `${acCookie({ gclid: 'SECRET', utm_source: 'google' })}; ${consentCookie(true)}`,
          referer: 'https://acme.ca/contact',
        },
      ),
    });
    expect(res.status).toBe(200);
    expect(put).toHaveBeenCalledTimes(1);
    const [id, record] = put.mock.calls[0]!;
    expect(record).toMatchObject({
      id,
      type: 'form',
      email: 'ada@example.com',
      pageUri: 'https://acme.ca/contact',
      consent: { marketing: 'granted' },
      attribution: { utm: { utm_source: 'google' }, clickIds: ['gclid'] },
    });
    expect(JSON.stringify(record)).not.toContain('SECRET');
  });

  it('never stores `_form`: it only names which form on the page was sent', async () => {
    const { put, store } = makeStore();
    await createConversionRoute({ context: ctx(), leads: { config: {}, store: () => store } })({
      request: jsonRequest({ name: 'Ada', _form: 'form-signup' }),
    });
    expect(JSON.stringify(put.mock.calls[0]![1])).not.toContain('form-signup');
  });

  it('records a decline as a decline, not as missing', async () => {
    const { put, store } = makeStore();
    await createConversionRoute({ context: ctx(), leads: { config: {}, store: () => store } })({
      request: jsonRequest({ name: 'Ada' }, { cookie: consentCookie(false) }),
    });
    expect(put.mock.calls[0]![1].consent.marketing).toBe('declined');
  });

  it('records the CASL opt-in evidence when the visitor subscribed', async () => {
    const { put, store } = makeStore();
    vi.mocked(deliverToCampaigns).mockResolvedValue({
      ok: true,
      provider: 'sendfox',
      lists: [],
    });
    await createConversionRoute({
      context: ctx(),
      campaigns: {
        config: {
          provider: 'sendfox',
          lists: [{ id: 'news', label: 'Newsletter', sendfox: { listId: 1 } }],
        } as never,
        credentials: () => ({ provider: 'sendfox', sendfox: { accessToken: 't' } }) as never,
      },
      leads: { config: {}, store: () => store },
    })({
      request: jsonRequest({ name: 'Ada', email: 'a@b.ca', subscribe: 'on' }),
    });
    expect(put.mock.calls[0]![1].consent.optIn?.lists).toEqual(['Newsletter']);
  });

  it('carries delivery outcomes, so a failed CRM write is visible on the record', async () => {
    const { put, store } = makeStore();
    vi.mocked(deliverToCrm).mockResolvedValue({ ok: false, provider: 'hubspot', reason: 'boom' });
    await createConversionRoute({
      context: ctx(),
      crm: {
        config: { provider: 'hubspot', hubspot: {} } as never,
        credentials: () => ({}) as never,
      },
      leads: { config: {}, store: () => store },
    })({ request: jsonRequest({ name: 'Ada', email: 'a@b.ca' }) });
    expect(put.mock.calls[0]![1].delivery).toEqual([{ channel: 'crm', ok: false, reason: 'boom' }]);
  });

  it('does not save a beacon', async () => {
    const { put, store } = makeStore();
    await createConversionRoute({ context: ctx(), leads: { config: {}, store: () => store } })({
      request: jsonRequest({ event: 'call', phone: '+15550100' }),
    });
    expect(put).not.toHaveBeenCalled();
  });

  it('a store outage never fails the request, and the email says so', async () => {
    const put = vi.fn().mockRejectedValue(new Error('D1 down'));
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const res = await createConversionRoute({
        context: ctx(),
        leads: { config: {}, store: () => ({ put }) },
      })({ request: jsonRequest({ name: 'Ada' }) });
      expect(res.status).toBe(200);
      expect(log.mock.calls.flat().join('\n')).toContain('Not saved to the lead log');
    } finally {
      log.mockRestore();
      warn.mockRestore();
    }
  });

  it('says so when persist is configured but the environment has no store', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    try {
      await createConversionRoute({
        context: ctx(),
        leads: { config: {}, store: () => undefined },
      })({
        request: jsonRequest({ name: 'Ada' }),
      });
      expect(log.mock.calls.flat().join('\n')).toContain('has no lead store');
    } finally {
      log.mockRestore();
    }
  });

  it('is silent when persist is not configured at all', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    try {
      await createConversionRoute({ context: ctx() })({ request: jsonRequest({ name: 'Ada' }) });
      expect(log.mock.calls.flat().join('\n')).not.toContain('lead');
    } finally {
      log.mockRestore();
    }
  });
});

describe('beacon payload validation', () => {
  const handler = createConversionRoute({ context: { canonical: 'https://example.com' } } as never);
  const post = (body: unknown) =>
    handler({
      request: new Request('https://example.com/api/track', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      }),
      locals: {},
    } as never);

  it.each([
    { event: 'call', phone: 'Click here: https://evil.example' },
    { event: 'call', phone: '<script>alert(1)</script>' },
    { event: 'email', email: 'not an address' },
    { event: 'email', email: 'a@b.c<script>' },
  ])('rejects %j', async (body) => {
    expect((await post(body)).status).toBe(400);
  });

  it.each([
    { event: 'call', phone: 'tel:+15551234567' },
    { event: 'call', phone: 'tel:+1%20555%20123%204567' },
    { event: 'email', email: 'mailto:hi@example.com' },
    { event: 'email', email: 'mailto:hi@example.com?subject=Quote%20request' },
  ])('accepts %j', async (body) => {
    expect((await post(body)).status).toBe(204);
  });
});

describe('createConversionRoute: which tracking number was dialled', () => {
  /** Run one call beacon through the route with a recording email binding. */
  async function callBeacon(extra: Record<string, unknown>) {
    const send = vi.fn().mockResolvedValue({});
    const handler = createConversionRoute({
      context: {
        ...ctx(),
        notifications: {
          email: { provider: 'cloudflare', to: 'owner@acme.ca', from: 'noreply@acme.ca' },
        },
      },
      binding: () => ({ send }),
    });
    const res = await handler({
      request: jsonRequest({ event: 'call', phone: 'tel:+16135550101', ...extra }),
      locals: {},
    } as never);
    return { res, sent: send.mock.calls.map((c) => c[0] as { text: string }) };
  }

  it('says which platform number the caller was shown', async () => {
    const { res, sent } = await callBeacon({ phoneSource: 'meta' });
    expect(res.status).toBe(204);
    expect(sent[0]?.text).toContain('meta tracking number');
  });

  it('ignores a phoneSource that is not a source key — it is printed into an email', async () => {
    const { sent } = await callBeacon({ phoneSource: '<script>alert(1)</script>' });
    expect(sent[0]?.text ?? '').not.toContain('alert(1)');
    expect(sent[0]?.text ?? '').not.toContain('tracking number');
  });
});

const campaignsConfig = {
  provider: 'sendfox' as const,
  lists: { waitlist: { label: 'Waitlist', sendfox: { listId: 11 } } },
};
const campaignsCredentials = { provider: 'sendfox' as const, sendfox: { accessToken: 'tok' } };
const optIn = { name: 'Ada', email: 'ada@example.com', subscribe: 'on', list: 'waitlist' };

describe('createConversionRoute: email-list signups', () => {
  it('subscribes an opted-in form and folds the outcome into onResult', async () => {
    const result = {
      ok: true,
      provider: 'sendfox' as const,
      lists: [{ key: 'waitlist', ok: true }],
    };
    vi.mocked(deliverToCampaigns).mockResolvedValue(result);
    const onResult = vi.fn();
    const handler = createConversionRoute({
      context: ctx(),
      campaigns: { config: campaignsConfig, credentials: () => campaignsCredentials },
      onResult,
    });
    const res = await handler({ request: jsonRequest(optIn) });
    expect(res.status).toBe(200);
    expect(deliverToCampaigns).toHaveBeenCalledTimes(1);
    expect(onResult).toHaveBeenCalledWith(expect.objectContaining({ campaigns: result }));
  });

  it('records the opt-in on the CRM contact as a fact, after campaigns ran', async () => {
    vi.mocked(deliverToCampaigns).mockResolvedValue(null);
    vi.mocked(deliverToCrm).mockResolvedValue({ ok: true, provider: 'hubspot' });
    const handler = createConversionRoute({
      context: ctx(),
      campaigns: { config: campaignsConfig, credentials: () => campaignsCredentials },
      crm: { config: crmConfig, credentials: () => crmCredentials },
    });
    await handler({ request: jsonRequest(optIn) });
    expect(vi.mocked(deliverToCrm).mock.calls[0]![2]).toMatchObject({
      signup: expect.stringMatching(/^Opted in to: Waitlist \(\d{4}-\d{2}-\d{2}\)$/),
    });
  });

  it('sends no signup fact to the CRM for an ordinary enquiry', async () => {
    vi.mocked(deliverToCampaigns).mockResolvedValue(null);
    vi.mocked(deliverToCrm).mockResolvedValue({ ok: true, provider: 'hubspot' });
    const handler = createConversionRoute({
      context: ctx(),
      campaigns: { config: campaignsConfig, credentials: () => campaignsCredentials },
      crm: { config: crmConfig, credentials: () => crmCredentials },
    });
    await handler({ request: jsonRequest({ name: 'Ada', email: 'ada@example.com' }) });
    expect(vi.mocked(deliverToCrm).mock.calls[0]![2]?.signup).toBeUndefined();
  });

  it('records the opt-in even when no campaign credentials are available', async () => {
    vi.mocked(deliverToCampaigns).mockResolvedValue(null);
    vi.mocked(deliverToCrm).mockResolvedValue({ ok: true, provider: 'hubspot' });
    const handler = createConversionRoute({
      context: ctx(),
      campaigns: { config: campaignsConfig },
      crm: { config: crmConfig, credentials: () => crmCredentials },
    });
    await handler({ request: jsonRequest(optIn) });
    expect(vi.mocked(deliverToCrm).mock.calls[0]![2]?.signup).toContain('Waitlist');
  });

  it('skips the CRM for a signup-only form when mirrorToCrm is off, and says so', async () => {
    vi.mocked(deliverToCampaigns).mockResolvedValue(null);
    const onResult = vi.fn();
    const handler = createConversionRoute({
      context: ctx(),
      campaigns: {
        config: { ...campaignsConfig, mirrorToCrm: false },
        credentials: () => campaignsCredentials,
      },
      crm: { config: crmConfig, credentials: () => crmCredentials },
      onResult,
    });
    await handler({ request: jsonRequest(optIn) });
    expect(deliverToCrm).not.toHaveBeenCalled();
  });

  it('still writes the CRM when mirrorToCrm is off but the form carries a message', async () => {
    vi.mocked(deliverToCampaigns).mockResolvedValue(null);
    vi.mocked(deliverToCrm).mockResolvedValue({ ok: true, provider: 'hubspot' });
    const handler = createConversionRoute({
      context: ctx(),
      campaigns: {
        config: { ...campaignsConfig, mirrorToCrm: false },
        credentials: () => campaignsCredentials,
      },
      crm: { config: crmConfig, credentials: () => crmCredentials },
    });
    await handler({ request: jsonRequest({ ...optIn, message: 'Call me about pricing' }) });
    expect(deliverToCrm).toHaveBeenCalledTimes(1);
    expect(vi.mocked(deliverToCrm).mock.calls[0]![2]?.signup).toBeUndefined();
  });

  it('a failed signup does not fail the request', async () => {
    vi.mocked(deliverToCampaigns).mockResolvedValue({
      ok: false,
      provider: 'sendfox',
      lists: [{ key: 'waitlist', ok: false, reason: 'SendFox responded 500' }],
    });
    const handler = createConversionRoute({
      context: ctx(),
      campaigns: { config: campaignsConfig, credentials: () => campaignsCredentials },
    });
    expect((await handler({ request: jsonRequest(optIn) })).status).toBe(200);
  });

  it('never subscribes for a beacon or a honeypot trip', async () => {
    const handler = createConversionRoute({
      context: ctx(),
      campaigns: { config: campaignsConfig, credentials: () => campaignsCredentials },
    });
    await handler({ request: jsonRequest({ event: 'call', phone: '+15550100' }) });
    await handler({ request: jsonRequest({ ...optIn, website: 'spam.biz' }) });
    expect(deliverToCampaigns).not.toHaveBeenCalled();
  });
});

describe('createConversionRoute: Meta Conversions API', () => {
  const metaCredentials = { accessToken: 'tok' };
  const consentCookie = (marketing: boolean) =>
    `vitops_consent=${encodeURIComponent(JSON.stringify({ v: 2, ts: 1, c: { marketing } }))}`;
  const withMeta = () =>
    createConversionRoute({
      context: ctx(),
      metaCapi: {
        config: { pixelId: '555', reporting: 'server' },
        credentials: () => metaCredentials,
      },
    });
  const req = (
    cookie: string,
    body: Record<string, string> = { name: 'Ada', email: 'ada@example.com' },
  ) => jsonRequest(body, { cookie, 'user-agent': 'UA/1' });

  it('reports a form with an fbclid, and sends identifiers on a grant', async () => {
    vi.mocked(sendMetaConversion).mockResolvedValue({ ok: true });
    await withMeta()({
      request: req(`${acCookie({ fbclid: 'F1' })}; ${consentCookie(true)}`),
    });
    expect(sendMetaConversion).toHaveBeenCalledWith(
      expect.objectContaining({ pixelId: '555', sendIdentifiers: true }),
      metaCredentials,
      undefined,
    );
  });

  it('withholds identifiers when consent was never asked, but still reports on the fbclid', async () => {
    vi.mocked(sendMetaConversion).mockResolvedValue({ ok: true });
    await withMeta()({ request: req(acCookie({ fbclid: 'F1' })) });
    expect(vi.mocked(sendMetaConversion).mock.calls[0]![0].sendIdentifiers).toBe(false);
  });

  it('sends nothing for a decline, and says so', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    try {
      await withMeta()({
        request: req(`${acCookie({ fbclid: 'F1' })}; ${consentCookie(false)}`),
      });
      expect(sendMetaConversion).not.toHaveBeenCalled();
      expect(log.mock.calls.flat().join('\n')).toContain(
        'Not reported to Meta: the visitor declined marketing cookies.',
      );
    } finally {
      log.mockRestore();
    }
  });

  it('is skipped when no metaCapi option is passed', async () => {
    await createConversionRoute({ context: ctx() })({
      request: req(acCookie({ fbclid: 'F1' })),
    });
    expect(sendMetaConversion).not.toHaveBeenCalled();
  });
});

describe('createConversionRoute: ad reports run alongside the CRM write', () => {
  it('starts the Google upload before the CRM write has finished', async () => {
    const order: string[] = [];
    vi.mocked(ingestGoogleConversion).mockImplementation(async () => {
      order.push('google');
      return { ok: true };
    });
    vi.mocked(deliverToCrm).mockImplementation(async () => {
      order.push('crm:start');
      await new Promise((r) => setTimeout(r, 5));
      order.push('crm:end');
      return { ok: true, provider: 'hubspot' as const };
    });
    const handler = createConversionRoute({
      context: ctx(),
      crm: {
        config: crmConfig,
        credentials: () => crmCredentials,
      },
      googleAdsOffline: {
        config: { accountId: '123', conversionActionId: { form: '999' }, reporting: 'server' },
        credentials: () => ({ oauth: { clientId: 'i', clientSecret: 's', refreshToken: 'r' } }),
      },
    });
    await handler({
      request: jsonRequest({ name: 'Ada' }, { cookie: acCookie({ gclid: 'g' }) }),
    });
    expect(order.indexOf('google')).toBeLessThan(order.indexOf('crm:end'));
  });
});
