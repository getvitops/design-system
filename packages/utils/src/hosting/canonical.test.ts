import { describe, expect, it } from 'vite-plus/test';
import {
  CANONICAL_RULE_DESCRIPTION,
  CANONICAL_RULE_REF,
  canonicalHosts,
  canonicalRedirectRule,
  currentCanonical,
  formatCanonical,
  planCanonical,
  type CanonicalFacts,
  type CanonicalHosts,
  type LiveRule,
} from './canonical.ts';

const apex = canonicalHosts('https://example.com', 'example.com') as CanonicalHosts;
const www = canonicalHosts('https://www.example.com/', 'example.com') as CanonicalHosts;

const live: CanonicalFacts = {
  live: true,
  zoneStatus: 'active',
  ruleset: { id: 'rs1', rules: [] },
  counterpartRecords: [],
};

const asLive = (h: CanonicalHosts, extra: Partial<LiveRule> = {}): LiveRule => ({
  id: 'r1',
  ...canonicalRedirectRule(h),
  ...extra,
});

describe('canonicalHosts', () => {
  it('reads the apex and www choices from the canonical origin', () => {
    expect(apex).toEqual({
      zone: 'example.com',
      canonical: 'example.com',
      counterpart: 'www.example.com',
      primary: 'apex',
    });
    expect(www).toMatchObject({
      canonical: 'www.example.com',
      counterpart: 'example.com',
      primary: 'www',
    });
  });

  it('gives any other subdomain no counterpart', () => {
    expect(canonicalHosts('https://shop.example.com', 'example.com')).toMatchObject({
      primary: 'subdomain',
    });
    expect(canonicalHosts('https://shop.example.com', 'example.com')).not.toHaveProperty(
      'counterpart',
    );
  });

  it('refuses http, a path, and a host outside the zone', () => {
    expect(canonicalHosts('http://example.com', 'example.com')).toMatch(/must use https/);
    expect(canonicalHosts('https://example.com/en', 'example.com')).toMatch(/bare origin/);
    expect(canonicalHosts('https://example.org', 'example.com')).toMatch(/not in the zone/);
  });
});

describe('canonicalRedirectRule', () => {
  it('sends the counterpart on either scheme and plain-HTTP canonical to https, keeping path and query', () => {
    const r = canonicalRedirectRule(apex);
    expect(r.ref).toBe(CANONICAL_RULE_REF);
    expect(r.expression).toBe(
      '(http.host eq "www.example.com") or (http.host eq "example.com" and not ssl)',
    );
    expect(r.action_parameters.from_value).toEqual({
      target_url: { expression: 'concat("https://example.com", http.request.uri.path)' },
      status_code: 301,
      preserve_query_string: true,
    });
  });

  it('points the www choice the other way', () => {
    expect(canonicalRedirectRule(www).expression).toBe(
      '(http.host eq "example.com") or (http.host eq "www.example.com" and not ssl)',
    );
  });
});

describe('planCanonical', () => {
  it('waits for cutover, so an old site at the apex cannot loop with it', () => {
    const p = planCanonical(apex, { ...live, live: false });
    expect(p.rule.action).toBe('deferred');
    expect(p.dns.action).toBe('deferred');
    expect(p.rule.op).toBeUndefined();
  });

  it('names the nameservers while the zone is pending', () => {
    const p = planCanonical(apex, {
      ...live,
      zoneStatus: 'pending',
      nameServers: ['a.ns', 'b.ns'],
    });
    expect(p.rule).toMatchObject({ action: 'deferred' });
    expect(p.rule.detail).toContain('a.ns, b.ns');
  });

  it('creates the ruleset when the zone has none', () => {
    const p = planCanonical(apex, { ...live, ruleset: null });
    expect(p.rule.op).toEqual({ kind: 'create-ruleset', rule: canonicalRedirectRule(apex) });
  });

  it('adds its rule beside the rules a person made, never replacing them', () => {
    const mine: LiveRule = {
      id: 'x',
      description: 'old blog',
      expression: 'http.request.uri.path eq "/blog"',
    };
    const p = planCanonical(apex, { ...live, ruleset: { id: 'rs1', rules: [mine] } });
    expect(p.rule.op).toMatchObject({ kind: 'add', rulesetId: 'rs1' });
    expect(p.warnings).toEqual([]);
  });

  it('leaves its rule alone when it already matches', () => {
    const p = planCanonical(apex, { ...live, ruleset: { id: 'rs1', rules: [asLive(apex)] } });
    expect(p.rule.action).toBe('skip');
  });

  it('patches its rule, found by ref or by description, when it drifted', () => {
    const byRef = planCanonical(apex, {
      ...live,
      ruleset: { id: 'rs1', rules: [asLive(apex, { expression: 'true' })] },
    });
    expect(byRef.rule.op).toMatchObject({ kind: 'update', ruleId: 'r1' });
    const byDescription = planCanonical(apex, {
      ...live,
      ruleset: {
        id: 'rs1',
        rules: [{ id: 'r9', description: CANONICAL_RULE_DESCRIPTION, expression: 'true' }],
      },
    });
    expect(byDescription.rule.op).toMatchObject({ kind: 'update', ruleId: 'r9' });
  });

  it('warns about rankings when the configured canonical differs from the live rule', () => {
    const p = planCanonical(apex, { ...live, ruleset: { id: 'rs1', rules: [asLive(www)] } });
    expect(p.rule.action).toBe('update');
    expect(p.warnings[0]).toMatch(
      /changes from https:\/\/www\.example\.com to https:\/\/example\.com/,
    );
    expect(p.warnings[0]).toMatch(/rankings/);
  });

  it('warns about rankings when the old site already redirects to the other host', () => {
    const p = planCanonical(apex, {
      live: false,
      probes: {
        'example.com': { status: 301, location: 'https://www.example.com/' },
        'www.example.com': { status: 200 },
      },
    });
    expect(p.warnings[0]).toMatch(/changes from https:\/\/www\.example\.com/);
  });

  it('says nothing about rankings when the canonical is unchanged', () => {
    const p = planCanonical(apex, {
      ...live,
      probes: { 'www.example.com': { status: 301, location: 'https://example.com/' } },
    });
    expect(p.warnings).toEqual([]);
  });

  it('flags another rule that names the same hosts', () => {
    const p = planCanonical(apex, {
      ...live,
      ruleset: {
        id: 'rs1',
        rules: [
          { id: 'h', description: 'www to apex', expression: '(http.host eq "www.example.com")' },
        ],
      },
    });
    expect(p.warnings.join('\n')).toMatch(/www to apex/);
  });

  it('adds a proxied placeholder for a counterpart with no address records', () => {
    const p = planCanonical(apex, {
      ...live,
      counterpartRecords: [{ type: 'TXT', content: 'v=spf1 -all' }],
    });
    expect(p.dns.create).toEqual({
      type: 'AAAA',
      name: 'www.example.com',
      content: '100::',
      proxied: true,
    });
  });

  it('blocks, and never edits, a counterpart with DNS-only records', () => {
    const p = planCanonical(apex, {
      ...live,
      counterpartRecords: [{ type: 'CNAME', content: 'old-host.net', proxied: false }],
    });
    expect(p.dns.action).toBe('blocked');
    expect(p.dns.detail).toContain('CNAME old-host.net');
    expect(p.dns.create).toBeUndefined();
  });

  it('accepts a proxied counterpart as it is', () => {
    const p = planCanonical(apex, {
      ...live,
      counterpartRecords: [{ type: 'A', content: '192.0.2.1', proxied: true }],
    });
    expect(p.dns.action).toBe('skip');
  });

  it('reports a ruleset it may not read', () => {
    const p = planCanonical(apex, { ...live, ruleset: 'unreadable' });
    expect(p.rule.action).toBe('blocked');
    expect(p.rule.detail).toMatch(/Single Redirect/);
  });

  it('formats one line per step and the warnings', () => {
    const out = formatCanonical(planCanonical(apex, { ...live, ruleset: null }));
    expect(out).toContain(
      '+ canonical redirect  www.example.com and http://example.com → https://example.com (301)',
    );
    expect(out).toContain('+ canonical dns');
  });
});

describe('currentCanonical', () => {
  it('reads a page’s canonical link when neither host redirects', () => {
    expect(
      currentCanonical(apex, {
        'example.com': { status: 200, canonicalLink: 'https://www.example.com/' },
        'www.example.com': { status: 200, canonicalLink: 'https://www.example.com/' },
      }),
    ).toBe('www.example.com');
  });

  it('is undefined when the probes say nothing', () => {
    expect(currentCanonical(apex, { 'example.com': undefined })).toBeUndefined();
  });
});
