import { describe, expect, it } from 'vitest';
import { formatHostConflicts, planHostConflicts } from './dns-conflicts.ts';

const rec = (type: string, content: string, name = 'acme.ca', proxied?: boolean) => ({
  type,
  name,
  content,
  ...(proxied === undefined ? {} : { proxied }),
});

describe('planHostConflicts', () => {
  it('removes address records and keeps mail and verification records', () => {
    const c = planHostConflicts('acme.ca', [
      rec('A', '203.0.113.7', 'acme.ca', true),
      rec('AAAA', '2001:db8::1'),
      rec('MX', 'mx.acme.ca'),
      rec('TXT', 'v=spf1 -all'),
      rec('A', '203.0.113.9', 'other.acme.ca'),
    ]);
    expect(c.remove.map((r) => r.type)).toEqual(['A', 'AAAA']);
    expect(c.keep.map((r) => r.type)).toEqual(['MX', 'TXT']);
  });

  it('treats a CNAME as in the way and matches names case-insensitively', () => {
    const c = planHostConflicts('WWW.acme.ca', [rec('CNAME', 'old.example.net', 'www.acme.ca')]);
    expect(c.remove).toHaveLength(1);
  });
});

describe('formatHostConflicts', () => {
  it('names what to delete and what to keep', () => {
    const out = formatHostConflicts(
      planHostConflicts('acme.ca', [
        rec('A', '203.0.113.7', 'acme.ca', true),
        rec('MX', 'mx.acme.ca'),
      ]),
    );
    expect(out).toContain('delete  A     203.0.113.7 (proxied)');
    expect(out).toContain('keep    MX    mx.acme.ca');
    expect(out).toContain('at cutover');
  });
  it('is quiet when nothing is there', () => {
    expect(formatHostConflicts(planHostConflicts('acme.ca', []))).toContain('no records yet');
  });
});
