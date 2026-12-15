/**
 * Closed provider lists, as bare literals. No zod import — see vite.config.ts for why this is its own entry.
 */

/**
 * The ad platforms `vitops ads` can link a site to.
 *
 * A closed enum, mirroring `AD_PROVIDER_KEYS` in `@getvitops/utils/ads` — that
 * module owns what each platform *can do* (whether it verifies a domain, what its
 * tag is, which click ID it stamps), this owns what a config may *say*. Mirrored
 * rather than derived because a `z.enum` needs literals to reach the published JSON
 * Schema; `config.test.ts` asserts the two lists are the same set, so a provider
 * added to one and not the other fails the build rather than silently getting no
 * verification step and no tag.
 */
export const AD_PROVIDERS = [
  'google',
  'meta',
  'linkedin',
  'reddit',
  'tiktok',
  'microsoft',
  'pinterest',
  'snapchat',
] as const;

export type AdProvider = (typeof AD_PROVIDERS)[number];

/**
 * The CRMs this toolchain can push a form submission into.
 *
 * A closed enum, mirroring `CrmProvider` in `@getvitops/utils/crm` — that module
 * owns what each provider's API needs, this owns what a config may say.
 * Mirrored rather than derived for the same reason `AD_PROVIDERS` is: a
 * `z.enum` needs literals to reach the published JSON Schema.
 */
export const CRM_PROVIDERS = ['hubspot', 'bigin', 'jobber'] as const;

export type CrmProviderConfig = (typeof CRM_PROVIDERS)[number];

export const BIGIN_DATA_CENTERS = ['com', 'ca', 'eu', 'in', 'com.au', 'jp'] as const;

/**
 * The email-campaign tools a signup can subscribe a visitor to.
 *
 * Mirrored by `CampaignProvider` in `@getvitops/utils/campaigns`, for the same reason
 * `CRM_PROVIDERS` is a literal list: a `z.enum` needs literals to reach the published JSON
 * Schema. HubSpot joins in a later phase, because it rides on the CRM's own Forms submission.
 *
 * `google-contacts` and `microsoft-365` are *contact-list* providers: a signup becomes a contact in
 * a Google contact group or a Microsoft 365 contact folder, for clients with no campaign tool.
 * They hold no subscription state, so unsubscribing is handled by hand. `zoho-contacts` is the
 * standalone Zoho Contacts app (not Zoho Mail's organization mail groups, which are distribution
 * lists). Its public API cannot add a contact to a category, so it files the contact with the list
 * recorded in the notes and nothing more.
 */
export const CAMPAIGN_PROVIDERS = [
  'zoho-campaigns',
  'sendfox',
  'google-contacts',
  'microsoft-365',
  'zoho-contacts',
] as const;

export type CampaignProviderConfig = (typeof CAMPAIGN_PROVIDERS)[number];

/**
 * Zoho data centres whose Campaigns API host is known. `ca` is `campaigns.zohocloud.ca`, verified
 * against a live Canadian account rather than Zoho's docs (which name no Canadian host).
 */
export const ZOHO_CAMPAIGNS_DATA_CENTERS = ['com', 'ca', 'eu', 'in', 'com.au', 'jp'] as const;

/**
 * Zoho Contacts data centres whose API host is verified. `com` is the host in Zoho's own sample
 * request; `ca` is `contacts.zohocloud.ca`, confirmed against a live Canadian account (Zoho's docs
 * name no other region). The rest are not listed until someone has seen their host answer.
 */
export const ZOHO_CONTACTS_DATA_CENTERS = ['com', 'ca'] as const;

/**
 * How long `site.notifications.persist` keeps a stored submission when `retentionDays` is not set.
 *
 * A bare number in this entry for one reason: three places must agree on it, because one of them is
 * a public statement. The lead store computes `retainUntil` from it (`@getvitops/utils/notify`, a
 * Worker module, which may take values only from this entry, never the zod root), the privacy policy
 * states it, and the config reference documents it. Two years: long enough to answer a complaint
 * about an old opt-in, short enough to defend as "only as long as necessary".
 */
export const DEFAULT_LEAD_RETENTION_DAYS = 730;
