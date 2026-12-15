/**
 * `vitops docs` lookups: answers to "how do I build X here" and "which variable may I set", rather
 * than whole reference pages. Pure functions over data the caller has already loaded (TIERS, the
 * design manifest, a pattern's CSS, the blocks doc), so the same answers can be served from a
 * Worker later without touching argv or the file system.
 */
import { TIER_LADDER, TIERS, TIER_NAMES, type Stack, type TierEntry } from '@getvitops/generator';

/** Topics that are lookups, not pages. `vitops docs` lists them beside the page topics. */
export const DOC_LOOKUPS: Record<string, { summary: string; arg: string }> = {
  pattern: {
    summary: 'one pattern for this stack: its block or component, classes, HTML and CSS variables',
    arg: '[name]',
  },
  tokens: {
    summary: 'every CSS variable a `style` field may set, with where its value comes from',
    arg: '[prefix]',
  },
};

/** A pattern's override hook: a custom property its CSS reads with a fallback. */
export interface Hook {
  name: string;
  fallback: string;
}

/**
 * The override hooks a hand-written partial exposes: every `var(--x, fallback)` it reads that it
 * does not declare itself. Derived from the CSS rather than listed on the TIERS entry, so a hook
 * added to a partial is documented without a second edit. `--_x` names are private by convention.
 */
export function hooksIn(css: string): Hook[] {
  const declared = new Set([...css.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]!));
  const seen = new Map<string, string>();
  for (const m of css.matchAll(/var\(\s*(--[\w-]+)\s*,\s*([^()]*(?:\([^()]*\)[^()]*)*)\)/g)) {
    const name = m[1]!;
    if (name.startsWith('--_') || declared.has(name) || seen.has(name)) continue;
    seen.set(name, m[2]!.trim());
  }
  return [...seen].map(([name, fallback]) => ({ name, fallback }));
}

/** Which tiers a pattern has, as short labels. */
function tiersOf(e: TierEntry): string[] {
  return [
    e.css.partial || e.css.classes.length || e.css.generated ? 'css' : '',
    e.wc ? 'wc' : '',
    e.astro?.length ? 'astro' : '',
    e.emdash?.length ? 'emdash' : '',
  ].filter(Boolean);
}

/** The first rung's call for one pattern on this stack, or why there is none. */
function firstRung(e: TierEntry, stack: Stack): string {
  if (stack === 'emdash' && e.emdash?.length)
    return `EmDash block ${e.emdash.map((b) => `\`${b}\``).join(', ')}`;
  if ((stack === 'emdash' || stack === 'astro') && e.astro?.length)
    return `Astro ${e.astro.map((x) => `\`${x.component.split('/').pop()}\``).join(', ')}`;
  if (e.wc) return `\`<${e.wc.tag}>\` around its fallback markup`;
  return e.css.classes.length ? `classes \`${e.css.classes[0]}\`` : 'no call (styling hook only)';
}

/**
 * A TIERS `use` line for this stack. The lines are written for every stack at once, so off an
 * EmDash site the sentences about blocks are dropped: they are context a non-EmDash site must not
 * carry.
 */
function useFor(use: string, stack: Stack): string {
  if (stack === 'emdash') return use;
  return use
    .split(/(?<=[.!?])\s+(?=[A-Z`<(])/)
    .filter((sentence) => !/EmDash|vitops_/.test(sentence))
    .join(' ');
}

export interface PatternAnswer {
  name: string;
  stack: Stack;
  tiers: string[];
  use: string;
  call: string;
  blocks: string[];
  astro: { component: string; wraps: string }[];
  wc?: { tag: string; fallback: string; adds: string };
  classes: string[];
  hooks: Hook[];
  html?: string;
  /** EmDash only: why the pattern has no block. */
  noBlock?: string;
}

/** One pattern, for one stack, as data. */
export function patternAnswer(
  name: string,
  stack: Stack,
  hooks: Hook[] = [],
): PatternAnswer | undefined {
  const e = TIERS[name];
  if (!e) return undefined;
  return {
    name,
    stack,
    tiers: tiersOf(e),
    use: useFor(e.use, stack),
    call: firstRung(e, stack),
    blocks: stack === 'emdash' ? (e.emdash ?? []) : [],
    astro: stack === 'other' ? [] : (e.astro ?? []).map((x) => ({ ...x })),
    ...(e.wc ? { wc: { tag: e.wc.tag, fallback: e.wc.fallback, adds: e.wc.adds } } : {}),
    classes: e.css.classes,
    hooks,
    ...(e.html ? { html: e.html } : {}),
    ...(stack === 'emdash' && e.emdashExempt ? { noBlock: e.emdashExempt } : {}),
  };
}

/** One pattern as markdown. `blockDocs` is the blocks doc section for each of its blocks. */
export function renderPattern(p: PatternAnswer, blockDocs: string[] = []): string {
  const out = [`# ${p.name}`, '', `**Write:** ${p.call}.`, '', p.use, ''];
  if (p.blocks.length) {
    out.push('## EmDash block', '');
    out.push(
      ...(blockDocs.length ? blockDocs : p.blocks.map((b) => `\`${b}\``)),
      '',
      'Every block also takes `theme`, `anchor`, `className` (existing classes) and `style`',
      '(the CSS variables below, or `vitops docs tokens`).',
      '',
    );
  }
  if (p.noBlock) out.push(`No EmDash block: ${p.noBlock}.`, '');
  if (p.astro.length) {
    out.push('## Astro component', '');
    for (const a of p.astro)
      out.push(
        `- \`import … from '${a.component}'\`: ${a.wraps === 'wc' ? 'emits the web component itself, with its fallback inside; do not add your own wrapper' : 'emits framework markup; no web component'}`,
      );
    out.push('');
  }
  if (p.wc)
    out.push(
      '## Web component',
      '',
      `\`<${p.wc.tag}>\` (no-JS fallback: ${p.wc.fallback}): ${p.wc.adds}.`,
      '',
    );
  if (p.html) out.push('## In an HTML block', '', '```html', p.html, '```', '');
  if (p.classes.length) out.push('## Classes', '', p.classes.map((c) => `\`${c}\``).join(', '), '');
  if (p.hooks.length) {
    out.push('## CSS variables (set them in `style`)', '');
    for (const h of p.hooks) out.push(`- \`${h.name}\` (default \`${h.fallback}\`)`);
    out.push('');
  }
  return out.join('\n');
}

/** Every pattern, one line each, with the call to make on this stack. */
export function renderPatternList(stack: Stack): string {
  const ladder = TIER_LADDER[stack];
  const lines = [
    `# Patterns (${stack})`,
    '',
    'Page UI, in this order:',
    ...ladder.rungs.map((r, i) => `${i + 1}. ${r}`),
    '',
    'Run `vitops docs pattern <name>` for one pattern in full.',
    '',
  ];
  for (const name of TIER_NAMES) lines.push(`- \`${name}\`: ${firstRung(TIERS[name]!, stack)}`);
  return lines.join('\n') + '\n';
}

export interface TokenAnswer {
  name: string;
  /** Where its value comes from in the config, when the config sets it. */
  configPath?: string;
  /** The pattern whose CSS reads it, for a hand-written hook. */
  pattern?: string;
  fallback?: string;
}

/**
 * Every CSS variable a site may set: the config-backed tokens (the design manifest's reverse index,
 * so the path is where to change it site-wide) and every pattern's hand-written hooks.
 */
export function tokenAnswers(
  reverseIndex: Record<string, string>,
  hooksByPattern: Record<string, Hook[]>,
  prefix = '',
  /** Variables the stylesheet declares with no single config path (the space scale). */
  declared: Iterable<string> = [],
): TokenAnswer[] {
  const want = prefix
    ? (n: string) => n.startsWith(prefix.startsWith('--') ? prefix : `--${prefix}`)
    : () => true;
  const out = new Map<string, TokenAnswer>();
  for (const [name, configPath] of Object.entries(reverseIndex))
    if (want(name)) out.set(name, { name, configPath });
  for (const [pattern, hooks] of Object.entries(hooksByPattern))
    for (const h of hooks)
      if (want(h.name) && !out.has(h.name))
        out.set(h.name, { name: h.name, pattern, fallback: h.fallback });
  for (const name of declared)
    if (want(name) && !name.startsWith('--_') && !out.has(name)) out.set(name, { name });
  return [...out.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export function renderTokens(tokens: TokenAnswer[], prefix = ''): string {
  const lines = [
    `# CSS variables${prefix ? ` starting ${prefix}` : ''}`,
    '',
    'Set one on a block or element with `style` (`--p-card: 2rem`). A name not listed here does',
    'nothing, silently. To change a value for the whole site, edit the config path instead.',
    'Colours: set a role or palette token, never a literal: contrast is checked only on tokens.',
    '',
  ];
  for (const t of tokens)
    lines.push(
      `- \`${t.name}\`${t.configPath ? `: \`${t.configPath}\`` : ''}${t.pattern ? `: hook on \`${t.pattern}\`, default \`${t.fallback}\`` : ''}`,
    );
  if (!tokens.length) lines.push('(none)');
  return lines.join('\n') + '\n';
}

/**
 * The sections of a markdown document whose heading mentions `query`: each heading with its body,
 * up to the next heading of the same or a higher level. How `classes <group>`, `config <path>` and
 * `blocks <type>` narrow a whole page to what was asked.
 */
export function sections(markdown: string, query: string): string[] {
  const lines = markdown.split('\n');
  const q = query.toLowerCase();
  const out: string[] = [];
  for (let i = 0; i < lines.length; i++) {
    const m = /^(#{1,6})\s+(.*)$/.exec(lines[i]!);
    if (!m || !m[2]!.toLowerCase().includes(q)) continue;
    const level = m[1]!.length;
    let j = i + 1;
    while (j < lines.length) {
      const n = /^(#{1,6})\s/.exec(lines[j]!);
      if (n && n[1]!.length <= level) break;
      j++;
    }
    out.push(lines.slice(i, j).join('\n').trimEnd());
    i = j - 1;
  }
  return out;
}
