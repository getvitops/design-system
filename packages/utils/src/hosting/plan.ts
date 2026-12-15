/**
 * Every decision `vitops setup` makes, as one pure function.
 *
 * Same split as `onboarding/plan.ts` and `ads/plan.ts`: this module decides, from
 * observed live state, what's left to do; `wrangler.ts`/`github.ts` execute a plan
 * and decide nothing. That is what makes `--dry` a complete account of a run and
 * `--check` an honest drift report with no network beyond the observation step.
 *
 * Idempotency lives here: a step whose desired state already holds resolves to
 * `skip`, so a re-run of a fully-provisioned project is all skips by construction.
 *
 * `blocked` (ads' addition to onboarding's three-state `StepAction`) covers what only a
 * person can supply: branch protection on a plan that lacks it, or the CI token when no
 * `VITOPS_CF_BOOTSTRAP_TOKEN` is set to mint one from. It is surfaced as blocked, carrying
 * the manual path, never as a failure. `deferred` is different: the step waits for a
 * fact that arrives on its own, so a rerun later resolves it.
 *
 * Never destructive: no step here deletes a database, a bucket, a branch, a
 * protection rule, or a DNS record — matching `onboarding/cloudflare.ts`'s DNS
 * verbs, which have no update or delete either.
 */
import { table } from '../plan-format.ts';
import type { DomainState, HostingSetup, HostingState } from './types.ts';

/**
 * `deferred` is not `blocked`. Blocked means a person must do something. Deferred means the step
 * needs a fact that arrives on its own (the client's zone joining the account, the first deploy
 * creating the worker), so nothing is wrong and a rerun picks it up.
 */
export type StepAction = 'create' | 'update' | 'skip' | 'blocked' | 'deferred';

export interface StepPlan {
  action: StepAction;
  detail: string;
}

export interface HostingPlan {
  repo: StepPlan;
  branches: StepPlan;
  defaultBranch: StepPlan;
  mainProtection: StepPlan;
  prodEnvironment: StepPlan;
  /** The open `dev` environment. A skip under `prod-first`, which has none. */
  devEnvironment: StepPlan;
  d1: StepPlan;
  r2: StepPlan;
  /** Records the worker's own hostname as `site.environments.production.defaultUrl`. */
  defaultUrl: StepPlan;
  /** One step per repo secret this command sets. */
  secrets: Record<string, StepPlan>;
  notes: string[];
}

const isLegacy = (setup: HostingSetup): boolean => setup.flow === 'dev-main';

const SECRETS_FOR = (setup: HostingSetup): string[] =>
  setup.platform !== 'cloudflare'
    ? []
    : isLegacy(setup)
      ? ['DEV_D1_ID', 'CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_API_TOKEN']
      : ['CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_API_TOKEN'];

/** Plan the whole hosting sequence from setup + observed state. */
export function plan(setup: HostingSetup, state: HostingState): HostingPlan {
  const notes: string[] = [];

  const repo: StepPlan =
    state.originRemote && state.repoNwo
      ? { action: 'skip', detail: `repo already exists (${state.repoNwo})` }
      : {
          action: 'create',
          detail: `create GitHub repo "${setup.projectName}" (${setup.repoVisibility})`,
        };

  const legacy = isLegacy(setup);
  const wanted = legacy ? ['main', 'dev'] : ['main'];
  const branches: StepPlan = wanted.every((b) => state.branches.includes(b))
    ? { action: 'skip', detail: `${wanted.join(' + ')} already exist` }
    : { action: 'create', detail: `push ${wanted.join(' + ')}` };

  const defaultName = legacy ? 'dev' : 'main';
  const defaultBranch: StepPlan =
    state.defaultBranch === defaultName
      ? { action: 'skip', detail: `${defaultName} is already the default branch` }
      : { action: 'update', detail: `make ${defaultName} the default branch` };

  const mainProtection: StepPlan = state.mainProtected
    ? { action: 'skip', detail: 'main is already protected' }
    : {
        action: 'blocked',
        detail:
          'requires GitHub Pro/Team on a private repo — set it manually in Settings → Branches ' +
          '(PR + review + the "ci" check required) if this stays blocked',
      };

  const prodEnvironment: StepPlan = state.environments.includes('production')
    ? { action: 'skip', detail: 'production environment already exists' }
    : setup.requireApproval
      ? {
          action: 'blocked',
          detail:
            'requires GitHub Pro/Team on a private repo — create a "production" environment ' +
            'gated on your admin collaborators manually if this stays blocked',
        }
      : {
          action: 'create',
          detail: 'create "production" environment with no required reviewers (deploys on push)',
        };

  const devEnvironment: StepPlan = !legacy
    ? { action: 'skip', detail: 'prod-first: there is no dev environment' }
    : state.environments.includes('dev')
      ? { action: 'skip', detail: 'dev environment already exists' }
      : {
          action: 'create',
          detail: 'create "dev" environment with no required reviewers (stays open)',
        };

  const dbName = legacy ? `${setup.projectName}-dev` : setup.projectName;
  const bucketName = legacy ? `${setup.projectName}-media-dev` : `${setup.projectName}-media`;

  const d1: StepPlan =
    setup.platform !== 'cloudflare' || !setup.resources
      ? { action: 'skip', detail: 'not a cloudflare project, or resources not requested' }
      : state.d1Present
        ? { action: 'skip', detail: `D1 already exists (${state.d1Id ?? 'id unknown'})` }
        : { action: 'create', detail: `create D1 database "${dbName}"` };

  const r2: StepPlan =
    setup.platform !== 'cloudflare' || !setup.resources
      ? { action: 'skip', detail: 'not a cloudflare project, or resources not requested' }
      : state.r2Present
        ? { action: 'skip', detail: `R2 bucket already exists` }
        : { action: 'create', detail: `create R2 bucket "${bucketName}"` };

  const defaultUrl: StepPlan =
    setup.platform !== 'cloudflare' || legacy
      ? { action: 'skip', detail: 'not a prod-first cloudflare project' }
      : !state.workersSubdomain
        ? {
            action: 'deferred',
            detail:
              'the account has no workers.dev subdomain readable yet (needs a token that can read account settings, or a first deploy) — rerun after',
          }
        : state.defaultUrl === `https://${setup.projectName}.${state.workersSubdomain}.workers.dev`
          ? { action: 'skip', detail: `defaultUrl already ${state.defaultUrl}` }
          : {
              action: state.defaultUrl ? 'update' : 'create',
              detail: `record https://${setup.projectName}.${state.workersSubdomain}.workers.dev as environments.production.defaultUrl`,
            };

  const secrets: Record<string, StepPlan> = {};
  for (const name of SECRETS_FOR(setup)) {
    if (!state.ghAuthed || !state.originRemote) {
      secrets[name] = {
        action: 'blocked',
        detail: 'no GitHub repo wired up yet — run the repo step first',
      };
      continue;
    }
    if (state.secretsPresent.includes(name)) {
      secrets[name] = { action: 'skip', detail: 'already set' };
      continue;
    }
    if (name === 'CLOUDFLARE_API_TOKEN') {
      secrets[name] = state.bootstrapToken
        ? {
            action: 'create',
            detail:
              'mint a CI token (Workers, D1, R2 edit; zone read and email-sending read once the zone exists) ' +
              'from VITOPS_CF_BOOTSTRAP_TOKEN and set it',
          }
        : {
            action: 'blocked',
            detail:
              'set VITOPS_CF_BOOTSTRAP_TOKEN (a token with only "API Tokens: Edit") and rerun, to have one ' +
              'minted; or create one at https://dash.cloudflare.com/profile/api-tokens ' +
              '(Workers + D1 + R2 edit) and `gh secret set CLOUDFLARE_API_TOKEN`',
          };
      continue;
    }
    const value =
      name === 'DEV_D1_ID'
        ? state.d1Id
        : name === 'CLOUDFLARE_ACCOUNT_ID'
          ? state.accountId
          : undefined;
    secrets[name] = value
      ? { action: 'create', detail: `set from provisioned/observed value` }
      : { action: 'blocked', detail: 'value not yet known — provision the resource first' };
  }

  if (!state.wranglerAuthed && setup.platform === 'cloudflare' && setup.resources)
    notes.push('wrangler is not logged in — run `npx wrangler login` first');
  if (!state.ghAuthed) notes.push('gh is not logged in — run `gh auth login` first');

  return {
    repo,
    branches,
    defaultBranch,
    mainProtection,
    prodEnvironment,
    devEnvironment,
    d1,
    r2,
    defaultUrl,
    secrets,
    notes,
  };
}

/** Every deferred step, with its release condition: what `vitops setup` lists instead of failing. */
export function deferredSteps(p: HostingPlan): { name: string; detail: string }[] {
  return [
    ['repo', p.repo],
    ['d1', p.d1],
    ['r2', p.r2],
    ['defaultUrl', p.defaultUrl],
    ...Object.entries(p.secrets).map(([name, s]) => [`secret:${name}`, s] as [string, StepPlan]),
  ]
    .filter(([, s]) => (s as StepPlan).action === 'deferred')
    .map(([name, s]) => ({ name: name as string, detail: (s as StepPlan).detail }));
}

const allSteps = (p: HostingPlan): StepPlan[] => [
  p.repo,
  p.branches,
  p.defaultBranch,
  p.mainProtection,
  p.prodEnvironment,
  p.devEnvironment,
  p.d1,
  p.r2,
  p.defaultUrl,
  ...Object.values(p.secrets),
];

/** Any step that isn't a skip — i.e. the live state has drifted from desired. */
export function hasDrift(p: HostingPlan): boolean {
  return allSteps(p).some((s) => s.action !== 'skip');
}

/** Every blocked step, with a name — what `--check` reports and the CLI surfaces. */
export function blockedSteps(p: HostingPlan): { name: string; detail: string }[] {
  const named: [string, StepPlan][] = [
    ['repo', p.repo],
    ['branches', p.branches],
    ['defaultBranch', p.defaultBranch],
    ['mainProtection', p.mainProtection],
    ['prodEnvironment', p.prodEnvironment],
    ['devEnvironment', p.devEnvironment],
    ['d1', p.d1],
    ['r2', p.r2],
    ['defaultUrl', p.defaultUrl],
    ...Object.entries(p.secrets).map(([name, s]) => [`secret:${name}`, s] as [string, StepPlan]),
  ];
  return named
    .filter(([, s]) => s.action === 'blocked')
    .map(([name, s]) => ({ name, detail: s.detail }));
}

/** Render a plan as the block `--dry` and `--check` print. */
export function formatPlan(p: HostingPlan): string {
  const glyph = (s: StepPlan) =>
    s.action === 'skip'
      ? '·'
      : s.action === 'blocked'
        ? '?'
        : s.action === 'deferred'
          ? '…'
          : s.action === 'update'
            ? '~'
            : '+';
  const lines: string[] = [];
  lines.push(`${glyph(p.repo)} repo             ${p.repo.detail}`);
  lines.push(`${glyph(p.branches)} branches         ${p.branches.detail}`);
  lines.push(`${glyph(p.defaultBranch)} default branch   ${p.defaultBranch.detail}`);
  lines.push(`${glyph(p.mainProtection)} main protection  ${p.mainProtection.detail}`);
  lines.push(`${glyph(p.prodEnvironment)} production env   ${p.prodEnvironment.detail}`);
  if (p.devEnvironment.action !== 'skip' || p.devEnvironment.detail.startsWith('dev'))
    lines.push(`${glyph(p.devEnvironment)} dev env          ${p.devEnvironment.detail}`);
  lines.push(`${glyph(p.d1)} D1               ${p.d1.detail}`);
  lines.push(`${glyph(p.r2)} R2               ${p.r2.detail}`);
  lines.push(`${glyph(p.defaultUrl)} default URL      ${p.defaultUrl.detail}`);
  for (const [name, s] of Object.entries(p.secrets))
    lines.push(`${glyph(s)} secret ${name}${' '.repeat(Math.max(1, 11 - name.length))}${s.detail}`);
  for (const n of p.notes) lines.push(`! ${n}`);
  return lines.join('\n');
}

/** The outcome of one run, for the summary table. */
export interface HostingResult {
  step: string;
  status: 'created' | 'updated' | 'present' | 'blocked' | 'deferred' | 'failed';
  detail: string;
}

/** Render the end-of-run summary: one row per step, plus blocked reminders. */
export function formatSummary(results: HostingResult[]): string {
  const headers = ['STEP', 'STATUS', 'DETAIL'];
  const rows = results.map((r) => [r.step, r.status, r.detail]);
  const reminders = results
    .filter((r) => r.status === 'blocked' || r.status === 'deferred')
    .map((r) => `  ${r.status === 'deferred' ? '…' : '!'} ${r.step}: ${r.detail}`);
  return table(headers, rows, reminders);
}

/**
 * Plan the domain-consistency check on its own — it has no executor, only an
 * observation (`wrangler.jsonc` + the config), and it is never applied by this
 * command. See `SETUP.html`'s "Domain strategy" stage: the actual cutover is a
 * human, deliberate action.
 */
export function planDomainConsistency(state: DomainState): StepPlan {
  const cutover = Boolean(state.customDomain);
  if (cutover) {
    if (!state.canonical || state.canonical !== `https://${state.customDomain}`)
      return {
        action: 'blocked',
        detail: `wrangler.jsonc names a custom domain (${state.customDomain}) but site.domains.canonical doesn't match — a visitor sees the new site while <link rel=canonical> still points at the old one`,
      };
    if (state.robots?.includes('noindex'))
      return {
        action: 'blocked',
        detail:
          'custom domain is live but robots is still "noindex,nofollow" — flip it back after cutover',
      };
    return { action: 'skip', detail: 'custom domain configured and consistent' };
  }
  if (!state.robots?.includes('noindex'))
    return {
      action: 'blocked',
      detail:
        'still on *.workers.dev but robots does not say "noindex,nofollow" — a workers.dev URL is indexable, and this is what stops search engines treating it as a duplicate of the real site',
    };
  return { action: 'skip', detail: 'workers.dev phase, correctly noindexed' };
}
