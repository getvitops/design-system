/**
 * The `deferred` outcome as it crosses a process boundary.
 *
 * `vitops setup` runs each step as a child process so one step's failure cannot take down the
 * rest. A step that is only *deferred* (it waits on something that arrives later: the client's zone
 * joining the account, the first deploy) is not a failure, so it must tell the parent apart from
 * one. Run alone it exits 0 and prints; run under `vitops setup` it also appends the release
 * condition to a file the parent owns and exits with `DEFERRED_EXIT`.
 */
import { appendFileSync, readFileSync } from 'node:fs';

/** `EX_TEMPFAIL`: "try again later", which is exactly the meaning. */
export const DEFERRED_EXIT = 75;
const FILE_ENV = 'VITOPS_DEFERRED_FILE';

export interface DeferredNote {
  step: string;
  detail: string;
}

/** Record a deferral. Cheap and silent outside `vitops setup`. */
export function recordDeferred(note: DeferredNote): void {
  const file = process.env[FILE_ENV];
  if (file) appendFileSync(file, `${JSON.stringify(note)}\n`);
}

/** Exit after a run whose only non-success was a deferral: 0 alone, `DEFERRED_EXIT` under `vitops setup`. */
export function exitDeferred(): never {
  process.exit(process.env[FILE_ENV] ? DEFERRED_EXIT : 0);
}

export function readDeferred(file: string): DeferredNote[] {
  try {
    return readFileSync(file, 'utf8')
      .split('\n')
      .filter(Boolean)
      .map((l) => JSON.parse(l) as DeferredNote);
  } catch {
    return [];
  }
}
