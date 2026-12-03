/**
 * Sanitizers for an inline HTML block: the markup, and the `css` field.
 *
 * EmDash's own renderer keeps a small allowlist (no `wc-*`, `aria-*`, `style`, `svg`, `button`,
 * `details`, `dialog`) and ignores the `css` field, so an editor could not use the framework's
 * Tier 1 classes with accessible markup, nor any Tier 2 element, nor style a section from the CMS.
 * This widens the allowlist to what those tiers need and keeps the line that matters: no script,
 * no event handler, no request the visitor's browser makes to an address an editor chose.
 *
 * Isolated blocks (a sandboxed iframe, for third-party embeds) are not handled here.
 */
import {
  SITE_HTML_ALLOWED_ATTRIBUTES,
  SITE_HTML_ALLOWED_SCHEMES,
  SITE_HTML_ALLOWED_TAGS,
  SITE_HTML_IFRAME_HOSTS,
} from '@emdash-cms/admin/html-block';
import sanitizeHtml from 'sanitize-html';
import { customProperties } from './attrs.ts';
import { WC_TAGS } from './wc-tags.ts';

/** Interactive elements the framework's CSS and Invoker Commands drive without script. */
const INTERACTIVE_TAGS = ['button', 'details', 'summary', 'dialog'];

/**
 * Inline SVG, by name. Lowercase, because the parser lowercases tag names before the check.
 * Never `foreignobject` (arbitrary HTML inside), `animate*` / `set` (can rewrite `href` to a
 * script URL), `script` or `style`.
 */
const SVG_TAGS = [
  'svg',
  'g',
  'path',
  'circle',
  'rect',
  'line',
  'polyline',
  'polygon',
  'ellipse',
  'use',
  'title',
  'desc',
  'defs',
  'symbol',
  'lineargradient',
  'radialgradient',
  'stop',
];

/** Presentation and geometry attributes SVG needs. None of them fetches or runs anything. */
const SVG_ATTRIBUTES = [
  'viewbox',
  'xmlns',
  'width',
  'height',
  'fill',
  'fill-rule',
  'clip-rule',
  'fill-opacity',
  'stroke',
  'stroke-width',
  'stroke-linecap',
  'stroke-linejoin',
  'stroke-opacity',
  'stroke-dasharray',
  'opacity',
  'd',
  'cx',
  'cy',
  'r',
  'rx',
  'ry',
  'x',
  'y',
  'x1',
  'y1',
  'x2',
  'y2',
  'points',
  'transform',
  'preserveaspectratio',
  'focusable',
  'offset',
  'stop-color',
  'stop-opacity',
  'gradientunits',
  'gradienttransform',
  'id',
];

/** Attributes any tag may carry, on top of EmDash's `class`, `id` and `data-*`. */
const GLOBAL_ATTRIBUTES = ['aria-*', 'role', 'hidden', 'lang', 'dir', 'title', 'style', 'popover'];

const BUTTON_ATTRIBUTES = [
  'type',
  'name',
  'value',
  'disabled',
  'command',
  'commandfor',
  'popovertarget',
  'popovertargetaction',
];

/** A `<use>` may point at a symbol in this page or the site's icon sprite, never elsewhere. */
const SAFE_USE_HREF = /^(#[\w-]+|(\/[\w./-]*)?icons\.svg#[\w-]+)$/;

/** Attributes dropped from a `wc-*` element. The rest pass: elements take arbitrary options. */
const BLOCKED_WC_ATTRIBUTE = /^(on|xlink:|form|action$|srcdoc$|style$)/i;

const wcTags = new Set<string>(WC_TAGS);

function allowedAttributes(): sanitizeHtml.IOptions['allowedAttributes'] {
  const base = Object.fromEntries(
    Object.entries(SITE_HTML_ALLOWED_ATTRIBUTES).map(([tag, names]) => [tag, [...names]]),
  ) as Record<string, string[]>;
  const out: Record<string, string[]> = { ...base };
  out['*'] = [...(base['*'] ?? []), ...GLOBAL_ATTRIBUTES];
  out['button'] = [...(base['button'] ?? []), ...BUTTON_ATTRIBUTES];
  out['dialog'] = [...(base['dialog'] ?? []), 'open', 'closedby'];
  out['details'] = [...(base['details'] ?? []), 'open', 'name'];
  for (const tag of SVG_TAGS) out[tag] = [...(base[tag] ?? []), ...SVG_ATTRIBUTES];
  out['use'] = [...(out['use'] ?? []), 'href'];
  // A bare `*` is a glob over attribute names; the unsafe ones are removed in `transformTags`.
  for (const tag of WC_TAGS) out[tag] = [...(base[tag] ?? []), '*'];
  return out;
}

const options: sanitizeHtml.IOptions = {
  allowedTags: [...SITE_HTML_ALLOWED_TAGS, ...INTERACTIVE_TAGS, ...SVG_TAGS, ...WC_TAGS],
  allowedAttributes: allowedAttributes(),
  // sanitize-html drops an attribute written without a value when it is on this list. `hidden`
  // and `popover` are valid bare (`<p hidden>`, `<div popover>`), so they come off it.
  nonBooleanAttributes: sanitizeHtml.defaults.nonBooleanAttributes.filter(
    (name) => name !== 'hidden' && name !== 'popover',
  ),
  allowedSchemes: [...SITE_HTML_ALLOWED_SCHEMES],
  allowedIframeHostnames: [...SITE_HTML_IFRAME_HOSTS],
  transformTags: {
    '*': (tagName, attribs) => {
      const attributes = { ...attribs };
      // `style=""` keeps custom properties only, the same line `rootAttrs` draws for a block's
      // `style` field: `--p-card: 2rem` tunes a framework hook, `position: fixed` or a `url()`
      // would let one block quietly leave the design system or make the browser fetch.
      if ('style' in attributes) {
        const kept = customProperties(attributes['style']);
        if (kept) attributes['style'] = kept;
        else delete attributes['style'];
      }
      if (wcTags.has(tagName)) {
        for (const name of Object.keys(attributes)) {
          if (BLOCKED_WC_ATTRIBUTE.test(name) && name !== 'style') delete attributes[name];
        }
      }
      if (tagName === 'use') {
        const href = attributes['href'];
        if (href !== undefined && !SAFE_USE_HREF.test(href)) delete attributes['href'];
      }
      return { tagName, attribs: attributes };
    },
  },
};

/** Sanitize the markup of an inline HTML block. */
export function sanitizeInlineHtml(html: string): string {
  return sanitizeHtml(html, options);
}

/**
 * What in a block's CSS makes the whole field unsafe to emit. The field is accepted or rejected
 * as a unit: stripping pieces out of CSS leaves text whose meaning an escape can change.
 *
 * - `\\` is any escape, which can spell `url(` or `@import` past a literal check.
 * - `<` ends the `<style>` element early (`</style`) or opens a comment.
 * - `url(`, `src(` and `image-set(` make the visitor's browser fetch an editor-chosen address.
 * - `@import`, `@font-face`, `@namespace` do the same by another route.
 * - `expression(`, `behavior:` and `-moz-binding` are the legacy script hooks.
 */
const FORBIDDEN_CSS =
  /\\|<|\burl\(|\bsrc\(|\bimage-set\(|@import|@font-face|@namespace|expression\(|behavior\s*:|-moz-binding/i;

export interface BlockCss {
  /** The CSS to emit, or `undefined` when there is none or it was rejected. */
  css?: string;
  /** Why it was rejected, for a log line. */
  rejected?: string;
}

/** Validate an HTML block's `css` field. */
export function sanitizeBlockCss(input: unknown): BlockCss {
  if (typeof input !== 'string') return {};
  const css = input.trim();
  if (!css) return {};
  const found = FORBIDDEN_CSS.exec(css);
  if (found) return { rejected: `contains \`${found[0]}\`` };
  return { css };
}
