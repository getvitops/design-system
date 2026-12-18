/**
 * Tabs whose panels hold any blocks, inside a `portableText` field.
 *
 * `vitops_tabs` takes its panels as text, because a Block Kit field cannot hold other blocks (and an
 * EmDash repeater cannot hold `portableText`). These three blocks are **markers** instead, the same
 * idea as `vitops_band`:
 *
 * - `vitops_tabsStart` (optional) opens a set and carries its options: the tab list's name, the
 *   panel heading level, orientation, style and the URL-fragment switch.
 * - `vitops_tab` opens a panel. Its label is the tab and the panel's heading; every block after it,
 *   up to the next marker, is the panel's body. A tab with no start before it opens a set with the
 *   default options.
 * - `vitops_tabsEnd` closes the set. So does another `vitops_tabsStart`, or the end of the field.
 *
 * `groupTabs()` does the grouping, server-side, so the HTML already holds one `<section>` per panel
 * for `<wc-tabs>` to enhance. With no JS that is every panel under its heading, in order.
 * `<VitopsContent>` and the section body render through it; with neither (a bare `<PortableText>`),
 * a tab renders as its heading and the content stays flat after it: a degrade, not a break.
 *
 * Pure: blocks in, segments out.
 */

export const TABS_START_TYPE = 'vitops_tabsStart';
export const TAB_TYPE = 'vitops_tab';
export const TABS_END_TYPE = 'vitops_tabsEnd';

export interface Block {
  _type?: string;
  _key?: string;
  [key: string]: unknown;
}

/** One panel: its marker (label, anchor, escape hatches) and the blocks after it. */
export interface TabPanel {
  tab: Block;
  body: Block[];
}

/**
 * A run of ordinary blocks, or one set of tabs. `start` is the set's options (absent when it
 * opened at a tab); `intro` is anything between the start marker and the first tab, rendered
 * before the tabs rather than dropped.
 */
export type TabSegment =
  | { kind: 'blocks'; blocks: Block[] }
  | { kind: 'tabs'; start?: Block; intro: Block[]; panels: TabPanel[] };

type TabsSegment = Extract<TabSegment, { kind: 'tabs' }>;

export function groupTabs(content: unknown): TabSegment[] {
  const blocks = Array.isArray(content) ? (content as Block[]) : [];
  const segments: TabSegment[] = [];
  let open: TabsSegment | undefined;

  const push = (block: Block) => {
    const last = segments.at(-1);
    if (last?.kind === 'blocks') last.blocks.push(block);
    else segments.push({ kind: 'blocks', blocks: [block] });
  };

  for (const block of blocks) {
    const type = block?._type;
    if (type === TABS_START_TYPE) {
      open = { kind: 'tabs', start: block, intro: [], panels: [] };
      segments.push(open);
    } else if (type === TAB_TYPE) {
      if (!open) {
        open = { kind: 'tabs', intro: [], panels: [] };
        segments.push(open);
      }
      open.panels.push({ tab: block, body: [] });
    } else if (type === TABS_END_TYPE) {
      // A stray end (no set open) closes nothing and renders nothing.
      open = undefined;
    } else if (open) {
      const panel = open.panels.at(-1);
      if (panel) panel.body.push(block);
      else open.intro.push(block);
    } else {
      push(block);
    }
  }
  return segments;
}
