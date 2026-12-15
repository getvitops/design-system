import { describe, expect, it } from 'vite-plus/test';
import { fakeLeads, lead } from './leads-fake.ts';
import {
  csvCell,
  eraseLeadsByEmail,
  leadsToCsv,
  looksLikeEmail,
  normaliseEmail,
  PRUNE_BATCH,
  pruneAllExpiredLeads,
  pruneExpiredLeads,
  summariseLead,
} from './leads-core.ts';

describe('csvCell', () => {
  it('quotes a cell with a comma, quote or newline, doubling inner quotes', () => {
    expect(csvCell('a,b')).toBe('"a,b"');
    expect(csvCell('say "hi"')).toBe('"say ""hi"""');
    expect(csvCell('line1\nline2')).toBe('"line1\nline2"');
    expect(csvCell('plain')).toBe('plain');
  });

  it.each(['=1+1', '+SUM(A1)', '-2+3', '@cmd', '\t=1', '\r=1'])(
    'neutralises the spreadsheet formula %j',
    (input) => {
      // Submitted fields are untrusted text a person opens in a spreadsheet.
      expect(csvCell(input).replace(/^"/, '').startsWith("'")).toBe(true);
    },
  );

  it('renders null and undefined as empty', () => {
    expect(csvCell(undefined)).toBe('');
    expect(csvCell(null)).toBe('');
  });
});

describe('leadsToCsv', () => {
  it('has a header, one row per lead, and CRLF line ends', () => {
    const csv = leadsToCsv([lead({ id: 'a', email: 'a@b.ca' }), lead({ id: 'b' })]);
    const lines = csv.trimEnd().split('\r\n');
    expect(lines[0]).toMatch(/^id,received,name,email/);
    expect(lines).toHaveLength(3);
    expect(csv.endsWith('\r\n')).toBe(true);
  });

  it('carries consent evidence and failed deliveries, so the export can answer a complaint', () => {
    const csv = leadsToCsv([
      lead({
        consent: {
          marketing: 'granted',
          optIn: { lists: ['Newsletter'], at: Date.UTC(2026, 0, 2), ip: '203.0.113.9' },
        },
        delivery: [{ channel: 'crm', ok: false, reason: 'boom' }],
      }),
    ]);
    expect(csv).toContain('granted');
    expect(csv).toContain('Newsletter');
    expect(csv).toContain('2026-01-02T00:00:00.000Z');
    expect(csv).toContain('203.0.113.9');
    expect(csv).toContain('crm: failed (boom)');
  });

  it('puts a malicious submitted field in as text, not as a formula', () => {
    const csv = leadsToCsv([lead({ fields: { message: '=HYPERLINK("http://evil")' } })]);
    expect(csv).not.toMatch(/,=HYPERLINK|"=HYPERLINK/);
    expect(csv).toContain('message: =HYPERLINK');
  });
});

describe('summariseLead', () => {
  it('names the channels that failed, so a lead the CRM never got is visible in the list', () => {
    const s = summariseLead(
      lead({
        delivery: [
          { channel: 'crm', ok: false },
          { channel: 'campaigns', ok: true },
        ],
      }),
    );
    expect(s.failedDeliveries).toEqual(['crm']);
  });
});

describe('email helpers', () => {
  it('normalise the way buildLeadRecord stores it', () => {
    expect(normaliseEmail('  Ada@Example.COM ')).toBe('ada@example.com');
  });
  it('refuse an obvious typo before an irreversible action', () => {
    expect(looksLikeEmail('ada@example.com')).toBe(true);
    expect(looksLikeEmail('ada')).toBe(false);
    expect(looksLikeEmail('')).toBe(false);
    expect(looksLikeEmail('a b@c.d')).toBe(false);
  });
});

describe('pruning', () => {
  it('deletes only what is past retainUntil', async () => {
    const c = fakeLeads([
      lead({ id: 'old', retainUntil: 500 }),
      lead({ id: 'keep', retainUntil: 5_000 }),
    ]);
    expect(await pruneExpiredLeads(c, 1_000)).toBe(1);
    expect(c.rows.map((r) => r.id)).toEqual(['keep']);
  });

  it('clears a backlog larger than one batch across passes', async () => {
    const c = fakeLeads(
      Array.from({ length: PRUNE_BATCH * 2 + 5 }, (_, i) => lead({ id: `o${i}`, retainUntil: 1 })),
    );
    expect(await pruneAllExpiredLeads(c, 100)).toBe(PRUNE_BATCH * 2 + 5);
    expect(c.rows).toHaveLength(0);
  });

  it('stops at the pass limit rather than looping forever', async () => {
    const c = fakeLeads(
      Array.from({ length: PRUNE_BATCH * 3 }, (_, i) => lead({ id: `o${i}`, retainUntil: 1 })),
    );
    expect(await pruneAllExpiredLeads(c, 100, 1)).toBe(PRUNE_BATCH);
    expect(c.rows).toHaveLength(PRUNE_BATCH * 2);
  });
});

describe('eraseLeadsByEmail', () => {
  it('deletes every record for the address, whatever its case, and no one else’s', async () => {
    const c = fakeLeads([
      lead({ id: '1', email: 'ada@example.com' }),
      lead({ id: '2', email: 'ada@example.com' }),
      lead({ id: '3', email: 'bob@example.com' }),
    ]);
    expect(await eraseLeadsByEmail(c, '  ADA@Example.com ')).toEqual({
      deleted: 2,
      complete: true,
    });
    expect(c.rows.map((r) => r.id)).toEqual(['3']);
  });

  it('reports zero, complete, when there is nothing for the address', async () => {
    expect(await eraseLeadsByEmail(fakeLeads([lead()]), 'nobody@example.com')).toEqual({
      deleted: 0,
      complete: true,
    });
  });

  it('says it is incomplete when the pass limit is hit, rather than claiming a full erasure', async () => {
    const c = fakeLeads(
      Array.from({ length: 250 }, (_, i) => lead({ id: `x${i}`, email: 'ada@example.com' })),
    );
    const result = await eraseLeadsByEmail(c, 'ada@example.com', 2);
    expect(result).toEqual({ deleted: 200, complete: false });
  });
});
