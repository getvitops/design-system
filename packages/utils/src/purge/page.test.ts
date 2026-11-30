import { describe, expect, it } from 'vite-plus/test';
import { compileIndex } from './compile.ts';
import { collectTokens, filterCss } from './page.ts';
import { purgeStylesheet } from './index.ts';

const css = (index: ReturnType<typeof compileIndex>, html: string, js: string[] = []): string =>
  filterCss(
    index,
    collectTokens(
      html,
      js.flatMap((s) => [...collectTokens(s)]),
    ),
  );

describe('filterCss', () => {
  const sheet = `
    @layer reset,components;
    @layer components{.used{color:red}.unused{color:blue}.a .b{color:pink}}
    :root[data-contrast=more] .used{color:black}
    .drawer:is(:popover-open,.\\:popover-open){display:block}
    a[href=\\#anchor]{color:green}
    .card:is(.x,.y){margin:0}
    .card:not(.nope){padding:0}
    .is-active{outline:1px solid}
    @media (min-width:40em){.used{color:teal}.unused{color:navy}}
    @media print{.unused{display:none}}
    @keyframes spin{to{opacity:1}}
  `;
  const index = compileIndex(sheet);

  it('keeps rules the page uses and drops the rest', () => {
    const out = css(index, '<div class="used"></div>');
    expect(out).toContain('.used{color:red}');
    expect(out).toContain('@media (min-width:40em){.used{color:teal}}');
    expect(out).not.toContain('.unused');
    expect(out).not.toContain('@media print');
  });

  it('needs every class of a descendant selector', () => {
    expect(css(index, '<i class="a"></i>')).not.toContain('.a .b');
    expect(css(index, '<i class="a"><b class="b"></b></i>')).toContain('.a .b{color:pink}');
  });

  it('treats :is() as any-of and ignores :not()', () => {
    expect(css(index, '<i class="card x"></i>')).toContain('.card:is(.x,.y)');
    expect(css(index, '<i class="card"></i>')).not.toContain('.card:is(.x,.y)');
    expect(css(index, '<i class="card"></i>')).toContain('.card:not(.nope)');
  });

  it('keeps structure, safelisted state and always-kept at-rules', () => {
    const out = css(index, '<a href="#anchor"></a>');
    expect(out).toContain('@layer reset,components;');
    expect(out).toContain('@keyframes spin');
    expect(out).toContain('.is-active');
    expect(out).toContain('a[href=\\#anchor]');
  });

  it('counts classes a script adds at runtime', () => {
    const sheet = '.combobox--enhanced{display:grid}.other{color:red}';
    expect(css(compileIndex(sheet), '<p></p>')).toBe('');
    const withScript = compileIndex(sheet, collectTokens('el.classList.add("combobox--enhanced")'));
    expect(css(withScript, '<p></p>')).toBe('.combobox--enhanced{display:grid}');
    // Only tokens the sheet names are kept; the script itself never reaches the index.
    expect(withScript.x).toHaveLength(1);
  });
});

describe('parity with purgeStylesheet', () => {
  it('never drops a rule PurgeCSS keeps', async () => {
    const sheet = `
      .used{color:red}.unused{color:blue}
      :root[data-contrast=more] .used{color:black}
      .drawer:is(:popover-open,.\\:popover-open){display:block}
      a[href=\\#anchor]{color:green}
      .card:is(.x,.y){margin:0}
      .md\\:flex{display:flex}
      @media (min-width:40em){.used{color:teal}}
    `;
    const html = '<div class="used card x md:flex"><a href="#anchor">x</a></div>';
    const kept = await purgeStylesheet({ css: sheet, html: [html] });
    const mine = css(compileIndex(sheet), html);
    // PurgeCSS also prunes inside selector lists (`:is(.x,.y)` becomes `:is(.x)`); this keeps the
    // whole rule, so compare rule bodies: every body PurgeCSS kept must survive here.
    const bodies = (text: string): string[] =>
      [...text.matchAll(/\{([^{}]*)\}/g)].map((m) => m[1]!);
    const mineBodies = bodies(mine);
    for (const b of bodies(kept)) expect(mineBodies, b).toContain(b);
  });
});
