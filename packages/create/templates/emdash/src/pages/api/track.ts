/**
 * The site's one on-demand endpoint: contact-form posts (the `vitops_form` block) and the
 * conversion beacons (`<Tracking />`, `tel:`/`mailto:` clicks) all arrive here.
 *
 * Public pages are cached at the edge (see .agents/skills/vitops-emdash-content-and-deploys); this route
 * is a POST that must run on each request, so it is never cached. The Cloudflare adapter handles it
 * in the Worker beside the EmDash admin.
 *
 * Credentials are functions of the request, read from the Worker's bindings and never from
 * `vitops.json`:
 *   VITOPS_TURNSTILE_SECRET            created by `vitops turnstile setup`
 *   EMAIL                              the `send_email` binding in wrangler.jsonc
 *   VITOPS_HUBSPOT_ACCESS_TOKEN        or VITOPS_ZOHO_* / VITOPS_JOBBER_*, when `site.crm` is set
 *   VITOPS_SENDFOX_TOKEN               or VITOPS_ZOHO_CAMPAIGNS_* / VITOPS_GOOGLE_CONTACTS_* /
 *                                      VITOPS_ZOHO_CONTACTS_* / VITOPS_M365_*, when `site.campaigns` is set
 *   VITOPS_GOOGLE_ADS_CLIENT_ID        \
 *   VITOPS_GOOGLE_ADS_CLIENT_SECRET     } when `site.ads.google.reporting` is "server". The refresh token
 *   VITOPS_GOOGLE_ADS_REFRESH_TOKEN    /  must carry the `datamanager` scope. There is no developer token.
 *   VITOPS_GOOGLE_ADS_LOGIN_CUSTOMER_ID  optional: the manager (MCC) account id, for a client account under one
 *   VITOPS_META_CAPI_TOKEN             when `site.ads.meta.reporting` is "server" (Events Manager > Settings)
 *   VITOPS_META_TEST_EVENT_CODE        optional: Events Manager > Test events. Remove once verified.
 *
 * Server-side ad reports are skipped, never failed, when their secrets are missing; a visitor who
 * declined marketing cookies is never reported, and hashed email/phone need an explicit grant.
 *
 * Where a submission goes: `site.notifications.email` (or the primary location's email) and,
 * when `site.crm` is set, the CRM. When `site.notifications.persist` is set it is also saved to the
 * site database as a lead record (consent evidence, delivery outcomes, expiry). The email is the
 * alert and the first durability floor: a failed CRM or lead write never fails the request and is
 * stated in the email. With neither configured the post is refused,
 * because accepting a message nobody receives is worse than an error page.
 */
import { env } from 'cloudflare:workers';
import {
  createConversionRoute,
  toNotifyContext,
  type RateLimitStore,
} from '@getvitops/astro/routes';
import { createLeadStore } from '@getvitops/emdash/leads';
import type { APIRoute } from 'astro';
import config from '../../../vitops.json' with { type: 'json' };

export const prerender = false;

type Site = Parameters<typeof toNotifyContext>[0];
const site = config as unknown as Site;

const bindings: Record<string, unknown> = env;
const secret = (name: string): string | undefined => {
  const v = bindings[name];
  return typeof v === 'string' && v ? v : undefined;
};

/**
 * One store for the life of the isolate. `createConversionRoute` builds its default store per
 * call, and this handler builds a route per request (the redirect depends on the form's page),
 * so the default would never see a second hit. Per-isolate only; a fleet-wide limit needs a KV
 * or Durable Object store behind the same one-method interface.
 */
const hits = new Map<string, number>();
const rateLimitStore: RateLimitStore = {
  hit(id, at) {
    const prev = hits.get(id);
    hits.set(id, at);
    if (hits.size > 5000) for (const [k, t] of hits) if (at - t > 60_000) hits.delete(k);
    return prev === undefined ? null : at - prev;
  },
};

/** A same-site path or nothing: `_next` comes from the request, so it must never be an open redirect. */
function safeNext(input: unknown): string | null {
  const v = typeof input === 'string' ? input : '';
  if (!v.startsWith('/') || v.startsWith('//') || v.includes('\\') || v.length > 200) return null;
  return /[\u0000-\u001f\u007f#?]/.test(v) ? null : v;
}

function crmCredentials() {
  const crm = site.site.crm;
  if (!crm) return undefined;
  switch (crm.provider) {
    case 'hubspot': {
      const accessToken = secret('VITOPS_HUBSPOT_ACCESS_TOKEN');
      return accessToken ? { provider: 'hubspot' as const, hubspot: { accessToken } } : undefined;
    }
    case 'bigin': {
      const clientId = secret('VITOPS_ZOHO_CLIENT_ID');
      const clientSecret = secret('VITOPS_ZOHO_CLIENT_SECRET');
      const refreshToken = secret('VITOPS_ZOHO_REFRESH_TOKEN');
      return clientId && clientSecret && refreshToken
        ? { provider: 'bigin' as const, bigin: { clientId, clientSecret, refreshToken } }
        : undefined;
    }
    case 'jobber': {
      const clientId = secret('VITOPS_JOBBER_CLIENT_ID');
      const clientSecret = secret('VITOPS_JOBBER_CLIENT_SECRET');
      const refreshToken = secret('VITOPS_JOBBER_REFRESH_TOKEN');
      return clientId && clientSecret && refreshToken
        ? { provider: 'jobber' as const, jobber: { clientId, clientSecret, refreshToken } }
        : undefined;
    }
  }
}

/** Email-list signup credentials, from Worker secrets. `undefined` skips the signup and says why. */
function campaignsCredentials() {
  const campaigns = site.site.campaigns;
  if (!campaigns) return undefined;
  switch (campaigns.provider) {
    case 'zoho-campaigns': {
      const clientId = secret('VITOPS_ZOHO_CAMPAIGNS_CLIENT_ID');
      const clientSecret = secret('VITOPS_ZOHO_CAMPAIGNS_CLIENT_SECRET');
      const refreshToken = secret('VITOPS_ZOHO_CAMPAIGNS_REFRESH_TOKEN');
      return clientId && clientSecret && refreshToken
        ? {
            provider: 'zoho-campaigns' as const,
            zohoCampaigns: { clientId, clientSecret, refreshToken },
          }
        : undefined;
    }
    case 'sendfox': {
      const accessToken = secret('VITOPS_SENDFOX_TOKEN');
      return accessToken ? { provider: 'sendfox' as const, sendfox: { accessToken } } : undefined;
    }
    case 'google-contacts': {
      const clientId = secret('VITOPS_GOOGLE_CONTACTS_CLIENT_ID');
      const clientSecret = secret('VITOPS_GOOGLE_CONTACTS_CLIENT_SECRET');
      const refreshToken = secret('VITOPS_GOOGLE_CONTACTS_REFRESH_TOKEN');
      return clientId && clientSecret && refreshToken
        ? {
            provider: 'google-contacts' as const,
            googleContacts: { clientId, clientSecret, refreshToken },
          }
        : undefined;
    }
    case 'zoho-contacts': {
      const clientId = secret('VITOPS_ZOHO_CONTACTS_CLIENT_ID');
      const clientSecret = secret('VITOPS_ZOHO_CONTACTS_CLIENT_SECRET');
      const refreshToken = secret('VITOPS_ZOHO_CONTACTS_REFRESH_TOKEN');
      return clientId && clientSecret && refreshToken
        ? {
            provider: 'zoho-contacts' as const,
            zohoContacts: { clientId, clientSecret, refreshToken },
          }
        : undefined;
    }
    case 'microsoft-365': {
      const clientId = secret('VITOPS_M365_CLIENT_ID');
      const clientSecret = secret('VITOPS_M365_CLIENT_SECRET');
      return clientId && clientSecret
        ? { provider: 'microsoft-365' as const, microsoft365: { clientId, clientSecret } }
        : undefined;
    }
  }
}

/** Google Ads (Data Manager API) credentials from Worker secrets. `undefined` skips the upload. */
function googleAdsCredentials() {
  const clientId = secret('VITOPS_GOOGLE_ADS_CLIENT_ID');
  const clientSecret = secret('VITOPS_GOOGLE_ADS_CLIENT_SECRET');
  const refreshToken = secret('VITOPS_GOOGLE_ADS_REFRESH_TOKEN');
  if (!clientId || !clientSecret || !refreshToken) return undefined;
  return {
    oauth: { clientId, clientSecret, refreshToken },
    loginCustomerId: secret('VITOPS_GOOGLE_ADS_LOGIN_CUSTOMER_ID'),
  };
}

/** Meta Conversions API credentials from a Worker secret. `undefined` skips the report. */
function metaCredentials() {
  const accessToken = secret('VITOPS_META_CAPI_TOKEN');
  return accessToken ? { accessToken } : undefined;
}

export const POST: APIRoute = async ({ request, locals }) => {
  const context = toNotifyContext(site);
  const isForm = /multipart\/form-data|application\/x-www-form-urlencoded/.test(
    request.headers.get('content-type') ?? '',
  );

  // Where a no-JS visitor lands: the page the form was on, with the fragment that reveals the
  // right notice. A JSON/beacon caller gets a JSON response and never reaches these.
  let next: string | null = null;
  if (isForm) {
    try {
      next = safeNext((await request.clone().formData()).get('_next'));
    } catch {
      // A body that will not parse is the route's own 400; the redirect falls back to the root.
    }
  }
  const page = next ?? '/';
  const sent = `${page}?sent=1#form-sent`;
  const failed = `${page}?error=1#form-error`;

  // Nothing to deliver to: refuse rather than accept and lose the message.
  if (
    isForm &&
    !context.notifications?.email &&
    !context.locationEmails?.length &&
    !site.site.crm
  ) {
    console.error(
      '[vitops] form post refused: set site.notifications.email (or a location email, or site.crm) in vitops.json',
    );
    return Response.redirect(new URL(failed, request.url), 303);
  }

  // A site key means the page renders the widget, so a missing secret would mean a check that
  // nothing enforces. Fail closed.
  const siteKey = site.site.security?.turnstile?.siteKey;
  const turnstileSecret = secret('VITOPS_TURNSTILE_SECRET');
  if (isForm && siteKey && !turnstileSecret) {
    console.error(
      '[vitops] form post refused: site.security.turnstile.siteKey is set but the VITOPS_TURNSTILE_SECRET Worker secret is not (run `vitops turnstile setup`)',
    );
    return Response.redirect(new URL(failed, request.url), 303);
  }

  const handle = createConversionRoute({
    context,
    binding: () => bindings['EMAIL'] as never,
    ...(site.site.crm
      ? { crm: { config: site.site.crm, credentials: () => crmCredentials() } }
      : {}),
    ...(site.site.campaigns
      ? { campaigns: { config: site.site.campaigns, credentials: () => campaignsCredentials() } }
      : {}),
    // Server-side ad conversions. Each runs only for `reporting: "server"`; the route's own plan
    // says why one is skipped (no click id, no consent, no credentials).
    ...(site.site.ads?.google?.reporting === 'server'
      ? { googleAdsOffline: { config: site.site.ads.google, credentials: googleAdsCredentials } }
      : {}),
    ...(site.site.ads?.meta?.reporting === 'server'
      ? {
          metaCapi: {
            config: site.site.ads.meta,
            credentials: metaCredentials,
            testEventCode: secret('VITOPS_META_TEST_EVENT_CODE'),
          },
        }
      : {}),
    // `site.notifications.persist`: keep each submission, with its consent evidence, in the site
    // database (Leads, in the admin). The email stays the alert; this is the record.
    ...(site.site.notifications?.persist
      ? { leads: { config: site.site.notifications.persist, store: () => createLeadStore() } }
      : {}),
    ...(siteKey && turnstileSecret
      ? {
          // One switch: site.security.turnstile.required (default true), the same value the form's
          // own message is built from, so "cannot be sent right now" and "will be sent without it"
          // always match what this route does with a token-less post.
          turnstile: {
            secretKey: turnstileSecret,
            required: site.site.security?.turnstile?.required ?? true,
          },
        }
      : {}),
    // The request's own origin: a cross-site form post carries a different `Origin` and is
    // refused. Set `site.domains.canonical` and this follows it instead.
    ...(context.canonical ? {} : { allowedOrigin: new URL(request.url).origin }),
    rateLimit: { store: rateLimitStore },
    redirectTo: sent,
    errorRedirectTo: failed,
  });
  return handle({ request, locals });
};
