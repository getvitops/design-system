/**
 * `vitops setup stage` — the optional second site, pulled from production.
 *
 * A prod-first site has one worker. Stage is added only when someone wants somewhere to try a
 * change: its own D1 database and R2 bucket, `stage.<domain>` (or `<name>-stage.<account>.workers.dev`
 * until the domain is ours), a copy of production's data, and its own deploy and sync workflows.
 *
 * Pure planner plus the two workflow callers it writes. Same split as `plan.ts`: this decides,
 * `setup.ts` executes.
 */
import type { StepPlan } from './plan.ts';

export interface StageSetup {
  projectName: string;
}

export interface StageState {
  d1Present: boolean;
  d1Id?: string | undefined;
  r2Present: boolean;
  /** The account's workers.dev subdomain, when known. */
  workersSubdomain?: string | undefined;
  /** `site.domains.canonical` / production `url`, used to name `stage.<domain>`. */
  productionUrl?: string | undefined;
  /** `site.environments.stage` as configured. */
  stageConfigured: boolean;
  /** Workflow files already in `.github/workflows`. */
  workflowsPresent: string[];
  /** Whether the GitHub `stage` environment exists. */
  environmentPresent: boolean;
  ghReady: boolean;
}

export interface StagePlan {
  d1: StepPlan;
  r2: StepPlan;
  config: StepPlan;
  workflows: Record<string, StepPlan>;
  environment: StepPlan;
  /** True when this run creates the database, so copying production over it loses nothing. */
  freshDatabase: boolean;
  /** `https://stage.<apex>`, when the production URL is a real (non-workers.dev) domain. */
  stageUrl?: string | undefined;
  /** `https://<name>-stage.<sub>.workers.dev`, when the subdomain is known. */
  stageDefaultUrl?: string | undefined;
}

export const STAGE_WORKFLOWS = ['deploy-stage.yml', 'sync-stage.yml'] as const;

/** `https://stage.<host>` for a production URL on its own domain, `undefined` on workers.dev/placeholders. */
export function stageUrlFor(productionUrl: string | undefined): string | undefined {
  if (!productionUrl) return undefined;
  try {
    const host = new URL(productionUrl).hostname.toLowerCase();
    if (host.endsWith('.workers.dev') || host === 'localhost') return undefined;
    return `https://stage.${host.replace(/^www\./, '')}`;
  } catch {
    return undefined;
  }
}

export function planStage(setup: StageSetup, state: StageState): StagePlan {
  const name = setup.projectName;
  const stageUrl = stageUrlFor(state.productionUrl);
  const stageDefaultUrl = state.workersSubdomain
    ? `https://${name}-stage.${state.workersSubdomain}.workers.dev`
    : undefined;

  const d1: StepPlan = state.d1Present
    ? { action: 'skip', detail: `stage D1 already exists (${state.d1Id ?? 'id unknown'})` }
    : { action: 'create', detail: `create D1 database "${name}-stage"` };
  const r2: StepPlan = state.r2Present
    ? { action: 'skip', detail: 'stage R2 bucket already exists' }
    : { action: 'create', detail: `create R2 bucket "${name}-media-stage"` };

  const config: StepPlan = state.stageConfigured
    ? { action: 'skip', detail: 'site.environments.stage already set' }
    : stageUrl || stageDefaultUrl
      ? {
          action: 'create',
          detail: `add environments.stage (${[stageUrl, stageDefaultUrl].filter(Boolean).join(', ')}), noindex`,
        }
      : {
          action: 'blocked',
          detail:
            'no production domain or workers.dev subdomain to derive a stage URL from — run `vitops setup hosting` first',
        };

  const workflows: Record<string, StepPlan> = {};
  for (const file of STAGE_WORKFLOWS) {
    workflows[file] = state.workflowsPresent.includes(file)
      ? { action: 'skip', detail: `.github/workflows/${file} exists` }
      : { action: 'create', detail: `write .github/workflows/${file}` };
  }

  const environment: StepPlan = !state.ghReady
    ? { action: 'blocked', detail: 'no GitHub repo wired up yet — run `vitops setup repo` first' }
    : state.environmentPresent
      ? { action: 'skip', detail: 'stage environment already exists' }
      : { action: 'create', detail: 'create "stage" environment with no required reviewers' };

  return {
    d1,
    r2,
    config,
    workflows,
    environment,
    freshDatabase: d1.action === 'create',
    stageUrl,
    stageDefaultUrl,
  };
}

/** Add `site.environments.stage` to a raw config, leaving everything else as it was. */
export function patchStageEnvironment(
  raw: Record<string, unknown>,
  env: { url?: string | undefined; defaultUrl?: string | undefined },
): Record<string, unknown> {
  const site = (raw['site'] ?? {}) as Record<string, unknown>;
  const environments = (site['environments'] ?? {}) as Record<string, unknown>;
  return {
    ...raw,
    site: {
      ...site,
      environments: {
        ...environments,
        stage: {
          // `url` is the target; until stage.<domain> is routed the site is served from `defaultUrl`.
          ...(env.url ? { url: env.url } : {}),
          ...(env.defaultUrl ? { defaultUrl: env.defaultUrl } : {}),
          ...(!env.url && env.defaultUrl ? { url: env.defaultUrl } : {}),
          robots: 'noindex,nofollow',
        },
      },
    },
  };
}

const DEPLOY_STAGE = `# Deploys the \`stage\` branch to the stage worker (<name>-stage, and stage.<domain> once the
# domain is routed). Stage is a copy of production for trying a change before it ships; production
# deploys from \`main\` (deploy.yml).
#
# Required repo secrets: CLOUDFLARE_API_TOKEN, CLOUDFLARE_ACCOUNT_ID
name: Deploy stage

on:
  push:
    branches: [stage]

concurrency:
  group: deploy-stage
  cancel-in-progress: true

jobs:
  deploy:
    uses: getvitops/design-system/.github/workflows/site-deploy-emdash.yml@v1
    with:
      environment: stage
      site-env: stage
      health-check-url: ''
    secrets:
      CLOUDFLARE_API_TOKEN: \${{ secrets.CLOUDFLARE_API_TOKEN }}
      CLOUDFLARE_ACCOUNT_ID: \${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
`;

const SYNC_STAGE = `# Sync the stage site from PRODUCTION, without throwing away work done on stage.
#
# Run it by hand to sync. \`force: true\` discards stage content edits; the first run needs it,
# because a stage site with no sync marker can't be told apart from work in progress. The weekly
# run only REPORTS drift into the job summary; it never resets stage.
#
# Required: the CLOUDFLARE_API_TOKEN / CLOUDFLARE_ACCOUNT_ID secrets deploy uses, and STAGE_D1_ID
# (written by \`vitops setup stage\`). For schema replay and the drift report: an EmDash API token
# per site stored as EMDASH_TOKEN_STAGE and EMDASH_TOKEN_PROD, and the two URLs below.
name: Sync stage from prod

on:
  workflow_dispatch:
    inputs:
      force:
        description: Replace stage content edited since the last sync (a snapshot is taken first).
        type: boolean
        default: false
  schedule:
    - cron: '0 6 * * 1'

jobs:
  sync:
    uses: getvitops/design-system/.github/workflows/site-sync-stage.yml@v1
    with:
      mode: \${{ github.event_name == 'schedule' && 'report' || 'sync' }}
      force: \${{ inputs.force == true }}
      # Set these to the stage and production URLs.
      stage-url: ''
      prod-url: ''
      # Until stage-url and EMDASH_TOKEN_STAGE are set, a sync resets stage WITHOUT replaying its own
      # collections and fields, so those are lost. Remove this line once they are set.
      skip-schema: true
    secrets: inherit
`;

export const STAGE_WORKFLOW_FILES: Record<(typeof STAGE_WORKFLOWS)[number], string> = {
  'deploy-stage.yml': DEPLOY_STAGE,
  'sync-stage.yml': SYNC_STAGE,
};
