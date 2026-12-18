import { describe, expect, it } from 'vite-plus/test';
import type { Config } from '@getvitops/generator';
import { consentRequester } from './consent-requester.ts';

function config(
  organization: Record<string, unknown> | undefined,
  site: Record<string, unknown> = {},
): Config {
  return {
    designSystem: { themes: { default: {} } },
    organization,
    site: {
      defaultLocale: 'en',
      locales: { en: {}, fr: {} },
      environments: { production: { url: 'https://acme.ca' } },
      ...site,
    },
  } as unknown as Config;
}

const campaigns = {
  provider: 'sendfox',
  lists: { news: { label: 'News', sendfox: { listId: 1 } } },
};
const acme = {
  name: { en: 'Acme Lawn Care', fr: 'Acme Entretien' },
  email: 'hello@acme.ca',
  address: { streetAddress: '1 Bank St', addressLocality: 'Ottawa', addressRegion: 'ON' },
};

describe('consentRequester', () => {
  it('names the organization per locale and links each language’s privacy CASL section', () => {
    const r = consentRequester(
      config(acme, { campaigns, legal: { privacyPolicy: { enabled: true } } }),
    );
    expect(r.names).toEqual({ en: 'Acme Lawn Care', fr: 'Acme Entretien' });
    expect(r.details).toEqual({
      en: '/privacy#commercial-electronic-messages',
      fr: '/fr/confidentialite#commercial-electronic-messages',
    });
    expect(r.missing).toEqual([]);
  });

  it('keeps the address and a contact as the fallback when there is no privacy policy', () => {
    const r = consentRequester(config(acme, { campaigns }));
    expect(r.details).toEqual({});
    expect(r.address).toEqual(['1 Bank St', 'Ottawa, ON']);
    expect(r.email).toBe('hello@acme.ca');
    expect(r.missing).toEqual([]);
  });

  it('says what a sign-up site cannot state', () => {
    expect(consentRequester(config(undefined, { campaigns })).missing).toEqual([
      'organization.name',
      'organization.address (or site.legal.privacyPolicy)',
      'organization.email or organization.phone',
    ]);
  });

  it('never warns a site without an email list', () => {
    expect(consentRequester(config(undefined)).missing).toEqual([]);
  });
});
