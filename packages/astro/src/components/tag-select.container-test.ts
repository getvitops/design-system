/**
 * `<TagSelect />` render contract: a fieldset and legend around real inputs, checkboxes by default,
 * radios for one choice, pre-checked values, and nothing without options.
 */
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vite-plus/test';
import TagSelect from './TagSelect.astro';

const render = async (props: Record<string, unknown>) =>
  (await AstroContainer.create()).renderToString(TagSelect, { props });

describe('<TagSelect />', () => {
  it('renders checkboxes under a legend, pre-checking the selected values', async () => {
    const html = await render({
      id: 'topics',
      legend: 'Topics',
      name: 'topics',
      options: ['Web', { value: 'ads', label: 'Ads' }],
      selected: ['ads'],
      help: 'Pick any.',
    });
    expect(html).toMatch(/<fieldset class="form-group tag-select" aria-describedby="topics-help"/);
    expect(html).toContain('<legend class="form-group__label">Topics');
    expect(html).toMatch(/<input type="checkbox" name="topics" value="Web">/);
    expect(html).toMatch(
      /<input type="checkbox" name="topics" value="ads" checked><span>Ads<\/span>/,
    );
    expect(html).toContain('<p id="topics-help" class="form-group__helper">Pick any.</p>');
  });

  it('renders radios for one choice, required when asked', async () => {
    const html = await render({
      legend: 'Budget',
      name: 'budget',
      options: ['Small', 'Large'],
      multiple: false,
      required: true,
    });
    expect(html).toMatch(/<input type="radio" name="budget" value="Small" required>/);
    expect(html).not.toContain('aria-describedby');
  });

  it('renders nothing without options', async () => {
    expect((await render({ legend: 'X', name: 'x', options: [] })).trim()).toBe('');
  });
});
