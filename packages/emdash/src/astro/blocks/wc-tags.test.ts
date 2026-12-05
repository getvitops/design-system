import { tierTags } from '@getvitops/generator';
import { describe, expect, it } from 'vite-plus/test';
import { WC_EDITOR_TOOLS, WC_TAGS } from './wc-tags.ts';

describe('WC_TAGS', () => {
  const manifest = tierTags().map((t) => t.tag);

  it('names only elements the manifest knows', () => {
    for (const tag of [...WC_TAGS, ...WC_EDITOR_TOOLS]) expect(manifest).toContain(tag);
  });

  it('accounts for every element the manifest knows: allowed, a tool, or not shipped', () => {
    // A new `wc-*` element lands in one of the three lists on purpose, not by omission.
    const shipped = tierTags()
      .filter((t) => t.registered)
      .map((t) => t.tag);
    const accounted = new Set<string>([...WC_TAGS, ...WC_EDITOR_TOOLS]);
    expect(shipped.filter((t) => !accounted.has(t))).toEqual([]);
  });

  it('never allows an editor tool or an element that is not shipped', () => {
    const unshipped = tierTags()
      .filter((t) => !t.registered)
      .map((t) => t.tag);
    for (const tag of WC_TAGS) {
      expect(WC_EDITOR_TOOLS as readonly string[]).not.toContain(tag);
      expect(unshipped).not.toContain(tag);
    }
  });
});
