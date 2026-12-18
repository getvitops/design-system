import { describe, expect, it } from 'vite-plus/test';
import { groupTabs } from './tab-run.ts';

const p = (key: string) => ({ _type: 'block', _key: key });
const start = (extra: object = {}) => ({ _type: 'vitops_tabsStart', _key: 's', ...extra });
const tab = (label: string) => ({ _type: 'vitops_tab', _key: `t-${label}`, label });
const end = () => ({ _type: 'vitops_tabsEnd', _key: 'e' });

describe('groupTabs', () => {
  it('leaves content with no marker as one run', () => {
    expect(groupTabs([p('a'), p('b')])).toEqual([{ kind: 'blocks', blocks: [p('a'), p('b')] }]);
  });

  it('puts the blocks after each tab in its panel, up to the end marker', () => {
    const segments = groupTabs([
      p('before'),
      start({ orientation: 'vertical' }),
      tab('One'),
      p('a'),
      p('b'),
      tab('Two'),
      p('c'),
      end(),
      p('after'),
    ]);
    expect(segments.map((s) => s.kind)).toEqual(['blocks', 'tabs', 'blocks']);
    expect(segments[1]).toEqual({
      kind: 'tabs',
      start: start({ orientation: 'vertical' }),
      intro: [],
      panels: [
        { tab: tab('One'), body: [p('a'), p('b')] },
        { tab: tab('Two'), body: [p('c')] },
      ],
    });
    expect(segments[2]).toEqual({ kind: 'blocks', blocks: [p('after')] });
  });

  it('opens a set at a tab with no start, and runs to the end of the field with no end', () => {
    const segments = groupTabs([tab('One'), p('a'), tab('Two'), p('b')]);
    expect(segments).toEqual([
      {
        kind: 'tabs',
        intro: [],
        panels: [
          { tab: tab('One'), body: [p('a')] },
          { tab: tab('Two'), body: [p('b')] },
        ],
      },
    ]);
  });

  it('keeps blocks between the start and the first tab as an intro', () => {
    const [segment] = groupTabs([start(), p('intro'), tab('One'), p('a')]);
    expect(segment).toMatchObject({ intro: [p('intro')], panels: [{ body: [p('a')] }] });
  });

  it('starts a new set at a second start marker', () => {
    const segments = groupTabs([start(), tab('One'), p('a'), start(), tab('Two'), p('b')]);
    expect(segments.map((s) => s.kind)).toEqual(['tabs', 'tabs']);
  });

  it('drops a stray end marker and tolerates empty or non-array content', () => {
    expect(groupTabs([end(), p('a')])).toEqual([{ kind: 'blocks', blocks: [p('a')] }]);
    expect(groupTabs(undefined)).toEqual([]);
    expect(groupTabs([])).toEqual([]);
  });
});
