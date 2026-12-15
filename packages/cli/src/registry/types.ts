import type { Args, FlagShape } from './flags.ts';

/** Where a command sits in `vitops --help`. */
export type Area = 'build' | 'content' | 'onboarding' | 'agents' | 'ci';

/** Who runs it. `ci` commands are workflow plumbing and are left out of default help. */
export type Audience = 'human' | 'ci' | 'agent';

export interface Positional {
  name: string;
  description: string;
  optional?: boolean;
  /** Takes every remaining positional. */
  variadic?: boolean;
}

/** Facts in vitops.json a setup step needs before it has anything to do. */
export type SiteFact = 'crm' | 'campaigns' | 'searchConsole' | 'ads';

/**
 * A command's place in `vitops setup`. The orchestrator reads these from the registry, so a tool
 * joins `vitops setup` by declaring a step, not by editing the orchestrator.
 */
export interface SetupStep {
  /** Position in the run; lower runs first. */
  order: number;
  /** Label in the summary. */
  name: string;
  /** Skipped when vitops.json has no such block. */
  requires?: SiteFact;
  /** Extra arguments `vitops setup` passes to this step, from its own flags. */
  argv?: (flags: Args) => string[];
  /** The command `vitops setup --check` runs for this step. Defaults to `<noun> check`. */
  check?: string[];
}

/** Another spelling that reaches this command. */
export interface Alias {
  path: string[];
  /** Arguments put in front of the user's own, to keep the old spelling's behaviour. */
  argv?: string[];
  /** The version that removes it. Absent: a permanent synonym, with no warning. */
  removeIn?: string;
  /**
   * No deprecation line, though it is still removed in `removeIn`: the pinned `@v1` reusable
   * workflows call it, and a client cannot change those, so the warning would be noise in every
   * CI log that nobody reading it can act on. The workflows move at `@v2`.
   */
  quiet?: boolean;
}

export interface Command {
  path: string[];
  summary: string;
  area: Area;
  audience: Audience;
  flags?: FlagShape;
  positionals?: Positional[];
  /** Further help prose, printed under the flags. */
  notes?: string;
  aliases?: Alias[];
  setupStep?: SetupStep;
  run(a: Args): unknown;
}

/** A noun that groups subcommands (`vitops crm`). Its help lists them. */
export interface Group {
  path: string[];
  summary: string;
  area: Area;
  notes?: string;
}
