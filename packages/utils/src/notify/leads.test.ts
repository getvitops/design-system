import { describe, expect, it, vi } from 'vite-plus/test';
import type { ConversionEvent } from '../tracking/types.ts';
import {
  buildLeadRecord,
  DEFAULT_RETENTION_DAYS,
  deliverToLeadStore,
  describeLeadResult,
  planPersist,
  type LeadRecord,
  type LeadStore,
} from './leads.ts';

const AT = Date.UTC(2026, 11, 6, 12, 0, 0);

const formEvent = (over: Partial<ConversionEvent> = {}): ConversionEvent => ({
  type: 'form',
  formData: {
    name: 'Ada Lovelace',
    email: '  Ada@Example.COM ',
    phone: '613-555-0100',
    message: 'Hi',
  },
  tracking: {
    utm_source: 'google',
    utm_campaign: 'spring',
    gclid: 'SECRET-CLICK-ID',
    landingPage: '/x',
  },
  userAgent: 'UA',
  ip: '203.0.113.9',
  at: AT,
  ...over,
});

const fakeStore = () => {
  const puts: Array<[string, LeadRecord]> = [];
  const store: LeadStore = {
    put: async (id, record) => {
      puts.push([id, record]);
    },
  };
  return { store, puts };
};

describe('planPersist', () => {
  it('is off, with a reason, when nothing is configured', () => {
    expect(planPersist(undefined, fakeStore().store)).toMatchObject({ enabled: false });
    expect(planPersist(undefined, undefined).skip).toMatch(/notifications\.persist/);
  });

  it('says it is a misconfiguration when configured but there is no store', () => {
    const plan = planPersist({}, undefined);
    expect(plan.enabled).toBe(false);
    expect(plan.skip).toMatch(/is set but/);
  });

  it('takes the default retention, or the configured one', () => {
    expect(planPersist({}, fakeStore().store)).toEqual({
      enabled: true,
      retentionDays: DEFAULT_RETENTION_DAYS,
    });
    expect(planPersist({ retentionDays: 90 }, fakeStore().store).retentionDays).toBe(90);
  });
});

describe('buildLeadRecord', () => {
  const build = (over = {}) =>
    buildLeadRecord({
      event: formEvent(),
      id: 'lead-1',
      retentionDays: 30,
      pageUri: 'https://acme.ca/contact',
      marketing: 'granted',
      ...over,
    })!;

  it('keeps the submitted fields and the identity at the top level for lookup', () => {
    const r = build();
    expect(r.fields['message']).toBe('Hi');
    expect(r.email).toBe('ada@example.com');
    expect(r.name).toBe('Ada Lovelace');
    expect(r.phone).toBe('613-555-0100');
  });

  it('never invents a name: a form with only an email has none, not "Unknown"', () => {
    const r = build({ event: formEvent({ formData: { email: 'a@b.ca' } }) });
    expect(r.name).toBeUndefined();
  });

  it('expires: retainUntil is the event time plus the retention period', () => {
    expect(build().retainUntil).toBe(AT + 30 * 86_400_000);
  });

  it('keeps UTM values but only the NAMES of click ids, never their values', () => {
    const r = build();
    expect(r.attribution.utm).toEqual({ utm_source: 'google', utm_campaign: 'spring' });
    expect(r.attribution.clickIds).toEqual(['gclid']);
    expect(JSON.stringify(r)).not.toContain('SECRET-CLICK-ID');
  });

  it('records the visitor’s marketing choice', () => {
    expect(build({ marketing: 'declined' }).consent.marketing).toBe('declined');
  });

  it('records CASL opt-in evidence only when the visitor opted in', () => {
    expect(build().consent.optIn).toBeUndefined();
    const r = build({ optInLists: ['Newsletter'] });
    expect(r.consent.optIn).toEqual({
      lists: ['Newsletter'],
      at: AT,
      ip: '203.0.113.9',
      pageUri: 'https://acme.ca/contact',
    });
  });

  it('returns null for a beacon: a tel: tap has no submitter to keep', () => {
    expect(
      buildLeadRecord({
        event: { type: 'call', phone: '+1555', tracking: null, at: AT },
        id: 'x',
        retentionDays: 1,
        marketing: 'unasked',
      }),
    ).toBeNull();
  });
});

describe('deliverToLeadStore', () => {
  const deps = (store: LeadStore | undefined) => ({
    store,
    newId: () => 'fixed-id',
    marketing: 'granted' as const,
  });

  it('writes one record under its id', async () => {
    const { store, puts } = fakeStore();
    const result = await deliverToLeadStore(formEvent(), {}, deps(store));
    expect(result).toEqual({ ok: true, id: 'fixed-id' });
    expect(puts).toHaveLength(1);
    expect(puts[0]![0]).toBe('fixed-id');
    expect(puts[0]![1].id).toBe('fixed-id');
  });

  it('does nothing, and returns null, when persist is not configured', async () => {
    const { store, puts } = fakeStore();
    expect(await deliverToLeadStore(formEvent(), undefined, deps(store))).toBeNull();
    expect(puts).toHaveLength(0);
  });

  it('does nothing for a beacon even when configured', async () => {
    const { store, puts } = fakeStore();
    const beacon: ConversionEvent = { type: 'call', phone: '+1555', tracking: null, at: AT };
    expect(await deliverToLeadStore(beacon, {}, deps(store))).toBeNull();
    expect(puts).toHaveLength(0);
  });

  it('never throws: a store outage is a stated failure', async () => {
    const store: LeadStore = { put: vi.fn().mockRejectedValue(new Error('D1 down')) };
    const result = await deliverToLeadStore(formEvent(), {}, deps(store));
    expect(result).toEqual({ ok: false, reason: 'Could not save the submission: D1 down' });
  });

  it('carries delivery outcomes into the record', async () => {
    const { store, puts } = fakeStore();
    await deliverToLeadStore(
      formEvent(),
      {},
      {
        ...deps(store),
        delivery: [{ channel: 'crm', ok: false, reason: 'boom' }],
      },
    );
    expect(puts[0]![1].delivery).toEqual([{ channel: 'crm', ok: false, reason: 'boom' }]);
  });
});

describe('describeLeadResult', () => {
  it('states success and failure', () => {
    expect(describeLeadResult({ ok: true, id: 'x' })).toMatch(/Saved/);
    expect(describeLeadResult({ ok: false, reason: 'D1 down' })).toMatch(/Not saved.*D1 down/);
  });

  it('is silent when persist is simply not configured', () => {
    expect(describeLeadResult(null, planPersist(undefined, undefined))).toBeNull();
  });

  it('is loud when persist is configured but cannot run', () => {
    expect(describeLeadResult(null, planPersist({}, undefined))).toMatch(/is set but/);
  });
});
