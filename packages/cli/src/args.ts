/**
 * Small helpers shared by the commands. Argument parsing itself lives in `registry/` (flags are
 * zod/mini schemas; `registry/dispatch.ts` turns argv into them).
 */

/** `(err as Error).message`, named — every `catch` block wants this. */
export function msg(err: unknown): string {
  return (err as Error).message;
}
