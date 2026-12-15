import * as z from '@zod/mini';
import { desc } from './desc.ts';
import {
  CAMPAIGN_PROVIDERS,
  ZOHO_CAMPAIGNS_DATA_CENTERS,
  ZOHO_CONTACTS_DATA_CENTERS,
} from './providers.ts';

export const CampaignProviderSchema = z.enum(CAMPAIGN_PROVIDERS);

export const ZohoCampaignsConfigSchema = z.strictObject({
  dataCenter: desc(
    z.enum(ZOHO_CAMPAIGNS_DATA_CENTERS),
    "The account's data centre — decides both the OAuth accounts host and the Campaigns API host (`campaigns.zoho.<dc>`, except `ca`, which is `campaigns.zohocloud.ca`).",
  ),
});

export const CampaignListSchema = z.strictObject({
  label: desc(
    z.string(),
    'Human name for the list ("Waitlist"). Shown in the notification email that records the opt-in.',
  ),
  zohoCampaigns: desc(
    z.optional(z.strictObject({ listKey: z.string() })),
    'Zoho Campaigns list key. Required when `provider` is `zoho-campaigns`.',
  ),
  sendfox: desc(
    z.optional(z.strictObject({ listId: z.number() })),
    'SendFox list id. Required when `provider` is `sendfox`.',
  ),
  googleContacts: desc(
    z.optional(z.strictObject({ group: z.string() })),
    'Google contact group resource name (`contactGroups/abc123`). Required when `provider` is `google-contacts`. `vitops campaigns setup` creates the group and records this.',
  ),
  microsoft365: desc(
    z.optional(z.strictObject({ folderId: z.string() })),
    'Microsoft 365 contact folder id. Required when `provider` is `microsoft-365`. `vitops campaigns setup` creates the folder and records this.',
  ),
});

export const ZohoContactsConfigSchema = z.strictObject({
  dataCenter: desc(
    z.enum(ZOHO_CONTACTS_DATA_CENTERS),
    "The account's data centre: `com` or `ca` (`contacts.zohocloud.ca`). Decides the OAuth accounts host and the Contacts API host.",
  ),
  book: desc(
    z.enum(['org', 'personal']),
    "Which address book a signup is written to. `org` is shared with EVERY user in the Zoho organization (Org Contacts); `personal` is the connected user's own My Contacts. Required, with no default, because the wrong choice exposes subscribers' details org-wide.",
  ),
});

export const Microsoft365ConfigSchema = z.strictObject({
  tenantId: desc(
    z.string(),
    'Entra (Azure AD) tenant id or verified domain that owns the mailbox.',
  ),
  mailbox: desc(
    z.string(),
    'User principal name of the one mailbox whose contacts are written (`news@acme.example`). Scope the app registration to this mailbox with an application access policy or RBAC for Applications: `Contacts.ReadWrite` as an application permission otherwise reaches every mailbox in the tenant.',
  ),
});

/**
 * Email-list signups. Independent of `site.crm`: a contact form wants a reply, a signup wants a
 * stream of messages, and the two carry different consent. This block owns the signup;
 * `site.crm` keeps owning the enquiry. Credentials never live here.
 */
export const CampaignsSchema = z.strictObject({
  provider: desc(CampaignProviderSchema, 'Which email-campaign tool holds the subscriber lists.'),
  enabled: desc(
    z.optional(z.boolean()),
    'Set false to keep the block on record without subscribing anyone.',
  ),
  lists: desc(
    z.record(z.string(), CampaignListSchema),
    'Subscribable lists, keyed by the name a form submits (`waitlist`, `blog`, `reports`).',
  ),
  zohoCampaigns: desc(
    z.optional(ZohoCampaignsConfigSchema),
    'Required when `provider` is `zoho-campaigns`.',
  ),
  microsoft365: desc(
    z.optional(Microsoft365ConfigSchema),
    'Required when `provider` is `microsoft-365`.',
  ),
  zohoContacts: desc(
    z.optional(ZohoContactsConfigSchema),
    'Required when `provider` is `zoho-contacts`.',
  ),
  consentField: desc(
    z.optional(z.string()),
    "Form field that carries the visitor's explicit opt-in (default `subscribe`). A signup is only attempted when it is ticked or submitted truthy; the tick is the consent record.",
  ),
  listField: desc(
    z.optional(z.string()),
    'Form field naming the list key(s) to join (default `list`). May hold several keys; omit it when exactly one list is configured.',
  ),
  mirrorToCrm: desc(
    z.optional(z.boolean()),
    'When `site.crm` is also configured, record the signup on the CRM contact as a fact ("Signed up: waitlist"), never as subscription state (default true). Turn off when the client already syncs the CRM to the campaign tool.',
  ),
});

export type CampaignsConfig = z.infer<typeof CampaignsSchema>;
export type CampaignListConfig = z.infer<typeof CampaignListSchema>;
export type ZohoCampaignsConfig = z.infer<typeof ZohoCampaignsConfigSchema>;
export type Microsoft365Config = z.infer<typeof Microsoft365ConfigSchema>;
export type ZohoContactsConfig = z.infer<typeof ZohoContactsConfigSchema>;
