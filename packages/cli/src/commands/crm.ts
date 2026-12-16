/**
 * `vitops crm` — the two things `site.crm` needs a human-in-the-loop for.
 *
 * `check` is the drift guard, and the reason this command exists at all:
 * HubSpot *rejects* a submission naming an unrecognised property, and Bigin
 * silently *ignores* one — so a typo'd `fieldMap`/`trackingFields` entry is
 * invisible in one CRM and fatal in the other, and nothing short of fetching
 * the live field list can tell you which. `setup` creates the missing
 * properties HubSpot's API allows creating; Bigin has no such endpoint, so it
 * always resolves to a manual reminder, matching how `ads setup` handles a
 * platform with no verification API. Jobber currently renders `fieldMap`/
 * `trackingFields` values as note-text lines rather than app-configured
 * custom fields (see `@getvitops/utils/crm`'s `jobber.ts` docblock for why
 * that surface is deferred), so there is nothing live to check yet — both
 * subcommands say so rather than guessing at an unverified API.
 *
 * `connect` is the credential step: it signs the client's CRM account in (loopback OAuth against
 * an agency-owned app for Zoho Bigin and Jobber, a pasted private-app token for HubSpot) and writes
 * the result as Worker secrets on every worker the site has, so nothing is copied by hand.
 *
 * Modelled on `commands/ads.ts`: read-and-create only, never destructive.
 */
import {
  zohoAccountsHost,
  zohoApiHost,
  type CrmConfig,
  type CrmProvider,
} from '@getvitops/utils/crm';
import { createInterface } from 'node:readline/promises';
import { patchCrm, listWorkerSecretNames } from '@getvitops/utils/hosting';
import { BIGIN_DATA_CENTERS } from '@getvitops/generator';
import type { Args } from '../registry/flags.ts';
import {
  describeOutcomes,
  oauthLoopback,
  patchJsonConfig,
  rawEnvironments,
  siteWorkers,
  writeWorkerSecret,
  type OAuthRequest,
  type OAuthTokens,
} from '../auth/index.ts';
import { loadHubSpotToken, loadZohoOAuth } from '../credentials.ts';
import { fail, projectName, runSelf, siteArgv, siteConfig } from './shared.ts';

/** Every CRM property name this site's config asserts exists, from both maps —
 * `fieldMap`/`trackingFields` values are property names, not the submitted
 * field names on the left. */
function configuredProperties(crm: CrmConfig): string[] {
  return [...Object.values(crm.fieldMap ?? {}), ...Object.values(crm.trackingFields ?? {})];
}

async function hubspotContactProperties(accessToken: string): Promise<Set<string>> {
  const res = await fetch('https://api.hubapi.com/crm/v3/properties/contacts', {
    headers: { authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) fail(`HubSpot properties lookup failed (${res.status}): ${await res.text()}`);
  const json = (await res.json()) as { results?: { name: string }[] };
  return new Set((json.results ?? []).map((p) => p.name));
}

async function biginContactFields(
  oauth: { clientId: string; clientSecret: string; refreshToken: string },
  dataCenter: string,
): Promise<Set<string>> {
  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    client_id: oauth.clientId,
    client_secret: oauth.clientSecret,
    refresh_token: oauth.refreshToken,
  });
  const tokenRes = await fetch(`https://${zohoAccountsHost(dataCenter)}/oauth/v2/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });
  if (!tokenRes.ok)
    fail(`Zoho token exchange failed (${tokenRes.status}): ${await tokenRes.text()}`);
  const { access_token } = (await tokenRes.json()) as { access_token?: string };
  if (!access_token) fail('Zoho token exchange returned no access_token');

  const res = await fetch(
    `https://${zohoApiHost(dataCenter)}/bigin/v2/settings/fields?module=Contacts`,
    { headers: { authorization: `Zoho-oauthtoken ${access_token}` } },
  );
  if (!res.ok) fail(`Bigin fields lookup failed (${res.status}): ${await res.text()}`);
  const json = (await res.json()) as { fields?: { api_name: string }[] };
  return new Set((json.fields ?? []).map((f) => f.api_name));
}

/** What each provider's `check` needs to say when it doesn't fail outright.
 * Kept as a table rather than an `if/else if` chain so a fourth provider is
 * a missing entry (a type error), not a silently-wrong branch. */
const CHECK_NOUNS: Record<CrmProvider, string> = {
  hubspot: 'properties',
  bigin: 'fields',
  jobber: 'fields',
};
const CHECK_REJECTION: Record<CrmProvider, string> = {
  hubspot: 'HubSpot will reject the whole submission',
  bigin: 'Bigin will silently drop this value',
  jobber: 'Jobber will silently drop this value',
};

/**
 * Fetch the live field/property vocabulary and report every `fieldMap`/
 * `trackingFields` target that doesn't exist there.
 */
async function checkCrmFields(a: Args) {
  const cfg = await siteConfig(a);
  const crm = cfg.site.crm;
  if (!crm) {
    console.log('· no site.crm — nothing to check');
    return;
  }
  if (crm.enabled === false) {
    console.log('· site.crm.enabled is false — nothing to check');
    return;
  }

  const wanted = configuredProperties(crm);
  if (wanted.length === 0) {
    console.log('· site.crm has no fieldMap/trackingFields entries — nothing to check');
    return;
  }

  if (crm.provider === 'jobber') {
    console.log(
      '· no live check for Jobber yet — fieldMap/trackingFields values currently render as ' +
        'note-text lines, not app-configured custom fields, so nothing there can silently ' +
        'mismatch (see @getvitops/utils/crm jobber.ts docblock).',
    );
    return;
  }

  let known: Set<string>;
  if (crm.provider === 'hubspot') {
    const token = loadHubSpotToken();
    // A check that cannot run says so and passes, like `crm connect --check` without a
    // Cloudflare credential: `vitops setup --check` must not fail on a laptop without the token.
    if (!token) {
      console.log(
        '· fields not checked — set VITOPS_HUBSPOT_ACCESS_TOKEN to read the live property list',
      );
      return;
    }
    known = await hubspotContactProperties(token);
  } else {
    const oauth = loadZohoOAuth();
    if (!oauth) {
      console.log(
        '· fields not checked — set VITOPS_ZOHO_CLIENT_ID / VITOPS_ZOHO_CLIENT_SECRET / VITOPS_ZOHO_REFRESH_TOKEN to read the live field list',
      );
      return;
    }
    known = await biginContactFields(oauth, crm.bigin!.dataCenter);
  }

  const missing = wanted.filter((p) => !known.has(p));
  if (missing.length === 0) {
    console.log(`✓ ${wanted.length} mapped ${CHECK_NOUNS[crm.provider]} exist`);
    return;
  }
  for (const p of missing)
    console.error(
      `✖ "${p}" is not a ${crm.provider === 'hubspot' ? 'HubSpot contact property' : 'Bigin Contacts field'} — ${CHECK_REJECTION[crm.provider]}`,
    );
  process.exit(1);
}

/**
 * Create the HubSpot properties `fieldMap`/`trackingFields` name but don't
 * exist yet. Bigin has no property-creation API and Jobber's app-configured
 * custom fields aren't wired up yet (see the module docblock) — both resolve
 * to `blocked`/a manual reminder, matching `ads setup`'s handling of a
 * platform with no verification API.
 */
async function provisionCrm(a: Args, soft: boolean) {
  const cfg = await siteConfig(a);
  const crm = cfg.site.crm;
  if (!crm) fail('no site.crm configured — nothing to set up');

  const wanted = configuredProperties(crm);

  if (crm.provider === 'jobber') {
    console.log(
      '· Jobber app-configured custom fields are not wired up yet — fieldMap/trackingFields ' +
        'values render as note-text lines instead, which need no setup. If you do want them as ' +
        "real Jobber custom fields, create them manually in Jobber's Developer Center first.",
    );
    return;
  }

  if (crm.provider === 'bigin') {
    if (wanted.length === 0) {
      console.log('· no fieldMap/trackingFields entries to check against Bigin');
      return;
    }
    console.log(
      `? Bigin has no API to create Contacts fields. Create these manually in Zoho Bigin's ` +
        `field editor, then re-run \`vitops crm check\`:\n` +
        wanted.map((p) => `    - ${p}`).join('\n'),
    );
    return;
  }

  const token = loadHubSpotToken();
  if (!token) {
    const why = 'set VITOPS_HUBSPOT_ACCESS_TOKEN to create HubSpot properties';
    if (!soft) fail(why);
    console.log(`· properties not created — ${why}, then rerun \`vitops crm setup\``);
    return;
  }
  const known = await hubspotContactProperties(token);
  const missing = wanted.filter((p) => !known.has(p));

  if (missing.length === 0) {
    console.log('✓ every mapped property already exists');
    return;
  }

  if (a.flag('dry')) {
    console.log(
      `would create ${missing.length} HubSpot contact propert${missing.length === 1 ? 'y' : 'ies'}:`,
    );
    for (const p of missing) console.log(`  + ${p}`);
    return;
  }

  for (const p of missing) {
    const res = await fetch('https://api.hubapi.com/crm/v3/properties/contacts', {
      method: 'POST',
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        name: p,
        label: p,
        type: 'string',
        fieldType: 'text',
        groupName: 'contactinformation',
      }),
    });
    if (!res.ok) {
      console.error(`✖ ${p}: ${res.status} ${await res.text()}`);
      process.exit(1);
    }
    console.log(`✓ created ${p}`);
  }
}

/**
 * `vitops crm check`: the Worker holds the CRM's secrets (`crm connect --check`) and every mapped
 * field exists in the live CRM. The secret check runs as a child so its exit code can be combined
 * with the field check's; a part that has no credential to run with reports "not checked".
 */
export async function cmdCrmCheck(a: Args) {
  const secrets = runSelf(['crm', 'connect', '--check', ...siteArgv(a)]);
  await checkCrmFields(a);
  if (secrets !== 0) process.exit(1);
}

/**
 * `vitops crm setup`: connect the CRM if the Worker lacks its secrets, then create the mapped
 * properties the CRM is missing. Idempotent: a connected, fully mapped CRM is all skips.
 */
export async function cmdCrmSetup(a: Args) {
  const pass = [
    ...siteArgv(a),
    ...(a.opt('provider') ? ['--provider', a.opt('provider')!] : []),
    ...(a.opt('data-center') ? ['--data-center', a.opt('data-center')!] : []),
    ...(a.opt('port') ? ['--port', a.opt('port')!] : []),
  ];
  if (a.flag('dry')) runSelf(['crm', 'connect', '--dry', ...pass]);
  else if (runSelf(['crm', 'connect', '--check', ...pass]) !== 0) {
    const code = runSelf(['crm', 'connect', ...pass]);
    if (code !== 0) process.exit(code);
  }
  await provisionCrm(a, true);
}

/**
 * What each provider's app must be allowed to do. Zoho's are requested at sign-in; Jobber's are
 * set on the app in its Developer Center, so none is sent; HubSpot's are ticked when the private
 * app is created. Verify against the provider's current docs when an app is (re)created.
 */
export const CRM_SCOPES = {
  bigin: ['ZohoBigin.modules.ALL', 'ZohoBigin.settings.ALL'],
  jobber: [] as string[],
  hubspot: [
    'forms',
    'crm.objects.contacts.read',
    'crm.objects.contacts.write',
    'crm.schemas.contacts.read',
    'crm.schemas.contacts.write',
  ],
} as const;

const JOBBER_AUTHORIZE = 'https://api.getjobber.com/api/oauth/authorize';
const JOBBER_TOKEN = 'https://api.getjobber.com/api/oauth/token';

export function needEnv(...names: string[]): string[] {
  const missing = names.filter((n) => !process.env[n]);
  if (missing.length)
    fail(
      `set ${missing.join(' / ')} — the agency's own OAuth app (one app serves every client; ` +
        `connect only adds the client's refresh token)`,
    );
  return names.map((n) => process.env[n]!);
}

export async function promptSecret(question: string): Promise<string | undefined> {
  if (!process.stdin.isTTY || !process.stdout.isTTY) return undefined;
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return (await rl.question(question)).trim() || undefined;
  } finally {
    rl.close();
  }
}

/**
 * Sign the client's CRM in and store the credentials as Worker secrets.
 *
 * `--provider` writes `site.crm` when the config has none yet (Bigin defaults to the Canadian data
 * centre). `--dry` lists what would happen and touches nothing; `--check` reports which of the
 * secrets each worker already holds (names only, values are unreadable) and exits 1 if any is
 * missing.
 */
export async function cmdCrmConnect(a: Args) {
  const input = a.path('input');
  let provider = a.opt('provider') as CrmProvider | undefined;
  let crm: CrmConfig | undefined;
  let environments: Record<string, unknown> | undefined;
  try {
    const site = (await siteConfig(a)).site;
    crm = site.crm;
    environments = site.environments;
  } catch {
    // A config that does not validate yet (no `site.crm` written): its raw environments still say
    // which workers exist.
    crm = undefined;
    environments = rawEnvironments(input);
  }
  provider ??= crm?.provider;
  if (!provider || !['hubspot', 'bigin', 'jobber'].includes(provider))
    fail('no CRM chosen — pass --provider hubspot|bigin|jobber, or set site.crm.provider');

  const dataCenter = a.opt('data-center') ?? crm?.bigin?.dataCenter ?? 'ca';
  if (provider === 'bigin' && !(BIGIN_DATA_CENTERS as readonly string[]).includes(dataCenter))
    fail(`--data-center "${dataCenter}" must be one of ${BIGIN_DATA_CENTERS.join(', ')}`);

  const secrets: Record<CrmProvider, string[]> = {
    bigin: ['VITOPS_ZOHO_CLIENT_ID', 'VITOPS_ZOHO_CLIENT_SECRET', 'VITOPS_ZOHO_REFRESH_TOKEN'],
    jobber: [
      'VITOPS_JOBBER_CLIENT_ID',
      'VITOPS_JOBBER_CLIENT_SECRET',
      'VITOPS_JOBBER_REFRESH_TOKEN',
    ],
    hubspot: ['VITOPS_HUBSPOT_ACCESS_TOKEN'],
  };
  const workers = siteWorkers(projectName(), environments);
  const ctx = {
    token: process.env['CLOUDFLARE_API_TOKEN'],
    accountId: process.env['CLOUDFLARE_ACCOUNT_ID'],
  };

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
      const lack = secrets[provider].filter((n) => !have.includes(n));
      console.log(
        lack.length ? `✖ ${w}: missing ${lack.join(', ')}` : `✓ ${w}: ${provider} secrets present`,
      );
      if (lack.length) missing = true;
    }
    if (missing) process.exit(1);
    return;
  }

  if (a.flag('dry')) {
    console.log(
      `would connect ${provider}${provider === 'bigin' ? ` (data centre ${dataCenter})` : ''}:`,
    );
    console.log(
      `  ${provider === 'hubspot' ? 'read a private-app token' : 'sign in through a localhost browser redirect'}`,
    );
    console.log(`  write ${secrets[provider].join(', ')} to ${workers.join(', ')}`);
    if (!crm) console.log(`  add site.crm.provider = ${provider} to ${input}`);
    if (CRM_SCOPES[provider].length) console.log(`  scopes: ${CRM_SCOPES[provider].join(', ')}`);
    return;
  }

  let values: Record<string, string>;
  if (provider === 'bigin') {
    const [clientId, clientSecret] = needEnv('VITOPS_ZOHO_CLIENT_ID', 'VITOPS_ZOHO_CLIENT_SECRET');
    const host = zohoAccountsHost(dataCenter);
    const tokens = await signIn({
      authorizeUrl: `https://${host}/oauth/v2/auth`,
      tokenUrl: `https://${host}/oauth/v2/token`,
      clientId: clientId!,
      clientSecret: clientSecret!,
      scopes: [...CRM_SCOPES.bigin],
      scopeSeparator: ',',
      extraParams: { access_type: 'offline', prompt: 'consent' },
      port: a.opt('port'),
    });
    if (!tokens.refreshToken)
      fail(
        'Zoho returned no refresh token — the app must be a server-based app, and access_type=offline',
      );
    // Prove it works before storing it: the same call `crm check` makes.
    const fields = await biginContactFields(
      { clientId: clientId!, clientSecret: clientSecret!, refreshToken: tokens.refreshToken },
      dataCenter,
    );
    console.log(`✓ signed in to Bigin (${fields.size} Contacts fields visible)`);
    values = {
      VITOPS_ZOHO_CLIENT_ID: clientId!,
      VITOPS_ZOHO_CLIENT_SECRET: clientSecret!,
      VITOPS_ZOHO_REFRESH_TOKEN: tokens.refreshToken,
    };
  } else if (provider === 'jobber') {
    const [clientId, clientSecret] = needEnv(
      'VITOPS_JOBBER_CLIENT_ID',
      'VITOPS_JOBBER_CLIENT_SECRET',
    );
    const tokens = await signIn({
      authorizeUrl: JOBBER_AUTHORIZE,
      tokenUrl: JOBBER_TOKEN,
      clientId: clientId!,
      clientSecret: clientSecret!,
      scopes: [],
      port: a.opt('port'),
    });
    if (!tokens.refreshToken) fail('Jobber returned no refresh token');
    values = {
      VITOPS_JOBBER_CLIENT_ID: clientId!,
      VITOPS_JOBBER_CLIENT_SECRET: clientSecret!,
      VITOPS_JOBBER_REFRESH_TOKEN: tokens.refreshToken,
    };
    console.log(
      '! Jobber: turn Refresh Token Rotation off for this app, or the stored token stops working after its first use.',
    );
  } else {
    const token =
      loadHubSpotToken() ??
      (await promptSecret(
        `HubSpot private-app access token (scopes: ${CRM_SCOPES.hubspot.join(', ')}): `,
      ));
    if (!token) fail('set VITOPS_HUBSPOT_ACCESS_TOKEN, or run on a terminal to paste it');
    await hubspotContactProperties(token); // fails with HubSpot's own message on a bad token
    console.log('✓ HubSpot token accepted');
    values = { VITOPS_HUBSPOT_ACCESS_TOKEN: token };
  }

  let failed = false;
  for (const [name, value] of Object.entries(values)) {
    const out = await writeWorkerSecret(ctx, workers, name, value);
    const bad = out.filter((o) => o.status === 'failed');
    console.log(`${bad.length ? '✖' : '✓'} ${name} → ${describeOutcomes(out)}`);
    if (bad.length) failed = true;
  }

  if (!crm) {
    const patch: Record<string, unknown> = { provider };
    if (provider === 'bigin') patch['bigin'] = { dataCenter };
    const w = patchJsonConfig(input, (raw) => patchCrm(raw, patch));
    console.log(
      w.written
        ? `✓ site.crm.provider = ${provider} written to ${input}`
        : `! add site.crm = ${JSON.stringify(patch)} to ${input} yourself (${w.reason})`,
    );
  }
  console.log(
    'Next: map form fields with site.crm.fieldMap, then `vitops crm setup` / `vitops crm check`. ' +
      'The secrets only reach a worker that exists — if one was not deployed yet, rerun after the first deploy.',
  );
  if (failed) process.exit(1);
}

export async function signIn(
  req: Omit<OAuthRequest, 'port'> & { port?: string | undefined },
): Promise<OAuthTokens> {
  try {
    return await oauthLoopback({ ...req, port: req.port ? Number(req.port) : undefined });
  } catch (err) {
    fail(`sign-in failed: ${(err as Error).message}`);
  }
}
