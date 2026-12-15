/**
 * Every skill an agent loads names commands and paths it will act on. A command that no longer
 * exists (or only as a deprecated alias), or a path that exists only in the toolkit's own repo,
 * sends an agent somewhere that fails. This reads every shipped skill and holds both to the truth.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vite-plus/test';
import { TOPICS } from './agents.ts';
import { registry } from './registry/commands.ts';
import { resolveCommand } from './registry/dispatch.ts';
import { DOC_LOOKUPS } from './docs-lookup.ts';

const ROOT = new URL('../../../', import.meta.url).pathname;

/** Every directory that ships skills to a site. */
const SKILL_ROOTS = [
  'packages/skills/skills',
  'packages/emdash/skills',
  'packages/cli/skill',
  'packages/create/templates/emdash/.agents/skills',
  'packages/create/templates/static/.agents/skills',
];

function markdown(dir: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...markdown(p));
    else if (name.endsWith('.md')) out.push(p);
  }
  return out;
}

const files = SKILL_ROOTS.flatMap((r) => markdown(join(ROOT, r)));
const groups = new Set(registry.groups.map((g) => g.path.join(' ')));

describe.each(files.map((f) => [f.slice(ROOT.length), f]))('%s', (_rel, file) => {
  const text = readFileSync(file, 'utf8');

  it('names only commands that exist, in their current spelling', () => {
    // `vitops <words>` inside backticks, stopping at a flag, a placeholder or the closing tick.
    for (const m of text.matchAll(/`(?:vp exec |pnpm exec |npx )?vitops((?: [a-z][a-z-]*)+)/g)) {
      const words = m[1]!.trim().split(' ');
      const match = resolveCommand(registry, words);
      if (!match) {
        expect(groups.has(words.join(' ')), `\`vitops ${words.join(' ')}\` is not a command`).toBe(
          true,
        );
        continue;
      }
      expect(
        match.alias?.removeIn,
        `\`vitops ${words.join(' ')}\` is deprecated: write \`vitops ${match.command.path.join(' ')}\``,
      ).toBeUndefined();
      if (match.command.path.join(' ') === 'docs' && words[1]) {
        const topic = words[1];
        expect(
          topic in TOPICS || topic in DOC_LOOKUPS,
          `\`vitops docs ${topic}\` is not a topic`,
        ).toBe(true);
      }
    }
  });

  it('points at no path that exists only in the toolkit repo', () => {
    expect(text).not.toMatch(
      /(?<![\w@/-])(?:packages\/(?:core|generator|cli|utils|astro|emdash|create|skills|config)\/|internals\/|site\/e2e\/|lib\/build-theme)/,
    );
  });
});
