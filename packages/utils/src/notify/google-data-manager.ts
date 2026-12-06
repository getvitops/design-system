/**
 * Google Ads conversion upload through the **Data Manager API** (`events:ingest`).
 *
 * Google's rule, from the Ads API docs: since 2026-06-15, new offline-conversion and enhanced-
 * conversions-for-leads integrations must use the Data Manager API; `UploadClickConversions`
 * answers `CUSTOMER_NOT_ALLOWLISTED_FOR_THIS_FEATURE` to a project that sent none between
 * 2025-12-17 and 2026-06-15. Every client this toolchain onboards is a new integration, so the
 * legacy uploader in `./google-ads.ts` cannot be the default.
 *
 * Differences that matter to a caller:
 *  - **No developer token.** Auth is the OAuth credential alone, minted with the
 *    `https://www.googleapis.com/auth/datamanager` scope, and the person behind it needs access to the
 *    Google Ads account.
 *  - **A click id is optional.** A lead can be reported from a hashed email or phone alone.
 *  - **Identifiers need a granted `marketing` choice.** The caller passes `consent`; identifiers are
 *    sent only for `granted` and the request carries `consent.adUserData`.
 *
 * Same contract as the other executors: never throws, a failure is a `GoogleAdsUploadResult`.
 *
 * **Built from Google's published reference, not run against a live account.** Field names and enum
 * values are the documented ones. Two shapes were not confirmed from the pages read: the exact shape of
 * each `userIdentifiers[]` item (taken to be one identifier per object, as the sample suggests), and
 * `loginAccount` for a manager account (taken to be `GOOGLE_ADS`). `validateOnly: true` returns the
 * errors without recording anything: run it once against a real account before relying on this, then
 * drop this paragraph.
 */
import { errorDetail, googleAccessToken } from '../google/token.ts';
import type { GoogleOAuth } from '../google/token.ts';
import type { GoogleAdsUploadResult } from './google-ads.ts';

const ENDPOINT = 'https://datamanager.googleapis.com/v1/events:ingest';

export interface GoogleDataManagerCredentials {
  /** Minted with the `datamanager` scope. Never config. */
  oauth: GoogleOAuth;
  /** The manager (MCC) account the identity signs in through, when `customerId` is a client under it. */
  loginCustomerId?: string | undefined;
}

export interface GoogleConversionInput {
  /** Customer id as shown in the UI (`123-456-7890`) or bare digits. */
  customerId: string;
  /** A numeric conversion action id, or a full `customers/…/conversionActions/…` name. The action must
   * be of type `UPLOAD_CLICKS`. */
  conversionActionId: string;
  clickId?: { param: string; value: string } | undefined;
  /** Raw, un-hashed. Hashed here. Pass only when the visitor's choice is `granted`. */
  email?: string | undefined;
  phone?: string | undefined;
  /** Epoch ms. */
  at: number;
  conversionValue?: number | undefined;
  currencyCode?: string | undefined;
  /** De-duplicates a retry within one conversion action. */
  transactionId?: string | undefined;
  /** Whether the visitor granted `marketing`. Identifiers and the consent field ride on this. */
  consentGranted: boolean;
  /** Validate only: nothing is recorded. For the one-off live check. */
  validateOnly?: boolean | undefined;
  /** Country calling code for a phone number written without one. `1` is Canada and the US. */
  defaultCallingCode?: string | undefined;
}

const digitsOnly = (v: string): string => v.replace(/\D/g, '');

/** Trim, lowercase, and for Gmail drop dots and any `+tag`, as Google's matching expects. */
export function normaliseEmailForGoogle(email: string): string | undefined {
  const cleaned = email.trim().toLowerCase();
  const at = cleaned.lastIndexOf('@');
  if (at < 1 || at === cleaned.length - 1) return undefined;
  let local = cleaned.slice(0, at);
  const domain = cleaned.slice(at + 1);
  if (domain === 'gmail.com' || domain === 'googlemail.com') {
    local = local.split('+')[0]!.replace(/\./g, '');
    if (!local) return undefined;
  }
  return `${local}@${domain}`;
}

/**
 * E.164 (`+<country><number>`). A number with a leading `+` keeps its own country; ten digits, or eleven
 * starting with the calling code, take `defaultCallingCode`. Anything else is not guessed at: `undefined`.
 */
export function toE164(raw: string, defaultCallingCode = '1'): string | undefined {
  const trimmed = raw.trim();
  const digits = digitsOnly(trimmed);
  if (trimmed.startsWith('+'))
    return digits.length >= 8 && digits.length <= 15 ? `+${digits}` : undefined;
  if (defaultCallingCode === '1') {
    if (digits.length === 10) return `+1${digits}`;
    if (digits.length === 11 && digits.startsWith('1')) return `+${digits}`;
    return undefined;
  }
  if (digits.startsWith(defaultCallingCode) && digits.length > defaultCallingCode.length + 6) {
    return `+${digits}`;
  }
  return undefined;
}

/** SHA-256, lowercase hex: the encoding the request declares (`encoding: "HEX"`). */
export async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function conversionActionNumericId(id: string): string {
  return id.includes('conversionActions/') ? id.slice(id.lastIndexOf('/') + 1) : id;
}

/** The click-id param to the `adIdentifiers` field it belongs in. Anything unknown is a `gclid`. */
function clickIdField(param: string): 'gclid' | 'gbraid' | 'wbraid' {
  return param === 'gbraid' || param === 'wbraid' ? param : 'gclid';
}

/** The `events:ingest` body for one conversion. Exported so a test pins the shape without a network. */
export async function buildIngestBody(
  input: GoogleConversionInput,
  loginCustomerId?: string,
): Promise<Record<string, unknown>> {
  const identifiers: Array<Record<string, string>> = [];
  if (input.consentGranted) {
    const email = input.email ? normaliseEmailForGoogle(input.email) : undefined;
    const phone = input.phone ? toE164(input.phone, input.defaultCallingCode) : undefined;
    if (email) identifiers.push({ emailAddress: await sha256Hex(email) });
    if (phone) identifiers.push({ phoneNumber: await sha256Hex(phone) });
  }

  const event: Record<string, unknown> = {
    destinationReferences: ['d0'],
    eventTimestamp: new Date(input.at).toISOString(),
    eventSource: 'WEB',
    ...(input.transactionId ? { transactionId: input.transactionId } : {}),
    ...(input.clickId
      ? { adIdentifiers: { [clickIdField(input.clickId.param)]: input.clickId.value } }
      : {}),
    ...(identifiers.length ? { userData: { userIdentifiers: identifiers } } : {}),
    ...(input.conversionValue != null ? { conversionValue: input.conversionValue } : {}),
    ...(input.currencyCode ? { currency: input.currencyCode } : {}),
  };

  return {
    destinations: [
      {
        reference: 'd0',
        operatingAccount: { accountType: 'GOOGLE_ADS', accountId: digitsOnly(input.customerId) },
        ...(loginCustomerId
          ? { loginAccount: { accountType: 'GOOGLE_ADS', accountId: digitsOnly(loginCustomerId) } }
          : {}),
        productDestinationId: conversionActionNumericId(input.conversionActionId),
      },
    ],
    encoding: 'HEX',
    // Stated only when granted: an unasked visitor's click-id-only upload carries no personal data
    // beyond what the site's own consent gate already allowed, and claims no consent it lacks.
    ...(input.consentGranted ? { consent: { adUserData: 'CONSENT_GRANTED' } } : {}),
    events: [event],
    ...(input.validateOnly ? { validateOnly: true } : {}),
  };
}

export async function ingestGoogleConversion(
  input: GoogleConversionInput,
  credentials: GoogleDataManagerCredentials,
  fetchImpl: typeof fetch = fetch,
): Promise<GoogleAdsUploadResult> {
  const body = await buildIngestBody(input, credentials.loginCustomerId);
  const event = (body['events'] as Array<Record<string, unknown>>)[0]!;
  if (!event['adIdentifiers'] && !event['userData']) {
    return {
      ok: false,
      reason: 'Nothing to attribute the conversion to: no click id and no usable email or phone.',
    };
  }

  let token: string;
  try {
    token = await googleAccessToken({ kind: 'oauth', oauth: credentials.oauth }, fetchImpl);
  } catch (err) {
    return {
      ok: false,
      reason: `Google token exchange failed: ${err instanceof Error ? err.message : String(err)}`,
    };
  }

  let res: Response;
  try {
    res = await fetchImpl(ENDPOINT, {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
  } catch (err) {
    return {
      ok: false,
      reason: `Google Data Manager request failed: ${err instanceof Error ? err.message : String(err)}`,
    };
  }

  if (!res.ok) {
    return {
      ok: false,
      code: String(res.status),
      reason: await errorDetail(res, (status) =>
        status === 401
          ? 'Google rejected the access token.'
          : status === 403
            ? 'Google refused the request: check the OAuth identity has access to the Google Ads account and was minted with the datamanager scope.'
            : undefined,
      ),
    };
  }
  return { ok: true };
}
