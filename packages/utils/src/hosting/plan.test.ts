import { describe, expect, test } from 'vite-plus/test';
import { blockedSteps, deferredSteps, hasDrift, plan, planDomainConsistency } from './plan.ts';
import type { DomainState, HostingSetup, HostingState } from './types.ts';

const setup = (patch: Partial<HostingSetup> = {}): HostingSetup => ({
  platform: 'cloudflare',
  projectName: 'acme-site',
  repoVisibility: 'private',
  resources: true,
  ...patch,
});

const freshState: HostingState = {
  wranglerAuthed: false,
  d1Present: false,
  r2Present: false,
  ghAuthed: false,
  branches: [],
  mainProtected: false,
  environments: [],
  secretsPresent: [],
};

const doneState: HostingState = {
  wranglerAuthed: true,
  accountId: 'a'.repeat(32),
  d1Present: true,
  d1Id: 'd1-id',
  r2Present: true,
  ghAuthed: true,
  originRemote: 'git@github.com:acme/acme-site.git',
  repoNwo: 'acme/acme-site',
  workersSubdomain: 'team',
  defaultUrl: 'https://acme-site.team.workers.dev',
  branches: ['main'],
  defaultBranch: 'main',
  mainProtected: true,
  environments: ['production'],
  secretsPresent: ['CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_API_TOKEN'],
};

describe('hosting planner', () => {
  test('a fresh project plans every step, and has drift', () => {
    const p = plan(setup(), freshState);
    expect(p.repo.action).toBe('create');
    expect(p.branches.action).toBe('create');
    expect(p.defaultBranch.action).toBe('update');
    expect(p.d1.action).toBe('create');
    expect(p.d1.detail).toContain('"acme-site"');
    expect(p.r2.detail).toContain('"acme-site-media"');
    expect(hasDrift(p)).toBe(true);
  });

  test('a fully provisioned project is all skips — idempotent by construction', () => {
    const p = plan(setup(), doneState);
    expect(p.repo.action).toBe('skip');
    expect(p.branches.action).toBe('skip');
    expect(p.defaultBranch.action).toBe('skip');
    expect(p.d1.action).toBe('skip');
    expect(p.r2.action).toBe('skip');
    expect(p.defaultUrl.action).toBe('skip');
    for (const s of Object.values(p.secrets)) expect(s.action).toBe('skip');
    expect(hasDrift(p)).toBe(false);
  });

  test('main protection and the production environment are blocked, never failed, absent a repo API grant', () => {
    const p = plan(setup({ requireApproval: true }), {
      ...freshState,
      ghAuthed: true,
      originRemote: 'x',
      repoNwo: 'acme/acme-site',
    });
    expect(p.mainProtection.action).toBe('blocked');
    expect(p.mainProtection.detail).toMatch(/Pro\/Team/);
    expect(p.prodEnvironment.action).toBe('blocked');
  });

  test('without --require-approval the production environment is simply created, open', () => {
    const p = plan(setup(), freshState);
    expect(p.prodEnvironment.action).toBe('create');
    expect(p.prodEnvironment.detail).toMatch(/no required reviewers/);
  });

  test('the default URL is derived from the account subdomain, and blocked until there is one', () => {
    const fresh = plan(setup(), { ...freshState, workersSubdomain: 'team' });
    expect(fresh.defaultUrl.action).toBe('create');
    expect(fresh.defaultUrl.detail).toContain('https://acme-site.team.workers.dev');
    expect(plan(setup(), freshState).defaultUrl.action).toBe('deferred');
    const stale = plan(setup(), { ...doneState, defaultUrl: 'https://old.team.workers.dev' });
    expect(stale.defaultUrl.action).toBe('update');
  });

  test('the CI token is blocked without a bootstrap token, and names both ways out', () => {
    const state: HostingState = {
      ...doneState,
      secretsPresent: ['CLOUDFLARE_ACCOUNT_ID'],
    };
    const p = plan(setup(), state);
    expect(p.secrets['CLOUDFLARE_API_TOKEN']?.action).toBe('blocked');
    expect(p.secrets['CLOUDFLARE_API_TOKEN']?.detail).toMatch(/VITOPS_CF_BOOTSTRAP_TOKEN/);
    expect(p.secrets['CLOUDFLARE_API_TOKEN']?.detail).toMatch(/dash\.cloudflare\.com/);
  });

  test('with a bootstrap token the CI token is minted, not blocked', () => {
    const p = plan(setup(), {
      ...doneState,
      secretsPresent: ['CLOUDFLARE_ACCOUNT_ID'],
      bootstrapToken: true,
    });
    expect(p.secrets['CLOUDFLARE_API_TOKEN']?.action).toBe('create');
  });

  test('deferredSteps lists a step that waits on a later fact, apart from blocked ones', () => {
    const p = plan(setup(), { ...doneState, workersSubdomain: undefined, defaultUrl: undefined });
    expect(deferredSteps(p).map((d) => d.name)).toContain('defaultUrl');
    expect(blockedSteps(p).map((d) => d.name)).not.toContain('defaultUrl');
  });

  test('secrets are blocked until the repo exists — never silently skipped as if already set', () => {
    const p = plan(setup(), freshState);
    for (const s of Object.values(p.secrets)) expect(s.action).toBe('blocked');
  });

  test('a node platform skips D1/R2 with a reason, and is never itself destructive', () => {
    const p = plan(setup({ platform: 'node', resources: false }), freshState);
    expect(p.d1.action).toBe('skip');
    expect(p.r2.action).toBe('skip');
  });

  test('no step is ever "update" or "create" against an already-true desired state (never destructive, never redundant)', () => {
    const p = plan(setup(), doneState);
    const actions = [
      p.repo,
      p.branches,
      p.defaultBranch,
      p.d1,
      p.r2,
      p.defaultUrl,
      ...Object.values(p.secrets),
    ].map((s) => s.action);
    expect(actions.every((a) => a === 'skip')).toBe(true);
  });
});

describe('domain consistency', () => {
  test('workers.dev phase with no noindex is blocked — a workers.dev URL is indexable', () => {
    const state: DomainState = { wranglerDev: true };
    const step = planDomainConsistency(state);
    expect(step.action).toBe('blocked');
    expect(step.detail).toMatch(/indexable/);
  });

  test('workers.dev phase, correctly noindexed, skips', () => {
    const state: DomainState = { wranglerDev: true, robots: 'noindex,nofollow' };
    expect(planDomainConsistency(state).action).toBe('skip');
  });

  test('a custom domain whose canonical does not match is blocked', () => {
    const state: DomainState = {
      wranglerDev: false,
      customDomain: 'acme.example',
      canonical: 'https://old-domain.example',
    };
    const step = planDomainConsistency(state);
    expect(step.action).toBe('blocked');
    expect(step.detail).toMatch(/canonical/);
  });

  test('a custom domain still marked noindex after cutover is blocked', () => {
    const state: DomainState = {
      wranglerDev: false,
      customDomain: 'acme.example',
      canonical: 'https://acme.example',
      robots: 'noindex,nofollow',
    };
    const step = planDomainConsistency(state);
    expect(step.action).toBe('blocked');
    expect(step.detail).toMatch(/noindex/);
  });

  test('a consistent cutover skips', () => {
    const state: DomainState = {
      wranglerDev: false,
      customDomain: 'acme.example',
      canonical: 'https://acme.example',
      robots: 'index,follow',
    };
    expect(planDomainConsistency(state).action).toBe('skip');
  });
});

describe('dev-main flow (static template, older sites)', () => {
  const legacy = (patch: Partial<HostingSetup> = {}) => setup({ flow: 'dev-main', ...patch });

  test('wants main + dev, makes dev default, creates an open dev environment, -dev resources', () => {
    const p = plan(legacy(), freshState);
    expect(p.branches.detail).toBe('push main + dev');
    expect(p.defaultBranch.detail).toContain('dev');
    expect(p.devEnvironment.action).toBe('create');
    expect(p.d1.detail).toContain('"acme-site-dev"');
    expect(p.r2.detail).toContain('"acme-site-media-dev"');
    expect(p.defaultUrl.action).toBe('skip');
    expect(Object.keys(p.secrets)).toContain('DEV_D1_ID');
  });

  test('prod-first has no dev environment and no DEV_D1_ID', () => {
    const p = plan(setup(), freshState);
    expect(p.devEnvironment.action).toBe('skip');
    expect(Object.keys(p.secrets)).not.toContain('DEV_D1_ID');
  });
});
