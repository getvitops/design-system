import { describe, expect, test } from 'vite-plus/test';
import { CAMPAIGN_PROVIDERS, validateConfig } from './config.ts';
import { defaultConfig } from './index.ts';

/** A minimal valid config, varied by its `site.campaigns` block. */
function fixture(campaigns: Record<string, unknown> | undefined): unknown {
  return {
    designSystem: { themes: { default: defaultConfig() } },
    organization: { name: 'Acme', email: 'privacy@acme.example' },
    site: {
      defaultLocale: 'en',
      locales: { en: { name: 'English' } },
      environments: { production: { url: 'https://acme.example' } },
      domains: { canonical: 'https://acme.example' },
      ...(campaigns !== undefined ? { campaigns } : {}),
    },
  };
}

const errorsFor = (raw: unknown): string[] => {
  const result = validateConfig(raw);
  return result.ok ? [] : result.errors.map((e) => `${e.path.join('.')}: ${e.message}`);
};

describe('CAMPAIGN_PROVIDERS', () => {
  test('has the campaign tools and the contact-list providers', () => {
    expect([...CAMPAIGN_PROVIDERS].sort()).toEqual([
      'google-contacts',
      'microsoft-365',
      'sendfox',
      'zoho-campaigns',
      'zoho-contacts',
    ]);
  });
});

describe('validateConfig on site.campaigns', () => {
  test('accepts a well-formed sendfox block', () => {
    expect(
      errorsFor(
        fixture({
          provider: 'sendfox',
          lists: { waitlist: { label: 'Waitlist', sendfox: { listId: 7 } } },
        }),
      ),
    ).toEqual([]);
  });

  test('accepts a well-formed zoho-campaigns block', () => {
    expect(
      errorsFor(
        fixture({
          provider: 'zoho-campaigns',
          zohoCampaigns: { dataCenter: 'eu' },
          lists: { blog: { label: 'Blog', zohoCampaigns: { listKey: 'abc' } } },
        }),
      ),
    ).toEqual([]);
  });

  test('accepts a well-formed google-contacts block', () => {
    expect(
      errorsFor(
        fixture({
          provider: 'google-contacts',
          lists: { news: { label: 'News', googleContacts: { group: 'contactGroups/abc123' } } },
        }),
      ),
    ).toEqual([]);
  });

  test('accepts a well-formed microsoft-365 block', () => {
    expect(
      errorsFor(
        fixture({
          provider: 'microsoft-365',
          microsoft365: { tenantId: 'acme.onmicrosoft.com', mailbox: 'news@acme.example' },
          lists: { news: { label: 'News', microsoft365: { folderId: 'AAMk=' } } },
        }),
      ),
    ).toEqual([]);
  });

  test('rejects microsoft-365 without its block', () => {
    expect(
      errorsFor(
        fixture({
          provider: 'microsoft-365',
          lists: { news: { label: 'News', microsoft365: { folderId: 'AAMk=' } } },
        }),
      ).join('\n'),
    ).toContain('site.campaigns.microsoft365 is missing');
  });

  test('rejects a google-contacts list missing its group', () => {
    expect(
      errorsFor(
        fixture({
          provider: 'google-contacts',
          lists: { news: { label: 'News', sendfox: { listId: 1 } } },
        }),
      ).join('\n'),
    ).toContain('list "news" has no googleContacts id');
  });

  test('accepts a zoho-contacts block that names its book', () => {
    expect(
      errorsFor(
        fixture({
          provider: 'zoho-contacts',
          zohoContacts: { dataCenter: 'ca', book: 'org' },
          lists: { news: { label: 'News' } },
        }),
      ),
    ).toEqual([]);
  });

  test('rejects zoho-contacts without its block, or without a book', () => {
    expect(
      errorsFor(fixture({ provider: 'zoho-contacts', lists: { news: { label: 'News' } } })).join(
        '\n',
      ),
    ).toContain('site.campaigns.zohoContacts is missing');
    expect(
      errorsFor(
        fixture({
          provider: 'zoho-contacts',
          zohoContacts: { dataCenter: 'ca' },
          lists: { news: { label: 'News' } },
        }),
      ).length,
    ).toBeGreaterThan(0);
  });

  test('rejects a Zoho Contacts data centre whose host is unverified', () => {
    expect(
      errorsFor(
        fixture({
          provider: 'zoho-contacts',
          zohoContacts: { dataCenter: 'eu', book: 'org' },
          lists: { news: { label: 'News' } },
        }),
      ).length,
    ).toBeGreaterThan(0);
  });

  test('is optional', () => {
    expect(errorsFor(fixture(undefined))).toEqual([]);
  });

  test('rejects zoho-campaigns without its block', () => {
    expect(
      errorsFor(
        fixture({
          provider: 'zoho-campaigns',
          lists: { blog: { label: 'Blog', zohoCampaigns: { listKey: 'abc' } } },
        }),
      ).join('\n'),
    ).toContain('site.campaigns.zohoCampaigns is missing');
  });

  test('rejects a list missing the id its provider needs', () => {
    expect(
      errorsFor(
        fixture({
          provider: 'sendfox',
          lists: { waitlist: { label: 'Waitlist', zohoCampaigns: { listKey: 'abc' } } },
        }),
      ).join('\n'),
    ).toContain('list "waitlist" has no sendfox id');
  });

  test('rejects an unsupported provider and unknown keys', () => {
    expect(errorsFor(fixture({ provider: 'mailchimp', lists: {} })).length).toBeGreaterThan(0);
    expect(
      errorsFor(
        fixture({
          provider: 'sendfox',
          lists: { w: { label: 'W', sendfox: { listId: 1 } } },
          nope: true,
        }),
      ).length,
    ).toBeGreaterThan(0);
  });

  test('accepts the Canadian Zoho Campaigns data centre', () => {
    expect(
      errorsFor(
        fixture({
          provider: 'zoho-campaigns',
          zohoCampaigns: { dataCenter: 'ca' },
          lists: { b: { label: 'B', zohoCampaigns: { listKey: 'k' } } },
        }),
      ),
    ).toEqual([]);
  });

  test('rejects a Zoho Campaigns data centre with no known API host', () => {
    expect(
      errorsFor(
        fixture({
          provider: 'zoho-campaigns',
          zohoCampaigns: { dataCenter: 'sa' },
          lists: { b: { label: 'B', zohoCampaigns: { listKey: 'k' } } },
        }),
      ).length,
    ).toBeGreaterThan(0);
  });
});
