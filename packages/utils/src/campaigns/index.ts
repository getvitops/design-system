/**
 * Email-list signups — plan, dispatch.
 *
 * Pure-planner / executor split like `crm/`: `plan.ts` decides whether and which lists,
 * the executors (`zoho-campaigns.ts`, `sendfox.ts`) make the call and decide nothing.
 * `deliverToCampaigns` never throws: a campaign-tool outage must not lose a signup or fail the
 * request, so the caller always gets a `CampaignsResult` to fold into the notification email.
 *
 * Subscription *state* (confirmed, unsubscribed, bounced) lives in the campaign tool. This module
 * only asks; it never mirrors that state anywhere.
 *
 * Worker-safe: no Node builtins (`worker-safe.test.ts`).
 */
import type { ConversionEvent } from '../tracking/types.ts';
import { identifySubmitter } from '../tracking/identity.ts';
import { subscribeToGoogleContacts } from './google-contacts.ts';
import { subscribeToMicrosoft365 } from './microsoft-365.ts';
import { planCampaigns } from './plan.ts';
import { subscribeToSendFox } from './sendfox.ts';
import { subscribeToZohoCampaigns } from './zoho-campaigns.ts';
import { subscribeToZohoContacts } from './zoho-contacts.ts';
import type {
  CampaignCredentials,
  CampaignListOutcome,
  CampaignsConfig,
  CampaignsResult,
} from './types.ts';
import { CAMPAIGN_PROVIDER_LABELS, CONTACT_LIST_PROVIDERS } from './types.ts';

export interface CampaignsDeps {
  credentials?: CampaignCredentials | undefined;
  fetch?: typeof fetch | undefined;
  timeoutMs?: number | undefined;
  /** The page the visitor signed up on, recorded as part of the opt-in evidence. */
  pageUri?: string | undefined;
}

export async function deliverToCampaigns(
  event: ConversionEvent,
  config: CampaignsConfig | undefined,
  deps: CampaignsDeps = {},
): Promise<CampaignsResult | null> {
  const plan = planCampaigns(event, config, deps.credentials);
  // `null` = nothing was asked for, so the notification says nothing. A non-opted-in contact
  // form is the normal case and must not produce a "⚠ not subscribed" line on every enquiry.
  if (!config || !plan.provider) return null;
  if (!plan.enabled || !deps.credentials) {
    return { ok: false, provider: plan.provider, lists: [], reason: plan.skip };
  }

  const identity = identifySubmitter(event.formData ?? {});
  const email = identity.email ?? event.email;
  if (!email) {
    return {
      ok: false,
      provider: plan.provider,
      lists: [],
      reason: 'No email address to subscribe.',
    };
  }
  const subscriber = { email, firstName: identity.firstName, lastName: identity.lastName };

  const fetchImpl = deps.fetch ?? fetch;
  const timeoutMs = deps.timeoutMs ?? 5_000;
  const credentials = deps.credentials;
  let lists: CampaignListOutcome[] = [];

  switch (config.provider) {
    case 'zoho-campaigns': {
      if (credentials.provider !== 'zoho-campaigns') break;
      // Zoho takes one list per call; run them together, each isolated from the others' failures.
      lists = await Promise.all(
        plan.lists.map((l) =>
          subscribeToZohoCampaigns(
            subscriber,
            l.config.zohoCampaigns!.listKey,
            config.zohoCampaigns!,
            credentials.zohoCampaigns,
            fetchImpl,
            timeoutMs,
            l.key,
          ),
        ),
      );
      break;
    }
    case 'sendfox': {
      if (credentials.provider !== 'sendfox') break;
      lists = await subscribeToSendFox(
        subscriber,
        plan.lists.map((l) => l.config.sendfox!.listId),
        plan.lists.map((l) => l.key),
        credentials.sendfox,
        fetchImpl,
        timeoutMs,
      );
      break;
    }
    case 'google-contacts': {
      if (credentials.provider !== 'google-contacts') break;
      lists = await subscribeToGoogleContacts(
        subscriber,
        plan.lists.map((l) => l.config.googleContacts!.group),
        plan.lists.map((l) => l.key),
        credentials.googleContacts,
        fetchImpl,
        timeoutMs,
      );
      break;
    }
    case 'microsoft-365': {
      if (credentials.provider !== 'microsoft-365') break;
      lists = await subscribeToMicrosoft365(
        subscriber,
        plan.lists.map((l) => l.config.microsoft365!.folderId),
        plan.lists.map((l) => l.key),
        config.microsoft365!,
        credentials.microsoft365,
        fetchImpl,
        timeoutMs,
      );
      break;
    }
    case 'zoho-contacts': {
      if (credentials.provider !== 'zoho-contacts') break;
      lists = await subscribeToZohoContacts(
        subscriber,
        plan.lists.map((l) => l.label),
        plan.lists.map((l) => l.key),
        config.zohoContacts!,
        credentials.zohoContacts,
        fetchImpl,
        timeoutMs,
      );
      break;
    }
    default: {
      // A provider added to `CampaignProvider` with no case above fails the build here.
      const _exhaustive: never = config.provider;
      return _exhaustive;
    }
  }

  if (lists.length === 0)
    return {
      ok: false,
      provider: config.provider,
      lists,
      reason: 'Credentials/provider mismatch.',
    };

  return {
    ok: lists.every((l) => l.ok),
    provider: config.provider,
    lists,
    consent: { at: event.at, ip: event.ip, pageUri: deps.pageUri },
  };
}

/** One human-readable line for the notification email's Delivery section. It carries the opt-in
 * evidence (when, from where) so the email doubles as the CASL consent record. */
export function describeCampaignsResult(result: CampaignsResult | null): string | null {
  if (!result) return null;
  const name = CAMPAIGN_PROVIDER_LABELS[result.provider];
  if (result.lists.length === 0)
    return `⚠ Not subscribed on ${name}: ${result.reason ?? 'unknown reason'}`;

  const ok = result.lists.filter((l) => l.ok).map((l) => l.key);
  const failed = result.lists.filter((l) => !l.ok);
  const proof = result.consent
    ? ` (opt-in ${new Date(result.consent.at).toISOString()}${result.consent.pageUri ? ` from ${result.consent.pageUri}` : ''}${result.consent.ip ? `, ip ${result.consent.ip}` : ''})`
    : '';
  const parts: string[] = [];
  // A contact list keeps no unsubscribe state, so the person reading this email owns that duty.
  const contactList = CONTACT_LIST_PROVIDERS.has(result.provider);
  if (ok.length)
    parts.push(`${contactList ? 'Added to' : 'Subscribed to'} ${ok.join(', ')} on ${name}${proof}`);
  for (const f of failed)
    parts.push(
      `⚠ Not ${contactList ? 'added to' : 'subscribed to'} ${f.key} on ${name}: ${f.reason ?? 'unknown reason'}`,
    );
  if (contactList && ok.length)
    parts.push('contact list only — unsubscribe requests must be honoured by hand (CASL)');
  return parts.join('; ');
}

export { isOptedIn, planCampaigns, PROVIDER_REQUIREMENTS } from './plan.ts';
export {
  createGoogleContactGroup,
  createMicrosoft365ContactFolder,
  fetchGoogleContactGroups,
  fetchMicrosoft365ContactFolders,
  fetchSendFoxLists,
  fetchZohoCampaignsLists,
  missingLists,
} from './lists.ts';
export type { LiveList, ListProblem } from './lists.ts';
export { subscribeToSendFox } from './sendfox.ts';
export {
  clearGoogleContactsTokenCache,
  googleContactsAccessToken,
  subscribeToGoogleContacts,
} from './google-contacts.ts';
export {
  clearMicrosoft365TokenCache,
  mailboxPath,
  microsoft365AccessToken,
  subscribeToMicrosoft365,
} from './microsoft-365.ts';
export { subscribeToZohoCampaigns, zohoCampaignsHost } from './zoho-campaigns.ts';
export { subscribeToZohoContacts, verifyZohoContacts, zohoContactsHost } from './zoho-contacts.ts';
export { CAMPAIGN_PROVIDER_LABELS, CONTACT_LIST_PROVIDERS } from './types.ts';
export type {
  CampaignCredentials,
  GoogleContactsCredentials,
  Microsoft365Config,
  Microsoft365Credentials,
  CampaignListConfig,
  CampaignListOutcome,
  CampaignPlan,
  CampaignProvider,
  CampaignSubscriber,
  CampaignTarget,
  CampaignsConfig,
  CampaignsResult,
  ConsentRecord,
  SendFoxCredentials,
  ZohoCampaignsConfig,
  ZohoCampaignsCredentials,
  ZohoContactsConfig,
  ZohoContactsCredentials,
} from './types.ts';
