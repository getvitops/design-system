/**
 * The canonical host: one Cloudflare Redirect Rule that sends the `www` / apex counterpart and
 * plain HTTP to `https://<canonical host>`, keeping the path and query string.
 *
 * The client chooses the primary hostname by writing `site.domains.canonical`: `https://example.com`
 * (the apex, the default the templates write) or `https://www.example.com`. Every other spelling of
 * the site's address answers with a 301 to it, and `<link rel="canonical">` already names it
 * (`<Seo>` and EmDash build it from the same origin), so redirects and the canonical tag agree.
 *
 * A Redirect Rule (the `http_request_dynamic_redirect` phase), never a Page Rule: Page Rules are
 * Cloudflare's deprecated mechanism. The rules in that phase share one ruleset, and writing the
 * ruleset whole (`PUT`) would delete every redirect a person made in the dashboard. So the
 * executor only ever adds or patches the one rule it owns, found by its `ref`, and never deletes.
 *
 * Pure: this decides, `redirect-rules.ts` executes.
 */
import type { StepPlan } from './plan.ts';

/** The `ref` that identifies the rule this toolchain owns in the zone's redirect ruleset. */
export const CANONICAL_RULE_REF = 'vitops_canonical_host';
/** Its description, which is what the dashboard shows, and a fallback way to find it. */
export const CANONICAL_RULE_DESCRIPTION = 'vitops: canonical host (www/apex and HTTP to HTTPS)';
/** What a proxied placeholder record points at: Cloudflare's documented discard address. */
export const PLACEHOLDER_CONTENT = '100::';

export type CanonicalPrimary = 'apex' | 'www' | 'subdomain';

export interface CanonicalHosts {
  /** The zone (registrable domain), e.g. `example.com`. */
  zone: string;
  /** The host every request ends on. */
  canonical: string;
  /** The `www` / apex twin that redirects to it; absent for any other subdomain. */
  counterpart?: string;
  primary: CanonicalPrimary;
}

const HOST = /^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z][a-z0-9-]{0,61}[a-z0-9]$/;

/** Whether a string is a plain DNS hostname, safe to place inside a rule expression. */
export const isHostname = (s: string): boolean => HOST.test(s);

/**
 * The canonical host and its counterpart, from `site.domains.canonical` and the zone it lives in.
 * Returns an error string when the canonical is not an HTTPS origin inside that zone.
 */
export function canonicalHosts(canonicalUrl: string, zone: string): CanonicalHosts | string {
  let url: URL;
  try {
    url = new URL(canonicalUrl);
  } catch {
    return `site.domains.canonical is not a URL: ${canonicalUrl}`;
  }
  if (url.protocol !== 'https:') return `site.domains.canonical must use https: (${canonicalUrl})`;
  if (url.pathname !== '/' || url.search || url.hash || url.port || url.username)
    return `site.domains.canonical must be a bare origin such as https://example.com (${canonicalUrl})`;
  const host = url.hostname.toLowerCase();
  const z = zone.toLowerCase();
  if (!isHostname(host) || !isHostname(z)) return `not a hostname: ${host}`;
  if (host === z) return { zone: z, canonical: host, counterpart: `www.${z}`, primary: 'apex' };
  if (host === `www.${z}`) return { zone: z, canonical: host, counterpart: z, primary: 'www' };
  if (host.endsWith(`.${z}`)) return { zone: z, canonical: host, primary: 'subdomain' };
  return `${host} is not in the zone ${z}`;
}

export interface RedirectRule {
  ref: string;
  description: string;
  expression: string;
  action: 'redirect';
  action_parameters: {
    from_value: {
      target_url: { expression: string };
      status_code: 301;
      preserve_query_string: true;
    };
  };
  enabled: true;
}

/** The one rule: the counterpart on either scheme, and the canonical host over plain HTTP. */
export function canonicalRedirectRule(h: CanonicalHosts): RedirectRule {
  const when = [
    ...(h.counterpart ? [`(http.host eq "${h.counterpart}")`] : []),
    `(http.host eq "${h.canonical}" and not ssl)`,
  ];
  return {
    ref: CANONICAL_RULE_REF,
    description: CANONICAL_RULE_DESCRIPTION,
    expression: when.join(' or '),
    action: 'redirect',
    action_parameters: {
      from_value: {
        target_url: { expression: `concat("https://${h.canonical}", http.request.uri.path)` },
        status_code: 301,
        preserve_query_string: true,
      },
    },
    enabled: true,
  };
}

/** A rule as the Rulesets API returns it (only the fields this module reads). */
export interface LiveRule {
  id: string;
  ref?: string;
  description?: string;
  expression?: string;
  action?: string;
  enabled?: boolean;
  action_parameters?: {
    from_value?: {
      target_url?: { expression?: string; value?: string };
      status_code?: number;
      preserve_query_string?: boolean;
    };
  };
}

export interface HostRecordFact {
  type: string;
  content: string;
  proxied?: boolean;
}

/** What one HTTPS request to a host answered, for telling which host is canonical today. */
export interface HostProbe {
  status: number;
  /** The `Location` header of a redirect. */
  location?: string;
  /** The `href` of the page's `<link rel="canonical">`. */
  canonicalLink?: string;
}

export interface CanonicalFacts {
  /** The site is served on its custom domain (cut over), so redirects to it are safe to apply. */
  live: boolean;
  /** The zone's status (`active`, `pending`, …); absent when the zone is not in the account. */
  zoneStatus?: string;
  /** The zone's assigned nameservers, named when it is still pending. */
  nameServers?: string[];
  /**
   * The redirect ruleset: `null` when the zone has none yet, `'unreadable'` when the token may not
   * read it, absent when not looked at (no token).
   */
  ruleset?: { id: string; rules: LiveRule[] } | null | 'unreadable';
  /** Records at the counterpart host; absent when not looked at. */
  counterpartRecords?: HostRecordFact[];
  /** HTTPS probes of each host, keyed by hostname. */
  probes?: Record<string, HostProbe | undefined>;
}

export type RuleOp =
  | { kind: 'create-ruleset'; rule: RedirectRule }
  | { kind: 'add'; rulesetId: string; rule: RedirectRule }
  | { kind: 'update'; rulesetId: string; ruleId: string; rule: RedirectRule };

export interface CanonicalPlan {
  hosts: CanonicalHosts;
  rule: StepPlan & { op?: RuleOp };
  dns: StepPlan & { create?: { type: 'AAAA'; name: string; content: string; proxied: true } };
  /** Things a person should know before this applies, the ranking warning first. */
  warnings: string[];
}

const ADDRESS = new Set(['A', 'AAAA', 'CNAME']);

const hostOf = (u: string | undefined): string | undefined => {
  if (!u) return undefined;
  try {
    return new URL(u).hostname.toLowerCase();
  } catch {
    return undefined;
  }
};

/** The host a rule sends traffic to, read from its target (`concat("https://host", …)` or a URL). */
export function ruleTargetHost(rule: LiveRule): string | undefined {
  const t = rule.action_parameters?.from_value?.target_url;
  if (t?.value) return hostOf(t.value);
  const m = /"https?:\/\/([^/"]+)/.exec(t?.expression ?? '');
  return m?.[1]?.toLowerCase();
}

/**
 * Which host the world treats as canonical today, from HTTPS probes of both: the one the other
 * redirects to, or the one a page's `<link rel="canonical">` names. `undefined` when the probes
 * don't say (both down, both self-canonical, a host outside the pair).
 */
export function currentCanonical(
  h: CanonicalHosts,
  probes: Record<string, HostProbe | undefined> | undefined,
): string | undefined {
  if (!probes || !h.counterpart) return undefined;
  const pair = [h.canonical, h.counterpart];
  for (const [from, to] of [pair, [...pair].reverse()] as [string, string][]) {
    const p = probes[from];
    if (p && p.status >= 300 && p.status < 400 && hostOf(p.location) === to) return to;
  }
  for (const host of pair) {
    const link = hostOf(probes[host]?.canonicalLink);
    if (link && pair.includes(link) && link !== host) return link;
  }
  return undefined;
}

export const rankingWarning = (from: string, to: string): string =>
  `the canonical host changes from https://${from} to https://${to}. This may affect existing ` +
  `search rankings: Google must recrawl and move its signals to the new host, which can take ` +
  `weeks. Keep the redirects permanent, submit the sitemap again in Search Console, and do not ` +
  `switch back. If this is not intended, set site.domains.canonical to https://${from}.`;

const sameRule = (live: LiveRule, want: RedirectRule): boolean => {
  const a = live.action_parameters?.from_value;
  const b = want.action_parameters.from_value;
  return (
    live.expression === want.expression &&
    live.action === want.action &&
    live.enabled !== false &&
    a?.target_url?.expression === b.target_url.expression &&
    a?.status_code === b.status_code &&
    a?.preserve_query_string === b.preserve_query_string
  );
};

/** Plan the redirect rule and the counterpart's DNS. Pure. */
export function planCanonical(h: CanonicalHosts, facts: CanonicalFacts): CanonicalPlan {
  const want = canonicalRedirectRule(h);
  const warnings: string[] = [];
  const rules = facts.ruleset && facts.ruleset !== 'unreadable' ? facts.ruleset.rules : [];
  const ours =
    rules.find((r) => r.ref === CANONICAL_RULE_REF) ??
    rules.find((r) => r.description === CANONICAL_RULE_DESCRIPTION);

  const previous = ours ? ruleTargetHost(ours) : undefined;
  const today = previous && previous !== h.canonical ? previous : currentCanonical(h, facts.probes);
  if (today && today !== h.canonical) warnings.push(rankingWarning(today, h.canonical));

  for (const r of rules) {
    if (r === ours || r.enabled === false) continue;
    const names = [h.canonical, h.counterpart]
      .filter(Boolean)
      .some((x) => (r.expression ?? '').includes(`"${x}"`));
    if (names)
      warnings.push(
        `another redirect rule also matches this site's hosts ("${r.description ?? r.id}"); rules ` +
          `in the zone run in order, so check the two do not disagree`,
      );
  }

  const deferredWhy = !facts.live
    ? `applies once the site is live on https://${h.canonical} (custom domain deployed and site.environments.production.onDomain true): before that the old site still answers there, and its own redirects could loop with these`
    : facts.zoneStatus === undefined
      ? `the zone ${h.zone} is not in this Cloudflare account yet`
      : facts.zoneStatus !== 'active'
        ? `the zone ${h.zone} is ${facts.zoneStatus}: set its nameservers at the registrar${facts.nameServers?.length ? ` to ${facts.nameServers.join(', ')}` : ''}; until then nothing written to it takes effect`
        : undefined;

  const rule = ((): CanonicalPlan['rule'] => {
    const label = `${h.counterpart ? `${h.counterpart} and ` : ''}http://${h.canonical} → https://${h.canonical}`;
    if (ours && sameRule(ours, want)) return { action: 'skip', detail: `${label} (301)` };
    if (deferredWhy) return { action: 'deferred', detail: deferredWhy };
    if (facts.ruleset === undefined)
      return {
        action: 'blocked',
        detail: 'not checked (no Cloudflare token to read the zone with)',
      };
    if (facts.ruleset === 'unreadable')
      return {
        action: 'blocked',
        detail:
          'the token may not read the zone’s redirect rules: it needs Zone > Single Redirect > Edit (listed as "Dynamic URL Redirects Write" in older accounts)',
      };
    if (facts.ruleset === null)
      return {
        action: 'create',
        detail: `${label} (301)`,
        op: { kind: 'create-ruleset', rule: want },
      };
    if (ours)
      return {
        action: 'update',
        detail: `${label} (301), replacing the rule's previous definition`,
        op: { kind: 'update', rulesetId: facts.ruleset.id, ruleId: ours.id, rule: want },
      };
    return {
      action: 'create',
      detail: `${label} (301)`,
      op: { kind: 'add', rulesetId: facts.ruleset.id, rule: want },
    };
  })();

  const dns = ((): CanonicalPlan['dns'] => {
    if (!h.counterpart)
      return { action: 'skip', detail: 'no www/apex counterpart for a subdomain' };
    const host = h.counterpart;
    const records = facts.counterpartRecords;
    if (records === undefined)
      return deferredWhy
        ? { action: 'deferred', detail: deferredWhy }
        : { action: 'blocked', detail: `${host}: not checked (no token)` };
    const address = records.filter((r) => ADDRESS.has(r.type.toUpperCase()));
    const direct = address.filter((r) => r.proxied !== true);
    if (direct.length)
      return {
        action: 'blocked',
        detail: `${host} has DNS-only records (${direct.map((r) => `${r.type} ${r.content}`).join(', ')}), so Cloudflare never sees its traffic and the redirect cannot fire. Turn on the proxy for them in the dashboard, or delete them so a placeholder can be added; existing records are never edited here`,
      };
    if (address.length) return { action: 'skip', detail: `${host} is proxied` };
    if (deferredWhy) return { action: 'deferred', detail: deferredWhy };
    return {
      action: 'create',
      detail: `${host}: proxied AAAA ${PLACEHOLDER_CONTENT} placeholder, so its requests reach the redirect`,
      create: { type: 'AAAA', name: host, content: PLACEHOLDER_CONTENT, proxied: true },
    };
  })();

  return { hosts: h, rule, dns, warnings };
}

/** One line per step, `✓`/`+`/`~`/`…`/`!`, then the warnings. */
export function formatCanonical(p: CanonicalPlan): string {
  const glyph = (s: StepPlan) =>
    ({ skip: '✓', create: '+', update: '~', deferred: '…', blocked: '!' })[s.action];
  const lines = [
    `${glyph(p.rule)} canonical redirect  ${p.rule.detail}`,
    `${glyph(p.dns)} canonical dns       ${p.dns.detail}`,
  ];
  for (const w of p.warnings) lines.push(`⚠ canonical  ${w}`);
  return lines.join('\n');
}
