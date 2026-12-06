import { describe, expect, it } from 'vite-plus/test';
import { readMarketingConsent } from '../tracking/consent.ts';
import { planAdUpload, type AdUploadPlanInput } from './ad-upload-plan.ts';

const CLICK_IDS = ['gclid', 'gbraid', 'wbraid'] as const;

const base = (over: Partial<AdUploadPlanInput> = {}): AdUploadPlanInput => ({
  event: { type: 'form', tracking: { gclid: 'abc' } },
  config: { reporting: 'server', accountId: '123-456-7890', conversionActionId: { form: '999' } },
  hasCredentials: true,
  consent: 'granted',
  clickIdParams: CLICK_IDS,
  ...over,
});

describe('planAdUpload', () => {
  it('enables a configured, consented upload and names the click id and action', () => {
    expect(planAdUpload(base())).toEqual({
      enabled: true,
      conversionActionId: '999',
      clickId: { param: 'gclid', value: 'abc' },
      sendIdentifiers: false,
    });
  });

  describe('identifiers (Enhanced Conversions for leads)', () => {
    const noClick = { type: 'form' as const, tracking: {} };

    it('sends identifiers with a click id only on an explicit grant', () => {
      expect(planAdUpload(base({ hasIdentity: true })).sendIdentifiers).toBe(true);
      expect(planAdUpload(base({ hasIdentity: true, consent: 'unasked' })).sendIdentifiers).toBe(
        false,
      );
    });

    it('allows an upload with no click id when identifiers exist and consent is granted', () => {
      const plan = planAdUpload(base({ event: noClick, hasIdentity: true }));
      expect(plan).toEqual({ enabled: true, conversionActionId: '999', sendIdentifiers: true });
    });

    it.each(['unasked', 'declined'] as const)(
      'skips an identifier-only upload when %s',
      (consent) => {
        const plan = planAdUpload(base({ event: noClick, hasIdentity: true, consent }));
        expect(plan.enabled).toBe(false);
      },
    );

    it('says why when identifiers exist but consent was not granted', () => {
      const plan = planAdUpload(base({ event: noClick, hasIdentity: true, consent: 'unasked' }));
      expect(plan.skipKind).toBe('no-click-id');
      expect(plan.skip).toContain('granted');
    });
  });

  it('uses click ids in precedence order', () => {
    const plan = planAdUpload(
      base({ event: { type: 'form', tracking: { wbraid: 'w', gclid: 'g' } } }),
    );
    expect(plan.clickId).toEqual({ param: 'gclid', value: 'g' });
  });

  it.each([
    ['client reporting', { reporting: 'client' as const, accountId: '1' }, 'not-server-reporting'],
    ['no config at all', undefined, 'not-server-reporting'],
    ['no account', { reporting: 'server' as const }, 'no-account'],
    [
      'no action for this event type',
      { reporting: 'server' as const, accountId: '1', conversionActionId: { call: '5' } },
      'no-conversion-action',
    ],
  ])('skips with a reason for %s', (_name, config, kind) => {
    const plan = planAdUpload(base({ config: config as AdUploadPlanInput['config'] }));
    expect(plan.enabled).toBe(false);
    expect(plan.skipKind).toBe(kind);
    expect(plan.skip).toBeTruthy();
  });

  it('skips an organic visit with no click id', () => {
    const plan = planAdUpload(base({ event: { type: 'form', tracking: null } }));
    expect(plan).toMatchObject({ enabled: false, skipKind: 'no-click-id' });
  });

  it('skips when credentials did not resolve', () => {
    expect(planAdUpload(base({ hasCredentials: false }))).toMatchObject({
      enabled: false,
      skipKind: 'no-credentials',
    });
  });

  describe('consent', () => {
    it('a decline always wins, even with a click id still on the cookie', () => {
      expect(planAdUpload(base({ consent: 'declined' }))).toMatchObject({
        enabled: false,
        skipKind: 'consent-declined',
      });
    });

    it('a decline is reported before a missing click id, because it is the more telling reason', () => {
      const plan = planAdUpload(
        base({ consent: 'declined', event: { type: 'form', tracking: null } }),
      );
      expect(plan.skipKind).toBe('consent-declined');
    });

    it('unasked still uploads when a click id evidences the site gate (no-banner sites)', () => {
      expect(planAdUpload(base({ consent: 'unasked' })).enabled).toBe(true);
    });

    it('unasked with no click id uploads nothing', () => {
      const plan = planAdUpload(
        base({ consent: 'unasked', event: { type: 'form', tracking: null } }),
      );
      expect(plan.enabled).toBe(false);
    });
  });
});

describe('readMarketingConsent', () => {
  const cookie = (value: unknown) => `vitops_consent=${encodeURIComponent(JSON.stringify(value))}`;

  it('reads a grant and a decline', () => {
    expect(readMarketingConsent(cookie({ v: 2, ts: 1, c: { marketing: true } }))).toBe('granted');
    expect(readMarketingConsent(cookie({ v: 2, ts: 1, c: { marketing: false } }))).toBe('declined');
  });

  it('finds it among other cookies', () => {
    const header = `a=1; ${cookie({ v: 2, ts: 1, c: { marketing: true } })}; _ac=x`;
    expect(readMarketingConsent(header)).toBe('granted');
  });

  it('treats a category never put to the visitor as unasked, not declined', () => {
    expect(readMarketingConsent(cookie({ v: 2, ts: 1, c: { analytics: true } }))).toBe('unasked');
  });

  it.each([
    ['no header', null],
    ['an empty header', ''],
    ['no consent cookie', 'a=1; b=2'],
    ['malformed JSON', 'vitops_consent=%7Bnope'],
    ['a future version', cookie({ v: 3, ts: 1, c: { marketing: true } })],
    ['an old version', cookie({ v: 1, ts: 1, c: { marketing: true } })],
    ['a missing choices object', cookie({ v: 2, ts: 1 })],
    ['a non-boolean flag', cookie({ v: 2, ts: 1, c: { marketing: 'yes' } })],
    ['a non-object payload', cookie('granted')],
  ])('reads %s as unasked, never as a permissive guess', (_name, header) => {
    expect(readMarketingConsent(header)).toBe('unasked');
  });
});
