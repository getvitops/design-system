/**
 * Live list vocabulary, for `vitops campaigns check`: which lists the account actually has, so a
 * `listKey`/`listId` that does not exist is caught at check time, not as a failed signup.
 *
 * Read-only. Worker-safe like the rest of the module, though only the CLI calls it.
 *
 * Unverified against a live account, and said so rather than guessed: SendFox's `GET /lists` is
 * documented as `{ data: [{ id, name }] }` and paginated, but the pagination keys come from a
 * third-party mirror (this follows a Laravel-style `next_page_url` when present). Zoho's
 * `getmailinglists` returns `list_of_details[{ listkey, listname }]`, paged by `fromindex`/`range`.
 */
import { zohoAccessToken } from '../crm/zoho-token.ts';
import { zohoCampaignsHost } from './zoho-campaigns.ts';
import { googleContactsAccessToken } from './google-contacts.ts';
import { mailboxPath, microsoft365AccessToken } from './microsoft-365.ts';
import type {
  CampaignsConfig,
  GoogleContactsCredentials,
  Microsoft365Config,
  Microsoft365Credentials,
  SendFoxCredentials,
  ZohoCampaignsCredentials,
} from './types.ts';

export interface LiveList {
  /** Zoho's `listkey` or SendFox's numeric id, as a string, so one comparison serves both. */
  id: string;
  name: string;
}

/** A hard stop so a misbehaving pagination cannot loop forever. */
const MAX_PAGES = 20;

export async function fetchSendFoxLists(
  credentials: SendFoxCredentials,
  fetchImpl: typeof fetch = fetch,
): Promise<LiveList[]> {
  const out: LiveList[] = [];
  let url: string | null = 'https://api.sendfox.com/lists';
  for (let page = 0; url && page < MAX_PAGES; page++) {
    const res: Response = await fetchImpl(url, {
      headers: { authorization: `Bearer ${credentials.accessToken}`, accept: 'application/json' },
    });
    if (res.status === 402)
      throw new Error('SendFox API access needs a paid plan (402 on the Free plan)');
    if (res.status === 401) throw new Error('SendFox rejected the access token (401)');
    if (!res.ok)
      throw new Error(`SendFox lists lookup failed (${res.status}): ${await res.text()}`);
    const json = (await res.json()) as {
      data?: { id?: number | string; name?: string }[];
      next_page_url?: string | null;
    };
    for (const l of json.data ?? [])
      if (l.id !== undefined) out.push({ id: String(l.id), name: l.name ?? '' });
    // Only follow a link that stays on SendFox's API host, never one a response could redirect.
    url =
      typeof json.next_page_url === 'string' &&
      json.next_page_url.startsWith('https://api.sendfox.com/')
        ? json.next_page_url
        : null;
  }
  return out;
}

export async function fetchZohoCampaignsLists(
  credentials: ZohoCampaignsCredentials,
  dataCenter: string,
  fetchImpl: typeof fetch = fetch,
): Promise<LiveList[]> {
  const token = await zohoAccessToken(credentials, dataCenter, fetchImpl);
  const range = 100;
  const out: LiveList[] = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    const query = new URLSearchParams({
      resfmt: 'JSON',
      fromindex: String(page * range + 1),
      range: String(range),
    });
    const res = await fetchImpl(
      `https://${zohoCampaignsHost(dataCenter)}/api/v1.1/getmailinglists?${query}`,
      { headers: { authorization: `Zoho-oauthtoken ${token}` } },
    );
    if (!res.ok)
      throw new Error(`Zoho Campaigns lists lookup failed (${res.status}): ${await res.text()}`);
    const json = (await res.json()) as {
      list_of_details?: { listkey?: string; listname?: string }[];
      status?: string;
      message?: string;
    };
    // Zoho answers 200 with an error body, e.g. code 2401 when the account has no list yet.
    if (json.status === 'error') throw new Error(`Zoho Campaigns: ${json.message ?? 'error'}`);
    const batch = json.list_of_details ?? [];
    for (const l of batch) if (l.listkey) out.push({ id: l.listkey, name: l.listname ?? '' });
    if (batch.length < range) break;
  }
  return out;
}

/** User-created groups only: system groups (`myContacts`, `starred`) are not what a list maps to. */
export async function fetchGoogleContactGroups(
  credentials: GoogleContactsCredentials,
  fetchImpl: typeof fetch = fetch,
): Promise<LiveList[]> {
  const token = await googleContactsAccessToken(credentials, fetchImpl);
  const out: LiveList[] = [];
  let pageToken: string | undefined;
  for (let page = 0; page < MAX_PAGES; page++) {
    const query = new URLSearchParams({ pageSize: '200' });
    if (pageToken) query.set('pageToken', pageToken);
    const res = await fetchImpl(`https://people.googleapis.com/v1/contactGroups?${query}`, {
      headers: { authorization: `Bearer ${token}` },
    });
    if (!res.ok)
      throw new Error(`Google contact groups lookup failed (${res.status}): ${await res.text()}`);
    const json = (await res.json()) as {
      contactGroups?: { resourceName?: string; name?: string; groupType?: string }[];
      nextPageToken?: string;
    };
    for (const g of json.contactGroups ?? [])
      if (g.resourceName && g.groupType === 'USER_CONTACT_GROUP')
        out.push({ id: g.resourceName, name: g.name ?? '' });
    pageToken = json.nextPageToken;
    if (!pageToken) break;
  }
  return out;
}

export async function fetchMicrosoft365ContactFolders(
  config: Microsoft365Config,
  credentials: Microsoft365Credentials,
  fetchImpl: typeof fetch = fetch,
): Promise<LiveList[]> {
  const token = await microsoft365AccessToken(config, credentials, fetchImpl);
  const out: LiveList[] = [];
  let url: string | null = `${mailboxPath(config)}/contactFolders?$top=100`;
  for (let page = 0; url && page < MAX_PAGES; page++) {
    const res: Response = await fetchImpl(url, { headers: { authorization: `Bearer ${token}` } });
    if (!res.ok)
      throw new Error(
        `Microsoft contact folders lookup failed (${res.status}): ${await res.text()}`,
      );
    const json = (await res.json()) as {
      value?: { id?: string; displayName?: string }[];
      '@odata.nextLink'?: string;
    };
    for (const f of json.value ?? []) if (f.id) out.push({ id: f.id, name: f.displayName ?? '' });
    // Only follow a link that stays on Graph, never one a response could redirect elsewhere.
    const next = json['@odata.nextLink'];
    url = typeof next === 'string' && next.startsWith('https://graph.microsoft.com/') ? next : null;
  }
  return out;
}

/**
 * Create one contact group. Returns its resource name. Create-only: a name that already exists is
 * Google's 409, reported as an error rather than silently adopted, since adopting a group the
 * client already uses for something else is a decision for the person running `setup`.
 */
export async function createGoogleContactGroup(
  credentials: GoogleContactsCredentials,
  name: string,
  fetchImpl: typeof fetch = fetch,
): Promise<string> {
  const token = await googleContactsAccessToken(credentials, fetchImpl);
  const res = await fetchImpl('https://people.googleapis.com/v1/contactGroups', {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ contactGroup: { name } }),
  });
  if (res.status === 409)
    throw new Error(
      `a Google contact group named "${name}" already exists — record its id by hand`,
    );
  if (!res.ok)
    throw new Error(`Google contact group create failed (${res.status}): ${await res.text()}`);
  const json = (await res.json()) as { resourceName?: string };
  if (!json.resourceName) throw new Error('Google created the group but returned no resourceName');
  return json.resourceName;
}

/** Create one contact folder in the configured mailbox. Returns its id. Create-only. */
export async function createMicrosoft365ContactFolder(
  config: Microsoft365Config,
  credentials: Microsoft365Credentials,
  displayName: string,
  fetchImpl: typeof fetch = fetch,
): Promise<string> {
  const token = await microsoft365AccessToken(config, credentials, fetchImpl);
  const res = await fetchImpl(`${mailboxPath(config)}/contactFolders`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ displayName }),
  });
  if (!res.ok)
    throw new Error(`Microsoft contact folder create failed (${res.status}): ${await res.text()}`);
  const json = (await res.json()) as { id?: string };
  if (!json.id) throw new Error('Microsoft created the folder but returned no id');
  return json.id;
}

export interface ListProblem {
  /** The key a form submits (`waitlist`). */
  key: string;
  /** The provider id the config asserts. */
  id: string;
  message: string;
}

/** The configured id of one list for the active provider. */
function configuredId(config: CampaignsConfig, key: string): string | undefined {
  const list = config.lists[key]!;
  const id = {
    'zoho-campaigns': list.zohoCampaigns?.listKey,
    sendfox: list.sendfox?.listId,
    'google-contacts': list.googleContacts?.group,
    'microsoft-365': list.microsoft365?.folderId,
    // Labels only: Zoho's API cannot add a contact to a category, so a list has no id.
    'zoho-contacts': undefined,
  }[config.provider];
  return id === undefined ? undefined : String(id);
}

/** What each provider calls the thing a list maps to, for `check`'s messages. */
const LIST_NOUNS: Record<CampaignsConfig['provider'], string> = {
  'zoho-campaigns': 'Zoho Campaigns account',
  sendfox: 'SendFox account',
  'google-contacts': 'Google account (no such contact group)',
  'microsoft-365': 'mailbox (no such contact folder)',
  'zoho-contacts': 'address book',
};

/**
 * Every configured list whose id is not in the live set. Pure.
 *
 * Both providers *reject or silently misfile* a subscribe to an id that does not exist, and
 * nothing in the config can tell you, which is the whole reason a `check` exists.
 */
export function missingLists(config: CampaignsConfig, live: LiveList[]): ListProblem[] {
  const known = new Set(live.map((l) => l.id));
  const problems: ListProblem[] = [];
  for (const key of Object.keys(config.lists)) {
    const id = configuredId(config, key);
    if (id === undefined) continue; // `validateConfig` already reports a missing id
    if (!known.has(id))
      problems.push({
        key,
        id,
        message: `list "${key}" (${id}) does not exist in this ${LIST_NOUNS[config.provider]}`,
      });
  }
  return problems;
}
