/**
 * `vitops campaigns` — credentials, containers and the drift guard for `site.campaigns`.
 *
 * `check` fetches the account's live lists and reports every configured id that does not exist
 * there. A subscribe to a missing list is rejected (Zoho answers 200 with an error body) or
 * misfiled, and the config cannot say which, so only asking the provider can. This is what
 * `vitops crm check` is for the CRM. Read-only.
 *
 * `connect` is the credential step, modelled on `crm connect`: it signs the client's account in
 * (loopback OAuth for Zoho Campaigns and Google Contacts, a pasted token for SendFox, an
 * agency-owned app registration for Microsoft 365) and writes the result as Worker secrets on every
 * worker the site has.
 *
 * `setup` creates the *containers* for the contact-list providers only: a Google contact group or a
 * Microsoft 365 contact folder per list, named after the list's label, and records the id it got
 * back. Create-only, never rename or delete. The campaign tools (Zoho Campaigns, SendFox) get no
 * `setup`, because a mailing list there is a marketing decision, not a build step.
 */
import { readFileSync } from 'node:fs';
import {
  createGoogleContactGroup,
  createMicrosoft365ContactFolder,
  fetchGoogleContactGroups,
  fetchMicrosoft365ContactFolders,
  fetchSendFoxLists,
  fetchZohoCampaignsLists,
  missingLists,
  verifyZohoContacts,
  type CampaignProvider,
  type CampaignsConfig,
  type LiveList,
} from '@getvitops/utils/campaigns';
import { zohoAccountsHost } from '@getvitops/utils/crm';
import { listWorkerSecretNames, patchCampaigns } from '@getvitops/utils/hosting';
import type { Args } from '../registry/flags.ts';
import {
  describeOutcomes,
  patchJsonConfig,
  rawEnvironments,
  siteWorkers,
  writeWorkerSecret,
} from '../auth/index.ts';
import {
  loadGoogleContactsOAuth,
  loadMicrosoft365App,
  loadSendFoxToken,
  loadZohoCampaignsOAuth,
  loadZohoContactsOAuth,
} from '../credentials.ts';
import { needEnv, promptSecret, signIn } from './crm.ts';
import { fail, projectName, runSelf, siteArgv, siteConfig } from './shared.ts';

/** The Worker secrets each provider's signup reads. Must match the template's `track.ts`. */
export const CAMPAIGN_SECRETS: Record<CampaignProvider, string[]> = {
  'zoho-campaigns': [
    'VITOPS_ZOHO_CAMPAIGNS_CLIENT_ID',
    'VITOPS_ZOHO_CAMPAIGNS_CLIENT_SECRET',
    'VITOPS_ZOHO_CAMPAIGNS_REFRESH_TOKEN',
  ],
  sendfox: ['VITOPS_SENDFOX_TOKEN'],
  'google-contacts': [
    'VITOPS_GOOGLE_CONTACTS_CLIENT_ID',
    'VITOPS_GOOGLE_CONTACTS_CLIENT_SECRET',
    'VITOPS_GOOGLE_CONTACTS_REFRESH_TOKEN',
  ],
  'microsoft-365': ['VITOPS_M365_CLIENT_ID', 'VITOPS_M365_CLIENT_SECRET'],
  'zoho-contacts': [
    'VITOPS_ZOHO_CONTACTS_CLIENT_ID',
    'VITOPS_ZOHO_CONTACTS_CLIENT_SECRET',
    'VITOPS_ZOHO_CONTACTS_REFRESH_TOKEN',
  ],
};

/** Scopes requested at sign-in. Verify against the provider's current docs when an app is recreated. */
export const CAMPAIGN_SCOPES = {
  'zoho-campaigns': ['ZohoCampaigns.contact.CREATE', 'ZohoCampaigns.contact.READ'],
  'google-contacts': ['https://www.googleapis.com/auth/contacts'],
  'zoho-contacts': ['zohocontacts.contactapi.CREATE', 'zohocontacts.contactapi.READ'],
} as const;

const GOOGLE_AUTHORIZE = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN = 'https://oauth2.googleapis.com/token';

/** The `site.campaigns` block as written in the config file itself, before validation. `connect` and
 * `setup` read this because they run while the config is still incomplete (a list has no id yet,
 * which `validateConfig` rejects). */
function rawCampaigns(input: string): Record<string, any> | undefined {
  try {
    const raw = JSON.parse(readFileSync(input, 'utf8')) as { site?: { campaigns?: unknown } };
    return (raw.site?.campaigns as Record<string, any> | undefined) ?? undefined;
  } catch {
    return undefined;
  }
}

function microsoftBlock(campaigns: Record<string, any> | undefined): {
  tenantId: string;
  mailbox: string;
} {
  const block = campaigns?.['microsoft365'];
  if (!block?.tenantId || !block?.mailbox)
    fail('set site.campaigns.microsoft365 = { tenantId, mailbox } first');
  return { tenantId: block.tenantId, mailbox: block.mailbox };
}

async function fetchLive(campaigns: CampaignsConfig): Promise<LiveList[]> {
  switch (campaigns.provider) {
    case 'sendfox': {
      const accessToken = loadSendFoxToken();
      if (!accessToken) fail('set VITOPS_SENDFOX_TOKEN to check the live SendFox lists');
      return fetchSendFoxLists({ accessToken });
    }
    case 'zoho-campaigns': {
      const oauth = loadZohoCampaignsOAuth();
      if (!oauth)
        fail(
          'set VITOPS_ZOHO_CAMPAIGNS_CLIENT_ID / VITOPS_ZOHO_CAMPAIGNS_CLIENT_SECRET / VITOPS_ZOHO_CAMPAIGNS_REFRESH_TOKEN to check the live Zoho Campaigns lists',
        );
      if (!campaigns.zohoCampaigns)
        fail(
          'site.campaigns.provider is "zoho-campaigns" but site.campaigns.zohoCampaigns is missing',
        );
      return fetchZohoCampaignsLists(oauth, campaigns.zohoCampaigns.dataCenter);
    }
    case 'google-contacts': {
      const oauth = loadGoogleContactsOAuth();
      if (!oauth)
        fail(
          'set VITOPS_GOOGLE_CONTACTS_CLIENT_ID / VITOPS_GOOGLE_CONTACTS_CLIENT_SECRET / VITOPS_GOOGLE_CONTACTS_REFRESH_TOKEN to check the live Google contact groups',
        );
      return fetchGoogleContactGroups(oauth);
    }
    case 'microsoft-365': {
      const app = loadMicrosoft365App();
      if (!app)
        fail(
          'set VITOPS_M365_CLIENT_ID / VITOPS_M365_CLIENT_SECRET to check the live contact folders',
        );
      if (!campaigns.microsoft365)
        fail(
          'site.campaigns.provider is "microsoft-365" but site.campaigns.microsoft365 is missing',
        );
      return fetchMicrosoft365ContactFolders(campaigns.microsoft365, app);
    }
    case 'zoho-contacts': {
      const oauth = loadZohoContactsOAuth();
      if (!oauth)
        fail(
          'set VITOPS_ZOHO_CONTACTS_CLIENT_ID / VITOPS_ZOHO_CONTACTS_CLIENT_SECRET / VITOPS_ZOHO_CONTACTS_REFRESH_TOKEN to check Zoho Contacts',
        );
      if (!campaigns.zohoContacts)
        fail(
          'site.campaigns.provider is "zoho-contacts" but site.campaigns.zohoContacts is missing',
        );
      // No lists to enumerate: Zoho's API cannot put a contact in a category, so a list is a label.
      await verifyZohoContacts(campaigns.zohoContacts, oauth);
      return [];
    }
  }
}

async function checkCampaignLists(a: Args) {
  const cfg = await siteConfig(a);
  const campaigns = cfg.site.campaigns;
  if (!campaigns) {
    console.log('· no site.campaigns — nothing to check');
    return;
  }
  if (campaigns.enabled === false) {
    console.log('· site.campaigns.enabled is false — nothing to check');
    return;
  }
  if (Object.keys(campaigns.lists).length === 0) {
    console.log('· site.campaigns has no lists — nothing to check');
    return;
  }

  // A check that cannot run says so and passes (see `crm check`).
  const lacking = (CAMPAIGN_SECRETS[campaigns.provider] ?? []).filter((n) => !process.env[n]);
  if (lacking.length) {
    console.log(`· lists not checked — set ${lacking.join(' / ')} to read the live account`);
    return;
  }

  let live: LiveList[];
  try {
    live = await fetchLive(campaigns);
  } catch (err) {
    fail(err instanceof Error ? err.message : String(err));
  }

  if (campaigns.provider === 'zoho-contacts') {
    console.log(
      `✓ Zoho Contacts reachable (${campaigns.zohoContacts!.book} book on ${campaigns.zohoContacts!.dataCenter}); lists are labels recorded in the contact's notes, so there are no ids to check`,
    );
    return;
  }
  const problems = missingLists(campaigns, live);
  const total = Object.keys(campaigns.lists).length;
  if (problems.length === 0) {
    console.log(`✓ ${total} configured list${total === 1 ? '' : 's'} exist`);
    return;
  }
  for (const p of problems) console.error(`✖ ${p.message}`);
  process.exit(1);
}

/**
 * The lists still waiting for a group or folder id, for the two providers whose lists `setup`
 * creates. Checks the id itself, not the slot: `googleContacts: {}` or `microsoft365: { folderId:
 * '' }` is a list still waiting for its id, and validation rejects it just the same.
 */
export function listsAwaitingIds(campaigns: Record<string, any>): [string, Record<string, any>][] {
  const provider = campaigns['provider'] as CampaignProvider | undefined;
  if (provider !== 'google-contacts' && provider !== 'microsoft-365') return [];
  const idOf = (l: Record<string, any>): unknown =>
    provider === 'google-contacts' ? l['googleContacts']?.group : l['microsoft365']?.folderId;
  const lists = (campaigns['lists'] ?? {}) as Record<string, Record<string, any>>;
  return Object.entries(lists).filter(([, l]) => !idOf(l));
}

/** The Google Contacts credential a sign-in in this process just produced, if there was one. */
function googleOAuthFrom(values: Record<string, string> | undefined) {
  const clientId = values?.['VITOPS_GOOGLE_CONTACTS_CLIENT_ID'];
  const clientSecret = values?.['VITOPS_GOOGLE_CONTACTS_CLIENT_SECRET'];
  const refreshToken = values?.['VITOPS_GOOGLE_CONTACTS_REFRESH_TOKEN'];
  return clientId && clientSecret && refreshToken
    ? { clientId, clientSecret, refreshToken }
    : undefined;
}

/**
 * Create the group or folder behind every list that has no id yet, and record the id.
 *
 * Reads the config file's raw JSON (see `rawCampaigns`): a list awaiting its id is exactly what
 * validation rejects. A list that already has an id is left alone — `check` reports one that no
 * longer exists, and recreating it here would silently orphan whatever the id pointed at.
 *
 * `signedIn` is the credential a sign-in earlier in this run produced. A refresh token goes to the
 * Worker secrets, whose values cannot be read back, so this is the only moment the CLI holds one.
 */
async function provisionCampaignLists(a: Args, soft: boolean, signedIn?: Record<string, string>) {
  const input = a.path('input');
  const campaigns = rawCampaigns(input);
  if (!campaigns) {
    console.log(`· no site.campaigns in ${input} — nothing to set up`);
    return;
  }
  const provider = campaigns['provider'] as CampaignProvider | undefined;
  if (provider !== 'google-contacts' && provider !== 'microsoft-365') {
    console.log(
      provider === 'zoho-contacts'
        ? '· Zoho Contacts lists are labels recorded in the contact notes (its API cannot add a contact to a category) — nothing to create'
        : `· ${provider ?? 'this provider'} lists are created in the tool itself — nothing to create here`,
    );
    return;
  }
  const todo = listsAwaitingIds(campaigns);
  if (todo.length === 0) {
    console.log(
      '✓ every list already has an id — run `vitops campaigns check` to confirm they exist',
    );
    return;
  }
  const noun = provider === 'google-contacts' ? 'contact group' : 'contact folder';
  if (a.flag('dry')) {
    for (const [key, l] of todo)
      console.log(`would create ${noun} "${l['label'] ?? key}" for list ${key}`);
    return;
  }

  const created: Record<string, Record<string, unknown>> = {};
  let failed = false;
  try {
    if (provider === 'google-contacts') {
      const oauth = googleOAuthFrom(signedIn) ?? loadGoogleContactsOAuth();
      if (!oauth) {
        const why = 'export the VITOPS_GOOGLE_CONTACTS_* secrets to create the contact groups';
        if (!soft) fail(`run \`vitops campaigns connect\` first, then ${why}`);
        console.log(`· lists not created — ${why}, then rerun \`vitops campaigns setup\``);
        return;
      }
      for (const [key, l] of todo) {
        try {
          const group = await createGoogleContactGroup(oauth, String(l['label'] ?? key));
          created[key] = { googleContacts: { group } };
          console.log(`✓ ${key}: created ${noun} ${group}`);
        } catch (err) {
          failed = true;
          console.error(`✖ ${key}: ${(err as Error).message}`);
        }
      }
    } else {
      const app = loadMicrosoft365App();
      if (!app) {
        const why = 'export VITOPS_M365_CLIENT_ID / VITOPS_M365_CLIENT_SECRET';
        if (!soft) fail(`${why} first`);
        console.log(`· folders not created — ${why}, then rerun \`vitops campaigns setup\``);
        return;
      }
      const block = microsoftBlock(campaigns);
      for (const [key, l] of todo) {
        try {
          const folderId = await createMicrosoft365ContactFolder(
            block,
            app,
            String(l['label'] ?? key),
          );
          created[key] = { microsoft365: { folderId } };
          console.log(`✓ ${key}: created ${noun} ${folderId}`);
        } catch (err) {
          failed = true;
          console.error(`✖ ${key}: ${(err as Error).message}`);
        }
      }
    }
  } finally {
    // Record whatever was created even if a later list failed, so a rerun never duplicates it.
    if (Object.keys(created).length) {
      const w = patchJsonConfig(input, (raw) => patchCampaigns(raw, { lists: created }));
      console.log(
        w.written
          ? `✓ recorded ${Object.keys(created).length} id(s) in ${input}`
          : `! add these to site.campaigns.lists in ${input} yourself (${w.reason}): ${JSON.stringify(created)}`,
      );
    }
  }
  if (failed) process.exit(1);
}

/**
 * `vitops campaigns check`: the Worker holds the provider's secrets (`campaigns connect --check`)
 * and every configured list exists in the live account.
 */
export async function cmdCampaignsCheck(a: Args) {
  const secrets = runSelf(['campaigns', 'connect', '--check', ...siteArgv(a)]);
  await checkCampaignLists(a);
  if (secrets !== 0) process.exit(1);
}

/**
 * `vitops campaigns setup`: connect the account if the Worker lacks its secrets, then create the
 * contact group or folder behind every list that has no id yet. Replaces `vitops setup`'s separate
 * connect and list steps.
 */
export async function cmdCampaignsSetup(a: Args) {
  const pass = [
    ...siteArgv(a),
    ...(a.opt('provider') ? ['--provider', a.opt('provider')!] : []),
    ...(a.opt('port') ? ['--port', a.opt('port')!] : []),
  ];
  if (a.flag('dry')) {
    runSelf(['campaigns', 'connect', '--dry', ...pass]);
    await provisionCampaignLists(a, true);
    return;
  }
  // Sign in here, in this process, rather than in a child: the refresh token a sign-in returns is
  // written to the Worker, which never gives it back, so the lists below can only be created with
  // it while this process still holds it. Google lists that still need ids are a reason to sign in
  // even when the Worker already has its secrets, since no local copy of the token exists.
  const lacksSecrets = runSelf(['campaigns', 'connect', '--check', ...pass]) !== 0;
  const campaigns = rawCampaigns(a.path('input'));
  const needsGoogleToken =
    campaigns?.['provider'] === 'google-contacts' &&
    listsAwaitingIds(campaigns).length > 0 &&
    !process.env['VITOPS_GOOGLE_CONTACTS_REFRESH_TOKEN'];
  let signedIn: Record<string, string> | undefined;
  if (lacksSecrets || needsGoogleToken) {
    const connected = await signInAndStore(a, connectContext(a));
    if (connected.failed) process.exit(1);
    signedIn = connected.values;
  }
  await provisionCampaignLists(a, true, signedIn);
}

/**
 * Sign the client's account in and store the credentials as Worker secrets.
 *
 * `--dry` lists what would happen and touches nothing; `--check` reports which of the secrets each
 * worker already holds (names only; values are unreadable) and exits 1 if any is missing.
 */
export async function cmdCampaignsConnect(a: Args) {
  const c = connectContext(a);
  const { input, existing, provider, secrets, workers, ctx } = c;

  if (a.flag('check')) {
    if (!ctx.token || !ctx.accountId) {
      console.log(
        '· not checked — no Cloudflare credential (CLOUDFLARE_API_TOKEN + CLOUDFLARE_ACCOUNT_ID)',
      );
      return;
    }
    let missing = false;
    for (const w of workers) {
      const have = await listWorkerSecretNames(ctx.token, ctx.accountId, w);
      if (!have) {
        console.log(`… ${w}: not deployed yet, or its secrets are unreadable`);
        continue;
      }
      const lack = secrets.filter((n) => !have.includes(n));
      console.log(
        lack.length ? `✖ ${w}: missing ${lack.join(', ')}` : `✓ ${w}: ${provider} secrets present`,
      );
      if (lack.length) missing = true;
    }
    if (missing) process.exit(1);
    return;
  }

  if (a.flag('dry')) {
    console.log(`would connect ${provider}:`);
    console.log(
      `  ${
        provider === 'sendfox'
          ? 'read a personal access token'
          : provider === 'microsoft-365'
            ? 'check the agency app registration against the mailbox'
            : 'sign in through a localhost browser redirect'
      }`,
    );
    console.log(`  write ${secrets.join(', ')} to ${workers.join(', ')}`);
    if (!existing) console.log(`  add site.campaigns.provider = ${provider} to ${input}`);
    return;
  }

  const { failed } = await signInAndStore(a, c);
  console.log(
    provider === 'google-contacts' || provider === 'microsoft-365'
      ? 'Next: add site.campaigns.lists, then `vitops campaigns setup` to create the groups and `vitops campaigns check`. '
      : 'Next: add site.campaigns.lists, then `vitops campaigns check`. ',
    'The secrets only reach a worker that exists — if one was not deployed yet, rerun after the first deploy.',
  );
  if (failed) process.exit(1);
}

interface ConnectContext {
  input: string;
  existing: Record<string, any> | undefined;
  provider: CampaignProvider;
  secrets: string[];
  workers: string[];
  ctx: { token: string | undefined; accountId: string | undefined };
}

/**
 * Which provider to connect and where its secrets go. A `--provider` that differs from the one the
 * config already names is refused here, before any sign-in or secret write: connecting it would put
 * one provider's secrets on the Worker while the config, which only a missing block is written for,
 * kept sending signups to the other.
 */
function connectContext(a: Args): ConnectContext {
  const input = a.path('input');
  const existing = rawCampaigns(input);
  const asked = a.opt('provider') as CampaignProvider | undefined;
  const configured = existing?.['provider'] as CampaignProvider | undefined;
  if (asked && configured && asked !== configured)
    fail(
      `--provider ${asked} conflicts with site.campaigns.provider "${configured}" in ${input} — change the config's provider first (its lists need that provider's ids), or drop --provider`,
    );
  const provider = asked ?? configured;
  if (!provider || !(provider in CAMPAIGN_SECRETS))
    fail(
      `no provider chosen — pass --provider ${Object.keys(CAMPAIGN_SECRETS).join('|')}, or set site.campaigns.provider`,
    );
  return {
    input,
    existing,
    provider,
    secrets: CAMPAIGN_SECRETS[provider],
    workers: siteWorkers(projectName(), rawEnvironments(input)),
    ctx: {
      token: process.env['CLOUDFLARE_API_TOKEN'],
      accountId: process.env['CLOUDFLARE_ACCOUNT_ID'],
    },
  };
}

/**
 * Sign the account in, put its credentials on every worker, and write `site.campaigns.provider`
 * when the config has no block yet. Returns the credentials so a caller in this process can use
 * them: once on the Worker, a secret's value cannot be read back.
 */
async function signInAndStore(
  a: Args,
  { input, existing, provider, workers, ctx }: ConnectContext,
): Promise<{ values: Record<string, string>; failed: boolean }> {
  let values: Record<string, string>;
  switch (provider) {
    case 'zoho-campaigns': {
      const dataCenter = existing?.['zohoCampaigns']?.dataCenter ?? 'ca';
      const [clientId, clientSecret] = needEnv(
        'VITOPS_ZOHO_CAMPAIGNS_CLIENT_ID',
        'VITOPS_ZOHO_CAMPAIGNS_CLIENT_SECRET',
      );
      const host = zohoAccountsHost(dataCenter);
      const tokens = await signIn({
        authorizeUrl: `https://${host}/oauth/v2/auth`,
        tokenUrl: `https://${host}/oauth/v2/token`,
        clientId: clientId!,
        clientSecret: clientSecret!,
        scopes: [...CAMPAIGN_SCOPES['zoho-campaigns']],
        scopeSeparator: ',',
        extraParams: { access_type: 'offline', prompt: 'consent' },
        port: a.opt('port'),
      });
      if (!tokens.refreshToken)
        fail(
          'Zoho returned no refresh token — the app must be server-based, with access_type=offline',
        );
      const lists = await fetchZohoCampaignsLists(
        { clientId: clientId!, clientSecret: clientSecret!, refreshToken: tokens.refreshToken },
        dataCenter,
      );
      console.log(`✓ signed in to Zoho Campaigns (${lists.length} lists visible)`);
      values = {
        VITOPS_ZOHO_CAMPAIGNS_CLIENT_ID: clientId!,
        VITOPS_ZOHO_CAMPAIGNS_CLIENT_SECRET: clientSecret!,
        VITOPS_ZOHO_CAMPAIGNS_REFRESH_TOKEN: tokens.refreshToken,
      };
      break;
    }
    case 'sendfox': {
      const token =
        loadSendFoxToken() ?? (await promptSecret('SendFox personal access token (paid plan): '));
      if (!token) fail('set VITOPS_SENDFOX_TOKEN, or run on a terminal to paste it');
      const lists = await fetchSendFoxLists({ accessToken: token }).catch((err: Error) =>
        fail(err.message),
      );
      console.log(`✓ SendFox token accepted (${lists.length} lists visible)`);
      values = { VITOPS_SENDFOX_TOKEN: token };
      break;
    }
    case 'google-contacts': {
      const [clientId, clientSecret] = needEnv(
        'VITOPS_GOOGLE_CONTACTS_CLIENT_ID',
        'VITOPS_GOOGLE_CONTACTS_CLIENT_SECRET',
      );
      const tokens = await signIn({
        authorizeUrl: GOOGLE_AUTHORIZE,
        tokenUrl: GOOGLE_TOKEN,
        clientId: clientId!,
        clientSecret: clientSecret!,
        scopes: [...CAMPAIGN_SCOPES['google-contacts']],
        extraParams: { access_type: 'offline', prompt: 'consent' },
        pkce: true,
        port: a.opt('port'),
      });
      if (!tokens.refreshToken)
        fail('Google returned no refresh token — revoke the app at myaccount.google.com and retry');
      const groups = await fetchGoogleContactGroups({
        clientId: clientId!,
        clientSecret: clientSecret!,
        refreshToken: tokens.refreshToken,
      }).catch((err: Error) => fail(err.message));
      console.log(`✓ signed in to Google Contacts (${groups.length} contact groups visible)`);
      console.log(
        '! A Google OAuth app left in "Testing" issues refresh tokens that expire after 7 days. Use an Internal Workspace app or publish it.',
      );
      values = {
        VITOPS_GOOGLE_CONTACTS_CLIENT_ID: clientId!,
        VITOPS_GOOGLE_CONTACTS_CLIENT_SECRET: clientSecret!,
        VITOPS_GOOGLE_CONTACTS_REFRESH_TOKEN: tokens.refreshToken,
      };
      break;
    }
    case 'zoho-contacts': {
      const block = existing?.['zohoContacts'];
      if (!block?.dataCenter || !block?.book)
        fail(
          'set site.campaigns.zohoContacts = { dataCenter: "ca", book: "org" | "personal" } first — the book is a choice, not a default',
        );
      const [clientId, clientSecret] = needEnv(
        'VITOPS_ZOHO_CONTACTS_CLIENT_ID',
        'VITOPS_ZOHO_CONTACTS_CLIENT_SECRET',
      );
      const host = zohoAccountsHost(block.dataCenter);
      const tokens = await signIn({
        authorizeUrl: `https://${host}/oauth/v2/auth`,
        tokenUrl: `https://${host}/oauth/v2/token`,
        clientId: clientId!,
        clientSecret: clientSecret!,
        scopes: [...CAMPAIGN_SCOPES['zoho-contacts']],
        scopeSeparator: ',',
        extraParams: { access_type: 'offline', prompt: 'consent' },
        port: a.opt('port'),
      });
      if (!tokens.refreshToken)
        fail(
          'Zoho returned no refresh token — the app must be server-based, with access_type=offline',
        );
      await verifyZohoContacts(block, {
        clientId: clientId!,
        clientSecret: clientSecret!,
        refreshToken: tokens.refreshToken,
      }).catch((err: Error) => fail(err.message));
      console.log(`✓ signed in to Zoho Contacts (${block.book} book)`);
      if (block.book === 'org')
        console.log(
          '! Org contacts are visible to EVERY user in your Zoho organization. Use book "personal" if subscribers\' details should stay with one person.',
        );
      values = {
        VITOPS_ZOHO_CONTACTS_CLIENT_ID: clientId!,
        VITOPS_ZOHO_CONTACTS_CLIENT_SECRET: clientSecret!,
        VITOPS_ZOHO_CONTACTS_REFRESH_TOKEN: tokens.refreshToken,
      };
      break;
    }
    case 'microsoft-365': {
      const [clientId, clientSecret] = needEnv(
        'VITOPS_M365_CLIENT_ID',
        'VITOPS_M365_CLIENT_SECRET',
      );
      const block = microsoftBlock(existing);
      const folders = await fetchMicrosoft365ContactFolders(block, {
        clientId: clientId!,
        clientSecret: clientSecret!,
      }).catch((err: Error) => fail(err.message));
      console.log(`✓ app can read ${block.mailbox} (${folders.length} contact folders visible)`);
      console.log(
        `! Contacts.ReadWrite as an application permission reaches EVERY mailbox in the tenant. ` +
          `Restrict this app to ${block.mailbox} with an application access policy or RBAC for ` +
          `Applications (Exchange Online PowerShell: New-ApplicationAccessPolicy, or the RBAC for ` +
          `Applications management-scope commands — confirm the current commands in Microsoft's docs), ` +
          `then re-run \`vitops campaigns check\` to confirm other mailboxes now return 403.`,
      );
      values = { VITOPS_M365_CLIENT_ID: clientId!, VITOPS_M365_CLIENT_SECRET: clientSecret! };
      break;
    }
  }

  let failed = false;
  for (const [name, value] of Object.entries(values)) {
    const out = await writeWorkerSecret(ctx, workers, name, value);
    const bad = out.filter((o) => o.status === 'failed');
    console.log(`${bad.length ? '✖' : '✓'} ${name} → ${describeOutcomes(out)}`);
    if (bad.length) failed = true;
  }

  if (!existing) {
    const patch: Record<string, unknown> = { provider };
    if (provider === 'zoho-campaigns') patch['zohoCampaigns'] = { dataCenter: 'ca' };
    const w = patchJsonConfig(input, (raw) => patchCampaigns(raw, patch));
    console.log(
      w.written
        ? `✓ site.campaigns.provider = ${provider} written to ${input}`
        : `! add site.campaigns = ${JSON.stringify(patch)} to ${input} yourself (${w.reason})`,
    );
  }
  return { values, failed };
}
