/**
 * Help text, rendered from the registry. Nothing here is written by hand except each command's
 * own summary and notes, which live on the command.
 */
import { flagInfo, type FlagInfo } from './flags.ts';
import type { Area, Command, Group } from './types.ts';
import type { Registry } from './dispatch.ts';

const AREAS: Record<Area, string> = {
  build: 'Build',
  content: 'Content and site files',
  onboarding: 'Onboarding (each tool: `setup` creates what is missing, `check` reports drift)',
  agents: 'Agents and reference',
  ci: 'CI plumbing',
};

const usage = (c: Command) =>
  [
    'vitops',
    ...c.path,
    ...(c.positionals ?? []).map((p) =>
      p.optional ? `[${p.name}${p.variadic ? '…' : ''}]` : `<${p.name}${p.variadic ? '…' : ''}>`,
    ),
    ...(c.flags && Object.keys(c.flags).length ? ['[options]'] : []),
  ].join(' ');

function flagLine(fl: FlagInfo): [string, string] {
  const name = `${fl.short ? `-${fl.short}, ` : '    '}--${fl.name}${fl.kind === 'boolean' ? '' : ` ${fl.value ?? '<value>'}`}`;
  const extras: string[] = [];
  if (
    fl.default !== undefined &&
    fl.kind !== 'boolean' &&
    !(Array.isArray(fl.default) && !fl.default.length)
  )
    extras.push(`default: ${JSON.stringify(fl.default).replace(/^"|"$/g, '')}`);
  if (fl.files?.length) extras.push(`default: ${fl.files.join(', else ')}`);
  if (fl.env) extras.push(`env: ${fl.env}`);
  if (fl.kind === 'list') extras.push('repeatable');
  return [name, `${fl.description}${extras.length ? ` (${extras.join('; ')})` : ''}`];
}

function columns(rows: [string, string][], indent = 2): string {
  const width = Math.min(34, Math.max(...rows.map(([a]) => a.length)) + 2);
  return rows
    .map(([a, b]) =>
      a.length + 2 > width
        ? `${' '.repeat(indent)}${a}\n${' '.repeat(indent + width)}${b}`
        : `${' '.repeat(indent)}${a.padEnd(width)}${b}`,
    )
    .join('\n');
}

export function renderCommandHelp(c: Command): string {
  const parts = [`${usage(c)}\n\n  ${c.summary}`];
  if (c.positionals?.length)
    parts.push(
      'Arguments:\n' +
        columns(
          c.positionals.map((p) => [p.name, p.description + (p.optional ? ' (optional)' : '')]),
        ),
    );
  const flags = flagInfo(c.flags ?? {}).filter((fl) => !fl.hidden);
  if (flags.length) parts.push('Options:\n' + columns(flags.map(flagLine)));
  if (c.notes) parts.push(c.notes.replace(/^/gm, '  '));
  const old = (c.aliases ?? []).filter((a) => a.removeIn);
  if (old.length)
    parts.push(
      'Deprecated spellings:\n' +
        old.map((a) => `  vitops ${a.path.join(' ')} (removed in ${a.removeIn})`).join('\n'),
    );
  return parts.join('\n\n') + '\n';
}

const visible = (c: Command, all: boolean) => all || c.audience !== 'ci';

export function renderGroupHelp(registry: Registry, g: Group, o: { all?: boolean } = {}): string {
  const subs = registry.commands.filter(
    (c) =>
      c.path.length > g.path.length &&
      g.path.every((p, i) => c.path[i] === p) &&
      visible(c, Boolean(o.all)),
  );
  const parts = [`vitops ${g.path.join(' ')} — ${g.summary}`];
  parts.push(columns(subs.map((c) => [usage(c), c.summary])));
  if (g.notes) parts.push(g.notes.replace(/^/gm, '  '));
  parts.push(`Run \`vitops ${g.path.join(' ')} <subcommand> --help\` for its options.`);
  return parts.join('\n\n') + '\n';
}

export function renderTopHelp(registry: Registry, o: { all?: boolean } = {}): string {
  const all = Boolean(o.all);
  const parts = [
    'vitops — the Vitops toolchain: design-system output, site files, onboarding and agent reference',
    'Anywhere a command takes --input, a design-system.json and the site config that embeds one\n' +
      '(vitops.json) are told apart by shape.',
  ];
  // One line per top-level command or group: a group's subcommands are on its own help page.
  for (const area of Object.keys(AREAS) as Area[]) {
    const rows: [string, string][] = [
      ...registry.commands
        .filter((c) => c.path.length === 1 && c.area === area && visible(c, all))
        .map((c): [string, string] => [usage(c), c.summary]),
      ...registry.groups
        .filter(
          (g) =>
            g.path.length === 1 &&
            g.area === area &&
            registry.commands.some((c) => c.path[0] === g.path[0] && visible(c, all)),
        )
        .map((g): [string, string] => [`vitops ${g.path[0]} <command>`, g.summary]),
    ];
    if (!rows.length) continue;
    parts.push(`${AREAS[area]}:\n${columns(rows)}`);
  }
  parts.push(
    'Common:\n' +
      columns([
        ['-h, --help', 'Help for any command or group'],
        ['--help --json', 'The same, as JSON Schema, for agents'],
        ['--all', 'Include CI plumbing in help'],
        ['--dry-run', 'Same as --dry, on every command that takes it'],
      ]),
  );
  return parts.join('\n\n') + '\n';
}

/** The whole registry as data: what `vitops --help --json` prints. */
export function registryJson(registry: Registry) {
  return {
    commands: registry.commands.map((c) => ({
      command: `vitops ${c.path.join(' ')}`,
      summary: c.summary,
      area: c.area,
      audience: c.audience,
      positionals: c.positionals ?? [],
      flags: flagInfo(c.flags ?? {}).filter((fl) => !fl.hidden),
      aliases: (c.aliases ?? []).map((a) => ({
        command: `vitops ${a.path.join(' ')}`,
        ...(a.removeIn ? { removeIn: a.removeIn } : {}),
      })),
      ...(c.notes ? { notes: c.notes } : {}),
    })),
    groups: registry.groups.map((g) => ({
      group: `vitops ${g.path.join(' ')}`,
      summary: g.summary,
    })),
  };
}
