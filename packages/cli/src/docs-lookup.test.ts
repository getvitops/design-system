import { TIER_NAMES } from '@getvitops/generator';
import { describe, expect, it } from 'vite-plus/test';
import {
  hooksIn,
  patternAnswer,
  renderPattern,
  renderPatternList,
  sections,
  tokenAnswers,
} from './docs-lookup.ts';

describe('hooksIn', () => {
  it('lists the variables a partial reads with a fallback and does not declare', () => {
    const css = `.card { --_inner: 1px; --card-gap: 1rem; padding: var(--p-card, var(--p-default));
      color: var(--card-icon-color, inherit); gap: var(--card-gap, 2rem); border: var(--_inner, 0); }`;
    expect(hooksIn(css)).toEqual([
      { name: '--p-card', fallback: 'var(--p-default)' },
      { name: '--card-icon-color', fallback: 'inherit' },
    ]);
  });
});

describe('patternAnswer', () => {
  it('answers with the block on EmDash and the component elsewhere', () => {
    expect(patternAnswer('carousel', 'emdash')!.call).toContain('vitops_carousel');
    expect(patternAnswer('carousel', 'astro')!.call).toContain('Carousel');
    expect(patternAnswer('carousel', 'astro')!.blocks).toEqual([]);
    expect(patternAnswer('carousel', 'other')!.call).toContain('<wc-carousel>');
    expect(patternAnswer('nope', 'emdash')).toBeUndefined();
  });

  it('never mentions blocks outside EmDash', () => {
    for (const name of TIER_NAMES)
      expect(renderPattern(patternAnswer(name, 'astro')!)).not.toContain('vitops_');
    expect(renderPatternList('other')).not.toContain('vitops_');
  });
});

describe('tokenAnswers', () => {
  it('merges config tokens and pattern hooks, filtered by prefix', () => {
    const t = tokenAnswers(
      { '--p-card': 'patterns.items.card.base.padding', '--color-brand-500': 'x' },
      {
        card: [
          { name: '--p-card', fallback: '0' },
          { name: '--p-card-media', fallback: '0' },
        ],
      },
      'p-',
    );
    expect(t.map((x) => x.name)).toEqual(['--p-card', '--p-card-media']);
    expect(t[0]!.configPath).toBe('patterns.items.card.base.padding');
    expect(t[1]!.pattern).toBe('card');
  });
});

describe('sections', () => {
  it('returns each matching heading with its body, up to the next sibling heading', () => {
    const md = '# Top\n\n## `chrome`\n\nA\n\n### sub\n\nB\n\n## `seo`\n\nC\n';
    expect(sections(md, '`chrome`')).toEqual(['## `chrome`\n\nA\n\n### sub\n\nB']);
    expect(sections(md, 'missing')).toEqual([]);
  });
});
