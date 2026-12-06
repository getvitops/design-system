/**
 * Google Contacts executor — files a signup as a contact in one or more contact groups. Decides nothing.
 *
 * A *contact-list* provider: it keeps no subscription state, so an unsubscribe request is honoured
 * by hand (the notification email says so). One find-or-create of the contact, then one
 * `contactGroups.members.modify` per group.
 *
 * Verified against Google's reference: `people:createContact` and `people:searchContacts`
 * (scope `contacts`), `contactGroups/{id}/members:modify` with `resourceNamesToAdd` (user groups
 * accept additions). NOT stated by the reference, so deliberately not relied on: whether
 * `createContact` accepts `memberships` directly — the group is joined in a second call instead.
 *
 * `searchContacts` reads a cache that Google says to warm with an empty query first, and does not
 * promise read-your-writes, so two signups seconds apart can still create a duplicate contact. That
 * is accepted: a duplicate is recoverable, a dropped signup is not, so a failed search never
 * blocks the create.
 *
 * Worker-safe: plain fetch, no Node builtins.
 */
import type {
  CampaignListOutcome,
  CampaignSubscriber,
  GoogleContactsCredentials,
} from './types.ts';

const PEOPLE = 'https://people.googleapis.com/v1';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
/** Refresh a minute early, so a token about to lapse mid-request is never handed out. */
const EXPIRY_MARGIN_MS = 60_000;

const cache = new Map<string, { accessToken: string; expiresAt: number }>();

/** Test-only: clear the module-level token cache between cases. */
export function clearGoogleContactsTokenCache(): void {
  cache.clear();
}

export async function googleContactsAccessToken(
  credentials: GoogleContactsCredentials,
  fetchImpl: typeof fetch = fetch,
  now: number = Date.now(),
): Promise<string> {
  const cached = cache.get(credentials.refreshToken);
  if (cached && cached.expiresAt > now) return cached.accessToken;

  const res = await fetchImpl(TOKEN_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      client_id: credentials.clientId,
      client_secret: credentials.clientSecret,
      refresh_token: credentials.refreshToken,
    }).toString(),
  });
  if (!res.ok) throw new Error(`Google token exchange failed (${res.status}): ${await res.text()}`);

  const json = (await res.json()) as { access_token?: string; expires_in?: number; error?: string };
  if (!json.access_token)
    throw new Error(
      `Google token exchange returned no access_token: ${json.error ?? 'unknown error'}`,
    );
  cache.set(credentials.refreshToken, {
    accessToken: json.access_token,
    expiresAt: now + (json.expires_in ?? 3600) * 1000 - EXPIRY_MARGIN_MS,
  });
  return json.access_token;
}

/** A group resource name goes into a URL path, so only the documented shape is accepted. */
const GROUP_NAME = /^contactGroups\/[A-Za-z0-9_-]+$/;

const message = (err: unknown): string => (err instanceof Error ? err.message : String(err));

interface Person {
  resourceName?: string;
  emailAddresses?: { value?: string }[];
}

async function findContact(
  email: string,
  headers: Record<string, string>,
  fetchImpl: typeof fetch,
  timeoutMs: number,
): Promise<string | undefined> {
  const signal = () => AbortSignal.timeout(timeoutMs);
  // Google's documented warm-up for the search cache. Its result is irrelevant, so a failure is too.
  await fetchImpl(`${PEOPLE}/people:searchContacts?query=&readMask=emailAddresses`, {
    headers,
    signal: signal(),
  }).catch(() => undefined);

  const res = await fetchImpl(
    `${PEOPLE}/people:searchContacts?${new URLSearchParams({
      query: email,
      readMask: 'emailAddresses',
      pageSize: '10',
    })}`,
    { headers, signal: signal() },
  );
  if (!res.ok) return undefined;
  const json = (await res.json().catch(() => ({}))) as { results?: { person?: Person }[] };
  const wanted = email.toLowerCase();
  return json.results?.find((r) =>
    r.person?.emailAddresses?.some((e) => e.value?.toLowerCase() === wanted),
  )?.person?.resourceName;
}

/**
 * Add one contact to each group. One outcome per list key, in order. Never throws.
 *
 * `groups[i]` is the contact group for `keys[i]`.
 */
export async function subscribeToGoogleContacts(
  subscriber: CampaignSubscriber,
  groups: string[],
  keys: string[],
  credentials: GoogleContactsCredentials,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = 5_000,
): Promise<CampaignListOutcome[]> {
  const failAll = (reason: string): CampaignListOutcome[] =>
    keys.map((key) => ({ key, ok: false, reason }));

  let token: string;
  try {
    token = await googleContactsAccessToken(credentials, fetchImpl);
  } catch (err) {
    return failAll(`Google token exchange failed: ${message(err)}`);
  }
  const headers = { authorization: `Bearer ${token}`, 'content-type': 'application/json' };

  let resourceName: string | undefined;
  try {
    resourceName = await findContact(subscriber.email, headers, fetchImpl, timeoutMs);
  } catch {
    // Search is best-effort; see the docblock.
  }

  if (!resourceName) {
    let res: Response;
    try {
      res = await fetchImpl(`${PEOPLE}/people:createContact?personFields=names,emailAddresses`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          emailAddresses: [{ value: subscriber.email }],
          ...(subscriber.firstName || subscriber.lastName
            ? {
                names: [
                  {
                    ...(subscriber.firstName ? { givenName: subscriber.firstName } : {}),
                    ...(subscriber.lastName ? { familyName: subscriber.lastName } : {}),
                  },
                ],
              }
            : {}),
        }),
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (err) {
      return failAll(`Google Contacts request failed: ${message(err)}`);
    }
    if (!res.ok)
      return failAll(
        res.status === 401 || res.status === 403
          ? `Google Contacts rejected the credentials (${res.status}).`
          : `Google Contacts responded ${res.status}: ${await res.text().catch(() => '')}`,
      );
    resourceName = ((await res.json().catch(() => ({}))) as Person).resourceName;
    if (!resourceName) return failAll('Google Contacts created a contact but returned no id.');
  }

  const contact = resourceName;
  return Promise.all(
    groups.map(async (group, i): Promise<CampaignListOutcome> => {
      const key = keys[i]!;
      if (!GROUP_NAME.test(group))
        return { key, ok: false, reason: `"${group}" is not a contactGroups/… resource name.` };
      try {
        const res = await fetchImpl(`${PEOPLE}/${group}/members:modify`, {
          method: 'POST',
          headers,
          body: JSON.stringify({ resourceNamesToAdd: [contact] }),
          signal: AbortSignal.timeout(timeoutMs),
        });
        if (!res.ok)
          return {
            key,
            ok: false,
            reason: `Google Contacts responded ${res.status}: ${await res.text().catch(() => '')}`,
          };
        // A 200 can still carry per-contact problems; the reference lists them in the body.
        const json = (await res.json().catch(() => ({}))) as { notFoundResourceNames?: string[] };
        if (json.notFoundResourceNames?.length)
          return { key, ok: false, reason: 'Google could not find the contact it just created.' };
        return { key, ok: true };
      } catch (err) {
        return { key, ok: false, reason: `Google Contacts request failed: ${message(err)}` };
      }
    }),
  );
}
