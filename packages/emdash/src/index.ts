/**
 * @getvitops/emdash — EmDash CMS native plugin for the Vitops design system.
 *
 * Declares Vitops Portable Text block types (editable from the EmDash admin's
 * slash menu) and ships the Astro components that render them via the
 * `componentsEntry` (`@getvitops/emdash/astro`).
 *
 * Composes with — does not replace — the `vitops()` Astro integration from
 * `@getvitops/astro`: the integration owns design-system CSS generation and
 * copies the web-component bundles into `public/<wcBase>/`; this plugin only
 * adds the editor-facing layer. Register both in the consumer site:
 *
 * ```js
 * // astro.config.mjs
 * import config from './vitops.json' with { type: 'json' };
 *
 * integrations: [
 *   react(),
 *   vitops({ css: {...} }),
 *   emdash({ database, storage, plugins: [vitopsEmdash({ designSystemEditor: { config } })] }),
 * ]
 * ```
 */
import { definePlugin, getMenus, getWidgetAreas } from 'emdash';
import type {
  PageFragmentContribution,
  PageFragmentEvent,
  PluginCapability,
  PluginContext,
  PluginDescriptor,
} from 'emdash';
import {
  BLOCKS,
  MENUS_ROUTE,
  THEMES_ROUTE,
  PALETTE_ROUTE,
  TONES_ROUTE,
  WIDGET_AREAS_ROUTE,
  selectBlocks,
  type BlockSelection,
  type EditorMode,
} from './blocks.ts';
import { createMenusRoute } from './menus-route.ts';
import {
  createPaletteRoute,
  createThemesRoute,
  createTonesRoute,
  paletteOf,
  rolesOf,
} from './tones-route.ts';
import {
  createDesignSystemRoute,
  designSystemOverrideFragment,
  type DesignSystemEditorOptions,
} from './design-system-route.ts';
import { createLegalRoute, type LegalOptions } from './legal-route.ts';
import { leadsStorage } from './leads-constants.ts';
import { createLeadsRoute } from './leads-route.ts';

export { BLOCKS } from './blocks.ts';
export { DEVELOPER_ONLY_FIELDS, forClient, selectBlocks } from './blocks.ts';
export { renderBlocksDoc } from './blocks-doc.ts';
export { checkSeedBlocks } from './seed-check.ts';
export { lintContent, HTML_BLOCK } from './content-lint.ts';
export type { ContentIssue, ContentVocabulary } from './content-lint.ts';
export type { SeedProblem } from './seed-check.ts';
export { formTemplateFromBlock } from './form-template.ts';
export type { FormTemplate, FormTemplateField } from './form-template.ts';
export { SECTION_BLOCK_TYPE, SECTION_SLUG, vitopsBlockTypes } from './block-types.ts';
export { resolveTone, toneChain } from './astro/blocks/tone.ts';
export type {
  BlockKitFieldDef,
  BlockSelection,
  EditorMode,
  PortableTextBlockDef,
} from './blocks.ts';
export { vitopsHosting } from './hosting.ts';
export type { HostingTarget, VitopsHosting, VitopsHostingOptions } from './hosting.ts';
export type { DesignSystemEditorOptions } from './design-system-route.ts';
export type { LegalOptions } from './legal-route.ts';
export {
  LEGAL_META_KEY,
  LEGAL_ROUTE_PATH,
  LEGAL_SETTINGS_KEY,
  LEGAL_TAG,
  docForPath,
  legalConfig,
  legalDocument,
  legalState,
  legalStates,
  needsReview,
} from './astro/legal-core.ts';
export type {
  LegalDocState,
  LegalDocument,
  LegalMetaRecord,
  LegalMetaRecords,
  LegalReviewRecord,
  LegalStatus,
} from './astro/legal-core.ts';

/**
 * Read from package.json rather than hand-maintained.
 *
 * This was a literal with a "keep in sync" comment, which drifted on every
 * release: `changeset version` bumps package.json and leaves the literal alone.
 * `blocks.test.ts` asserts they match, but the release chain didn't run tests,
 * so `@getvitops/emdash@0.2.1` shipped a descriptor reporting `0.2.0`. Deriving
 * it removes the failure mode instead of relying on remembering.
 */
import pkg from '../package.json' with { type: 'json' };

const VERSION = pkg.version;
const PLUGIN_ID = 'vitops';
const FRAGMENTS_CAPABILITY: PluginCapability = 'hooks.page-fragments:register';
/** For the design-system-editor's GitHub auto-commit — see design-system-route.ts. */
const NETWORK_CAPABILITY: PluginCapability = 'network:request';

export interface VitopsEmdashOptions {
  /**
   * How the web-component runtime scripts reach the page:
   * - `'integration'` (default) — the site's layout renders `<Head />` from
   *   `@getvitops/astro`, which emits the script tags; this plugin adds none.
   * - `'fragments'` — for layouts using EmDash's `<EmDashHead/>`/`<EmDashBodyEnd/>`
   *   instead: the plugin injects the script tags via the `page:fragments` hook.
   *   Either way the bundles themselves must exist under `public/<wcBase>/`,
   *   which the `vitops()` integration provides (webComponents: true).
   *   Do not enable both delivery paths — the scripts would load twice.
   */
  scripts?: 'integration' | 'fragments';
  /** Public base path of the web-component bundles (default '/vitops'). */
  wcBase?: string;
  /**
   * `'fragments'` mode only: `'auto'` (default) loads `loader.js`, which imports just the
   * `<wc-*>` elements a page uses; `'eager'` loads `elements.js`, which registers all of them.
   * Mirrors `vitops({ componentLoading })`, which governs `<Head />`.
   */
  elements?: 'auto' | 'eager';
  /**
   * Mounts a `<wc-theme-editor>` admin page at `/design-system`, backed by a
   * plugin API route — see AGENTS.md's "EmDash plugin as the design-system
   * editing surface" section and `design-system-route.ts`'s own docblock.
   * Off by default. Requires the `network:request` capability (declared
   * automatically when this is set) for the GitHub auto-commit half —
   * reviewed once at plugin-install time, same as any other capability.
   */
  designSystemEditor?: DesignSystemEditorOptions | false;
  /**
   * Mounts a **Legal** admin page at `/legal`: every document enabled in `site.legal`, its review
   * status (unreviewed, reviewed, changed since review), a preview and **Mark reviewed**. The pages
   * themselves are served by `<LegalPage>` / `resolveLegalDoc()` from `@getvitops/emdash/astro`,
   * which need only the same `config`. When omitted, `designSystemEditor.config` is used, so a
   * site that already passes its `vitops.json` there gets the page with `legal: true`.
   * Off by default.
   */
  legal?: LegalOptions | boolean;
  /**
   * Mounts a **Leads** admin page at `/leads`: the form submissions kept under
   * `site.notifications.persist`, searchable by email, exportable as CSV, with per-record delete and
   * erase-by-address. Admin-only, because the log holds personal information. Set it from the same
   * config that turns persistence on (`leads: Boolean(config.site?.notifications?.persist)`), so a
   * site that does not keep leads has no empty page in its menu. The storage collection itself is
   * always declared, so the page can be switched on later without a data migration. Off by default.
   */
  leads?: boolean;
  /**
   * Which blocks the editor offers. All of the `vitops_*` blocks by default. Use `exclude` to
   * drop one a client should not see, `include` for an allowlist, and `extra` to add the
   * site's own — whose renderers the site supplies, see {@link BlockSelection}.
   */
  blocks?: BlockSelection;
  /**
   * `client` hides the fields that write raw classes or CSS (`className`, `style`) from every
   * block, for a site the client edits themselves. `developer` (the default) offers them. Values
   * saved before the switch still render. See {@link EditorMode}.
   */
  editorMode?: EditorMode;
  /**
   * The site's colour role names (`Object.keys(site.designSystem.colors.roles)`), offered in
   * every block's `tone` select next to the semantic names. When omitted and
   * `designSystemEditor.config` is set, they are read from that config. With neither, the
   * select offers only the semantic names.
   */
  tones?: string[];
  /**
   * The site's palette hues and their steps, for every block's palette-colour select. When omitted
   * and `designSystemEditor.config` is set, read from that config. With neither, the select offers
   * only `None`.
   */
  palette?: Record<string, string[]>;
}

/**
 * Descriptor factory — import in `astro.config.mjs` and pass to the emdash()
 * integration's `plugins` array.
 */
export function vitopsEmdash(options: VitopsEmdashOptions = {}): PluginDescriptor {
  return {
    id: PLUGIN_ID,
    version: VERSION,
    format: 'native',
    entrypoint: '@getvitops/emdash',
    componentsEntry: '@getvitops/emdash/astro',
    ...(options.designSystemEditor || options.legal || options.leads
      ? { adminEntry: '@getvitops/emdash/admin' }
      : {}),
    options,
    capabilities: [
      ...(options.scripts === 'fragments' || options.designSystemEditor
        ? [FRAGMENTS_CAPABILITY]
        : []),
      ...(options.designSystemEditor ? [NETWORK_CAPABILITY] : []),
    ] as PluginCapability[],
  } as PluginDescriptor;
}

/** Runtime side — EmDash imports and calls this from the descriptor's entrypoint. */
export function createPlugin(options: VitopsEmdashOptions = {}) {
  const scripts = options.scripts ?? 'integration';
  const wcBase = options.wcBase ?? '/vitops';
  const editor = options.designSystemEditor || undefined;
  if (options.legal === true && !editor)
    throw new Error(
      'vitopsEmdash({ legal: true }) reads the site config from designSystemEditor.config, which is not set: pass legal: { config } instead.',
    );
  const legal: LegalOptions | undefined =
    options.legal === true ? editor && { config: editor.config } : options.legal || undefined;
  const leads = options.leads === true;
  const fragmentsEnabled = scripts === 'fragments' || !!editor;
  // The site's colour roles, for every block's `tone` select: stated, or read from the config
  // the design-system editor already carries — see tones-route.ts.
  const roles = options.tones ?? rolesOf(editor?.config);
  const palette = options.palette ?? paletteOf(editor?.config);

  // Mirrors @getvitops/astro Head.astro: module polyfills + elements in
  // head, deferred enhancements at end of body. Composed with the
  // design-system-editor's override fragment below — either half can be on
  // independently of the other.
  const pageFragments = async (
    _event: PageFragmentEvent,
    ctx: PluginContext,
  ): Promise<PageFragmentContribution[]> => {
    const contributions: PageFragmentContribution[] = [];
    if (scripts === 'fragments') {
      contributions.push(
        {
          kind: 'html',
          placement: 'head',
          html:
            `<link rel="modulepreload" href="${wcBase}/polyfills.js">` +
            `<script type="module" src="${wcBase}/polyfills.js"></script>` +
            `<script type="module" src="${wcBase}/${options.elements === 'eager' ? 'elements' : 'loader'}.js"></script>`,
          key: 'vitops-wc',
        },
        {
          kind: 'external-script',
          placement: 'body:end',
          src: `${wcBase}/deferred.js`,
          defer: true,
          key: 'vitops-deferred',
        },
      );
    }
    if (editor) {
      const fragment = await designSystemOverrideFragment(ctx, editor);
      if (fragment) contributions.push(fragment);
    }
    return contributions;
  };

  return definePlugin({
    id: PLUGIN_ID,
    version: VERSION,
    capabilities: [
      ...(fragmentsEnabled ? [FRAGMENTS_CAPABILITY] : []),
      ...(editor ? [NETWORK_CAPABILITY] : []),
    ],
    ...(editor ? { allowedHosts: ['api.github.com'] } : {}),
    // The lead log (`site.notifications.persist`). Declared unconditionally: it costs one index set
    // on a table EmDash already owns, and a site turns persistence on in config without a rebuild
    // of the plugin's own options.
    storage: leadsStorage,
    ...(fragmentsEnabled ? { hooks: { 'page:fragments': pageFragments } } : {}),

    admin: {
      portableTextBlocks: selectBlocks(options.blocks, options.editorMode),
      ...(editor || legal || leads
        ? {
            entry: '@getvitops/emdash/admin',
            pages: [
              ...(editor
                ? [{ path: '/design-system', label: 'Design System', icon: 'palette' }]
                : []),
              ...(legal ? [{ path: '/legal', label: 'Legal pages', icon: 'scales' }] : []),
              ...(leads ? [{ path: '/leads', label: 'Leads', icon: 'users' }] : []),
            ],
            // A dashboard notice, so a document that needs review is seen without opening the page.
            ...(legal
              ? { widgets: [{ id: 'legal-review', size: 'half', title: 'Legal pages' }] }
              : {}),
          }
        : {}),
    },

    routes: {
      [TONES_ROUTE]: createTonesRoute(() => roles),
      [PALETTE_ROUTE]: createPaletteRoute(() => palette),
      [THEMES_ROUTE]: createThemesRoute(() => roles),
      [MENUS_ROUTE]: createMenusRoute(() => getMenus()),
      // Same shape as a menu summary (`name`, `label`), so the same route factory lists areas.
      [WIDGET_AREAS_ROUTE]: createMenusRoute(() => getWidgetAreas()),
      ...(editor ? { 'design-system': createDesignSystemRoute(editor) } : {}),
      ...(legal ? { legal: createLegalRoute(legal) } : {}),
      ...(leads ? { leads: createLeadsRoute() } : {}),
    },
  });
}

export default createPlugin;
