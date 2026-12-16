/**
 * Microsoft 365 executor — files a signup as a contact in one or more contact folders of one
 * mailbox, through Microsoft Graph. Decides nothing.
 *
 * A *contact-list* provider: no subscription state, so unsubscribing is honoured by hand.
 *
 * App-only (client-credentials) on purpose. A Worker has nowhere to persist a rotated delegated
 * refresh token, while an app secret never needs a person to sign in again. The price is that
 * `Contacts.ReadWrite` as an *application* permission reaches every mailbox in the tenant, so the
 * app registration must be scoped to the one mailbox (application access policy, or RBAC for
 * Applications) — `vitops campaigns connect` prints the command.
 *
 * Verified: `Contacts.ReadWrite` is available as an application permission and
 * `/users/{id|upn}/contactFolders/{id}/contacts` accepts it. NOT verified, so handled defensively:
 * whether Graph's `$filter` supports `emailAddresses/any(...)` on contacts. The dedupe lookup uses
 * it, and if Graph rejects the query the contact is created anyway — a duplicate is recoverable, a
 * dropped signup is not. Confirm on a test tenant and update this note with what was found.
 *
 * Worker-safe: plain fetch, no Node builtins.
 */
import type {
  CampaignListOutcome,
  CampaignSubscriber,
  Microsoft365Config,
  Microsoft365Credentials,
} from './types.ts';

const GRAPH = 'https://graph.microsoft.com/v1.0';
const EXPIRY_MARGIN_MS = 60_000;

const cache = new Map<string, { accessToken: string; expiresAt: number }>();

/** Test-only: clear the module-level token cache between cases. */
export function clearMicrosoft365TokenCache(): void {
  cache.clear();
}

export async function microsoft365AccessToken(
  config: Microsoft365Config,
  credentials: Microsoft365Credentials,
  fetchImpl: typeof fetch = fetch,
  now: number = Date.now(),
): Promise<string> {
  const cacheKey = `${config.tenantId}\n${credentials.clientId}`;
  const cached = cache.get(cacheKey);
  if (cached && cached.expiresAt > now) return cached.accessToken;

  const res = await fetchImpl(
    `https://login.microsoftonline.com/${encodeURIComponent(config.tenantId)}/oauth2/v2.0/token`,
    {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: credentials.clientId,
        client_secret: credentials.clientSecret,
        scope: 'https://graph.microsoft.com/.default',
      }).toString(),
    },
  );
  if (!res.ok)
    throw new Error(`Microsoft token exchange failed (${res.status}): ${await res.text()}`);

  const json = (await res.json()) as { access_token?: string; expires_in?: number; error?: string };
  if (!json.access_token)
    throw new Error(
      `Microsoft token exchange returned no access_token: ${json.error ?? 'unknown error'}`,
    );
  cache.set(cacheKey, {
    accessToken: json.access_token,
    expiresAt: now + (json.expires_in ?? 3600) * 1000 - EXPIRY_MARGIN_MS,
  });
  return json.access_token;
}

/** Folder ids go into a URL path. Graph ids are base64url-ish (`=`, `-`, `_`), nothing else. */
const FOLDER_ID = /^[A-Za-z0-9_=-]+$/;

const message = (err: unknown): string => (err instanceof Error ? err.message : String(err));

/** The base path for one mailbox. The UPN is encoded; `@` and `.` survive, anything else cannot. */
export function mailboxPath(config: Microsoft365Config): string {
  return `${GRAPH}/users/${encodeURIComponent(config.mailbox)}`;
}

async function alreadyInFolder(
  base: string,
  folderId: string,
  email: string,
  headers: Record<string, string>,
  fetchImpl: typeof fetch,
  timeoutMs: number,
): Promise<boolean> {
  const filter = `emailAddresses/any(a:a/address eq '${email.replace(/'/g, "''")}')`;
  // OData system options are written with a literal `$`; only the filter value is encoded.
  // Best effort, like the Google and Zoho lookups: a network failure or timeout here must not
  // drop the signup, so it reads as "not found" and the contact is created.
  const res = await fetchImpl(
    `${base}/contactFolders/${folderId}/contacts?$filter=${encodeURIComponent(filter)}&$select=id&$top=1`,
    { headers, signal: AbortSignal.timeout(timeoutMs) },
  ).catch(() => undefined);
  // A rejected filter is "unknown", not "absent" — fall through to create.
  if (!res?.ok) return false;
  const json = (await res.json().catch(() => ({}))) as { value?: unknown[] };
  return (json.value?.length ?? 0) > 0;
}

/**
 * Add one contact to each folder. One outcome per list key, in order. Never throws.
 *
 * `folderIds[i]` is the contact folder for `keys[i]`.
 */
export async function subscribeToMicrosoft365(
  subscriber: CampaignSubscriber,
  folderIds: string[],
  keys: string[],
  config: Microsoft365Config,
  credentials: Microsoft365Credentials,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = 5_000,
): Promise<CampaignListOutcome[]> {
  let token: string;
  try {
    token = await microsoft365AccessToken(config, credentials, fetchImpl);
  } catch (err) {
    const reason = `Microsoft token exchange failed: ${message(err)}`;
    return keys.map((key) => ({ key, ok: false, reason }));
  }
  const headers = { authorization: `Bearer ${token}`, 'content-type': 'application/json' };
  const base = mailboxPath(config);
  const displayName = [subscriber.firstName, subscriber.lastName].filter(Boolean).join(' ');

  return Promise.all(
    folderIds.map(async (folderId, i): Promise<CampaignListOutcome> => {
      const key = keys[i]!;
      if (!FOLDER_ID.test(folderId))
        return { key, ok: false, reason: `"${folderId}" is not a contact folder id.` };
      try {
        if (await alreadyInFolder(base, folderId, subscriber.email, headers, fetchImpl, timeoutMs))
          return { key, ok: true };

        const res = await fetchImpl(`${base}/contactFolders/${folderId}/contacts`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            ...(subscriber.firstName ? { givenName: subscriber.firstName } : {}),
            ...(subscriber.lastName ? { surname: subscriber.lastName } : {}),
            emailAddresses: [
              { address: subscriber.email, ...(displayName ? { name: displayName } : {}) },
            ],
          }),
          signal: AbortSignal.timeout(timeoutMs),
        });
        if (res.ok) return { key, ok: true };
        const text = await res.text().catch(() => '');
        return {
          key,
          ok: false,
          reason:
            res.status === 401 || res.status === 403
              ? `Microsoft Graph denied access to ${config.mailbox} (${res.status}) — check the app's Contacts.ReadWrite consent and its mailbox access policy.`
              : `Microsoft Graph responded ${res.status}: ${text}`,
        };
      } catch (err) {
        return { key, ok: false, reason: `Microsoft Graph request failed: ${message(err)}` };
      }
    }),
  );
}
