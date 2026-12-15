import { describe, expect, it } from 'vite-plus/test';
import { lintVariables } from './lint-vars.ts';

const known = ['--p-card', '--color-bg-surface'];

describe('lintVariables', () => {
  it('accepts design-system and site-declared variables', () => {
    const files = [
      {
        path: 'src/site.css',
        text: ':root { --brand-angle: 12deg; }\n.x { padding: var(--p-card); rotate: var(--brand-angle); }',
      },
    ];
    expect(lintVariables(files, known)).toEqual([]);
  });

  it('flags a variable nothing defines, with its line', () => {
    const [f] = lintVariables(
      [
        {
          path: 'src/a.astro',
          text: '<div/>\n<style>\n.x { padding: var(--card-pad, 1rem); }\n</style>',
        },
      ],
      known,
    );
    expect(f).toMatchObject({ cls: '--card-pad', line: 3, severity: 'suggestion' });
  });

  it('flags a literal colour in CSS and in a style attribute, not in a selector or comment', () => {
    const findings = lintVariables(
      [
        {
          path: 'src/a.css',
          text: '#hero { color: var(--color-bg-surface); }\n/* #fff */\n.y { color: #fee; }',
        },
        { path: 'src/b.astro', text: '<p style="background: rgb(0 0 0)">x</p>' },
      ],
      known,
    );
    expect(findings.map((f) => `${f.file}:${f.line}`)).toEqual(['src/a.css:3', 'src/b.astro:1']);
  });

  it('skips generated files and counts the escape hatches it saw', () => {
    const counts = { styleAttrs: 0, styleBlocks: 0, cssFiles: 0 };
    const findings = lintVariables(
      [
        { path: 'out/styles.css', text: '/*! GENERATED */\n.x { color: #000; }' },
        { path: 'src/c.astro', text: '<p style="--p-card: 1rem">a</p><style>.a{}</style>' },
      ],
      known,
      counts,
    );
    expect(findings).toEqual([]);
    expect(counts).toEqual({ styleAttrs: 1, styleBlocks: 1, cssFiles: 0 });
  });
});
