import { describe, expect, it } from 'vite-plus/test';
import { HTML_BLOCK, lintContent } from './content-lint.ts';

const vocab = { classes: ['cluster', 'btn', 'shadow-lg'], variables: ['--p-card', '--tone-bg'] };
const codes = (content: unknown) => lintContent(content, vocab).map((i) => i.code);

describe('lintContent', () => {
  it('is quiet for blocks that use only the vocabulary', () => {
    expect(
      codes([
        { _type: 'vitops_cards', className: 'shadow-lg', style: '--p-card: 2rem' },
        { _type: 'vitops_hero', style: '--tone-bg: var(--color-bg-primary-muted)' },
      ]),
    ).toEqual([]);
  });

  it('flags a class and a variable that resolve to nothing', () => {
    expect(
      codes([{ _type: 'vitops_cards', className: 'shadow-xxl', style: '--pad: 1rem' }]),
    ).toEqual(['unknown-class', 'unknown-variable']);
  });

  it('flags a literal colour, whatever its syntax', () => {
    for (const value of ['#fee', 'rgb(0 0 0)', 'oklch(70% 0.1 200)'])
      expect(codes([{ _type: 'vitops_cards', style: `--tone-bg: ${value}` }])).toEqual([
        'literal-colour',
      ]);
  });

  it('suggests the block when an HTML block builds a pattern that has one', () => {
    const issues = lintContent(
      [{ _type: HTML_BLOCK, html: '<div class="card"><p>Hi</p></div>' }],
      vocab,
    );
    expect(issues.map((i) => i.code)).toEqual(['html-reimplements']);
    expect(issues[0]!.message).toContain('vitops_cards');
  });

  it('reports a field that is mostly HTML blocks, and a large block stylesheet', () => {
    expect(
      codes({
        content: [
          { _type: HTML_BLOCK, html: '<p>a</p>' },
          { _type: HTML_BLOCK, html: '<p>b</p>', css: 'x'.repeat(3000) },
          { _type: 'vitops_cards' },
        ],
      }),
    ).toEqual(['html-css-size', 'html-share']);
  });

  it('walks nested content (a section body, a seed)', () => {
    const seed = {
      content: {
        pages: [
          {
            data: {
              content: [{ _type: 'vitops_section', body: [{ _type: 'x', className: 'nope' }] }],
            },
          },
        ],
      },
    };
    const [issue] = lintContent(seed, vocab);
    expect(issue!.path).toBe('content.pages[0].data.content[0].body[0].className');
  });
});
