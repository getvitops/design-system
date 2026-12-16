/**
 * Cloudflare calls behind the canonical-host redirect (`canonical.ts` decides what they do).
 *
 * The verbs are deliberately few: read the zone, read the redirect ruleset, create it when the
 * zone has none, add one rule, patch one rule, create one proxied placeholder record. There is no
 * ruleset `PUT` (it replaces every rule, including ones a person made in the dashboard), no rule
 * delete and no DNS edit or delete. Each call returns a result rather than throwing.
 */
import type {
  CanonicalFacts,
  HostProbe,
  HostRecordFact,
  LiveRule,
  RedirectRule,
} from './canonical.ts';

const API = 'https://api.cloudflare.com/client/v4';
const PHASE = 'http_request_dynamic_redirect';

interface Envelope<T> {
  success: boolean;
  errors?: { code: number; message: string }[];
  result?: T;
}

export interface CfResult<T> {
  ok: boolean;
  status: number;
  result?: T;
  message?: string;
}

async function call<T>(
  fetchImpl: typeof fetch,
  token: string,
  path: string,
  init: RequestInit = {},
): Promise<CfResult<T>> {
  try {
    const res = await fetchImpl(`${API}${path}`, {
      ...init,
      headers: {
        authorization: `Bearer ${token}`,
        ...(init.body ? { 'content-type': 'application/json' } : {}),
      },
    });
    const body = (await res.json().catch(() => ({ success: false }))) as Envelope<T>;
    if (!res.ok || !body.success) {
      const first = body.errors?.[0];
      return {
        ok: false,
        status: res.status,
        message: first ? `${first.code} ${first.message}` : `HTTP ${res.status}`,
      };
    }
    return {
      ok: true,
      status: res.status,
      ...(body.result !== undefined ? { result: body.result } : {}),
    };
  } catch (e) {
    return { ok: false, status: 0, message: (e as Error).message };
  }
}

export interface ZoneFacts {
  id: string;
  name: string;
  status: string;
  name_servers?: string[];
}

/** The zone a host lives in: the longest suffix of it that is a zone in the account. */
export async function findZoneForHost(
  token: string,
  host: string,
  fetchImpl: typeof fetch = fetch,
): Promise<CfResult<ZoneFacts>> {
  const labels = host.toLowerCase().split('.');
  let last: CfResult<ZoneFacts> = { ok: false, status: 404, message: `no zone for ${host}` };
  for (let i = 0; i <= labels.length - 2; i++) {
    const name = labels.slice(i).join('.');
    const r = await call<ZoneFacts[]>(fetchImpl, token, `/zones?name=${encodeURIComponent(name)}`);
    if (!r.ok) {
      last = { ok: false, status: r.status, ...(r.message ? { message: r.message } : {}) };
      continue;
    }
    const zone = r.result?.[0];
    if (zone) return { ok: true, status: r.status, result: zone };
  }
  return last;
}

/** The zone's redirect ruleset; `result: null` when it has none yet (404). */
export async function getRedirectRuleset(
  token: string,
  zoneId: string,
  fetchImpl: typeof fetch = fetch,
): Promise<CfResult<{ id: string; rules: LiveRule[] } | null>> {
  const r = await call<{ id: string; rules?: LiveRule[] }>(
    fetchImpl,
    token,
    `/zones/${zoneId}/rulesets/phases/${PHASE}/entrypoint`,
  );
  if (r.ok && r.result)
    return { ok: true, status: r.status, result: { id: r.result.id, rules: r.result.rules ?? [] } };
  if (r.status === 404) return { ok: true, status: 404, result: null };
  return { ok: false, status: r.status, ...(r.message ? { message: r.message } : {}) };
}

/** Create the zone's redirect ruleset holding one rule. Only when the zone has none. */
export function createRedirectRuleset(
  token: string,
  zoneId: string,
  rule: RedirectRule,
  fetchImpl: typeof fetch = fetch,
): Promise<CfResult<unknown>> {
  return call(fetchImpl, token, `/zones/${zoneId}/rulesets`, {
    method: 'POST',
    body: JSON.stringify({ name: 'Redirect rules', kind: 'zone', phase: PHASE, rules: [rule] }),
  });
}

/** Append one rule to the ruleset, leaving every other rule as it is. */
export function addRedirectRule(
  token: string,
  zoneId: string,
  rulesetId: string,
  rule: RedirectRule,
  fetchImpl: typeof fetch = fetch,
): Promise<CfResult<unknown>> {
  return call(fetchImpl, token, `/zones/${zoneId}/rulesets/${rulesetId}/rules`, {
    method: 'POST',
    body: JSON.stringify(rule),
  });
}

/** Replace the definition of the one rule this toolchain owns. */
export function updateRedirectRule(
  token: string,
  zoneId: string,
  rulesetId: string,
  ruleId: string,
  rule: RedirectRule,
  fetchImpl: typeof fetch = fetch,
): Promise<CfResult<unknown>> {
  return call(fetchImpl, token, `/zones/${zoneId}/rulesets/${rulesetId}/rules/${ruleId}`, {
    method: 'PATCH',
    body: JSON.stringify(rule),
  });
}

/** Records at one host. */
export async function listRecords(
  token: string,
  zoneId: string,
  host: string,
  fetchImpl: typeof fetch = fetch,
): Promise<CfResult<HostRecordFact[]>> {
  const r = await call<HostRecordFact[]>(
    fetchImpl,
    token,
    `/zones/${zoneId}/dns_records?name=${encodeURIComponent(host)}&per_page=100`,
  );
  if (!r.ok) return r;
  return {
    ok: true,
    status: r.status,
    result: (r.result ?? []).map((x) => ({
      type: x.type,
      content: x.content,
      ...(x.proxied !== undefined ? { proxied: x.proxied } : {}),
    })),
  };
}

/** Create a proxied placeholder record. Create only: the planner calls it for a bare host. */
export function createPlaceholderRecord(
  token: string,
  zoneId: string,
  record: { type: 'AAAA'; name: string; content: string; proxied: true },
  fetchImpl: typeof fetch = fetch,
): Promise<CfResult<unknown>> {
  return call(fetchImpl, token, `/zones/${zoneId}/dns_records`, {
    method: 'POST',
    body: JSON.stringify({
      ...record,
      comment: 'vitops: lets the canonical-host redirect see this host',
    }),
  });
}

/** One HTTPS request to a host's home page, without following redirects. */
export async function probeHost(
  host: string,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = 5000,
): Promise<HostProbe | undefined> {
  try {
    const res = await fetchImpl(`https://${host}/`, {
      redirect: 'manual',
      signal: AbortSignal.timeout(timeoutMs),
      headers: { 'user-agent': 'vitops-domain-check' },
    });
    const location = res.headers.get('location') ?? undefined;
    let canonicalLink: string | undefined;
    if (res.status === 200 && (res.headers.get('content-type') ?? '').includes('html')) {
      const html = (await res.text()).slice(0, 200_000);
      const tag = /<link\b[^>]*\brel=["']?canonical["']?[^>]*>/i.exec(html)?.[0];
      canonicalLink = tag ? /\bhref=["']([^"']+)["']/i.exec(tag)?.[1] : undefined;
    }
    return {
      status: res.status,
      ...(location ? { location: new URL(location, `https://${host}/`).href } : {}),
      ...(canonicalLink ? { canonicalLink } : {}),
    };
  } catch {
    return undefined;
  }
}

/** Probe each host in parallel. */
export async function probeHosts(
  hosts: string[],
  fetchImpl: typeof fetch = fetch,
): Promise<NonNullable<CanonicalFacts['probes']>> {
  const out = await Promise.all(
    hosts.map(async (h) => [h, await probeHost(h, fetchImpl)] as const),
  );
  return Object.fromEntries(out);
}
