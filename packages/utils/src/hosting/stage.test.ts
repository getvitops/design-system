import { describe, expect, it } from 'vite-plus/test';
import {
  patchStageEnvironment,
  planStage,
  STAGE_WORKFLOW_FILES,
  stageUrlFor,
  type StageState,
} from './stage.ts';

const fresh: StageState = {
  d1Present: false,
  r2Present: false,
  workersSubdomain: 'team',
  productionUrl: 'https://www.acme.ca',
  stageConfigured: false,
  workflowsPresent: [],
  environmentPresent: false,
  ghReady: true,
};

describe('stageUrlFor', () => {
  it('names stage.<apex> for a real domain, and nothing for workers.dev', () => {
    expect(stageUrlFor('https://www.acme.ca')).toBe('https://stage.acme.ca');
    expect(stageUrlFor('https://acme.ca/')).toBe('https://stage.acme.ca');
    expect(stageUrlFor('https://acme.team.workers.dev')).toBeUndefined();
    expect(stageUrlFor(undefined)).toBeUndefined();
  });
});

describe('planStage', () => {
  it('a fresh site plans everything and copies into an empty database', () => {
    const p = planStage({ projectName: 'acme' }, fresh);
    expect(p.d1.action).toBe('create');
    expect(p.r2.detail).toContain('acme-media-stage');
    expect(p.config.action).toBe('create');
    expect(p.stageUrl).toBe('https://stage.acme.ca');
    expect(p.stageDefaultUrl).toBe('https://acme-stage.team.workers.dev');
    expect(p.freshDatabase).toBe(true);
    expect(Object.values(p.workflows).every((s) => s.action === 'create')).toBe(true);
    expect(p.environment.action).toBe('create');
  });

  it('is idempotent: a provisioned stage is all skips and is never copied over', () => {
    const p = planStage(
      { projectName: 'acme' },
      {
        ...fresh,
        d1Present: true,
        d1Id: 'x',
        r2Present: true,
        stageConfigured: true,
        workflowsPresent: ['deploy-stage.yml', 'sync-stage.yml'],
        environmentPresent: true,
      },
    );
    expect(p.freshDatabase).toBe(false);
    for (const s of [p.d1, p.r2, p.config, p.environment, ...Object.values(p.workflows)])
      expect(s.action).toBe('skip');
  });

  it('blocks the config step when no stage URL can be derived', () => {
    const p = planStage(
      { projectName: 'acme' },
      { ...fresh, workersSubdomain: undefined, productionUrl: undefined },
    );
    expect(p.config.action).toBe('blocked');
  });

  it('blocks the GitHub environment until a repo exists', () => {
    expect(planStage({ projectName: 'a' }, { ...fresh, ghReady: false }).environment.action).toBe(
      'blocked',
    );
  });
});

describe('patchStageEnvironment', () => {
  it('adds a noindex stage environment and keeps production', () => {
    const raw = { site: { environments: { production: { url: 'https://acme.ca' } } } };
    expect(
      patchStageEnvironment(raw, {
        url: 'https://stage.acme.ca',
        defaultUrl: 'https://acme-stage.team.workers.dev',
      }),
    ).toEqual({
      site: {
        environments: {
          production: { url: 'https://acme.ca' },
          stage: {
            url: 'https://stage.acme.ca',
            defaultUrl: 'https://acme-stage.team.workers.dev',
            robots: 'noindex,nofollow',
          },
        },
      },
    });
  });

  it('uses the workers.dev URL as the target when there is no domain yet', () => {
    const out = patchStageEnvironment({}, { defaultUrl: 'https://a-stage.t.workers.dev' }) as {
      site: { environments: { stage: Record<string, string> } };
    };
    expect(out.site.environments.stage['url']).toBe('https://a-stage.t.workers.dev');
  });
});

describe('stage workflow callers', () => {
  it('are thin callers of the reusable workflows pinned to @v1', () => {
    expect(STAGE_WORKFLOW_FILES['deploy-stage.yml']).toContain('site-deploy-emdash.yml@v1');
    expect(STAGE_WORKFLOW_FILES['deploy-stage.yml']).toContain('site-env: stage');
    expect(STAGE_WORKFLOW_FILES['sync-stage.yml']).toContain('site-sync-stage.yml@v1');
    expect(STAGE_WORKFLOW_FILES['sync-stage.yml']).toContain(
      "mode: ${{ github.event_name == 'schedule' && 'report' || 'sync' }}",
    );
  });
});
