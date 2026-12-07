/**
 * The smallest markup an editor's one-line field can carry: `[label](url)` links and `**bold**`.
 *
 * A repeater sub-field or a block's text field is a plain string, so it cannot hold a link node;
 * this is the least syntax that lets an editor write one. Every `href` goes through `safeHref`, and
 * an unsafe one degrades to its label as plain text. Anything else, HTML included, stays literal
 * text, which the template escapes. `<InlineText>` renders the runs.
 */
import { safeHref } from '@getvitops/utils/url';

export interface Run {
  text: string;
  href?: string;
  /** Written `**like this**`. */
  strong?: boolean;
}

/** `text` as link, bold and plain runs. Not a string: nothing. */
export function linkRuns(input: unknown): Run[] {
  const source = typeof input === 'string' ? input.trim() : '';
  const runs: Run[] = [];
  let last = 0;
  for (const m of source.matchAll(/\[([^\]]+)\]\(([^)\s]+)\)/g)) {
    if (m.index > last) runs.push(...strongRuns(source.slice(last, m.index)));
    const href = safeHref(m[2]);
    runs.push(href ? { text: m[1]!, href } : { text: m[1]! });
    last = m.index + m[0].length;
  }
  if (last < source.length) runs.push(...strongRuns(source.slice(last)));
  return runs;
}

/** `**bold**` spans as `strong` runs. Unbalanced stars stay literal. */
function strongRuns(source: string): Run[] {
  const runs: Run[] = [];
  let last = 0;
  for (const m of source.matchAll(/\*\*([^*]+)\*\*/g)) {
    if (m.index > last) runs.push({ text: source.slice(last, m.index) });
    runs.push({ text: m[1]!, strong: true });
    last = m.index + m[0].length;
  }
  if (last < source.length) runs.push({ text: source.slice(last) });
  return runs;
}
