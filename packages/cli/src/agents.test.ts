import { generateDocs, defaultConfig, TIER_LADDER } from '@getvitops/generator';
import {
  lstatSync,
  mkdirSync,
  readdirSync,
  mkdtempSync,
  readFileSync,
  readlinkSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vite-plus/test';
// NOTE: never import ./cli.ts here — it dispatches argv on import.
import {
  AGENTS_END,
  AGENTS_START,
  detectStack,
  linkPackagedSkills,
  findSkillTarget,
  GENERATED_MARKER,
  linkSkill,
  renderAgentsBlock,
  SKILL_NAME,
  skillSummary,
  appliesTo,
  isEmdashSite,
  TOPICS,
  upsertAgentsBlock,
} from './agents.ts';

describe('TOPICS', () => {
  it('every topic path exists in the generateDocs bundle (no-drift guard)', () => {
    const paths = new Set(Object.keys(generateDocs(defaultConfig(), '/nonexistent-assets')));
    for (const [name, t] of Object.entries(TOPICS).filter(([, t]) => !t.external))
      expect(paths.has(t.path), `topic "${name}" → ${t.path}`).toBe(true);
  });
});

describe('packaged SKILL.md', () => {
  const skill = readFileSync(new URL('../skill/SKILL.md', import.meta.url), 'utf8');

  it('has valid frontmatter', () => {
    expect(skill.startsWith(`---\nname: ${SKILL_NAME}\n`)).toBe(true);
    expect(skill).toMatch(/^description: Use when /m);
  });

  it('teaches the lookups, which list every topic themselves', () => {
    for (const lookup of ['pattern', 'tokens', 'classes', 'config'])
      expect(skill).toContain(`vitops docs ${lookup}`);
  });

  it('is an exact copy of @getvitops/skills/vitops-design-system (until 10.0 drops it)', () => {
    const source = new URL('../../skills/skills/vitops-design-system/', import.meta.url);
    for (const file of readdirSync(source))
      expect(
        readFileSync(new URL(`../skill/${file}`, import.meta.url), 'utf8'),
        `skill/${file} drifted: copy packages/skills/skills/vitops-design-system/ over packages/cli/skill/`,
      ).toBe(readFileSync(new URL(file, source), 'utf8'));
  });

  it('is not marked as generated (it is static, checked-in source)', () => {
    expect(skill).not.toContain(GENERATED_MARKER);
  });
});

describe('findSkillTarget', () => {
  let tmp: string;
  beforeEach(() => {
    tmp = mkdtempSync(join(tmpdir(), 'vitops-agents-'));
  });
  afterEach(() => rmSync(tmp, { recursive: true, force: true }));

  it('finds the nearest node_modules/@getvitops/cli/skill walking up', () => {
    const skillDir = join(tmp, 'node_modules', '@getvitops', 'cli', 'skill');
    mkdirSync(skillDir, { recursive: true });
    writeFileSync(join(skillDir, 'SKILL.md'), 'x');
    const nested = join(tmp, 'apps', 'web');
    mkdirSync(nested, { recursive: true });
    expect(findSkillTarget(nested)).toBe(skillDir);
    expect(findSkillTarget(tmp)).toBe(skillDir);
  });

  it('returns null when nothing is installed', () => {
    expect(findSkillTarget(tmp)).toBeNull();
  });
});

describe('linkSkill', () => {
  let tmp: string;
  let target: string;
  let linkPath: string;
  beforeEach(() => {
    tmp = mkdtempSync(join(tmpdir(), 'vitops-link-'));
    target = join(tmp, 'node_modules', '@getvitops', 'cli', 'skill');
    mkdirSync(target, { recursive: true });
    writeFileSync(join(target, 'SKILL.md'), 'packaged');
    linkPath = join(tmp, '.claude', 'skills', SKILL_NAME);
  });
  afterEach(() => rmSync(tmp, { recursive: true, force: true }));

  it('creates a relative symlink (and is a no-op when already correct)', () => {
    expect(linkSkill(linkPath, target)).toBeNull();
    expect(readlinkSync(linkPath)).toBe(
      join('..', '..', 'node_modules', '@getvitops', 'cli', 'skill'),
    );
    expect(readFileSync(join(linkPath, 'SKILL.md'), 'utf8')).toBe('packaged');
    expect(linkSkill(linkPath, target)).toBeNull(); // idempotent
  });

  it('replaces a stale symlink', () => {
    mkdirSync(join(tmp, '.claude', 'skills'), { recursive: true });
    symlinkSync(join(tmp, 'elsewhere'), linkPath);
    expect(linkSkill(linkPath, target)).toBeNull();
    expect(readFileSync(join(linkPath, 'SKILL.md'), 'utf8')).toBe('packaged');
  });

  it('migrates an old generated-skill directory (GENERATED marker)', () => {
    mkdirSync(linkPath, { recursive: true });
    writeFileSync(join(linkPath, 'SKILL.md'), `---\nname: x\n---\n${GENERATED_MARKER} -->\nold`);
    mkdirSync(join(linkPath, 'references'), { recursive: true });
    expect(linkSkill(linkPath, target)).toBeNull();
    expect(lstatSync(linkPath).isSymbolicLink()).toBe(true);
    expect(readFileSync(join(linkPath, 'SKILL.md'), 'utf8')).toBe('packaged');
  });

  it('refuses to clobber a foreign real directory', () => {
    mkdirSync(linkPath, { recursive: true });
    writeFileSync(join(linkPath, 'SKILL.md'), 'hand-written user skill');
    const warn = linkSkill(linkPath, target);
    expect(warn).toContain('left');
    expect(lstatSync(linkPath).isSymbolicLink()).toBe(false);
    expect(readFileSync(join(linkPath, 'SKILL.md'), 'utf8')).toBe('hand-written user skill');
  });
});

describe('the managed AGENTS.md block', () => {
  const block = renderAgentsBlock({ config: 'vitops.json', stack: 'emdash' });

  it('states the two rungs for the stack, and lists no skills', () => {
    expect(block.split('\n').length).toBeLessThanOrEqual(10);
    for (const rung of TIER_LADDER.emdash.rungs) expect(block).toContain(rung);
    expect(block).toContain(TIER_LADDER.emdash.rule);
    expect(block).toContain('`vitops.json`');
    expect(block).toContain('vitops docs pattern');
    expect(block).not.toContain('.agents/skills');
    expect(block.startsWith(AGENTS_START)).toBe(true);
    expect(block.endsWith(AGENTS_END)).toBe(true);
  });

  it('never mentions blocks outside an EmDash site', () => {
    for (const stack of ['astro', 'other'] as const) {
      const b = renderAgentsBlock({ config: 'vitops.json', stack });
      expect(b).not.toMatch(/EmDash|vitops_|HTML block/);
      for (const rung of TIER_LADDER[stack].rungs) expect(b).toContain(rung);
    }
  });

  it('goes at the top of an existing file and leaves the rest alone', () => {
    const { text, action } = upsertAgentsBlock('# My notes\n\nKeep this.\n', block);
    expect(action).toBe('added');
    expect(text.startsWith(AGENTS_START)).toBe(true);
    expect(text.endsWith('# My notes\n\nKeep this.\n')).toBe(true);
  });

  it('replaces only its own block, in place, on a later sync', () => {
    const first = upsertAgentsBlock('# Notes\n', block).text;
    const next = renderAgentsBlock({ config: 'company.json', stack: 'astro' });
    const { text, action } = upsertAgentsBlock(first.replace('# Notes', '# Notes edited'), next);
    expect(action).toBe('updated');
    expect(text).toContain('`company.json`');
    expect(text).not.toContain('vitops_');
    expect(text.endsWith('# Notes edited\n')).toBe(true);
    expect(text.match(/vitops:start/g)).toHaveLength(1);
  });

  it('creates the file when there is none', () => {
    expect(upsertAgentsBlock(undefined, block).action).toBe('created');
  });

  it('takes the "when to use it" sentence from a skill description', () => {
    const md =
      '---\nname: x\ndescription: Decide whether a section needs a block. Use before adding one, or when asked to "add a block".\n---\n';
    expect(skillSummary(md)).toBe('Use before adding one, or when asked to "add a block"');
    expect(skillSummary('---\nname: x\ndescription: Just a sentence. More.\n---\n')).toBe(
      'Just a sentence.',
    );
    expect(skillSummary('---\nname: x\n---\n')).toBe('');
  });

  it('shortens a long summary at a clause, never mid-word and never with an ellipsis', () => {
    const md = `---\nname: x\ndescription: Use when adding or changing a pixel, verifying a domain with an ad platform, debugging conversions that arrive unattributed, or showing different numbers.\n---\n`;
    const out = skillSummary(md);
    expect(out.length).toBeLessThanOrEqual(120);
    expect(out).not.toContain('…');
    expect(out.endsWith(',')).toBe(false);
    expect(md).toContain(out);
  });

  it('applies emdash-* skills to EmDash sites only', () => {
    expect(appliesTo('vitops-emdash-pages', false)).toBe(false);
    expect(appliesTo('vitops-emdash-pages', true)).toBe(true);
    expect(appliesTo('vitops-csp', false)).toBe(true);
    expect(appliesTo('setup', false)).toBe(true);
    const dir = mkdtempSync(join(tmpdir(), 'site-'));
    writeFileSync(
      join(dir, 'package.json'),
      JSON.stringify({ dependencies: { emdash: '^1.4.0' } }),
    );
    expect(isEmdashSite(dir)).toBe(true);
    writeFileSync(join(dir, 'package.json'), JSON.stringify({ dependencies: { astro: '^7' } }));
    expect(isEmdashSite(dir)).toBe(false);
    expect(isEmdashSite(join(dir, 'nowhere'))).toBe(false);
    expect(detectStack(dir)).toBe('astro');
    writeFileSync(join(dir, 'package.json'), JSON.stringify({ dependencies: {} }));
    expect(detectStack(dir)).toBe('other');
  });

  it('reads a folded (>-) description', () => {
    const md =
      '---\nname: x\ndescription: >-\n  Teaches agents the design system.\n  Use when styling.\n---\n';
    expect(skillSummary(md)).toBe('Use when styling');
  });
});

describe('linkPackagedSkills', () => {
  const pkgSkill = (root: string, pkg: string, name: string) => {
    const dir = join(root, 'node_modules', '@getvitops', pkg, 'skills', name);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'SKILL.md'), `---\nname: ${name}\ndescription: x\n---\n`);
  };

  it('links by package, keeps EmDash skills off other stacks, and prunes dead links', () => {
    const site = mkdtempSync(join(tmpdir(), 'site-'));
    writeFileSync(join(site, 'package.json'), JSON.stringify({ dependencies: { astro: '^7' } }));
    pkgSkill(site, 'skills', 'vitops-csp');
    pkgSkill(site, 'emdash', 'vitops-emdash-pages');
    const cli = join(site, 'node_modules', '@getvitops', 'cli', 'skill');
    mkdirSync(cli, { recursive: true });
    writeFileSync(join(cli, 'SKILL.md'), '---\nname: vitops-design-system\n---\n');
    // A link left by an older version, pointing at a skill that has since moved.
    mkdirSync(join(site, '.agents', 'skills'), { recursive: true });
    symlinkSync(
      '../../node_modules/@getvitops/skills/skills/emdash-building-pages',
      join(site, '.agents', 'skills', 'emdash-building-pages'),
    );

    const astro = linkPackagedSkills(site);
    expect(astro.linked.sort()).toEqual(['vitops-csp', 'vitops-design-system']);
    expect(astro.pruned).toEqual(['.agents/skills/emdash-building-pages']);
    expect(readlinkSync(join(site, '.claude', 'skills', 'vitops-csp'))).toContain(
      'node_modules/@getvitops/skills/skills/vitops-csp',
    );

    writeFileSync(join(site, 'package.json'), JSON.stringify({ dependencies: { emdash: '^1' } }));
    expect(linkPackagedSkills(site).linked).toContain('vitops-emdash-pages');
  });
});
