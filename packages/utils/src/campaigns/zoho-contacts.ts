/**
 * Zoho Contacts executor — files a signup as a contact in the standalone Zoho Contacts app
 * (`contacts.zohocloud.ca` and siblings), org or personal book. Decides nothing.
 *
 * A *contact-list* provider with one extra limit: Zoho's public API cannot put a contact in a
 * category. A live probe (2026-12-06, Canadian account) found `categories` is a recognised contact
 * key whose value Zoho validates, but no shape was accepted on create or update — not Zoho's own
 * read format (`["<id>,<name>"]`), not names, ids or objects, with or without hyphens in the name —
 * and no category-side endpoint exists (`POST /categories/{id}/contacts` is a 404 page, a
 * `contacts` key on a category update is "extra key"). So the list is recorded in the contact's
 * `notes`, and nothing is grouped. Revisit if Zoho documents membership.
 *
 * What the probe did verify, and this relies on:
 * - `POST /api/v1/accounts/{self|org}/contacts?source=…` creates in the personal or org book, with
 *   the body-level `status_code: 201`.
 * - `GET …/contacts?q=<email>&include=emails` finds the contact by address (dedupe).
 * - Zoho answers **HTTP 200 for failures** and says so in the body (`status_code` 400/404/500), and
 *   an **empty search is a body `404`**, not an empty list. Success is judged on the body only.
 * - The auth scheme is `Zoho-oauthtoken`.
 *
 * Org contacts (`book: "org"`) are visible to every user in the Zoho organization.
 *
 * Worker-safe: plain fetch, no Node builtins.
 */
import { zohoAccessToken } from '../crm/zoho-token.ts';
import type {
  CampaignListOutcome,
  CampaignSubscriber,
  ZohoContactsConfig,
  ZohoContactsCredentials,
} from './types.ts';

const CONTACTS_HOSTS: Record<string, string> = {
  com: 'contacts.zoho.com',
  ca: 'contacts.zohocloud.ca',
};

export function zohoContactsHost(dataCenter: string): string {
  return CONTACTS_HOSTS[dataCenter] ?? CONTACTS_HOSTS.com!;
}

/** `self` is the connected user's personal book; `org` is the shared Org Contacts. */
function bookPath(config: ZohoContactsConfig): string {
  return `https://${zohoContactsHost(config.dataCenter)}/api/v1/accounts/${
    config.book === 'org' ? 'org' : 'self'
  }`;
}

const message = (err: unknown): string => (err instanceof Error ? err.message : String(err));

interface ZohoBody {
  status_code?: number;
  message?: string;
  errors?: { code?: string }[];
  contacts?: unknown;
}

async function readBody(res: Response): Promise<{ json?: ZohoBody; text: string }> {
  const text = await res.text().catch(() => '');
  try {
    return { json: JSON.parse(text) as ZohoBody, text };
  } catch {
    return { text };
  }
}

/** Zoho's `errors[0].code` plus its message, when the body has them. */
function describeFailure(json: ZohoBody | undefined, text: string): string {
  const code = json?.errors?.[0]?.code;
  return `${json?.status_code ?? 'no status'}${code ? ` ${code}` : ''}${
    json?.message ? `: ${json.message}` : text && !json ? `: ${text.slice(0, 200)}` : ''
  }`;
}

/** Is this address already in the book? An empty result is a body `404`, so that means "no". */
async function alreadyInBook(
  email: string,
  config: ZohoContactsConfig,
  headers: Record<string, string>,
  fetchImpl: typeof fetch,
  timeoutMs: number,
): Promise<boolean> {
  const res = await fetchImpl(
    `${bookPath(config)}/contacts?q=${encodeURIComponent(email)}&include=emails&per_page=10`,
    { headers, signal: AbortSignal.timeout(timeoutMs) },
  );
  if (!res.ok) return false;
  const { json } = await readBody(res);
  if (json?.status_code !== 200) return false;
  const wanted = email.toLowerCase();
  return ([].concat((json.contacts ?? []) as never) as { emails?: { email_id?: string }[] }[]).some(
    (c) => c.emails?.some((e) => e.email_id?.toLowerCase() === wanted),
  );
}

/**
 * File one signup. One outcome per list key, all the same: there is a single contact, and the
 * lists live only in its notes. Never throws.
 *
 * An address already in the book is left alone and counts as done: updating it would mean
 * overwriting whatever notes the client wrote, so a second list for the same person is not recorded.
 */
export async function subscribeToZohoContacts(
  subscriber: CampaignSubscriber,
  labels: string[],
  keys: string[],
  config: ZohoContactsConfig,
  credentials: ZohoContactsCredentials,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = 5_000,
): Promise<CampaignListOutcome[]> {
  const all = (ok: boolean, reason?: string): CampaignListOutcome[] =>
    keys.map((key) => ({ key, ok, ...(reason ? { reason } : {}) }));

  let token: string;
  try {
    token = await zohoAccessToken(credentials, config.dataCenter, fetchImpl);
  } catch (err) {
    return all(false, `Zoho token exchange failed: ${message(err)}`);
  }
  const headers = {
    authorization: `Zoho-oauthtoken ${token}`,
    'content-type': 'application/json',
  };

  try {
    if (await alreadyInBook(subscriber.email, config, headers, fetchImpl, timeoutMs))
      return all(true);
  } catch {
    // The lookup is best-effort: a duplicate contact is recoverable, a dropped signup is not.
  }

  // Zoho wants a name on a contact; fall back to the address's local part.
  const first =
    subscriber.firstName || (subscriber.lastName ? undefined : subscriber.email.split('@')[0]);
  let res: Response;
  try {
    res = await fetchImpl(`${bookPath(config)}/contacts?source=vitops`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        contacts: [
          {
            ...(first ? { first_name: first } : {}),
            ...(subscriber.lastName ? { last_name: subscriber.lastName } : {}),
            emails: [{ is_primary: true, email_id: subscriber.email }],
            notes: `Signed up on the website: ${labels.join(', ')}`,
          },
        ],
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (err) {
    return all(false, `Zoho Contacts request failed: ${message(err)}`);
  }

  const { json, text } = await readBody(res);
  if (!res.ok)
    return all(
      false,
      res.status === 401
        ? 'Zoho Contacts rejected the credentials (401).'
        : `Zoho Contacts responded ${res.status}: ${text.slice(0, 200)}`,
    );
  // The status code is in the body: Zoho answers HTTP 200 for most failures.
  if (json?.status_code !== 201)
    return all(false, `Zoho Contacts rejected the contact (${describeFailure(json, text)})`);
  return all(true);
}

/**
 * Prove the credentials and book work, for `vitops campaigns check`/`connect`. Throws a plain
 * message on failure. An empty book is a body `404`, which is fine.
 */
export async function verifyZohoContacts(
  config: ZohoContactsConfig,
  credentials: ZohoContactsCredentials,
  fetchImpl: typeof fetch = fetch,
): Promise<void> {
  const token = await zohoAccessToken(credentials, config.dataCenter, fetchImpl);
  const res = await fetchImpl(`${bookPath(config)}/contacts?per_page=1`, {
    headers: { authorization: `Zoho-oauthtoken ${token}` },
  });
  if (!res.ok)
    throw new Error(`Zoho Contacts responded ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const { json, text } = await readBody(res);
  if (json?.status_code !== 200 && json?.status_code !== 404)
    throw new Error(`Zoho Contacts: ${describeFailure(json, text)}`);
}
