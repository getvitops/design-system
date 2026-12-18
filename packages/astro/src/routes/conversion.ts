/**
 * The conversion endpoint, as a factory.
 *
 * A site's contact form and its `tel:`/`mailto:` beacons all mean the same
 * thing — someone got in touch — and all want the same treatment: read the
 * attribution cookie off the request, build the event, notify whoever the
 * config says. That is the same three lines in every project, so it ships
 * here.
 *
 * What deliberately does **not** ship here is field-level validation and business
 * rules — a consumer's form has its own required fields and its own response
 * shape, and baking a guess at those in would make the factory something to
 * fight rather than mount. The handler takes the parsed body and an optional
 * `validate`; that part is the caller's. What **does** ship here is generic abuse
 * resistance (honeypot, origin, rate limit, body size): this is a public,
 * unauthenticated endpoint that sends email, so leaving it wide open makes it a
 * relay and a cost amplifier regardless of whose form is behind it.
 *
 * The path matters: the capture script beacons `tel:`/`mailto:` conversions at
 * `TRACKING_ENDPOINT` (`/api/track`, exported from `@getvitops/astro/tracking`),
 * and the integration warns at build if no route answers it.
 *
 * ```ts
 * // src/pages/api/track.ts
 * export const prerender = false;
 * import { env } from 'cloudflare:workers';
 * import { createConversionRoute } from '@getvitops/astro/routes';
 *
 * export const POST = createConversionRoute({
 *   context: {
 *     // A bare address is shorthand for `{ provider: 'cloudflare', to }`.
 *     notifications: { email: 'sales@acme.ca' },
 *     canonical: 'https://acme.ca',
 *     organizationName: 'Acme',
 *   },
 *   binding: () => env.EMAIL,
 *   // A no-JS <form method="post"> submission never sees a JSON response body —
 *   // it's a full navigation, so send it somewhere real.
 *   redirectTo: '/thanks',
 * });
 * ```
 *
 * Cloudflare Turnstile is a separate, opt-in layer on top of the checks above —
 * pass `turnstile: { secretKey }` and a submission carrying a
 * `cf-turnstile-response` token gets it verified server-side via
 * `verifyTurnstileToken` (`@getvitops/utils/security`). The widget is
 * `<wc-turnstile sitekey="…">` inside the form (it loads Cloudflare's script on first
 * interaction); `<ContactForm />` (`@getvitops/astro/components/ContactForm.astro`) emits
 * the whole form, widget and honeypot included, and is what to reach for rather than a
 * hand-written `<form>`: the route reserves the names `phone`, `event`, `_next` and the
 * honeypots, and `<ContactForm />` keeps every field clear of them (a phone input submits
 * as `tel`).
 * `site.security.turnstile.siteKey` is what the generated privacy policy reads to
 * name Turnstile as a processor; wiring this option up is what makes that true
 * rather than an assertion nothing checks.
 *
 * Two things this example used to get wrong, both of which cost a consumer real
 * time. It read the binding off `locals.runtime.env`, which Astro removed in v6
 * — and because the resulting throw precedes the response, Astro re-reads the
 * request and reports a misleading "Body has already been used" instead of the
 * actual error. This package peers on `astro >= 7`, so that form could not work
 * for any supported consumer; `import { env } from 'cloudflare:workers'` is the
 * current one. It also called a `toNotifyContext(config)` helper that used to
 * not exist — `context` can now be built with `toNotifyContext(config)` (also
 * exported from this module), rather than every consumer hand-writing a
 * `NotifyContext` literal:
 *
 * ```ts
 * import config from '../../vitops.json' with { type: 'json' };
 * import { createConversionRoute, toNotifyContext, toCrmConfig } from '@getvitops/astro/routes';
 *
 * export const POST = createConversionRoute({
 *   context: toNotifyContext(config),
 *   crm: toCrmConfig(config) && { config: toCrmConfig(config)!, credentials: () => ({ ... }) },
 *   binding: () => env.EMAIL,
 *   redirectTo: '/thanks',
 * });
 * ```
 */
import { AD_PLATFORMS } from '@getvitops/utils/ads';
import type { AdPropertySetup } from '@getvitops/utils/ads';
import { deliverToCrm, describeCrmResult } from '@getvitops/utils/crm';
import type { CrmConfig, CrmCredentials, CrmResult } from '@getvitops/utils/crm';
import {
  deliverToCampaigns,
  describeCampaignsResult,
  planCampaigns,
} from '@getvitops/utils/campaigns';
import type {
  CampaignCredentials,
  CampaignsConfig,
  CampaignsResult,
} from '@getvitops/utils/campaigns';
import {
  deliverToLeadStore,
  describeGoogleAdsOfflineResult,
  describeMetaResult,
  planMetaUpload,
  sendMetaConversion,
  type MetaCapiConfig,
  type MetaCapiCredentials,
  type MetaCapiResult,
  describeLeadResult,
  type EmailBinding,
  type LeadDelivery,
  type LeadPersistConfig,
  type LeadPersistResult,
  type LeadStore,
  notify,
  type NotifyContext,
  planAdUpload,
  planPersist,
  ingestGoogleConversion,
  type GoogleAdsCredentials,
  type GoogleAdsUploadResult,
} from '@getvitops/utils/notify';
import { verifyTurnstileToken } from '@getvitops/utils/security';
import {
  identifySubmitter,
  parseTrackingCookie,
  readCookie,
  readMarketingConsent,
} from '@getvitops/utils/tracking';
import type { ConversionEvent } from '@getvitops/utils/tracking';
import { FORM_ID_FIELD } from '@getvitops/utils/contact-form';
/** Redirect targets for a no-JS form post; see `<ContactForm>`'s docblock. */
export { formReturn, type FormReturn } from '@getvitops/utils/contact-form';
export {
  resolveOrganizationName,
  toCrmConfig,
  toGoogleAdsConfig,
  toNotifyContext,
} from './config-adapters.ts';

/** The subset of Astro's `APIContext` this needs — typed structurally so the
 * factory does not pin an Astro version. */
export interface ConversionRequestContext {
  request: Request;
  locals?: unknown;
}

/**
 * Records a hit for `id` at time `at` (ms) and returns the ms since the previous
 * hit for that `id`, or `null` if this is the first. Pure interface — a store
 * decides nothing, it only remembers.
 */
export interface RateLimitStore {
  hit(id: string, at: number): Promise<number | null> | number | null;
}

/**
 * Per-isolate, in-memory default. Good enough for a single Worker instance
 * fielding occasional contact-form spam; not durable across a fleet, and not
 * shared with other routes. Inject a KV- or Durable-Object-backed `store` for
 * real cross-instance limiting — the interface is one method wide on purpose.
 */
class MemoryRateLimitStore implements RateLimitStore {
  private lastHit = new Map<string, number>();
  hit(id: string, at: number): number | null {
    const prev = this.lastHit.get(id);
    this.lastHit.set(id, at);
    return prev === undefined ? null : at - prev;
  }
}

export interface ConversionRouteOptions {
  /** Where notifications go. Build it from your site config. */
  context: NotifyContext;
  /**
   * The Workers `send_email` binding for this request, e.g. `() => env.EMAIL`
   * with `env` imported from `cloudflare:workers`. Omit it in dev and the
   * notification is printed instead of sent.
   *
   * Not `(locals) => locals.runtime.env.EMAIL` — Astro removed `locals.runtime`
   * in v6, and this package peers on `>= 7`.
   */
  binding?: (locals: unknown) => EmailBinding | undefined;
  /**
   * Push the submission into a CRM (HubSpot, Zoho Bigin or Jobber) before notifying.
   * Credentials arrive as a function of `locals`, exactly like `binding` above
   * — the consumer reads them from `import { env } from 'cloudflare:workers'`.
   * Credentials are never config; that rule is absolute in this toolchain.
   *
   * A failed CRM write never fails the request and never blocks the honeypot/
   * Turnstile gates above it — those run first, so a bot never reaches the
   * CRM. The outcome is folded into the notification email's "Delivery"
   * section (via `describeCrmResult`) so a failed write is never silent.
   */
  crm?: {
    config: CrmConfig;
    credentials?: (locals: unknown) => CrmCredentials | undefined;
    fetch?: typeof fetch;
    timeoutMs?: number;
  };
  /**
   * Subscribe an opted-in visitor to an email list (Zoho Campaigns or SendFox).
   *
   * Independent of `crm`: a contact form wants a reply, a signup wants a stream of messages.
   * The gate is the visitor's own opt-in field (`campaigns.consentField`, default `subscribe`),
   * never the `marketing` cookie category. Runs before `crm` so a CRM that is also configured
   * can record the opt-in as a fact on the contact (unless `campaigns.mirrorToCrm` is false).
   * A failed subscribe never fails the request; the outcome, with the opt-in evidence, folds
   * into the notification email's "Delivery" section via `describeCampaignsResult`.
   */
  campaigns?: {
    config: CampaignsConfig;
    credentials?: (locals: unknown) => CampaignCredentials | undefined;
    fetch?: typeof fetch;
    timeoutMs?: number;
  };
  /**
   * Keep a durable record of each form submission (`site.notifications.persist`): its fields, the
   * consent evidence and what was delivered where. The email stays the alert; this is the record an
   * erasure or access request, or a CASL complaint, can be answered from.
   *
   * `store` is a function of `locals`, like the credentials above, so a Worker binding is read per
   * request. Written after CRM, campaigns and ad upload so the record carries their outcomes, and
   * before the email so the email can say whether it was saved. A failed write never fails the
   * request. Not attempted for a `tel:`/`mailto:` beacon, which has no submitter to keep.
   */
  leads?: {
    config: LeadPersistConfig;
    store?: (locals: unknown) => LeadStore | undefined;
  };
  /**
   * Upload the conversion to Google Ads server-side instead of relying on the
   * visitor's browser to fire `gtag.js` — see `site.ads.google.reporting` and
   * `conversionActionId`. Credentials arrive as a function of `locals`, same
   * shape as `crm.credentials` and `binding` above.
   *
   * Only fires for an action whose `conversionActionId` is actually set (via
   * `toGoogleAdsConfig(config)`, or hand-built the same shape) **and** whose
   * event carries a Google click id (`gclid`/`gbraid`/`wbraid` on `_ac`) —
   * an organic conversion has nothing for the Ads API to attribute, so it's
   * silently skipped rather than reported as a failure. A failed upload never
   * fails the request, matching `crm` above; the outcome folds into the same
   * "Delivery" section via `describeGoogleAdsOfflineResult`.
   */
  googleAdsOffline?: {
    config: Pick<AdPropertySetup, 'accountId' | 'conversionActionId' | 'reporting'>;
    credentials?: (locals: unknown) => GoogleAdsCredentials | undefined;
    fetch?: typeof fetch;
  };
  /**
   * Report the conversion to Meta's Conversions API instead of relying on the browser pixel.
   * `config` is `site.ads.meta` (`pixelId` and `reporting: 'server'`). The access token arrives as a
   * function of `locals`, like every other credential here, and is never config.
   *
   * Consent follows `googleAdsOffline`: a decline always skips; `fbclid` on `_ac` or an `_fbp`
   * cookie is enough for a visitor who was never asked; hashed email/phone need an explicit grant.
   * A failed send never fails the request.
   */
  metaCapi?: {
    config: MetaCapiConfig;
    credentials?: (locals: unknown) => MetaCapiCredentials | undefined;
    /** Events Manager > Test events code. Leave unset in production. */
    testEventCode?: string | undefined;
    fetch?: typeof fetch;
  };
  /**
   * Reject a submission before anything is sent. Return a message to refuse.
   * This is where a consumer puts required-field checks.
   */
  validate?: (body: Record<string, unknown>) => string | null;
  /** Called with every channel outcome, delivered or not, plus the CRM
   * outcome when `crm` is configured. Defaults to console. */
  onResult?: (result: ConversionResult) => void;
  /** Injected in tests. */
  now?: () => number;
  /**
   * Where to send a no-JS `<form method="post">` submission on success. Without
   * this, that visitor's browser navigates to the raw `{"success":true}` JSON
   * body as its next page — functional, but not a page anyone should see. Has
   * no effect on the beacon/fetch (JSON) path, which always gets a JSON response.
   */
  redirectTo?: string;
  /**
   * Where to send a refused no-JS submission (validation, spam checks, malformed
   * body). Falls back to `redirectTo` if omitted, and to the JSON error response
   * if neither is set.
   */
  errorRedirectTo?: string;
  /**
   * Field names treated as honeypots: a bot fills every input it finds, a person
   * never sees these (hidden by CSS in the form markup). A non-empty value is
   * silently treated as spam — the response looks identical to a real success,
   * denying the bot the signal it needs to know the trick worked, but nothing is
   * notified and the field never reaches `notify()`. Defaults to the same names
   * `render.ts`'s `OMIT_FIELDS` already knows about (`website`, `_honeypot`,
   * `honeypot`), so the two lists don't need to be kept in sync by hand.
   */
  honeypotFields?: string[];
  /**
   * Reject a submission whose `Content-Length` exceeds this many bytes. Default
   * 25_000 — generous for a contact form with no file upload, tiny for anything
   * meant to relay large payloads. The header is only a fast path: a chunked
   * request carries none, so the body is also read through a byte-capped
   * reader and refused the moment it passes the cap.
   */
  maxBodyBytes?: number;
  /**
   * Fall back to the first `X-Forwarded-For` hop as the client IP when
   * `CF-Connecting-IP` is absent. Default `false`: off Cloudflare the header is
   * whatever the client sent, so honouring it lets a script mint a fresh
   * rate-limit bucket per request. Turn on only behind a proxy that overwrites
   * it. With neither header trusted there is no IP, and rate limiting is skipped.
   */
  trustForwardedFor?: boolean;
  /**
   * Reject a submission whose `Origin` header doesn't match this origin.
   * Defaults to `context.canonical`'s origin. Pass `false` to disable.
   *
   * Best-effort, not a CSRF guard: browsers omit `Origin` on plenty of
   * legitimate same-origin requests, so its *absence* is never treated as a
   * mismatch — only a present-and-different value is rejected. That still stops
   * the common case (a script hitting the endpoint directly from elsewhere)
   * without breaking real submissions from older or privacy-hardened browsers.
   */
  allowedOrigin?: string | false;
  /**
   * Minimum interval between accepted submissions from the same IP. Pass
   * `false` to disable. `windowMs` defaults to 10 seconds — enough to blunt a
   * script firing in a loop without troubling someone who fat-fingers a form
   * and resubmits.
   */
  rateLimit?: { windowMs?: number; store?: RateLimitStore } | false;
  /**
   * Verify a Cloudflare Turnstile token server-side. The **secret** key —
   * unlike `site.security.turnstile.siteKey`, which is public config — must come
   * from an env var, never a config file (the same rule as every other
   * credential in this toolchain).
   */
  turnstile?: {
    secretKey: string;
    /** The submitted field carrying the token. Default `cf-turnstile-response`
     * — the name Cloudflare's widget submits under. */
    fieldName?: string;
    /**
     * Reject a submission with no token at all, rather than only a present-and-
     * invalid one. Default `false`: an absent token is the ordinary shape of a
     * visitor with JS disabled, and this factory is built around that path
     * staying usable. Set `true` only for a form where verified-human matters
     * enough to accept that trade-off — doing so means that form no longer
     * works without JS, on purpose. The emdash template passes
     * `site.security.turnstile.required` (default `true`) here, and `<ContactForm>` reads the
     * same value, so the widget's message never promises a send this route would refuse.
     */
    required?: boolean;
  };
}

/** `notify()`'s own result, plus the CRM and Google Ads offline-upload
 * outcomes when those are configured. Additive over
 * `Awaited<ReturnType<typeof notify>>` — a consumer's existing `onResult`
 * reading `.results`/`.delivered` keeps compiling unchanged. */
export interface ConversionResult extends Awaited<ReturnType<typeof notify>> {
  crm?: CrmResult | undefined;
  campaigns?: CampaignsResult | undefined;
  googleAds?: GoogleAdsUploadResult | undefined;
  meta?: MetaCapiResult | undefined;
  leads?: LeadPersistResult | undefined;
}

/** Fields that are never part of a submission's meaning. `cf-turnstile-response`
 * is excluded unconditionally, matching `render.ts`'s `OMIT_FIELDS` — the field
 * carries a verification token, not something the visitor wrote. `_form` only names which
 * form on the page was sent, for the redirect ({@link formReturn}). */
const CONTROL_FIELDS = new Set([
  'event',
  'phone',
  'phoneSource',
  'cf-turnstile-response',
  FORM_ID_FIELD,
]);
/** The capture script sends `link.href` as-is: `tel:` + digits and the punctuation people type
 * (a space arrives as `%20`). Not free text. */
const PHONE_RE = /^(?:tel:)?\+?[\d\s().%-]{3,40}$/i;
/** A `site.tracking.phoneNumbers` source key (`meta`, `default-paid`, …). Printed in a notification. */
const PHONE_SOURCE_RE = /^[a-z][a-z-]{1,19}$/;
/** `mailto:` + an address, with an optional `?subject=…` query. A shape check, not deliverability. */
const EMAIL_RE = /^(?:mailto:)?[^\s@<>"?]{1,64}@[^\s@<>"?]{1,255}(?:\?[^\s<>"]{0,256})?$/i;

const DEFAULT_HONEYPOT_FIELDS = ['website', '_honeypot', 'honeypot'];
const DEFAULT_MAX_BODY_BYTES = 25_000;

/**
 * Read a request body, giving up as soon as it exceeds `max` bytes. Returns `null` when over
 * the cap. `Content-Length` is optional on chunked requests, so it cannot be the only guard.
 */
async function readCapped(request: Request, max: number): Promise<Uint8Array<ArrayBuffer> | null> {
  if (!request.body) return new Uint8Array();
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > max) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes;
}
const DEFAULT_RATE_LIMIT_WINDOW_MS = 10_000;

function toFormData(
  body: Record<string, unknown>,
  honeypotFields: string[],
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of Object.entries(body)) {
    if (CONTROL_FIELDS.has(key) || honeypotFields.includes(key)) continue;
    if (value === undefined || value === null) continue;
    out[key] = String(value);
  }
  return out;
}

function hasHoneypot(body: Record<string, unknown>, honeypotFields: string[]): boolean {
  return honeypotFields.some((field) => {
    const value = body[field];
    return typeof value === 'string' && value.trim() !== '';
  });
}

function originOf(url: string | undefined): string | null {
  if (!url) return null;
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

/** A `Location` header response — used for the no-JS form path instead of
 * `Response.redirect()`, which requires a base URL this factory doesn't have. */
function redirectTo(location: string, status = 303): Response {
  return new Response(null, { status, headers: { Location: location } });
}

/**
 * Build a POST handler for conversions.
 *
 * Returns 204 for a beacon and 200 with `{ success }` for a JSON (fetch-based)
 * form submission, matching what `navigator.sendBeacon` and a fetch-submitting
 * form each expect. A no-JS `<form method="post">` — `application/
 * x-www-form-urlencoded` or `multipart/form-data` — is parsed the same way and,
 * on success, redirected to `redirectTo` if one is configured.
 *
 * **A failed notification does not fail the request.** The visitor has already
 * submitted; refusing them because our mail did not go out turns a lost
 * notification into a lost conversion. Failures are reported through `onResult`.
 */
export function createConversionRoute(options: ConversionRouteOptions) {
  const {
    context,
    binding,
    validate,
    onResult,
    now = Date.now,
    redirectTo: successRedirect,
    errorRedirectTo = successRedirect,
    honeypotFields = DEFAULT_HONEYPOT_FIELDS,
    maxBodyBytes = DEFAULT_MAX_BODY_BYTES,
    trustForwardedFor = false,
  } = options;

  const allowedOrigin =
    options.allowedOrigin === false ? null : (options.allowedOrigin ?? originOf(context.canonical));

  const rateLimit =
    options.rateLimit === false
      ? null
      : {
          windowMs: options.rateLimit?.windowMs ?? DEFAULT_RATE_LIMIT_WINDOW_MS,
          store: options.rateLimit?.store ?? new MemoryRateLimitStore(),
        };

  return async ({ request, locals }: ConversionRequestContext): Promise<Response> => {
    const contentType = request.headers.get('content-type') ?? '';
    const isFormPost =
      contentType.includes('multipart/form-data') ||
      contentType.includes('application/x-www-form-urlencoded');

    const respondError = (error: string, status: number): Response =>
      isFormPost && errorRedirectTo
        ? redirectTo(errorRedirectTo)
        : Response.json({ success: false, error }, { status });

    const contentLength = Number(request.headers.get('content-length') ?? 0);
    if (contentLength > maxBodyBytes) {
      return respondError('Request too large.', 413);
    }

    if (allowedOrigin) {
      const requestOrigin = request.headers.get('origin');
      if (requestOrigin && requestOrigin !== allowedOrigin) {
        return respondError('Origin not allowed.', 403);
      }
    }

    // A chunked request has no Content-Length to check above, so cap the stream itself.
    const bytes = await readCapped(request, maxBodyBytes);
    if (!bytes) return respondError('Request too large.', 413);

    let body: Record<string, unknown>;
    try {
      if (isFormPost) {
        const formData = await new Response(bytes, {
          headers: { 'content-type': contentType },
        }).formData();
        body = {};
        for (const [key, value] of formData.entries()) {
          if (typeof value !== 'string') continue;
          // Several values under one name (a group of tick boxes) join, so none is lost to "last wins".
          const prior = body[key];
          body[key] = typeof prior === 'string' && prior ? `${prior}, ${value}` : value;
        }
      } else {
        // Not just `application/json`: `navigator.sendBeacon` sends a bare
        // string as `text/plain`, and this must keep accepting that body.
        const parsed: unknown = JSON.parse(new TextDecoder().decode(bytes));
        if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
          return respondError('Malformed request.', 400);
        }
        body = parsed as Record<string, unknown>;
      }
    } catch {
      return respondError('Malformed request.', 400);
    }

    const ip =
      request.headers.get('cf-connecting-ip') ??
      (trustForwardedFor ? request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() : null) ??
      undefined;

    // Classified before rate limiting, not read raw off the client — see the key
    // below. `phone`/`email` presence is still checked after limiting, since that
    // check just rejects a malformed beacon rather than deciding the bucket.
    const isCall = body['event'] === 'call';
    const isEmailClick = body['event'] === 'email';

    // Keyed on IP *and* the server's own classification (`call` | `email` |
    // `form`), never the raw `event` string the client sent. A call beacon and an
    // email-click beacon from the same visitor are two distinct, legitimate
    // conversions, not a repeat of one, so they need separate buckets — but
    // trusting the raw string for that also let a client dodge the form rate
    // limit entirely by varying `event` on every request (any value other than
    // exactly `'call'`/`'email'` used to get its own bucket). Collapsing
    // everything else to `'form'` closes that without losing the call/email split.
    if (rateLimit && ip) {
      const rlKey = `${ip}:${isCall ? 'call' : isEmailClick ? 'email' : 'form'}`;
      const sinceLastHit = await rateLimit.store.hit(rlKey, now());
      if (sinceLastHit !== null && sinceLastHit < rateLimit.windowMs) {
        return respondError('Too many requests.', 429);
      }
    }

    // A beacon skips every form check, so its one payload field is format-checked instead:
    // the value is interpolated into a notification someone reads, and an unauthenticated
    // caller should not be able to put arbitrary text there.
    if (isCall && !(typeof body['phone'] === 'string' && PHONE_RE.test(body['phone']))) {
      return respondError('Missing phone.', 400);
    }

    if (isEmailClick && !(typeof body['email'] === 'string' && EMAIL_RE.test(body['email']))) {
      return respondError('Missing email.', 400);
    }

    // A call and an email-click beacon are the same shape of thing: a fire-and-
    // forget ping with no form fields to validate, honeypot, verify or map into
    // a CRM — both skip every check below that exists for a form submission.
    const isBeacon = isCall || isEmailClick;

    const spam = !isBeacon && hasHoneypot(body, honeypotFields);

    if (!isBeacon && !spam && options.turnstile) {
      const {
        secretKey,
        fieldName = 'cf-turnstile-response',
        required = false,
      } = options.turnstile;
      const token = body[fieldName];
      if (typeof token === 'string' && token) {
        const verification = await verifyTurnstileToken(token, secretKey, ip);
        if (!verification.success) return respondError('Verification failed.', 400);
      } else if (required) {
        return respondError('Verification required.', 400);
      }
    }

    const refusal = !spam && validate?.(body);
    if (refusal) return respondError(refusal, 400);

    const respondSuccess = (): Response =>
      isBeacon
        ? new Response(null, { status: 204 })
        : isFormPost && successRedirect
          ? redirectTo(successRedirect)
          : Response.json({ success: true });

    // A honeypot trip never reaches `notify()` — the response is identical to a
    // real success, so a bot gets no signal that it was caught.
    if (spam) {
      onResult?.({
        results: [{ channel: 'email', sent: false, reason: 'Skipped: honeypot triggered.' }],
        delivered: false,
      });
      return respondSuccess();
    }

    const turnstileFieldName = options.turnstile?.fieldName;
    const excludedFields = turnstileFieldName
      ? [...honeypotFields, turnstileFieldName]
      : honeypotFields;

    const event: ConversionEvent = {
      type: isCall ? 'call' : isEmailClick ? 'email' : 'form',
      ...(isCall
        ? {
            phone: String(body['phone']).replace(/^tel:/, ''),
            ...(typeof body['phoneSource'] === 'string' && PHONE_SOURCE_RE.test(body['phoneSource'])
              ? { phoneSource: body['phoneSource'] }
              : {}),
          }
        : isEmailClick
          ? { email: String(body['email']).replace(/^mailto:/, '') }
          : { formData: toFormData(body, excludedFields) }),
      tracking: parseTrackingCookie(request.headers.get('cookie')),
      userAgent: request.headers.get('user-agent') ?? undefined,
      ip,
      at: now(),
    };

    // The visitor's `marketing` choice is read off the same cookie the banner wrote, so a decline
    // is honoured server-side and not only in the browser (see `planAdUpload`).
    const marketing = readMarketingConsent(request.headers.get('cookie'));
    const pageUri = request.headers.get('referer') ?? undefined;

    // Unlike CRM, this runs for a `tel:`/`mailto:` beacon too — those are
    // exactly the actions the client-side gtag handler would otherwise fire
    // for. Skipped, not failed, when there's no click id to attribute, no
    // `conversionActionId` configured for this action, or no credentials for
    // this environment (e.g. local dev) — none of those is a real failure.
    //
    // The visitor's `marketing` choice is read off the same cookie the banner wrote, so a decline
    // is honoured here and not only in the browser (see `planAdUpload`).
    const runGoogle = async (): Promise<{
      googleAdsResult: GoogleAdsUploadResult | null;
      googleAdsSkipNote: string | null;
    }> => {
      let googleAdsResult: GoogleAdsUploadResult | null = null;
      let googleAdsSkipNote: string | null = null;
      const adsCfg = options.googleAdsOffline?.config;
      if (adsCfg) {
        const credentials = options.googleAdsOffline?.credentials?.(locals);
        const submitter = event.formData ? identifySubmitter(event.formData) : undefined;
        const adPlan = planAdUpload({
          event,
          config: adsCfg,
          hasCredentials: credentials != null,
          consent: marketing,
          // Google's own click ids in their own order, not `getPrimaryClickId()`: that helper
          // returns whichever platform's id comes first in the cross-platform table, which may not
          // be Google's even when a `gclid` is present.
          clickIdParams: AD_PLATFORMS.google.clickIdParams,
          hasIdentity: Boolean(submitter?.email || submitter?.phone),
        });
        if (adPlan.enabled && adsCfg.accountId && credentials) {
          googleAdsResult = await ingestGoogleConversion(
            {
              customerId: adsCfg.accountId,
              conversionActionId: adPlan.conversionActionId!,
              clickId: adPlan.clickId,
              email: adPlan.sendIdentifiers ? submitter?.email : undefined,
              phone: adPlan.sendIdentifiers ? submitter?.phone : undefined,
              consentGranted: adPlan.sendIdentifiers === true,
              at: event.at,
            },
            credentials,
            options.googleAdsOffline?.fetch,
          );
        } else if (adPlan.skipKind === 'consent-declined') {
          // The one skip worth saying out loud: it is a visitor's decision being honoured, and the
          // client should be able to tell why a paid lead is missing from the ad account. The rest
          // (organic visit, local dev with no credentials) stay quiet, as they always were.
          googleAdsSkipNote = 'Not reported to Google Ads: the visitor declined marketing cookies.';
        }
      }
      return { googleAdsResult, googleAdsSkipNote };
    };

    const runMeta = async (): Promise<{
      metaResult: MetaCapiResult | null;
      metaSkipNote: string | null;
    }> => {
      let metaResult: MetaCapiResult | null = null;
      let metaSkipNote: string | null = null;
      if (options.metaCapi) {
        const cookieHeader = request.headers.get('cookie');
        const credentials = options.metaCapi.credentials?.(locals);
        const fbp = readCookie(cookieHeader, '_fbp') ?? undefined;
        const fbc = readCookie(cookieHeader, '_fbc') ?? undefined;
        const metaPlan = planMetaUpload({
          event,
          config: options.metaCapi.config,
          hasCredentials: credentials != null,
          consent: marketing,
          fbp,
          fbc,
        });
        if (metaPlan.enabled && options.metaCapi.config.pixelId && credentials) {
          metaResult = await sendMetaConversion(
            {
              pixelId: options.metaCapi.config.pixelId,
              event,
              sendIdentifiers: metaPlan.sendIdentifiers === true,
              fbp,
              fbc,
              pageUri,
              eventId: crypto.randomUUID(),
              testEventCode: options.metaCapi.testEventCode,
            },
            credentials,
            options.metaCapi.fetch,
          );
        } else if (metaPlan.skipKind === 'consent-declined') {
          metaSkipNote = 'Not reported to Meta: the visitor declined marketing cookies.';
        }
      }
      return { metaResult, metaSkipNote };
    };

    // Started now, awaited after CRM: the ad reports depend on nothing the campaign or CRM writes
    // decide, so running them alongside saves their round trips from the response time. Neither
    // executor throws, so the promise cannot reject.
    const adReports = Promise.all([runGoogle(), runMeta()]);

    // Campaigns before CRM: a CRM that is also configured records the opt-in as a fact on the
    // contact, which needs to be known first. Subscription state stays in the campaign tool.
    let campaignsResult: CampaignsResult | null = null;
    if (!isBeacon && options.campaigns) {
      campaignsResult = await deliverToCampaigns(event, options.campaigns.config, {
        credentials: options.campaigns.credentials?.(locals),
        fetch: options.campaigns.fetch,
        timeoutMs: options.campaigns.timeoutMs,
        pageUri,
      });
    }
    const campaignsNote = describeCampaignsResult(campaignsResult);

    // What the visitor opted into, as a fact for the CRM. Only a form that actually opted in
    // (a plan that names lists) carries one, whether or not the provider call then succeeded.
    const optIn =
      !isBeacon && options.campaigns
        ? planCampaigns(event, options.campaigns.config, options.campaigns.credentials?.(locals))
        : null;
    const signup =
      optIn && optIn.lists.length > 0 && options.campaigns?.config.mirrorToCrm !== false
        ? `Opted in to: ${optIn.lists.map((l) => l.label).join(', ')} (${new Date(event.at).toISOString().slice(0, 10)})`
        : undefined;
    // A signup-only form (opted in, no message of its own) has nothing to say to a CRM when the
    // client turned the mirror off, so it is not written. The reason is stated in the email.
    const signupOnly =
      optIn != null &&
      optIn.lists.length > 0 &&
      !event.formData?.['message'] &&
      !event.formData?.['comments'] &&
      !event.formData?.['comment'];
    const skipCrm = signupOnly && options.campaigns?.config.mirrorToCrm === false;

    // CRM before notify: the notification email states the CRM outcome, which
    // is only possible once it's known. Never attempted for a `tel:`/`mailto:`
    // beacon — a CRM contact comes from submitted form fields, and neither
    // event has any to map.
    let crmResult: CrmResult | null = null;
    if (!isBeacon && options.crm && !skipCrm) {
      crmResult = await deliverToCrm(event, options.crm.config, {
        credentials: options.crm.credentials?.(locals),
        fetch: options.crm.fetch,
        timeoutMs: options.crm.timeoutMs,
        // Provider-neutral: HubSpot reads `hutk` to stitch the submission to
        // its own tracking; Jobber reads `pageUri` for its note body. Neither
        // is HubSpot-specific to build, so this is passed unconditionally
        // rather than gated on `options.crm.config.provider`.
        pageContext: {
          hutk: readCookie(request.headers.get('cookie'), 'hubspotutk') ?? undefined,
          pageUri,
        },
        signup,
      });
    }
    const crmNote =
      options.crm && skipCrm
        ? 'CRM not written: email-list signup only, and `campaigns.mirrorToCrm` is off.'
        : describeCrmResult(crmResult);

    // The ad reports were started before campaigns and CRM (see above) and run alongside them.
    const [{ googleAdsResult, googleAdsSkipNote }, { metaResult, metaSkipNote }] = await adReports;
    const googleAdsNote = googleAdsSkipNote ?? describeGoogleAdsOfflineResult(googleAdsResult);
    const metaNote = metaSkipNote ?? describeMetaResult(metaResult);

    // The durable record, last of the deliveries so it can say what the others did. Only a form
    // has a submitter to keep; `deliverToLeadStore` returns null for a beacon.
    let leadsResult: LeadPersistResult | null = null;
    let leadsNote: string | null = null;
    if (options.leads) {
      const store = options.leads.store?.(locals);
      const outcome = (
        channel: string,
        r: { ok: boolean; reason?: string | undefined } | null,
      ): LeadDelivery[] => (r ? [{ channel, ok: r.ok, reason: r.reason }] : []);
      const delivery: LeadDelivery[] = [
        ...outcome('crm', crmResult),
        ...outcome('campaigns', campaignsResult),
        ...outcome('google-ads', googleAdsResult),
        ...outcome('meta', metaResult),
      ];
      leadsResult = await deliverToLeadStore(event, options.leads.config, {
        store,
        pageUri,
        marketing,
        optInLists: optIn?.lists.map((l) => l.label),
        delivery,
      });
      leadsNote = isBeacon
        ? null
        : describeLeadResult(leadsResult, planPersist(options.leads.config, store));
    }

    const result: ConversionResult = {
      ...(await notify(
        event,
        context,
        { email: binding?.(locals) },
        {
          notes: [campaignsNote, crmNote, googleAdsNote, metaNote, leadsNote].filter(
            (n): n is string => n != null,
          ),
        },
      )),
      ...(crmResult ? { crm: crmResult } : {}),
      ...(campaignsResult ? { campaigns: campaignsResult } : {}),
      ...(googleAdsResult ? { googleAds: googleAdsResult } : {}),
      ...(metaResult ? { meta: metaResult } : {}),
      ...(leadsResult ? { leads: leadsResult } : {}),
    };

    if (onResult) onResult(result);
    else {
      for (const r of result.results) {
        if (!r.sent) console.warn(`[vitops] notification not sent (${r.channel}): ${r.reason}`);
      }
      if (crmResult && !crmResult.ok) {
        console.warn(
          `[vitops] CRM write not delivered (${crmResult.provider}): ${crmResult.reason}`,
        );
      }
      if (campaignsResult && !campaignsResult.ok) {
        console.warn(
          `[vitops] Campaign signup not delivered (${campaignsResult.provider}): ${
            campaignsResult.reason ?? campaignsResult.lists.map((l) => l.reason).join('; ')
          }`,
        );
      }
      if (googleAdsResult && !googleAdsResult.ok) {
        console.warn(`[vitops] Google Ads offline upload not delivered: ${googleAdsResult.reason}`);
      }
      if (metaResult && !metaResult.ok) {
        console.warn(`[vitops] Meta Conversions API event not delivered: ${metaResult.reason}`);
      }
      if (leadsResult && !leadsResult.ok) {
        console.warn(`[vitops] Submission not saved to the lead log: ${leadsResult.reason}`);
      }
    }

    return respondSuccess();
  };
}
