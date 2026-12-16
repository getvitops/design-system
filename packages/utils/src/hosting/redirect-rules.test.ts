import { describe, expect, it } from 'vite-plus/test';
import { canonicalHosts, canonicalRedirectRule, type CanonicalHosts } from './canonical.ts';
import {
  addRedirectRule,
  createPlaceholderRecord,
  createRedirectRuleset,
  findZoneForHost,
  getRedirectRuleset,
  probeHost,
  updateRedirectRule,
} from './redirect-rules.ts';

interface Call {
  url: string;
  method: string;
  body?: unknown;
}

function fake(responses: [RegExp, number, unknown][]) {
  const calls: Call[] = [];
  const impl = (async (input: string, init: RequestInit = {}) => {
    calls.push({
      url: input,
      method: init.method ?? 'GET',
      ...(init.body ? { body: JSON.parse(init.body as string) } : {}),
    });
    const hit = responses.find(([re]) => re.test(input));
    const [, status, body] = hit ?? [/./, 404, { success: false, errors: [] }];
    return new Response(JSON.stringify(body), { status });
  }) as unknown as typeof fetch;
  return { calls, impl };
}

const rule = canonicalRedirectRule(
  canonicalHosts('https://example.com', 'example.com') as CanonicalHosts,
);

describe('redirect-rules', () => {
  it('finds the zone from the longest suffix that is one', async () => {
    const { calls, impl } = fake([
      [/name=www\.example\.com/, 200, { success: true, result: [] }],
      [
        /name=example\.com/,
        200,
        { success: true, result: [{ id: 'z', name: 'example.com', status: 'active' }] },
      ],
    ]);
    const r = await findZoneForHost('t', 'www.example.com', impl);
    expect(r.result).toMatchObject({ id: 'z', status: 'active' });
    expect(calls).toHaveLength(2);
  });

  it('reads a missing entry point as no ruleset, not an error', async () => {
    const { impl } = fake([
      [/entrypoint/, 404, { success: false, errors: [{ code: 10003, message: 'not found' }] }],
    ]);
    expect(await getRedirectRuleset('t', 'z', impl)).toEqual({
      ok: true,
      status: 404,
      result: null,
    });
  });

  it('reads a forbidden entry point as an error', async () => {
    const { impl } = fake([
      [
        /entrypoint/,
        403,
        { success: false, errors: [{ code: 10000, message: 'Authentication error' }] },
      ],
    ]);
    expect(await getRedirectRuleset('t', 'z', impl)).toMatchObject({ ok: false, status: 403 });
  });

  it('creates the ruleset in the redirect phase, adds and patches single rules, and never PUTs', async () => {
    const { calls, impl } = fake([[/./, 200, { success: true, result: {} }]]);
    await createRedirectRuleset('t', 'z', rule, impl);
    await addRedirectRule('t', 'z', 'rs', rule, impl);
    await updateRedirectRule('t', 'z', 'rs', 'r1', rule, impl);
    expect(calls.map((c) => `${c.method} ${c.url.replace(/^.*\/v4/, '')}`)).toEqual([
      'POST /zones/z/rulesets',
      'POST /zones/z/rulesets/rs/rules',
      'PATCH /zones/z/rulesets/rs/rules/r1',
    ]);
    expect(calls[0]!.body).toMatchObject({
      kind: 'zone',
      phase: 'http_request_dynamic_redirect',
      rules: [rule],
    });
    expect(calls[1]!.body).toEqual(rule);
  });

  it('creates the placeholder as a proxied record', async () => {
    const { calls, impl } = fake([[/./, 200, { success: true, result: {} }]]);
    await createPlaceholderRecord(
      't',
      'z',
      { type: 'AAAA', name: 'www.example.com', content: '100::', proxied: true },
      impl,
    );
    expect(calls[0]).toMatchObject({
      method: 'POST',
      body: { type: 'AAAA', name: 'www.example.com', content: '100::', proxied: true },
    });
  });

  it('probes without following a redirect, and reads a page’s canonical link', async () => {
    const redirect = (async () =>
      new Response(null, {
        status: 301,
        headers: { location: 'https://www.example.com/' },
      })) as unknown as typeof fetch;
    expect(await probeHost('example.com', redirect)).toEqual({
      status: 301,
      location: 'https://www.example.com/',
    });
    const page = (async () =>
      new Response('<head><link href="https://www.example.com/" rel="canonical"></head>', {
        status: 200,
        headers: { 'content-type': 'text/html' },
      })) as unknown as typeof fetch;
    expect(await probeHost('example.com', page)).toEqual({
      status: 200,
      canonicalLink: 'https://www.example.com/',
    });
  });
});
