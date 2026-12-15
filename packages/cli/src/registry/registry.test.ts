import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { orchestratedSteps, registry } from './commands.ts';
import { parseFor, resolveCommand, UsageError } from './dispatch.ts';
import { argsFor, flagInfo } from './flags.ts';
import { registryJson, renderCommandHelp, renderGroupHelp, renderTopHelp } from './help.ts';

const byPath = (path: string) => registry.commands.find((c) => c.path.join(' ') === path)!;

describe('registry', () => {
  it('has one command per path, and no alias shadows a command', () => {
    const paths = registry.commands.map((c) => c.path.join(' '));
    expect(new Set(paths).size).toBe(paths.length);
    const aliases = registry.commands.flatMap((c) =>
      (c.aliases ?? []).map((a) => a.path.join(' ')),
    );
    for (const a of aliases) expect(paths).not.toContain(a);
    expect(new Set(aliases).size).toBe(aliases.length);
  });

  it('gives every subcommand a group, so `vitops <noun>` lists it', () => {
    const groups = new Set(registry.groups.map((g) => g.path.join(' ')));
    for (const c of registry.commands.filter((c) => c.path.length > 1))
      expect(groups, c.path.join(' ')).toContain(c.path.slice(0, -1).join(' '));
  });

  it('gives every setup step a check command that exists', () => {
    for (const c of registry.commands.filter((c) => c.setupStep)) {
      const check = (c.setupStep!.check ?? [c.path[0]!, 'check']).filter((w) => !w.startsWith('-'));
      expect(
        registry.commands.some((t) => t.path.join(' ') === check.join(' ')),
        check.join(' '),
      ).toBe(true);
    }
  });

  it('renders help for every command and group, and lists every top-level name', () => {
    for (const c of registry.commands) expect(renderCommandHelp(c)).toContain(c.summary);
    for (const g of registry.groups) expect(renderGroupHelp(registry, g)).toContain(g.summary);
    const top = renderTopHelp(registry, { all: true });
    for (const c of registry.commands.filter((c) => c.path.length === 1))
      expect(top).toContain(`vitops ${c.path[0]}`);
    for (const g of registry.groups.filter((g) => g.path.length === 1))
      expect(top).toContain(`vitops ${g.path[0]} <command>`);
  });

  it('hides CI plumbing from default help', () => {
    const top = renderTopHelp(registry);
    const db = registry.groups.find((g) => g.path.join(' ') === 'emdash')!;
    expect(renderGroupHelp(registry, db)).not.toContain('db copy');
    expect(renderGroupHelp(registry, db, { all: true })).toContain('db copy');
    expect(top).toContain('vitops emdash <command>');
  });

  it('serializes to JSON with flags and deprecated aliases', () => {
    const json = registryJson(registry);
    const crm = json.commands.find((c) => c.command === 'vitops crm setup')!;
    expect(crm.flags.map((f) => f.name)).toContain('provider');
    expect(crm.aliases).toContainEqual({ command: 'vitops setup crm', removeIn: '10.0.0' });
  });
});

describe('resolveCommand', () => {
  it('takes the longest match, aliases included', () => {
    expect(resolveCommand(registry, ['crm', 'setup', '--dry'])?.command.path).toEqual([
      'crm',
      'setup',
    ]);
    const old = resolveCommand(registry, ['setup', 'crm'])!;
    expect(old.command.path).toEqual(['crm', 'setup']);
    expect(old.alias?.removeIn).toBe('10.0.0');
    expect(resolveCommand(registry, ['setup', '--dry'])?.command.path).toEqual(['setup']);
    expect(resolveCommand(registry, ['emdash', 'db', 'guard-stage'])?.alias?.argv).toEqual([
      '--target',
      'stage',
    ]);
  });

  it('keeps `agents sync` as a permanent synonym', () => {
    const m = resolveCommand(registry, ['agents', 'sync'])!;
    expect(m.command.path).toEqual(['agents']);
    expect(m.alias?.removeIn).toBeUndefined();
  });
});

describe('parseFor', () => {
  it('applies defaults and closed lists', () => {
    const a = parseFor(byPath('legal'), [], {});
    expect(a.str('format')).toBe('md');
    expect(a.str('input')).toBe('vitops.json');
    expect(a.list('doc')).toEqual([]);
    expect(() => parseFor(byPath('legal'), ['--format', 'pdf'], {})).toThrow(
      /--format: expected one of md, html, portable-text/,
    );
  });

  it('rejects an unknown flag and a surplus positional', () => {
    expect(() => parseFor(byPath('robots'), ['--nope'], {})).toThrow(UsageError);
    expect(() => parseFor(byPath('robots'), ['extra'], {})).toThrow(UsageError);
    expect(() => parseFor(byPath('validate'), ['a.json', 'b.json'], {})).toThrow(
      /unexpected argument "b.json"/,
    );
  });

  it('reads --site-env from VITOPS_SITE_ENV when absent', () => {
    expect(parseFor(byPath('robots'), [], { VITOPS_SITE_ENV: 'stage' }).str('site-env')).toBe(
      'stage',
    );
    expect(
      parseFor(byPath('robots'), ['--site-env', 'dev'], { VITOPS_SITE_ENV: 'stage' }).str(
        'site-env',
      ),
    ).toBe('dev');
  });

  it('accepts a repeatable flag and variadic positionals', () => {
    const a = parseFor(byPath('legal'), ['-d', 'privacy', '--doc', 'terms'], {});
    expect(a.list('doc')).toEqual(['privacy', 'terms']);
    expect(parseFor(byPath('lint'), ['a.astro', 'b.astro'], {}).positionals).toEqual([
      'a.astro',
      'b.astro',
    ]);
  });
});

describe('flags', () => {
  it('derives parseArgs kinds from the zod schemas', () => {
    const info = flagInfo(byPath('legal').flags!);
    expect(info.find((f) => f.name === 'doc')?.kind).toBe('list');
    expect(info.find((f) => f.name === 'format')?.enum).toEqual(['md', 'html', 'portable-text']);
    expect(info.find((f) => f.name === 'input')?.short).toBe('i');
  });
});

describe('orchestratedSteps', () => {
  const cwd = process.cwd();
  afterEach(() => process.chdir(cwd));

  it('runs every declared step in order, skipping tools the config does not use', () => {
    const dir = mkdtempSync(join(tmpdir(), 'vitops-steps-'));
    writeFileSync(
      join(dir, 'vitops.json'),
      JSON.stringify({ site: { crm: { provider: 'hubspot' } } }),
    );
    process.chdir(dir);
    const setup = byPath('setup');
    const steps = orchestratedSteps(argsFor(setup.flags!, { dry: true }));
    expect(steps.map((s) => s.name)).toEqual([
      'repo',
      'hosting',
      'turnstile',
      'email',
      'crm',
      'campaigns',
      'search',
      'ads',
      'domain',
    ]);
    const crm = steps.find((s) => s.name === 'crm')!;
    expect(crm.skip).toBeUndefined();
    expect(crm.argv).toEqual([
      'crm',
      'setup',
      '--input',
      'vitops.json',
      '--site-env',
      'production',
      '--dry',
    ]);
    expect(steps.find((s) => s.name === 'ads')!.skip).toMatch(/no site.ads/);
    // repo setup takes no config: nothing is forwarded but its own flags.
    expect(steps[0]!.argv).toEqual(['repo', 'setup', '--dry', '--platform', 'cloudflare']);
  });

  it('runs each step’s check with --check', () => {
    const dir = mkdtempSync(join(tmpdir(), 'vitops-steps-'));
    writeFileSync(join(dir, 'vitops.json'), '{}');
    process.chdir(dir);
    const steps = orchestratedSteps(argsFor(byPath('setup').flags!, { check: true }));
    expect(steps.find((s) => s.name === 'email')!.argv.slice(0, 3)).toEqual([
      'email',
      'check',
      '--strict',
    ]);
    expect(steps.find((s) => s.name === 'repo')!.argv).toEqual(['repo', 'check']);
  });
});
