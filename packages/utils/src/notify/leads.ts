/**
 * The durable lead record: what was submitted, the consent evidence, and what was delivered where.
 *
 * Until now the notification email was the only proof of a form submission or a CASL opt-in. An
 * email is a fine alert and a poor record: it can be deleted, filtered, bounced, or sit in one
 * person's inbox, and an erasure or access request (PIPEDA, Quebec Law 25) has nothing to search.
 * This is the `persist` channel the notify module has long listed as planned.
 *
 * Same shape as `crm/` and `campaigns/`: a pure plan that says why it is off, a pure record builder,
 * and an executor that never throws. A failed write is a `LeadPersistResult` for the email to state,
 * never an error in the request, because the visitor has already submitted and the email still goes.
 *
 * The store is an interface one method wide, deliberately the same as EmDash's
 * `StorageCollection.put`, so a plugin storage collection satisfies it with no adapter. Worker-safe:
 * `crypto.randomUUID` is a global, and nothing here touches a Node builtin.
 *
 * **What is stored, and why that much.** The submitted fields (the thing the visitor sent), the
 * consent evidence (CASL wants the time, the page and the wording's outcome, and the IP is the
 * conventional corroboration), and delivery outcomes. Attribution is reduced to UTM fields and the
 * *names* of click ids present, never their values: the value identifies a visit to an ad platform
 * and the record has no use for it. Everything here expires (`retainUntil`).
 */
import { DEFAULT_LEAD_RETENTION_DAYS } from '@getvitops/config/providers';
import type { MarketingConsent } from '../tracking/consent.ts';
import { identifySubmitter } from '../tracking/identity.ts';
import type { ConversionEvent } from '../tracking/types.ts';

/** Used when `notifications.persist.retentionDays` is not set. Owned by `@getvitops/config`, because
 * the privacy policy states this number and must read the same one. */
export const DEFAULT_RETENTION_DAYS = DEFAULT_LEAD_RETENTION_DAYS;

export interface LeadDelivery {
  /** `crm`, `campaigns`, `google-ads`: whichever were attempted for this submission. */
  channel: string;
  ok: boolean;
  reason?: string | undefined;
}

export interface LeadRecord {
  id: string;
  /** Epoch ms. Indexed, so the admin list and the retention prune can range over it. */
  at: number;
  /** Epoch ms after which the record is deleted. Indexed. */
  retainUntil: number;
  type: 'form';
  /** The page the form was on (the `Referer`). */
  pageUri?: string | undefined;
  /** The submitted fields, honeypots and the Turnstile token already removed. */
  fields: Record<string, string>;
  /** Lower-cased and trimmed, at the top level so an erasure request can look a person up. */
  email?: string | undefined;
  name?: string | undefined;
  phone?: string | undefined;
  attribution: {
    utm: Record<string, string>;
    /** Which click-id params were present (`gclid`, `fbclid`, …), never their values. */
    clickIds: string[];
  };
  consent: {
    /** The visitor's `marketing` choice at submission, from the consent cookie. */
    marketing: MarketingConsent;
    /** Present only when the visitor opted in to an email list in this submission. */
    optIn?:
      | {
          lists: string[];
          at: number;
          ip?: string | undefined;
          pageUri?: string | undefined;
        }
      | undefined;
  };
  ip?: string | undefined;
  userAgent?: string | undefined;
  delivery: LeadDelivery[];
}

/** One method wide on purpose: EmDash's `StorageCollection.put(id, data)` satisfies it as-is. */
export interface LeadStore {
  put(id: string, record: LeadRecord): Promise<void>;
}

export interface LeadPersistConfig {
  retentionDays?: number | undefined;
}

export interface LeadPersistPlan {
  enabled: boolean;
  /** Why it is off. Present iff `enabled` is false. */
  skip?: string;
  retentionDays: number;
}

export function planPersist(
  config: LeadPersistConfig | undefined,
  store: LeadStore | undefined,
): LeadPersistPlan {
  if (!config) {
    return {
      enabled: false,
      retentionDays: DEFAULT_RETENTION_DAYS,
      skip: 'No `notifications.persist` configured.',
    };
  }
  const retentionDays = config.retentionDays ?? DEFAULT_RETENTION_DAYS;
  if (!store) {
    return {
      enabled: false,
      retentionDays,
      skip: '`notifications.persist` is set but this environment has no lead store.',
    };
  }
  return { enabled: true, retentionDays };
}

export interface BuildLeadInput {
  event: ConversionEvent;
  id: string;
  retentionDays: number;
  pageUri?: string | undefined;
  marketing: MarketingConsent;
  /** Lists the visitor opted in to in this submission, by label. Empty or omitted when none. */
  optInLists?: readonly string[] | undefined;
  delivery?: readonly LeadDelivery[] | undefined;
}

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'] as const;
/** The click-id params this toolchain knows, kept by name only. */
const CLICK_ID_KEYS = ['gclid', 'gbraid', 'wbraid', 'fbclid', 'msclkid', 'ttclid', 'li_fat_id'];

const DAY_MS = 86_400_000;

/**
 * One form submission as a record, purely. Returns `null` for anything that is not a form with
 * fields: a `tel:` or `mailto:` beacon carries no submitter, so there is nothing to keep.
 */
export function buildLeadRecord(input: BuildLeadInput): LeadRecord | null {
  const { event } = input;
  if (event.type !== 'form' || !event.formData) return null;

  const who = identifySubmitter(event.formData);
  const email = who.email?.trim().toLowerCase();

  const utm: Record<string, string> = {};
  const clickIds: string[] = [];
  for (const key of UTM_KEYS) {
    const value = event.tracking?.[key];
    if (value) utm[key] = String(value);
  }
  for (const key of CLICK_ID_KEYS) {
    if (event.tracking?.[key]) clickIds.push(key);
  }

  const optInLists = input.optInLists?.length ? [...input.optInLists] : undefined;

  return {
    id: input.id,
    at: event.at,
    retainUntil: event.at + input.retentionDays * DAY_MS,
    type: 'form',
    pageUri: input.pageUri,
    fields: { ...event.formData },
    email: email || undefined,
    // Not `fullName`: that falls back to the email or "Unknown", which would put a placeholder in
    // a record someone may later be asked to produce.
    name: [who.firstName, who.lastName].filter(Boolean).join(' ') || undefined,
    phone: who.phone || undefined,
    attribution: { utm, clickIds },
    consent: {
      marketing: input.marketing,
      ...(optInLists
        ? { optIn: { lists: optInLists, at: event.at, ip: event.ip, pageUri: input.pageUri } }
        : {}),
    },
    ip: event.ip,
    userAgent: event.userAgent,
    delivery: [...(input.delivery ?? [])],
  };
}

/** Never thrown: a store outage comes back as `ok: false`, like every other executor here. */
export interface LeadPersistResult {
  ok: boolean;
  id?: string | undefined;
  reason?: string | undefined;
}

export interface LeadDeps {
  store?: LeadStore | undefined;
  /** Injected so a test pins the id; defaults to `crypto.randomUUID()`. */
  newId?: (() => string) | undefined;
  pageUri?: string | undefined;
  marketing: MarketingConsent;
  optInLists?: readonly string[] | undefined;
  delivery?: readonly LeadDelivery[] | undefined;
}

/**
 * Plan, build and write one lead. `null` means the channel is off or the event has nothing to keep
 * (the plan's reason is `planPersist`'s to report); a result means a write was attempted.
 */
export async function deliverToLeadStore(
  event: ConversionEvent,
  config: LeadPersistConfig | undefined,
  deps: LeadDeps,
): Promise<LeadPersistResult | null> {
  const plan = planPersist(config, deps.store);
  if (!plan.enabled || !deps.store) return null;

  const record = buildLeadRecord({
    event,
    id: (deps.newId ?? (() => crypto.randomUUID()))(),
    retentionDays: plan.retentionDays,
    pageUri: deps.pageUri,
    marketing: deps.marketing,
    optInLists: deps.optInLists,
    delivery: deps.delivery,
  });
  if (!record) return null;

  try {
    await deps.store.put(record.id, record);
    return { ok: true, id: record.id };
  } catch (err) {
    return {
      ok: false,
      reason: `Could not save the submission: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}

/** A one-line delivery note, matching `describeCrmResult`'s shape. */
export function describeLeadResult(
  result: LeadPersistResult | null,
  plan?: Pick<LeadPersistPlan, 'enabled' | 'skip'>,
): string | null {
  if (result?.ok) return 'Saved to the site’s lead log';
  if (result) return `⚠ Not saved to the lead log: ${result.reason ?? 'unknown reason'}`;
  // Configured but unable to run is a misconfiguration worth saying aloud; "not configured" is not.
  if (plan && !plan.enabled && plan.skip?.includes('is set but')) return `⚠ ${plan.skip}`;
  return null;
}
