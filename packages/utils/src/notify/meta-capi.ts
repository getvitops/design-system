/**
 * Meta Conversions API: the server-side counterpart to the Meta pixel, for a site whose
 * `site.ads.meta.reporting` is `"server"`.
 *
 * Same contract as the other executors: a pure plan that says why it is off, a pure body builder, and an
 * executor that never throws. A lost ad report is not a lost lead.
 *
 * **Consent.** The same rule as `planAdUpload`. A decline always skips. A click identifier (`fbclid` on
 * `_ac`, or the `_fbp` cookie the pixel sets only after consent) is evidence of the site's own gate, so a
 * visitor who was never asked is reported on those alone. Hashed email, phone and name are sent only on an
 * explicit `granted`.
 *
 * **No double counting.** Today the generated pixel bootstrap fires `PageView` only, never `Lead`, so a
 * server-reported conversion is the only one Meta sees. `event_id` is still sent, so a site that later adds
 * a browser `Lead` with the same `eventID` is de-duplicated (Meta matches `event_name` + `event_id`, within
 * 48 hours).
 *
 * Built from Meta's published reference (Graph API v27.0, the version its examples use on 2026-12-06), not
 * run against a live pixel. Send one with `testEventCode` and watch Events Manager > Test events before
 * relying on it, then drop this paragraph.
 *
 * The access token travels as the documented `access_token` query parameter, so the request URL is a
 * secret: it must never appear in a log or an error message, and nothing here puts it in `reason`.
 */
import type { MarketingConsent } from '../tracking/consent.ts';
import { identifySubmitter } from '../tracking/identity.ts';
import type { ConversionEvent } from '../tracking/types.ts';
import { digitsOnly, sha256Hex, toE164 } from './hash.ts';

const META_API_VERSION = 'v27.0';

export interface MetaCapiCredentials {
  /** A Conversions API access token from Events Manager. Never config. */
  accessToken: string;
}

export interface MetaCapiConfig {
  pixelId?: string | undefined;
  reporting?: 'client' | 'server' | undefined;
}

export type MetaSkipKind =
  | 'not-server-reporting'
  | 'no-pixel'
  | 'consent-declined'
  | 'no-user-agent'
  | 'no-match-keys'
  | 'no-credentials';

export interface MetaPlan {
  enabled: boolean;
  skip?: string;
  skipKind?: MetaSkipKind;
  /** Whether hashed email/phone/name may be sent: true only for an explicit `granted`. */
  sendIdentifiers?: boolean;
}

export interface MetaPlanInput {
  event: Pick<ConversionEvent, 'type' | 'tracking' | 'userAgent' | 'formData'>;
  config: MetaCapiConfig | undefined;
  hasCredentials: boolean;
  consent: MarketingConsent;
  /** The `_fbp` cookie value, when the request carried one. */
  fbp?: string | undefined;
  /** The `_fbc` cookie value, when the request carried one. */
  fbc?: string | undefined;
}

const off = (skipKind: MetaSkipKind, skip: string): MetaPlan => ({
  enabled: false,
  skip,
  skipKind,
});

export function planMetaUpload(input: MetaPlanInput): MetaPlan {
  const { event, config, consent } = input;
  if (config?.reporting !== 'server') {
    return off('not-server-reporting', '`reporting` is not "server" for Meta.');
  }
  if (!config.pixelId) return off('no-pixel', 'No `pixelId` configured.');
  if (consent === 'declined') {
    return off('consent-declined', 'The visitor declined `marketing` cookies.');
  }
  // Meta requires `client_user_agent` on a website event.
  if (!event.userAgent) return off('no-user-agent', 'The request carried no user agent.');

  const who = event.formData ? identifySubmitter(event.formData) : undefined;
  const hasIdentity = Boolean(who?.email || who?.phone);
  const sendIdentifiers = consent === 'granted' && hasIdentity;
  const hasKey = Boolean(event.tracking?.['fbclid'] || input.fbp || input.fbc);
  if (!hasKey && !sendIdentifiers) {
    return off(
      'no-match-keys',
      hasIdentity
        ? 'No `fbclid` or `_fbp`, and the visitor has not granted `marketing` cookies, so email/phone cannot be sent.'
        : 'No `fbclid` or `_fbp` on this visit to match to a Meta user.',
    );
  }
  if (!input.hasCredentials) return off('no-credentials', 'No credentials for this environment.');
  return { enabled: true, sendIdentifiers };
}

export interface MetaConversionInput {
  pixelId: string;
  event: ConversionEvent;
  /** Hashed identifiers ride on this. */
  sendIdentifiers: boolean;
  fbp?: string | undefined;
  fbc?: string | undefined;
  /** The page the form was on. Meta requires it for a website event. */
  pageUri?: string | undefined;
  /** Deduplication key against a browser event of the same name. */
  eventId?: string | undefined;
  /** Events Manager > Test events. Leave unset in production. */
  testEventCode?: string | undefined;
  defaultCallingCode?: string | undefined;
}

/** A form is a `Lead`; a tap on a phone number or email link is a `Contact`. */
export function metaEventName(type: ConversionEvent['type']): 'Lead' | 'Contact' {
  return type === 'form' ? 'Lead' : 'Contact';
}

/** `fb.1.<creation ms>.<fbclid>`: Meta's documented construction when there is no `_fbc` cookie.
 * The fbclid is case-sensitive and passed through untouched. */
export function fbcFromClickId(fbclid: string, createdAtMs: number): string {
  return `fb.1.${Math.round(createdAtMs)}.${fbclid}`;
}

/** Meta's phone rule: digits only, with the country code and no `+`. */
function metaPhone(raw: string, callingCode?: string): string | undefined {
  const e164 = toE164(raw, callingCode);
  return e164 ? digitsOnly(e164) : undefined;
}

export async function buildMetaBody(input: MetaConversionInput): Promise<Record<string, unknown>> {
  const { event } = input;
  const userData: Record<string, unknown> = {};
  if (input.sendIdentifiers && event.formData) {
    const who = identifySubmitter(event.formData);
    const email = who.email?.trim().toLowerCase();
    const phone = who.phone ? metaPhone(who.phone, input.defaultCallingCode) : undefined;
    const hashed = async (v: string | undefined): Promise<string[] | undefined> =>
      v ? [await sha256Hex(v)] : undefined;
    const set = (key: string, value: string[] | undefined): void => {
      if (value) userData[key] = value;
    };
    set('em', await hashed(email));
    set('ph', await hashed(phone));
    set('fn', await hashed(who.firstName?.trim().toLowerCase()));
    set('ln', await hashed(who.lastName?.trim().toLowerCase()));
  }
  const fbclid = event.tracking?.['fbclid'];
  const fbc =
    input.fbc ??
    (fbclid ? fbcFromClickId(String(fbclid), Number(event.tracking?.ts) || event.at) : undefined);
  if (fbc) userData['fbc'] = fbc;
  if (input.fbp) userData['fbp'] = input.fbp;
  // Never hashed, per Meta: the address and user agent are matched as sent.
  if (event.ip) userData['client_ip_address'] = event.ip;
  if (event.userAgent) userData['client_user_agent'] = event.userAgent;

  return {
    data: [
      {
        event_name: metaEventName(event.type),
        event_time: Math.floor(event.at / 1000),
        action_source: 'website',
        ...(input.pageUri ? { event_source_url: input.pageUri } : {}),
        ...(input.eventId ? { event_id: input.eventId } : {}),
        user_data: userData,
      },
    ],
    ...(input.testEventCode ? { test_event_code: input.testEventCode } : {}),
  };
}

/** Never thrown, like every executor here. */
export interface MetaCapiResult {
  ok: boolean;
  reason?: string | undefined;
  code?: string | undefined;
}

export async function sendMetaConversion(
  input: MetaConversionInput,
  credentials: MetaCapiCredentials,
  fetchImpl: typeof fetch = fetch,
): Promise<MetaCapiResult> {
  const body = await buildMetaBody(input);
  const url =
    `https://graph.facebook.com/${META_API_VERSION}/${encodeURIComponent(input.pixelId)}/events` +
    `?access_token=${encodeURIComponent(credentials.accessToken)}`;

  let res: Response;
  try {
    res = await fetchImpl(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch {
    // Not the error's own message: a runtime may quote the URL, and the URL carries the token.
    return { ok: false, reason: 'Meta Conversions API request failed (network error).' };
  }

  if (!res.ok) {
    const json = (await res.json().catch(() => ({}))) as {
      error?: { message?: string; code?: number };
    };
    return {
      ok: false,
      code: String(res.status),
      reason: `Meta rejected the event: ${json.error?.message ?? `HTTP ${res.status}`}`,
    };
  }
  const json = (await res.json().catch(() => ({}))) as { events_received?: number };
  if (json.events_received === 0) {
    return { ok: false, reason: 'Meta accepted the request but received no events.' };
  }
  return { ok: true };
}

export function describeMetaResult(result: MetaCapiResult | null): string | null {
  if (!result) return null;
  if (result.ok) return 'Reported to Meta (server-side)';
  return `⚠ Not reported to Meta: ${result.reason ?? 'unknown reason'}`;
}
