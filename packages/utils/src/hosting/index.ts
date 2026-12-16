/**
 * `vitops repo setup|hosting` — GitHub repo/branch policy and Cloudflare dev
 * resources for a scaffolded project.
 *
 * A separate subpath (`@getvitops/utils/hosting`), matching `./onboarding` and
 * `./ads`: this shells out to `wrangler`/`gh`, so a consumer importing the content
 * helpers shouldn't pull that in.
 *
 * The layering is the point. `plan.ts` decides everything and touches nothing;
 * `wrangler.ts` and `github.ts` execute a plan and decide nothing.
 */
export {
  blockedSteps,
  deferredSteps,
  formatPlan,
  formatSummary,
  hasDrift,
  plan,
  planDomainConsistency,
} from './plan.ts';
export type { HostingPlan, HostingResult, StepAction, StepPlan } from './plan.ts';

export { fetchWorkersSubdomain } from './cloudflare.ts';
export {
  accountTokens,
  BOOTSTRAP_HINT,
  listPermissionGroups,
  mintToken,
  planToken,
  revokeToken,
  TOKEN_REQUIREMENTS,
  USER_TOKENS,
} from './cf-token.ts';
export type {
  Bootstrap,
  MintedToken,
  PermissionGroup,
  TokenFacts,
  TokenPlan,
  TokenPolicy,
  TokenBase,
  TokenPurpose,
} from './cf-token.ts';
export {
  listWorkerSecretNames,
  putWorkerSecret,
  putWorkerSecrets,
  workerNames,
} from './worker-secrets.ts';
export type { SecretWrite } from './worker-secrets.ts';
export {
  patchCampaigns,
  patchCrm,
  patchDefaultUrl,
  patchEmailFrom,
  setDatabaseId,
} from './config-patch.ts';
export { STAGE_SUFFIX, stageWranglerConfig } from './stage-config.ts';
export {
  patchStageEnvironment,
  planStage,
  STAGE_WORKFLOW_FILES,
  STAGE_WORKFLOWS,
  stageUrlFor,
} from './stage.ts';
export type { StagePlan, StageSetup, StageState } from './stage.ts';

export type { DomainState, HostingSetup, HostingState } from './types.ts';

export {
  assertSafeTarget,
  copyD1,
  devDatabaseName,
  dropStatements,
  dumpDatabase,
  importDump,
  parseBindingNames,
  planD1Copy,
  rehearseDatabaseName,
  rewriteDbBinding,
  SITE_URL_OPTIONS,
  siteUrlSql,
  stageDatabaseName,
  tooBigStatements,
} from './d1-copy.ts';
export {
  changedContentSql,
  COLLECTION_TABLES_QUERY,
  evaluateGuard,
  MARKER_QUERY,
  MARKER_WRITE_SQL,
} from './sync-dev.ts';
export type { GuardDecision, GuardInput } from './sync-dev.ts';
export type { CopyGuardInput, CopyIO, CopyPlan, CopyResult, CopyTargetKind } from './d1-copy.ts';

export {
  createD1,
  createR2Bucket,
  findD1,
  findR2Bucket,
  realExec,
  wranglerWhoami,
} from './wrangler.ts';
export type { ExecImpl, ExecResult } from './wrangler.ts';

export {
  adminCollaboratorIds,
  branches,
  createDevEnvironment,
  createEnvironment,
  createProdEnvironment,
  createRepo,
  defaultBranch,
  environments,
  ghAuthed,
  mainProtected,
  originRemote,
  protectMain,
  pushBranches,
  repoNwo,
  secretsPresent,
  setDefaultBranch,
  setSecret,
} from './github.ts';
export {
  CANONICAL_RULE_DESCRIPTION,
  CANONICAL_RULE_REF,
  canonicalHosts,
  canonicalRedirectRule,
  currentCanonical,
  formatCanonical,
  isHostname,
  planCanonical,
  rankingWarning,
  ruleTargetHost,
} from './canonical.ts';
export type {
  CanonicalFacts,
  CanonicalHosts,
  CanonicalPlan,
  HostProbe,
  LiveRule,
  RedirectRule,
  RuleOp,
} from './canonical.ts';
export {
  addRedirectRule,
  createPlaceholderRecord,
  createRedirectRuleset,
  findZoneForHost,
  getRedirectRuleset,
  listRecords,
  probeHosts,
  updateRedirectRule,
} from './redirect-rules.ts';
export type { ZoneFacts } from './redirect-rules.ts';
