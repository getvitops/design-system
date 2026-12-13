/**
 * `vitops setup` — the scripted path from an empty scaffold to a live site.
 * Subcommands: `repo | hosting | stage | domain | turnstile | email | crm | campaigns | search | ads | all`.
 *
 * Absorbs what each template's `scripts/init-{github,hosting}.mjs` used to do
 * template-locally, so the capability reaches every consumer, not just a fresh
 * `vp create` scaffold. `repo`/`hosting` follow the pure-planner/executor split in
 * `@getvitops/utils/hosting` — see that module's docblock. `search`/`ads` are not
 * reimplemented: this shells out to the CLI's own `search setup`/`ads setup`
 * subcommands as child processes, so their behaviour (prompting, `--dry`,
 * `--check`, writing the config patch back) stays exactly what it already is,
 * with no risk of the two copies drifting.
 *
 * `domain` only ever plans and checks the workers.dev-vs-custom-domain
 * consistency — it never touches `wrangler.jsonc` or deploys anything. Cutover
 * overwrites the zone's DNS record and can take an existing live site down; that
 * is a human's call, made in `SETUP.html`, not a step this command applies.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import {
  adminCollaboratorIds,
  branches as ghBranches,
  createD1,
  createEnvironment,
  createProdEnvironment,
  createR2Bucket,
  createRepo,
  defaultBranch as ghDefaultBranch,
  environments as ghEnvironments,
  fetchWorkersSubdomain,
  findD1,
  findR2Bucket,
  formatPlan,
  formatSummary,
  ghAuthed,
  mainProtected as ghMainProtected,
  originRemote,
  patchDefaultUrl,
  patchStageEnvironment,
  plan as planHosting,
  planDomainConsistency,
  planStage,
  protectMain,
  pushBranches,
  repoNwo as ghRepoNwo,
  secretsPresent,
  setDatabaseId,
  setDefaultBranch,
  setSecret,
  STAGE_WORKFLOW_FILES,
  wranglerWhoami,
  type DomainState,
  type HostingResult,
  type HostingSetup,
  type HostingState,
  type StageState,
} from '@getvitops/utils/hosting';
import {
  addWidgetDomains,
  createWidget,
  deriveDomains,
  formatPlan as formatTurnstilePlan,
  formatSummary as formatTurnstileSummary,
  hasDrift as hasTurnstileDrift,
  listWidgets,
  rotateWidgetSecret,
  patchSiteKey,
  plan as planTurnstile,
  resolveAccountId,
  type TurnstileResult,
} from '@getvitops/utils/turnstile';
import {
  findZoneId,
  formatHostConflicts,
  listHostRecords,
  planHostConflicts,
} from '@getvitops/utils/onboarding';
import { legalReviewFromHtml, robotsDisagreements } from '@getvitops/utils/audit';
import { environmentOrigin, environmentRobots, isOnDefaultHost } from '@getvitops/utils/url';
import { enabledDocs, LEGAL_PATHS, type Config } from '@getvitops/generator';
import { parse, msg } from '../args.ts';
import {
  bootstrapToken,
  DEFERRED_EXIT,
  exitDeferred,
  mintCiToken,
  readDeferred,
  recordDeferred,
  siteWorkers,
  withCloudflareSession,
  writeWorkerSecret,
  describeOutcomes,
  type DeferredNote,
} from '../auth/index.ts';
import { CLOUDFLARE_TOKEN_HINT, loadCloudflareToken } from '../credentials.ts';
import { fail, loadConfig, projectName, SITE_OPTS } from './shared.ts';

const SETUP_HELP = `vitops setup <sub> [options]

  vitops setup repo    [--dry] [--check] [--public] [--require-approval]
  vitops setup hosting [--dry] [--check] [--platform cloudflare|node] [--no-resources]
  vitops setup stage   [--dry] [--check]   (optional stage worker, pulled from production)
  vitops setup domain  [--dry] [--check] [--domain <apex>]
  vitops setup turnstile [--dry] [--check] [--no-write] [--no-secret] [--rotate-secret]
  vitops setup email   [options]   (forwards to \`vitops email setup --write-from\`)
  vitops setup crm     [options]   (forwards to \`vitops crm connect\`)
  vitops setup campaigns [options] (forwards to \`vitops campaigns connect\`)
  vitops setup search  [options]   (forwards to \`vitops search setup\`)
  vitops setup ads     [options]   (forwards to \`vitops ads setup\`)
  vitops setup all     [--dry] [--check] [--public] [--platform <p>]

--dry (or --dry-run) prints the plan and stops. --check reports drift/blocked steps and exits
non-zero, mutating nothing. A custom-domain cutover is never performed: it is named as a manual
step; see SETUP.html.

Credentials: set VITOPS_CF_BOOTSTRAP_TOKEN (a Cloudflare token with only "API Tokens: Edit";
an account-owned one also needs CLOUDFLARE_ACCOUNT_ID) and
each run mints a one-hour session token with every scope it needs, then revokes it; the same
token mints the CI token. Without it, an existing CLOUDFLARE_API_TOKEN is used. Also set
CLOUDFLARE_ACCOUNT_ID when the bootstrap token cannot list accounts.

setup all never stops on a domain you do not control yet: a step that waits for the zone (or the
first deploy) is reported as deferred with the condition that releases it, the run exits 0, and
rerunning it picks the step up.`;

/** `site.environments.production.defaultUrl` from `vitops.json`, when the file is plain JSON. */
function readProductionDefaultUrl(): string | undefined {
  try {
    const raw = JSON.parse(readFileSync(resolve('vitops.json'), 'utf8')) as {
      site?: { environments?: { production?: { defaultUrl?: string } } };
    };
    return raw.site?.environments?.production?.defaultUrl;
  } catch {
    return undefined;
  }
}

/** The static template, and emdash sites scaffolded before prod-first, still deploy a `dev` branch. */
function detectFlow(): 'prod-first' | 'dev-main' {
  return existsSync(resolve('.github', 'workflows', 'deploy-dev.yml')) ? 'dev-main' : 'prod-first';
}

async function gatherHostingState(
  name: string,
  platform: 'cloudflare' | 'node',
  flow: 'prod-first' | 'dev-main' = 'prod-first',
): Promise<HostingState> {
  const [wrangler, gh, origin] = await Promise.all([
    platform === 'cloudflare' ? wranglerWhoami() : Promise.resolve({ authed: false } as const),
    ghAuthed(),
    originRemote(),
  ]);
  const nwo = origin ? await ghRepoNwo() : undefined;
  const [branchesList, def, protectedMain, envs, secrets, d1Id, r2] = await Promise.all([
    ghBranches(),
    nwo ? ghDefaultBranch(nwo) : Promise.resolve(undefined),
    nwo ? ghMainProtected(nwo) : Promise.resolve(false),
    nwo ? ghEnvironments(nwo) : Promise.resolve([]),
    nwo ? secretsPresent(nwo) : Promise.resolve([]),
    platform === 'cloudflare'
      ? findD1(flow === 'dev-main' ? `${name}-dev` : name)
      : Promise.resolve(undefined),
    platform === 'cloudflare'
      ? findR2Bucket(flow === 'dev-main' ? `${name}-media-dev` : `${name}-media`)
      : Promise.resolve(false),
  ]);
  const accountId = 'accountId' in wrangler ? wrangler.accountId : undefined;
  const token = loadCloudflareToken();
  const subdomain =
    platform === 'cloudflare' && token && accountId
      ? await fetchWorkersSubdomain(token, accountId)
      : undefined;
  const defaultUrl = readProductionDefaultUrl();
  return {
    wranglerAuthed: wrangler.authed,
    bootstrapToken: Boolean(bootstrapToken()),
    ...(accountId ? { accountId } : {}),
    ...(subdomain ? { workersSubdomain: subdomain } : {}),
    ...(defaultUrl ? { defaultUrl } : {}),
    d1Present: Boolean(d1Id),
    ...(d1Id ? { d1Id } : {}),
    r2Present: r2,
    ghAuthed: gh,
    ...(origin ? { originRemote: origin } : {}),
    ...(nwo ? { repoNwo: nwo } : {}),
    branches: branchesList,
    ...(def ? { defaultBranch: def } : {}),
    mainProtected: protectedMain,
    environments: envs,
    secretsPresent: secrets,
  };
}

async function cmdSetupRepo(argv: string[]) {
  const a = parse(argv, {
    dry: { type: 'boolean', default: false },
    check: { type: 'boolean', default: false },
    public: { type: 'boolean', default: false },
    'require-approval': { type: 'boolean', default: false },
    platform: { type: 'string', default: 'cloudflare' },
    'no-resources': { type: 'boolean', default: false },
  });
  const platform = a.str('platform');
  if (platform !== 'cloudflare' && platform !== 'node')
    fail(`--platform "${platform}" must be cloudflare or node`);
  const name = projectName();
  const setup: HostingSetup = {
    platform,
    projectName: name,
    repoVisibility: a.flag('public') ? 'public' : 'private',
    resources: !a.flag('no-resources'),
    requireApproval: a.flag('require-approval'),
    flow: detectFlow(),
  };
  const state = await gatherHostingState(name, setup.platform, setup.flow);
  const p = planHosting(setup, state);
  const dry = a.flag('dry');
  const check = a.flag('check');

  if (dry || check) {
    console.log(formatPlan(p));
    if (
      check &&
      (p.repo.action !== 'skip' ||
        p.branches.action !== 'skip' ||
        p.defaultBranch.action !== 'skip')
    ) {
      console.error('\n✖ repo/branch setup is not complete');
      process.exit(1);
    }
    return;
  }

  const results: HostingResult[] = [];
  if (p.repo.action === 'create') {
    const r = await createRepo(name, setup.repoVisibility);
    results.push({
      step: 'repo',
      status: r.ok ? 'created' : 'failed',
      detail: r.ok ? name : (r.message ?? 'failed'),
    });
    if (r.ok) {
      const push = await pushBranches(undefined, setup.flow === 'dev-main');
      results.push({
        step: 'branches',
        status: push.ok ? 'created' : 'failed',
        detail: push.ok
          ? p.branches.detail.replace(/^push /, '') + ' pushed'
          : (push.message ?? 'failed'),
      });
    }
  } else {
    results.push({ step: 'repo', status: 'present', detail: p.repo.detail });
  }

  const nwo = state.repoNwo ?? (await ghRepoNwo());
  if (nwo) {
    if (p.defaultBranch.action !== 'skip') {
      const branch = setup.flow === 'dev-main' ? 'dev' : 'main';
      const r = await setDefaultBranch(nwo, branch);
      results.push({
        step: 'default branch',
        status: r.ok ? 'updated' : 'failed',
        detail: r.ok ? branch : (r.message ?? 'failed'),
      });
    } else
      results.push({
        step: 'default branch',
        status: 'present',
        detail: setup.flow === 'dev-main' ? 'dev' : 'main',
      });

    if (p.mainProtection.action === 'blocked') {
      const r = await protectMain(nwo);
      results.push({
        step: 'main protection',
        status: r.ok ? 'created' : 'blocked',
        detail: r.ok ? 'protected' : (r.message ?? p.mainProtection.detail),
      });
    } else
      results.push({ step: 'main protection', status: 'present', detail: p.mainProtection.detail });

    if (p.prodEnvironment.action === 'create') {
      const r = await createEnvironment(nwo, 'production');
      results.push({
        step: 'production env',
        status: r.ok ? 'created' : 'failed',
        detail: r.ok ? 'no required reviewers' : (r.message ?? 'failed'),
      });
    } else if (p.prodEnvironment.action === 'blocked') {
      const ids = await adminCollaboratorIds(nwo);
      const r = await createProdEnvironment(nwo, ids);
      results.push({
        step: 'production env',
        status: r.ok ? 'created' : 'blocked',
        detail: r.ok ? `${ids.length} reviewer(s)` : (r.message ?? p.prodEnvironment.detail),
      });
    } else
      results.push({ step: 'production env', status: 'present', detail: p.prodEnvironment.detail });

    if (p.devEnvironment.action === 'create') {
      const r = await createEnvironment(nwo, 'dev');
      results.push({
        step: 'dev env',
        status: r.ok ? 'created' : 'failed',
        detail: r.ok ? 'no required reviewers' : (r.message ?? 'failed'),
      });
    }
  } else {
    results.push({
      step: 'branch policy',
      status: 'blocked',
      detail: 'no GitHub repo yet — run this again once "repo" succeeds',
    });
  }

  console.log(formatSummary(results));
  if (results.some((r) => r.status === 'failed')) process.exit(1);
}

async function cmdSetupHosting(argv: string[]) {
  const a = parse(argv, {
    dry: { type: 'boolean', default: false },
    check: { type: 'boolean', default: false },
    platform: { type: 'string', default: 'cloudflare' },
    'no-resources': { type: 'boolean', default: false },
    'refresh-token': { type: 'boolean', default: false },
  });
  const platform = a.str('platform');
  if (platform !== 'cloudflare' && platform !== 'node')
    fail(`--platform "${platform}" must be cloudflare or node`);
  const name = projectName();
  // --no-resources: a pure-static Workers Assets project (no D1/R2 at all)
  // still needs the account id + eventual token, but has nothing to provision.
  const setup: HostingSetup = {
    platform,
    projectName: name,
    repoVisibility: 'private',
    resources: !a.flag('no-resources'),
    flow: detectFlow(),
  };
  const legacy = setup.flow === 'dev-main';
  const dbName = legacy ? `${name}-dev` : name;
  const bucketName = legacy ? `${name}-media-dev` : `${name}-media`;
  const state = await gatherHostingState(name, platform, setup.flow);
  const p = planHosting(setup, state);
  const dry = a.flag('dry');
  const check = a.flag('check');

  if (platform === 'node') {
    console.log(
      'Hosting target "node" has no cloud resources to provision — see the template README\'s "Hosting" section.',
    );
    return;
  }
  if (!state.wranglerAuthed && !dry)
    fail('wrangler is not logged in — run `npx wrangler login` first');

  if (dry || check) {
    console.log(formatPlan(p));
    if (check && (p.d1.action !== 'skip' || p.r2.action !== 'skip')) {
      console.error('\n✖ hosting resources are not fully provisioned');
      process.exit(1);
    }
    return;
  }

  const results: HostingResult[] = [];
  let d1Id = state.d1Id;
  if (p.d1.action === 'create') {
    const r = await createD1(dbName);
    results.push({
      step: 'D1',
      status: r.ok ? 'created' : 'failed',
      detail: r.ok ? (r.id ?? '') : (r.message ?? 'failed'),
    });
    if (r.ok) d1Id = r.id;
  } else results.push({ step: 'D1', status: 'present', detail: p.d1.detail });

  if (p.r2.action === 'create') {
    const r = await createR2Bucket(bucketName);
    results.push({
      step: 'R2',
      status: r.ok ? 'created' : 'failed',
      detail: r.ok ? bucketName : (r.message ?? 'failed'),
    });
  } else results.push({ step: 'R2', status: 'present', detail: p.r2.detail });

  // `emdash migrate` runs before `wrangler deploy` and needs the id: pin it in wrangler.jsonc.
  if (d1Id && !legacy) {
    const path = resolve('wrangler.jsonc');
    if (existsSync(path)) {
      const edit = setDatabaseId(readFileSync(path, 'utf8'), d1Id);
      if (edit.changed) writeFileSync(path, edit.source);
      results.push({
        step: 'wrangler.jsonc',
        status: edit.changed ? 'updated' : 'present',
        detail: `database_id ${d1Id}`,
      });
    }
  }

  if (legacy) {
    // `dev-main` sites keep their URLs by hand: no defaultUrl to record.
  } else if (p.defaultUrl.action === 'create' || p.defaultUrl.action === 'update') {
    const url = `https://${name}.${state.workersSubdomain}.workers.dev`;
    const input = resolve('vitops.json');
    if (existsSync(input)) {
      const source = readFileSync(input, 'utf8');
      const indent = /\n([ \t]+)"/.exec(source)?.[1];
      writeFileSync(
        input,
        JSON.stringify(
          patchDefaultUrl(JSON.parse(source), url),
          null,
          indent?.includes('\t') ? '\t' : (indent?.length ?? 2),
        ) + (source.endsWith('\n') ? '\n' : ''),
      );
      results.push({ step: 'default URL', status: 'updated', detail: url });
    }
  } else {
    const st =
      p.defaultUrl.action === 'blocked'
        ? 'blocked'
        : p.defaultUrl.action === 'deferred'
          ? 'deferred'
          : 'present';
    results.push({ step: 'default URL', status: st, detail: p.defaultUrl.detail });
    if (st === 'deferred')
      recordDeferred({ step: 'hosting: default URL', detail: p.defaultUrl.detail });
  }

  const nwo = state.repoNwo ?? (await ghRepoNwo());
  if (nwo && state.ghAuthed) {
    if (legacy && d1Id && !state.secretsPresent.includes('DEV_D1_ID')) {
      const r = await setSecret('DEV_D1_ID', d1Id);
      results.push({
        step: 'secret DEV_D1_ID',
        status: r.ok ? 'created' : 'failed',
        detail: r.ok ? 'set' : (r.message ?? 'failed'),
      });
    }
    if (state.accountId && !state.secretsPresent.includes('CLOUDFLARE_ACCOUNT_ID')) {
      const r = await setSecret('CLOUDFLARE_ACCOUNT_ID', state.accountId);
      results.push({
        step: 'secret CLOUDFLARE_ACCOUNT_ID',
        status: r.ok ? 'created' : 'failed',
        detail: r.ok ? 'set' : (r.message ?? 'failed'),
      });
    } else
      results.push({
        step: 'secret CLOUDFLARE_ACCOUNT_ID',
        status: state.secretsPresent.includes('CLOUDFLARE_ACCOUNT_ID') ? 'present' : 'blocked',
        detail: state.accountId ?? 'unknown',
      });
  } else {
    results.push({
      step: 'secrets',
      status: 'blocked',
      detail: 'no GitHub repo wired up yet — run `vitops setup repo` first',
    });
  }

  await ciTokenStep({
    plan: p.secrets['CLOUDFLARE_API_TOKEN'],
    refresh: a.flag('refresh-token'),
    ready: Boolean(nwo && state.ghAuthed),
    accountId: state.accountId,
    results,
  });

  console.log(formatSummary(results));
  for (const n of p.notes) console.log(`! ${n}`);
  if (results.some((r) => r.status === 'failed')) process.exit(1);
  if (results.some((r) => r.status === 'deferred')) exitDeferred();
}

/** Hostnames the site will serve, from the raw `vitops.json` (a client's domain may not be ours yet). */
function siteHosts(): string[] {
  try {
    const raw = JSON.parse(readFileSync(resolve('vitops.json'), 'utf8')) as {
      site?: {
        domains?: { canonical?: string };
        environments?: Record<string, { url?: string; defaultUrl?: string }>;
      };
    };
    const urls = [
      raw.site?.domains?.canonical,
      ...Object.values(raw.site?.environments ?? {}).flatMap((e) => [e.url, e.defaultUrl]),
    ];
    return [
      ...new Set(
        urls.flatMap((u) => {
          if (!u) return [];
          try {
            return [new URL(u.includes('://') ? u : `https://${u}`).hostname];
          } catch {
            return [];
          }
        }),
      ),
    ];
  } catch {
    return [];
  }
}

/**
 * The `CLOUDFLARE_API_TOKEN` repo secret: minted from the bootstrap token when there is one,
 * otherwise reported as blocked with both ways out. Never replaces a secret that is already set
 * unless `--refresh-token` says so (the old token is not revoked: the secret's value cannot be read).
 */
async function ciTokenStep(opts: {
  plan: { action: string; detail: string } | undefined;
  refresh: boolean;
  ready: boolean;
  accountId: string | undefined;
  results: HostingResult[];
}): Promise<void> {
  const { plan: step, results } = opts;
  const step_ = 'secret CLOUDFLARE_API_TOKEN';
  if (!opts.ready) {
    results.push({
      step: step_,
      status: 'blocked',
      detail: 'no GitHub repo wired up yet — run `vitops setup repo` first',
    });
    return;
  }
  const wants = step?.action === 'create' || (opts.refresh && Boolean(bootstrapToken()));
  if (!wants) {
    results.push({
      step: step_,
      status: step?.action === 'skip' ? 'present' : 'blocked',
      detail: step?.detail ?? 'create it by hand',
    });
    return;
  }
  const readToken = process.env['CLOUDFLARE_API_TOKEN'];
  if (!readToken || !opts.accountId) {
    results.push({
      step: step_,
      status: 'blocked',
      detail:
        'no Cloudflare session to mint from — check VITOPS_CF_BOOTSTRAP_TOKEN and CLOUDFLARE_ACCOUNT_ID',
    });
    return;
  }
  const minted = await mintCiToken({ accountId: opts.accountId, readToken, hosts: siteHosts() });
  if (!minted.ok || !minted.value) {
    results.push({ step: step_, status: 'failed', detail: minted.message ?? 'minting failed' });
    return;
  }
  const r = await setSecret('CLOUDFLARE_API_TOKEN', minted.value);
  if (!r.ok) {
    results.push({ step: step_, status: 'failed', detail: r.message ?? 'gh secret set failed' });
    return;
  }
  const deferred = minted.plan?.deferredScopes ?? [];
  results.push({
    step: step_,
    status: opts.refresh ? 'updated' : 'created',
    detail:
      'minted (no expiry)' +
      (deferred.length
        ? `; zone scopes (${deferred.join(', ')}) wait for the zone — rerun with --refresh-token once it is in the account`
        : ''),
  });
  if (deferred.length)
    recordDeferred({
      step: 'hosting: CI token zone scopes',
      detail: `${deferred.join(', ')} are not on the CI token yet — after the zone is in the account, run \`vitops setup hosting --refresh-token\``,
    });
  for (const m of minted.plan?.missing ?? [])
    console.error(`! permission group "${m}" not found — that scope is not on the CI token`);
}

/**
 * `--check`: read the review state the generated legal pages declare, from the live site. A warning
 * only: an unreviewed policy is a person's decision, and a site that is not deployed yet has nothing
 * to read (reported, not failed). The review lives in the site's own database, so only the served
 * page can say.
 */
async function warnLegalReview(cfg: Config, origin: string | undefined): Promise<void> {
  const docs = enabledDocs(cfg);
  if (!docs.length || !origin) return;
  for (const doc of docs) {
    const path = LEGAL_PATHS[doc];
    let state: ReturnType<typeof legalReviewFromHtml>;
    try {
      const res = await fetch(new URL(path, origin), { signal: AbortSignal.timeout(8000) });
      if (!res.ok) {
        console.log(`· legal ${path}  not served yet (HTTP ${res.status})`);
        continue;
      }
      state = legalReviewFromHtml(await res.text());
    } catch {
      console.log(`· legal ${path}  not reachable at ${origin}`);
      continue;
    }
    if (state === 'reviewed') console.log(`✓ legal ${path}  reviewed`);
    else if (state)
      console.log(
        `! legal ${path}  ${state === 'changed' ? 'changed since it was reviewed' : 'not reviewed'} — visitors see a review notice; mark it reviewed under Legal pages in the admin`,
      );
    else console.log(`· legal ${path}  not a generated page (an editor-written page replaces it)`);
  }
}

/**
 * Compare what the config says about indexing with what the site actually serves: `/robots.txt`
 * and the home page's robots meta. On EmDash these come from different places (EmDash's own route
 * and `staging` setting, and the config), so a stage worker whose database lacks the setting can
 * serve a crawlable `robots.txt` under a noindex page. Reported, never failed.
 */
async function warnRobots(directive: string | undefined, origin: string | undefined) {
  if (!origin) return;
  const get = async (path: string): Promise<string | null> => {
    try {
      const res = await fetch(new URL(path, origin), { signal: AbortSignal.timeout(8000) });
      return res.ok ? await res.text() : null;
    } catch {
      return null;
    }
  };
  const [txt, html] = await Promise.all([get('/robots.txt'), get('/')]);
  if (txt == null && html == null) {
    console.log(`· robots  ${origin} not reachable`);
    return;
  }
  const problems = robotsDisagreements({
    expectBlocked: /noindex/i.test(directive ?? ''),
    txt,
    html,
  });
  if (!problems.length) console.log('✓ robots  robots.txt, the robots meta and the config agree');
  for (const p of problems) console.log(`! robots  ${p}`);
  if (problems.length)
    console.log(
      '    On EmDash the stage database needs its `staging` setting on (Settings → SEO); ' +
        'a public/robots.txt file would override it, so delete that.',
    );
}

/**
 * Read-only: list the zone's records at the hostname this site is going to be served on, and say
 * which ones point it at the old site (delete at cutover) and which to leave (mail, verification).
 * Never edits DNS. Skipped, not failed, with no token or when the zone is not in the account yet
 * (`deferred`: it arrives with the client's zone).
 */
async function reportHostRecords(host: string | undefined): Promise<void> {
  if (!host) return;
  const token = loadCloudflareToken();
  if (!token) {
    console.log(`· dns ${host}  not checked (no CLOUDFLARE_API_TOKEN to read the zone with)`);
    return;
  }
  const labels = host.split('.');
  let zoneId: string | undefined;
  for (let i = 0; i <= labels.length - 2 && !zoneId; i++) {
    const found = await findZoneId(token, labels.slice(i).join('.'));
    if (found.ok) zoneId = found.zoneId;
  }
  if (!zoneId) {
    console.log(
      `· dns ${host}  zone not in this account yet — rerun after it is added to see which records to move`,
    );
    return;
  }
  const listed = await listHostRecords(token, zoneId, host);
  if (!listed.ok) {
    console.log(`· dns ${host}  could not list records: ${listed.message}`);
    return;
  }
  console.log(formatHostConflicts(planHostConflicts(host, listed.records)));
}

async function cmdSetupDomain(argv: string[]) {
  const a = parse(argv, {
    ...SITE_OPTS,
    dry: { type: 'boolean', default: false },
    check: { type: 'boolean', default: false },
    domain: { type: 'string' },
  });
  const wranglerPath = resolve('wrangler.jsonc');
  if (!existsSync(wranglerPath)) fail('wrangler.jsonc not found — run this from the project root');
  const raw = readFileSync(wranglerPath, 'utf8');
  const customDomainMatch = /^\s*"routes":\s*\[\s*\{\s*"pattern":\s*"([^"]+)"/m.exec(
    raw
      .split('\n')
      .filter((l) => !l.trim().startsWith('//'))
      .join('\n'),
  );
  const customDomain = customDomainMatch?.[1] ?? (a.opt('domain') ? undefined : undefined);

  const cfg = await loadConfig(a.path('input'), a.str('site-env'));
  const env = cfg.site.environments[a.str('site-env')] ?? cfg.site.environments['production'];

  const state: DomainState = {
    wranglerDev: !raw.includes('"routes"') || Boolean(customDomainMatch) === false,
    ...(customDomain ? { customDomain } : {}),
    ...(env?.url ? { configuredUrl: env.url } : {}),
    ...(cfg.site.domains?.canonical ? { canonical: cfg.site.domains.canonical } : {}),
    // Robots as the site will actually serve it: a site still on its default host is forced
    // noindex whatever `robots` says, so that is what must be judged, not the raw field.
    ...(() => {
      const robots = env ? environmentRobots(env, cfg.site.seo?.robots) : cfg.site.seo?.robots;
      return robots ? { robots } : {};
    })(),
  };

  const step = planDomainConsistency(state);
  if (env && isOnDefaultHost(env))
    recordDeferred({
      step: 'domain',
      detail: `${env.url ?? 'the target domain'} is not live yet (still served from ${env.defaultUrl}) — when its zone is in the account: deploy with the route, then set site.environments.${a.str('site-env')}.onDomain to true`,
    });
  console.log(`${step.action === 'skip' ? '·' : '?'} domain consistency  ${step.detail}`);
  if (a.flag('check') && env) {
    await warnLegalReview(cfg, environmentOrigin(env));
    await warnRobots(environmentRobots(env, cfg.site.seo?.robots), environmentOrigin(env));
  }
  if (a.flag('check') || a.opt('domain'))
    await reportHostRecords(a.opt('domain') ?? (env?.url ? new URL(env.url).hostname : undefined));
  if (a.opt('domain'))
    console.log(
      `\nCutover is never applied by this command — see SETUP.html stage 4b. To cut over: uncomment ` +
        `routes in wrangler.jsonc with "pattern": "${a.opt('domain')}", deploy, then update ` +
        `site.domains.canonical and site.environments.${a.str('site-env')}.url to match.`,
    );
  if (a.flag('check') && step.action !== 'skip') process.exit(1);
}

/**
 * Create the Cloudflare Turnstile widget for the site and record its PUBLIC site key.
 *
 * Cloudflare returns the secret only at creation and at rotation. It is never written to a
 * config file: it goes to every site worker as `VITOPS_TURNSTILE_SECRET` (REST, or `wrangler
 * secret put` on stdin; never argv, never logged). If that fails, it is shown once on an
 * interactive terminal and otherwise not at all. An existing widget's secret cannot be read
 * back, so a worker added later (stage) only gets one through `--rotate-secret`, which rotates
 * with Cloudflare's two-hour grace period and writes the new value to every worker. Never
 * deletes a widget or removes a hostname.
 *
 * `--dry`/`--check` mint no session, so they read with `CLOUDFLARE_API_TOKEN` alone: an
 * unreadable account is reported in the plan (exit 1), not thrown, and the message says when a
 * bootstrap token means a real run would not use that token at all.
 */
async function cmdSetupTurnstile(argv: string[]) {
  const a = parse(argv, {
    ...SITE_OPTS,
    dry: { type: 'boolean', default: false },
    check: { type: 'boolean', default: false },
    'no-write': { type: 'boolean', default: false },
    'no-secret': { type: 'boolean', default: false },
    'rotate-secret': { type: 'boolean', default: false },
  });
  const input = a.path('input');
  const cfg = await loadConfig(input, a.str('site-env'));
  const dry = a.flag('dry');
  const check = a.flag('check');
  const rotate = a.flag('rotate-secret');
  if (rotate && a.flag('no-secret'))
    fail('--rotate-secret and --no-secret contradict each other: rotating is writing a secret');
  const token = loadCloudflareToken();
  // Like `ads setup`: a dry run mutates nothing, so it must not demand the credential.
  if (!token && !dry)
    fail(
      `${CLOUDFLARE_TOKEN_HINT}\n  For this command the token needs "Account > Turnstile > Edit" ` +
        `(also set CLOUDFLARE_ACCOUNT_ID, or the token must be able to list accounts).`,
    );

  const setup = {
    name: (() => {
      // `organization.name` may be a per-locale map; any one value names the widget.
      const n = cfg.organization?.name;
      return (typeof n === 'string' ? n : n ? Object.values(n)[0] : undefined) ?? projectName();
    })(),
    domains: deriveDomains(cfg.site),
    siteKey: cfg.site.security?.turnstile?.siteKey,
    rotate,
  };
  let accountId: string | undefined;
  let widgets: Awaited<ReturnType<typeof listWidgets>>['widgets'] = [];
  let unreadable: string | undefined;
  if (token) {
    const acct = await resolveAccountId(token, process.env.CLOUDFLARE_ACCOUNT_ID || undefined);
    if (!acct.ok) unreadable = `Cloudflare account: ${acct.message}`;
    else {
      accountId = acct.accountId;
      const listed = await listWidgets(token, accountId!);
      if (!listed.ok) unreadable = `listing Turnstile widgets: ${listed.message}`;
      else widgets = listed.widgets;
    }
  }
  if (unreadable && !dry && !check) fail(unreadable);
  if (unreadable && bootstrapToken())
    // A dry run mints nothing, so it reads with CLOUDFLARE_API_TOKEN alone; a stale one is the
    // usual cause. A real run never uses it: it mints its own session from the bootstrap token.
    unreadable +=
      ' — this dry run reads with CLOUDFLARE_API_TOKEN, which looks stale; a real run ignores it and mints its own token from VITOPS_CF_BOOTSTRAP_TOKEN';
  const p = planTurnstile(setup, { accountId, widgets, unreadable });

  if (dry || check) {
    console.log(formatTurnstilePlan(p));
    if (unreadable) process.exitCode = 1;
    if (check && hasTurnstileDrift(p)) {
      console.error('\n✖ Turnstile is not set up');
      process.exit(1);
    }
    return;
  }

  const results: TurnstileResult[] = [];
  /** Put a freshly shown secret on every worker; on failure show it once (TTY) or not at all. */
  const storeSecret = async (secret: string, how: 'created' | 'updated') => {
    // Every worker the site has, so stage verifies tokens as well as production.
    const outcomes = await writeWorkerSecret(
      { token, accountId },
      siteWorkers(projectName()),
      'VITOPS_TURNSTILE_SECRET',
      secret,
    );
    const failed = outcomes.filter((o) => o.status === 'failed');
    results.push({
      step: 'secret',
      status: failed.length ? 'failed' : how,
      detail: failed.length
        ? describeOutcomes(failed)
        : `VITOPS_TURNSTILE_SECRET on ${describeOutcomes(outcomes)}`,
    });
    if (!failed.length) return;
    if (process.stdout.isTTY) {
      console.error(
        `! Save this now, it is shown once: VITOPS_TURNSTILE_SECRET=${secret}\n  Then: npx wrangler secret put VITOPS_TURNSTILE_SECRET`,
      );
    } else {
      console.error(
        '! The secret was not saved and is not printed (non-interactive). Rerun with --rotate-secret once the workers can be written (Cloudflare allows one rotation every two hours).',
      );
    }
  };

  let siteKey = p.adopt?.sitekey;
  if (p.widget.action === 'blocked') {
    results.push({ step: 'widget', status: 'blocked', detail: p.widget.detail });
  } else if (p.widget.action === 'create') {
    const r = await createWidget(token!, accountId!, { name: setup.name, domains: p.domains });
    if (!r.ok) results.push({ step: 'widget', status: 'failed', detail: r.message ?? 'failed' });
    else {
      siteKey = r.sitekey;
      results.push({ step: 'widget', status: 'created', detail: r.sitekey! });
      if (a.flag('no-secret')) {
        console.error(
          '! --no-secret: the secret was NOT saved and cannot be read back. Rerun with --rotate-secret to rotate it and write it to every site worker.',
        );
      } else await storeSecret(r.secret!, 'created');
    }
  } else if (p.widget.action === 'update' && p.adopt) {
    const added = p.domains.filter((d) => !p.adopt!.domains.includes(d));
    const r = await addWidgetDomains(token!, accountId!, p.adopt.sitekey, added);
    results.push({
      step: 'widget',
      status: r.ok ? 'updated' : 'failed',
      detail: r.ok ? `added ${added.join(', ')}` : (r.message ?? 'failed'),
    });
  } else results.push({ step: 'widget', status: 'present', detail: p.widget.detail });

  if (p.secret.action === 'update' && p.adopt) {
    const r = await rotateWidgetSecret(token!, accountId!, p.adopt.sitekey);
    if (!r.ok)
      results.push({
        step: 'secret',
        status: 'failed',
        detail: `rotating: ${r.message ?? 'failed'} (Cloudflare allows one rotation every two hours)`,
      });
    else await storeSecret(r.secret!, 'updated');
  }

  if (siteKey && p.config.action === 'create' && !a.flag('no-write')) {
    if (!input.endsWith('.json'))
      results.push({
        step: 'vitops.json',
        status: 'blocked',
        detail: `${input} is a module — add site.security.turnstile.siteKey: "${siteKey}" yourself`,
      });
    else {
      const source = readFileSync(input, 'utf8');
      const indent = /\n([ \t]+)"/.exec(source)?.[1];
      writeFileSync(
        input,
        JSON.stringify(
          patchSiteKey(JSON.parse(source), siteKey),
          null,
          indent?.includes('\t') ? '\t' : (indent?.length ?? 2),
        ) + (source.endsWith('\n') ? '\n' : ''),
      );
      results.push({
        step: 'vitops.json',
        status: 'created',
        detail: 'site.security.turnstile.siteKey',
      });
    }
  } else if (p.config.action === 'skip')
    results.push({ step: 'vitops.json', status: 'present', detail: p.config.detail });

  console.log(`\n${formatTurnstileSummary(results)}`);
  for (const r of p.reminders) console.log(`  ${r}`);
  if (results.some((r) => r.status === 'failed' || r.status === 'blocked')) process.exit(1);
}

/** `vitops setup stage` — add the optional stage worker, pulled from production. */
async function cmdSetupStage(argv: string[]) {
  const a = parse(argv, {
    dry: { type: 'boolean', default: false },
    check: { type: 'boolean', default: false },
  });
  const name = projectName();
  const [wrangler, origin] = await Promise.all([wranglerWhoami(), originRemote()]);
  const nwo = origin ? await ghRepoNwo() : undefined;
  const ghReady = (await ghAuthed()) && Boolean(nwo);
  const [d1Id, r2, envs] = await Promise.all([
    findD1(`${name}-stage`),
    findR2Bucket(`${name}-media-stage`),
    nwo ? ghEnvironments(nwo) : Promise.resolve([] as string[]),
  ]);
  const token = loadCloudflareToken();
  const subdomain =
    token && wrangler.accountId
      ? await fetchWorkersSubdomain(token, wrangler.accountId)
      : undefined;

  const inputPath = resolve('vitops.json');
  let raw: Record<string, unknown> | undefined;
  try {
    raw = JSON.parse(readFileSync(inputPath, 'utf8'));
  } catch {
    raw = undefined;
  }
  const site = (raw?.['site'] ?? {}) as {
    environments?: Record<string, { url?: string; defaultUrl?: string }>;
    domains?: { canonical?: string };
  };
  const prod = site.environments?.['production'];
  const workflowsDir = resolve('.github', 'workflows');
  const state: StageState = {
    d1Present: Boolean(d1Id),
    ...(d1Id ? { d1Id } : {}),
    r2Present: r2,
    ...(subdomain ? { workersSubdomain: subdomain } : {}),
    ...((site.domains?.canonical ?? prod?.url)
      ? { productionUrl: site.domains?.canonical ?? prod?.url }
      : {}),
    stageConfigured: Boolean(site.environments?.['stage']),
    workflowsPresent: existsSync(workflowsDir)
      ? Object.keys(STAGE_WORKFLOW_FILES).filter((f) => existsSync(join(workflowsDir, f)))
      : [],
    environmentPresent: envs.includes('stage'),
    ghReady,
  };
  const p = planStage({ projectName: name }, state);
  const glyph = (s: { action: string }) =>
    s.action === 'skip' ? '·' : s.action === 'blocked' ? '?' : '+';
  const lines = [
    `${glyph(p.d1)} stage D1      ${p.d1.detail}`,
    `${glyph(p.r2)} stage R2      ${p.r2.detail}`,
    `${glyph(p.config)} vitops.json   ${p.config.detail}`,
    ...Object.entries(p.workflows).map(([f, s]) => `${glyph(s)} ${f}  ${s.detail}`),
    `${glyph(p.environment)} gh env       ${p.environment.detail}`,
  ];
  if (a.flag('dry') || a.flag('check')) {
    console.log(lines.join('\n'));
    const drift = [p.d1, p.r2, p.config, p.environment, ...Object.values(p.workflows)].some(
      (s) => s.action !== 'skip',
    );
    if (a.flag('check') && drift) {
      console.error('\n✖ stage is not fully set up');
      process.exit(1);
    }
    return;
  }
  if (!wrangler.authed) fail('wrangler is not logged in — run `npx wrangler login` first');

  const results: HostingResult[] = [];
  let id = d1Id;
  if (p.d1.action === 'create') {
    const r = await createD1(`${name}-stage`);
    results.push({
      step: 'stage D1',
      status: r.ok ? 'created' : 'failed',
      detail: r.ok ? (r.id ?? '') : (r.message ?? 'failed'),
    });
    if (r.ok) id = r.id;
  } else results.push({ step: 'stage D1', status: 'present', detail: p.d1.detail });

  if (p.r2.action === 'create') {
    const r = await createR2Bucket(`${name}-media-stage`);
    results.push({
      step: 'stage R2',
      status: r.ok ? 'created' : 'failed',
      detail: r.ok ? `${name}-media-stage` : (r.message ?? 'failed'),
    });
  } else results.push({ step: 'stage R2', status: 'present', detail: p.r2.detail });

  if (p.config.action === 'create' && raw) {
    const source = readFileSync(inputPath, 'utf8');
    const indent = /\n([ \t]+)"/.exec(source)?.[1];
    writeFileSync(
      inputPath,
      JSON.stringify(
        patchStageEnvironment(raw, {
          url: p.stageUrl,
          defaultUrl: p.stageDefaultUrl,
        }),
        null,
        indent?.includes('\t') ? '\t' : (indent?.length ?? 2),
      ) + (source.endsWith('\n') ? '\n' : ''),
    );
    results.push({ step: 'vitops.json', status: 'created', detail: 'site.environments.stage' });
  } else
    results.push({
      step: 'vitops.json',
      status: p.config.action === 'blocked' ? 'blocked' : 'present',
      detail: p.config.detail,
    });

  mkdirSync(workflowsDir, { recursive: true });
  for (const [file, step] of Object.entries(p.workflows)) {
    if (step.action === 'create') {
      writeFileSync(
        join(workflowsDir, file),
        STAGE_WORKFLOW_FILES[file as keyof typeof STAGE_WORKFLOW_FILES],
      );
      results.push({ step: file, status: 'created', detail: `.github/workflows/${file}` });
    } else results.push({ step: file, status: 'present', detail: step.detail });
  }

  if (nwo && ghReady) {
    if (p.environment.action === 'create') {
      const r = await createEnvironment(nwo, 'stage');
      results.push({
        step: 'gh env stage',
        status: r.ok ? 'created' : 'failed',
        detail: r.ok ? 'no required reviewers' : (r.message ?? 'failed'),
      });
    } else results.push({ step: 'gh env stage', status: 'present', detail: p.environment.detail });
    if (id) {
      const r = await setSecret('STAGE_D1_ID', id);
      results.push({
        step: 'secret STAGE_D1_ID',
        status: r.ok ? 'created' : 'failed',
        detail: r.ok ? 'set' : (r.message ?? 'failed'),
      });
    }
  } else results.push({ step: 'gh env stage', status: 'blocked', detail: p.environment.detail });

  console.log(formatSummary(results));

  // Copy production over stage only when this run created the (empty) database: copying wipes
  // the target, so an existing stage is never touched here. `sync-stage` is the safe, guarded path.
  if (id && p.freshDatabase) {
    console.log('\nCopying production into the new stage database…');
    try {
      execFileSync(
        process.execPath,
        [process.argv[1]!, 'emdash', 'db', 'copy', '--target', 'stage'],
        {
          stdio: 'inherit',
          env: { ...process.env, STAGE_D1_ID: id },
        },
      );
    } catch {
      results.push({
        step: 'copy',
        status: 'failed',
        detail: 'run `vitops emdash db copy --target stage`',
      });
    }
  }
  console.log(
    '\nNext: create a `stage` branch and push it to deploy the stage worker. Give it its own secrets:\n' +
      "`vitops setup turnstile --rotate-secret` (an existing widget's secret cannot be read back, so it is\n" +
      'rotated and written to prod and stage; the old one stays valid for two hours) and\n' +
      '`vitops crm connect`. Then, in its EmDash admin, turn on Settings → General → Staging so EmDash\n' +
      'also serves noindex.',
  );
  if (results.some((r) => r.status === 'failed')) process.exit(1);
}

/** Forward to the CLI's own `search setup` / `ads setup` as a child process — see
 * this module's docblock for why (their behaviour must not be re-derived). */
function forward(sub: 'search' | 'ads', argv: string[]): boolean {
  try {
    execFileSync(process.execPath, [process.argv[1]!, sub, 'setup', ...argv], { stdio: 'inherit' });
    return true;
  } catch (err) {
    const e = err as { status?: number };
    if (e.status != null) return false;
    fail(msg(err));
  }
}

/** Run another `vitops` subcommand as a child and exit with its code (deferral exits 0 alone). */
function runChild(argv: string[]): void {
  const r = spawnSync(process.execPath, [process.argv[1]!, ...argv], { stdio: 'inherit' });
  if (r.status === 0 || r.status === DEFERRED_EXIT) return;
  process.exit(r.status ?? 1);
}

type StepStatus = 'done' | 'deferred' | 'skipped' | 'failed';

interface AllStep {
  name: string;
  argv: string[];
  /** Skipped, with this reason, when it has nothing to do for this site. */
  skip?: string | undefined;
}

/** Which optional steps this site has facts for, from the raw `vitops.json`. */
function siteFacts(): { crm: boolean; campaigns: boolean; searchConsole: boolean; ads: boolean } {
  try {
    const raw = JSON.parse(readFileSync(resolve('vitops.json'), 'utf8')) as {
      site?: { crm?: unknown; campaigns?: unknown; searchConsole?: unknown; ads?: unknown };
    };
    return {
      crm: Boolean(raw.site?.crm),
      campaigns: Boolean(raw.site?.campaigns),
      searchConsole: Boolean(raw.site?.searchConsole),
      ads: Boolean(raw.site?.ads),
    };
  } catch {
    return { crm: false, campaigns: false, searchConsole: false, ads: false };
  }
}

/**
 * The whole onboarding in one pass: repo, hosting, Turnstile, email, CRM, search, ads, domain.
 *
 * One Cloudflare session covers every step (children inherit its token). Each step is its own
 * process so one failure cannot take down the rest, and a step that only waits for something
 * that arrives later (the client's zone, the first deploy) is reported as deferred instead of
 * failing, because a new client's domain is often not ours yet. Exit is 1 only when a step
 * failed; deferred and skipped steps exit 0 and a rerun resumes them.
 */
async function cmdSetupAll(argv: string[]): Promise<void> {
  const a = parse(argv, {
    dry: { type: 'boolean', default: false },
    check: { type: 'boolean', default: false },
    public: { type: 'boolean', default: false },
    platform: { type: 'string', default: 'cloudflare' },
    'no-resources': { type: 'boolean', default: false },
  });
  const dryCheck = [...(a.flag('dry') ? ['--dry'] : []), ...(a.flag('check') ? ['--check'] : [])];
  const hosting = [
    ...dryCheck,
    '--platform',
    a.str('platform'),
    ...(a.flag('no-resources') ? ['--no-resources'] : []),
  ];
  const facts = siteFacts();
  const steps: AllStep[] = [
    {
      name: 'repo',
      argv: ['setup', 'repo', ...hosting, ...(a.flag('public') ? ['--public'] : [])],
    },
    { name: 'hosting', argv: ['setup', 'hosting', ...hosting] },
    { name: 'turnstile', argv: ['setup', 'turnstile', ...dryCheck] },
    { name: 'email', argv: ['email', 'setup', '--write-from', '--no-prompt', ...dryCheck] },
    {
      name: 'crm',
      argv: ['crm', 'connect', ...dryCheck],
      skip: facts.crm
        ? undefined
        : 'no site.crm in vitops.json — run `vitops crm connect --provider <p>` to add one',
    },
    {
      name: 'campaigns',
      argv: ['campaigns', 'connect', ...dryCheck],
      skip: facts.campaigns
        ? undefined
        : 'no site.campaigns in vitops.json — run `vitops campaigns connect --provider <p>` to add one',
    },
    {
      // Creates the Google contact group / Microsoft 365 folder behind each list. A no-op for the
      // campaign tools, and it creates things, so `--check` never runs it.
      name: 'campaign-lists',
      argv: ['campaigns', 'setup', ...(a.flag('dry') ? ['--dry'] : [])],
      skip: !facts.campaigns
        ? 'no site.campaigns in vitops.json'
        : a.flag('check')
          ? 'creates containers, so --check does not run it'
          : undefined,
    },
    {
      name: 'search',
      argv: ['search', 'setup', ...dryCheck],
      skip: facts.searchConsole ? undefined : 'no site.searchConsole domains configured',
    },
    {
      name: 'ads',
      argv: ['ads', 'setup', ...dryCheck],
      skip: facts.ads ? undefined : 'no site.ads platforms configured',
    },
    { name: 'domain', argv: ['setup', 'domain', ...dryCheck] },
  ];

  // No session on --dry: a dry run must not create a token, even a short-lived one.
  await withCloudflareSession(
    async (session) => {
      if (session?.minted)
        console.log(
          `Cloudflare session: minted a one-hour token (${session.plan?.granted.length ?? 0} permissions), revoked when this run ends.`,
        );
      for (const w of session?.warnings ?? []) console.error(`! ${w}`);

      const dir = mkdtempSync(join(tmpdir(), 'vitops-setup-'));
      const deferredFile = join(dir, 'deferred.jsonl');
      const outcome: { name: string; status: StepStatus; detail: string }[] = [];
      try {
        for (const step of steps) {
          console.log(`\n── ${step.name} ──`);
          if (step.skip) {
            console.log(`· skipped: ${step.skip}`);
            outcome.push({ name: step.name, status: 'skipped', detail: step.skip });
            continue;
          }
          const r = spawnSync(process.execPath, [process.argv[1]!, ...step.argv], {
            stdio: 'inherit',
            env: { ...process.env, VITOPS_DEFERRED_FILE: deferredFile },
          });
          const code = r.status ?? 1;
          outcome.push({
            name: step.name,
            status: code === 0 ? 'done' : code === DEFERRED_EXIT ? 'deferred' : 'failed',
            detail: code === 0 || code === DEFERRED_EXIT ? '' : `exit ${code}`,
          });
        }
        const notes: DeferredNote[] = readDeferred(deferredFile);
        printAllSummary(outcome, notes);
        if (outcome.some((o) => o.status === 'failed')) process.exitCode = 1;
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    },
    a.flag('dry') ? { env: { ...process.env, VITOPS_CF_BOOTSTRAP_TOKEN: '' } } : {},
  );
}

function printAllSummary(
  outcome: { name: string; status: StepStatus; detail: string }[],
  notes: DeferredNote[],
): void {
  const glyph: Record<StepStatus, string> = { done: '✓', deferred: '…', skipped: '·', failed: '✖' };
  console.log('\n── summary ──');
  for (const o of outcome)
    console.log(
      `${glyph[o.status]} ${o.name.padEnd(10)} ${o.status}${o.detail ? `  ${o.detail}` : ''}`,
    );
  if (notes.length) {
    console.log(
      '\nWaiting on something that arrives later (nothing is wrong; rerun `vitops setup all` after):',
    );
    for (const n of notes) console.log(`  … ${n.step}: ${n.detail}`);
  }
}

export async function cmdSetup(argv: string[]): Promise<void> {
  // `--dry-run` is the spelling most people reach for; the flag is `--dry` everywhere else.
  const [sub, ...rest] = argv.map((a) => (a === '--dry-run' ? '--dry' : a));
  switch (sub) {
    case 'repo':
      return cmdSetupRepo(rest);
    case 'hosting':
      return cmdSetupHosting(rest);
    case 'domain':
      return cmdSetupDomain(rest);
    case 'turnstile':
      return cmdSetupTurnstile(rest);
    case 'stage':
      return cmdSetupStage(rest);
    case 'search':
      if (!forward('search', rest)) process.exit(1);
      return;
    case 'ads':
      if (!forward('ads', rest)) process.exit(1);
      return;
    case 'email':
      return runChild(['email', 'setup', '--write-from', ...rest]);
    case 'crm':
      return runChild(['crm', 'connect', ...rest]);
    case 'campaigns':
      return runChild(['campaigns', 'connect', ...rest]);
    case 'all':
      return cmdSetupAll(rest);
    case undefined:
    case '-h':
    case '--help':
      console.log(SETUP_HELP);
      return;
    default:
      fail(
        `unknown "setup" subcommand "${sub}" (expected: repo | hosting | stage | domain | turnstile | email | crm | campaigns | search | ads | all). Try: vitops --help`,
      );
  }
}
