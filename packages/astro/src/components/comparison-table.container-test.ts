/**
 * `<ComparisonTable />` render contract: row headers, spoken yes/no, the highlighted column and
 * nothing at all without options or rows.
 */
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vite-plus/test';
import ComparisonTable from './ComparisonTable.astro';

const render = async (props: Record<string, unknown>) =>
  (await AstroContainer.create()).renderToString(ComparisonTable, { props });

const props = {
  caption: 'Plans compared',
  columns: ['Feature', 'Basic', 'Pro'],
  rows: [
    { label: 'Support', cells: ['no', 'yes'] },
    { label: 'Users', cells: ['1', 'Up to 20'] },
  ],
  highlight: 2,
};

describe('<ComparisonTable />', () => {
  it('renders options as column headers and features as row headers', async () => {
    const html = await render(props);
    expect(html).toContain('class="table-wrapper"');
    expect(html).toMatch(/class="table table--comparison"/);
    expect(html).toContain('<caption>Plans compared</caption>');
    expect(html).toMatch(/<th scope="row">Support<\/th>/);
    expect(html).toMatch(/<th scope="col">Basic<\/th>/);
    expect(html).toContain('Up to 20');
  });

  it('speaks yes and no, and hides the marks', async () => {
    const html = await render(props);
    expect(html).toMatch(/table__mark--yes" aria-hidden="true">✓/);
    expect(html).toContain('<span class="sr-only">Included</span>');
    expect(html).toContain('<span class="sr-only">Not included</span>');
  });

  it('highlights one option column and names it for screen readers', async () => {
    const html = await render(props);
    expect(html).toMatch(
      /<th scope="col" data-highlight>Pro<span class="sr-only"> \(recommended\)/,
    );
    expect(html.match(/<td data-highlight/g)).toHaveLength(2);
  });

  it('renders nothing without options or rows', async () => {
    expect((await render({ ...props, rows: [] })).trim()).toBe('');
    expect((await render({ ...props, columns: ['Feature'] })).trim()).toBe('');
  });
});
