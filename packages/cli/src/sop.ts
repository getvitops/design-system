/**
 * The client-onboarding SOP, as data: every stage and step of `SETUP.html`, with its stable id, the
 * commands it runs and whether a person has to do it.
 *
 * This is the one list. `SETUP.html` (the checklist people tick, whose progress is keyed by these
 * ids, so an id never changes once shipped) and `vitops setup` (the orchestrator, whose steps come
 * from the registry) are both held to it by `sop.test.ts`: a step added to one without the other
 * fails the build instead of leaving the checklist and the command describing different
 * onboardings.
 */

export interface SopStep {
  /** `data-sop` in SETUP.html. Stable: progress is stored under it. */
  id: string;
  /** `vitops` commands the step runs, as registry paths. None: a person does it. */
  commands?: string[];
  /** The `vitops setup` step that performs it, when there is one. */
  orchestrated?: string;
}

export interface SopStage {
  /** `data-sop-stage` in SETUP.html. */
  id: string;
  title: string;
  steps: SopStep[];
}

export const SOP: readonly SopStage[] = [
  {
    id: 'host',
    title: 'Choose the host',
    steps: [{ id: 'host.setup-all', commands: ['setup'] }, { id: 'host.decide' }],
  },
  {
    id: 'repo',
    title: 'GitHub repo + branch policy',
    steps: [
      { id: 'repo.plan', commands: ['repo setup'] },
      { id: 'repo.run', commands: ['repo setup'], orchestrated: 'repo' },
      { id: 'repo.verify' },
    ],
  },
  {
    id: 'hosting',
    title: 'Hosting resources',
    steps: [
      { id: 'hosting.plan', commands: ['hosting setup'] },
      { id: 'hosting.run', commands: ['hosting setup'], orchestrated: 'hosting' },
      { id: 'hosting.token' },
      { id: 'hosting.emdash-fingerprint' },
      { id: 'hosting.design-system-editor-token' },
      { id: 'hosting.content-in-prod' },
      { id: 'hosting.refresh-dev' },
      { id: 'hosting.emdash-tokens' },
      { id: 'hosting.magic-link' },
      { id: 'hosting.preview-secret' },
    ],
  },
  {
    id: 'domain',
    title: 'Domain strategy',
    steps: [
      { id: 'domain.workersdev.leave' },
      { id: 'domain.workersdev.url' },
      { id: 'domain.workersdev.noindex' },
      { id: 'domain.cutover.ttl' },
      { id: 'domain.cutover.plan', commands: ['domain setup'], orchestrated: 'domain' },
      { id: 'domain.cutover.uncomment' },
      { id: 'domain.cutover.config' },
      { id: 'domain.cutover.redirects', commands: ['domain setup'] },
      { id: 'domain.cutover.notify', commands: ['robots', 'search notify'] },
    ],
  },
  {
    id: 'config',
    title: 'Configuration',
    steps: [{ id: 'config.fill' }, { id: 'config.validate', commands: ['validate'] }],
  },
  {
    id: 'connections',
    title: 'Search Console / GCP / ads',
    steps: [
      { id: 'connections.gcp' },
      { id: 'connections.gbp', commands: ['reviews'] },
      { id: 'connections.search', commands: ['search setup'], orchestrated: 'search' },
      { id: 'connections.ads', commands: ['ads setup'], orchestrated: 'ads' },
      { id: 'connections.turnstile', commands: ['turnstile setup'], orchestrated: 'turnstile' },
      { id: 'connections.email', commands: ['email setup'], orchestrated: 'email' },
      { id: 'connections.crm', commands: ['crm setup', 'crm check'], orchestrated: 'crm' },
      {
        id: 'connections.campaigns',
        commands: ['campaigns setup', 'campaigns check'],
        orchestrated: 'campaigns',
      },
      { id: 'connections.manual' },
    ],
  },
  {
    id: 'legal',
    title: 'Legal',
    steps: [{ id: 'legal.generate', commands: ['legal'] }, { id: 'legal.review' }],
  },
  {
    id: 'launch',
    title: 'Launch gates',
    steps: [
      { id: 'launch.robots', commands: ['robots'] },
      { id: 'launch.canonical' },
      { id: 'launch.favicon' },
      { id: 'launch.lint', commands: ['lint'] },
      { id: 'launch.approve' },
      { id: 'launch.notify', commands: ['search notify'] },
      { id: 'launch.check', commands: ['search notify'] },
    ],
  },
];

/** Every step id, in order. */
export const SOP_IDS: readonly string[] = SOP.flatMap((s) => s.steps.map((st) => st.id));
