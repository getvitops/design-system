/**
 * The `wc-*` elements an editor may place in an HTML block: every element the toolkit ships in
 * `elements.js` (`registered: true` in `TIERS`), minus the editing tools.
 *
 * Written out rather than derived from `@getvitops/generator` at import time: this runs in the
 * Worker, and the generator pulls in the build toolchain. `wc-tags.test.ts` fails when this drifts
 * from the manifest, so a new element is one edit here, prompted by a red test.
 *
 * `sanitize-html` has no tag globs, so a `wc-*` pattern is not an option; each tag is named.
 */
export const WC_TAGS = [
  'wc-cards',
  'wc-carousel',
  'wc-color-scheme-toggle',
  'wc-contrast-toggle',
  'wc-copy',
  'wc-counter',
  'wc-dismissable',
  'wc-entries',
  'wc-format',
  'wc-gallery',
  'wc-image-compare',
  'wc-marquee',
  'wc-multifield',
  'wc-notifications',
  'wc-split-panel',
  'wc-tabs',
  'wc-tree',
  'wc-turnstile',
  'wc-combobox',
  'wc-range',
  'wc-field',
] as const;

/**
 * Registered elements that are admin tooling, not page content: they need the editor's manifest
 * or write settings, and have no business in an editor-authored block.
 */
export const WC_EDITOR_TOOLS = [
  'wc-theme-editor',
  'wc-color-wheel',
  'wc-oklch-color-picker',
  'wc-config-form',
  'wc-config-preview',
  'wc-color-field',
  'wc-consent',
  'wc-stepper',
] as const;
