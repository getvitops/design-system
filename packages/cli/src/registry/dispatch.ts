/**
 * The one place argv becomes a command call.
 *
 * Every command, every alias and every group's help comes from the registry, so `--help`, the
 * unknown-command message and the docs-site CLI page cannot drift from what actually runs.
 */
import { parseArgs } from 'node:util';
import * as z from '@zod/mini';
import { applyFallbacks, argsOf, flagInfo, parseArgsOptions } from './flags.ts';
import { renderCommandHelp, renderGroupHelp, renderTopHelp, registryJson } from './help.ts';
import type { Alias, Command, Group } from './types.ts';

export interface Registry {
  commands: readonly Command[];
  groups: readonly Group[];
}

export interface Match {
  command: Command;
  /** The words of argv the match consumed. */
  consumed: number;
  alias?: Alias;
}

/** The leading words of argv that name a command (everything before the first flag). */
function words(argv: string[]): string[] {
  const out: string[] = [];
  for (const a of argv) {
    if (a.startsWith('-')) break;
    out.push(a);
  }
  return out;
}

const startsWith = (w: string[], path: string[]) =>
  path.length <= w.length && path.every((p, i) => w[i] === p);

/** The longest command path, or alias path, that argv starts with. */
export function resolveCommand(registry: Registry, argv: string[]): Match | undefined {
  const w = words(argv);
  let best: Match | undefined;
  for (const command of registry.commands) {
    if (startsWith(w, command.path) && command.path.length > (best?.consumed ?? 0))
      best = { command, consumed: command.path.length };
    for (const alias of command.aliases ?? [])
      if (startsWith(w, alias.path) && alias.path.length > (best?.consumed ?? 0))
        best = { command, consumed: alias.path.length, alias };
  }
  return best;
}

export class UsageError extends Error {
  code = 'INVALID_ARGUMENT';
}

/** Parse and validate argv for one command. Throws `UsageError` with a `[CODE]`-style message. */
export function parseFor(command: Command, argv: string[], env = process.env) {
  const flags = flagInfo(command.flags ?? {});
  let parsed: ReturnType<typeof parseArgs>;
  try {
    parsed = parseArgs({
      args: argv,
      options: parseArgsOptions(flags),
      allowPositionals: Boolean(command.positionals?.length),
      strict: true,
    });
  } catch (err) {
    throw new UsageError((err as Error).message);
  }
  const values = { ...parsed.values } as Record<string, unknown>;
  applyFallbacks(values, flags, env);
  const result = z.object(command.flags ?? {}).safeParse(values);
  if (!result.success) {
    const issue = result.error.issues[0]!;
    const name = String(issue.path[0] ?? '');
    const info = flags.find((fl) => fl.name === name);
    const detail = info?.enum
      ? `expected one of ${info.enum.join(', ')}`
      : issue.message.toLowerCase();
    throw new UsageError(`--${name}: ${detail}`);
  }
  const max = command.positionals?.some((p) => p.variadic)
    ? Infinity
    : (command.positionals?.length ?? 0);
  if (parsed.positionals.length > max)
    throw new UsageError(`unexpected argument "${parsed.positionals[max]}"`);
  return argsOf(result.data as Record<string, unknown>, parsed.positionals);
}

const fullName = (path: string[]) => `vitops ${path.join(' ')}`;

export const wantsHelp = (argv: string[]): boolean =>
  argv.includes('-h') || argv.includes('--help');

export async function dispatch(registry: Registry, rawArgv: string[]): Promise<void> {
  // `--dry-run` is the spelling most people reach for; the flag is `--dry`.
  const argv = rawArgv.map((a) => (a === '--dry-run' ? '--dry' : a));
  const json = argv.includes('--json');
  const all = argv.includes('--all');

  if (argv.length === 0 || argv[0] === 'help' || (argv[0]!.startsWith('-') && wantsHelp(argv))) {
    console.log(
      json ? JSON.stringify(registryJson(registry), null, 2) : renderTopHelp(registry, { all }),
    );
    return;
  }

  const match = resolveCommand(registry, argv);
  const w = words(argv);
  // A group (`vitops crm`) when nothing longer matched it.
  const group = registry.groups
    .filter((g) => startsWith(w, g.path))
    .sort((a, b) => b.path.length - a.path.length)[0];
  if (!match || (group && group.path.length > match.consumed)) {
    if (group && (w.length === group.path.length || wantsHelp(argv))) {
      console.log(renderGroupHelp(registry, group, { all }));
      return;
    }
    const near = group ? fullName(group.path) : 'vitops';
    console.error(`✖ [UNKNOWN_COMMAND] "${fullName(w)}" is not a command. Try: ${near} --help`);
    process.exit(1);
  }

  const { command, alias } = match;
  if (alias?.removeIn && !alias.quiet)
    console.error(
      `! "${fullName(alias.path)}" is deprecated and is removed in ${alias.removeIn}: use "${fullName(command.path)}${alias.argv?.length ? ` ${alias.argv.join(' ')}` : ''}".`,
    );
  const rest = [...(alias?.argv ?? []), ...argv.slice(match.consumed)];

  if (wantsHelp(rest)) {
    console.log(
      json
        ? JSON.stringify(registryJson({ commands: [command], groups: [] }).commands[0], null, 2)
        : renderCommandHelp(command),
    );
    return;
  }

  let args;
  try {
    args = parseFor(command, rest);
  } catch (err) {
    if (err instanceof UsageError) {
      console.error(`✖ [${err.code}] ${fullName(command.path)}: ${err.message}`);
      console.error(`  Try: ${fullName(command.path)} --help`);
      process.exit(1);
    }
    throw err;
  }
  await command.run(args);
}
