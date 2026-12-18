/**
 * @getvitops/generator — public API.
 *
 * Turn a `design-system.json` into platform outputs (Bricks, standalone CSS,
 * Tailwind v4). The `@zod/mini` schema is the single source of truth: types,
 * validation, and the published JSON Schema all derive from it.
 */
export { generate, roleColorUtilities } from './generate.ts';
export type {
  GenerateOptions,
  GenerateResult,
  Format,
  StylesheetFormat,
  ColorUtility,
} from './generate.ts';

// Exposed so `vitops lint` can ask what the generator emits instead of
// re-deriving the vocabulary and drifting from it.
export { expandPalette, functionalRole } from './tokens.ts';
export type { ExpandedHue, FunctionalRole } from './tokens.ts';
export {
  buildReverseIndex,
  checkContrast,
  patchToOverrideCss,
  validateColorContract,
} from './tokens.ts';

export {
  generateDocs,
  renderInlineMarkdown,
  schemaTreeNodes,
  type JsonSchemaNode,
  type SchemaTreeNode,
  type SchemaTreeOptions,
} from './docs.ts';

// Which tiers provide each pattern, and the call to make. Authored + drift-guarded;
// see tiers.ts for why it can't be derived from naming convention.
export {
  TIERS,
  TIER_LADDER,
  TIER_NAMES,
  tierPatterns,
  tierTags,
  type Stack,
  type Tier,
  type TierAstro,
  type TierCss,
  type TierEntry,
  type TierProjection,
  type TierWc,
} from './tiers.ts';
/**
 * SVG sprite emitter. `spriteId` is the id grammar `<use href="…#id">` targets;
 * @getvitops/astro's Icon.astro mirrors it, so treat it as a shared contract.
 */
export { buildIconSprite, loadIconSvg, spriteId } from './icons-sprite.ts';
export type { IconSpriteOptions, IconSpriteResult } from './icons-sprite.ts';
export { NUMERIC_STEPS } from './tokens.ts';
export {
  TW_CLASH,
  BASE_HOOK,
  DARK_SEL,
  REQUIRED_ROLES,
  ROLE_TOKEN_KEYS,
  TYPO_KEYMAP,
  roleHue,
  roleKind,
  roleSolidOptions,
} from './shared.ts';
export type { RoleSpec } from './shared.ts';
export { tokenVar, tokenClass, CONTRAST } from './tokens.ts';
// The pre-1.0 colour-grammar rename, built from a config's own role names.
// `vitops lint --fix` applies it to consumer source; `validate()` reports it
// inside a design-system.json. One table, both surfaces.
export { movedTokens } from './token-refs.ts';
export type { RoleKind } from './tokens.ts';

export {
  DesignSystemSchema,
  jsonSchema,
  SCHEMA_URL,
  SCHEMA_LOCAL_PATH,
  validate,
} from './schema.ts';
export type { DesignSystem, ValidationResult } from './schema.ts';
export {
  ConfigSchema,
  SiteFontSchema,
  configJsonSchema,
  CONFIG_SCHEMA_URL,
  CONFIG_SCHEMA_LOCAL_PATH,
  CONFIG_VERSION,
  validateConfig,
  resolveConfig,
  resolvePrivacyContact,
  resolveAccessibilityContact,
  accessibilityStatementWarnings,
  leadLogWarnings,
  legalDescriptionWarnings,
  LEGAL_DESCRIPTION_MAX,
  ACCESSIBILITY_LAWS,
  ACCESSIBILITY_TESTING,
  ACCESSIBILITY_REVIEW_CADENCES,
  GENERIC_LINK_TEXT,
  resolveTheme,
  // Every entry point that takes a config goes through these, so a consumer who
  // keeps their tokens inside the larger three-section config points the same
  // option at that file rather than maintaining a second one.
  isConfig,
  CONFIG_FILENAME,
  resolveInput,
  stripNulls,
  deepMerge,
  JURISDICTIONS,
  JURISDICTION_COUNTRIES,
  AD_PROVIDERS,
  CRM_PROVIDERS,
  CAMPAIGN_PROVIDERS,
  BIGIN_DATA_CENTERS,
  PLAN_CAPABILITIES,
  experimentDimensionWarnings,
  // Design-system patch write-back — shared by @getvitops/vite's dev endpoint
  // and the EmDash design-system-editor plugin route.
  designSystemPath,
  getAt,
  setAt,
  mergePatch,
  formatConfig,
} from './config.ts';
export { legacyConfigHint } from './legacy-config.ts';
export type {
  AdProvider,
  SiteAdProperty,
  ContactObject,
  Jurisdiction,
  PostalAddress,
  ResolvedInput,
  Config,
  OrganizationConfig,
  SiteSection,
  SiteFont,
  SiteIndexNow,
  SiteIndexing,
  SiteSearchConsole,
  SiteSearchConsoleSetup,
  SiteReviews,
  SiteReviewLocation,
  SitePlan,
  PlanCapability,
  SiteExperiment,
  ConfigValidationResult,
  CrmProviderConfig,
} from './config.ts';

// Legal documents. A sibling of `generateDocs`, not a `generate()` format:
// `generate()` is keyed to a DesignSystem, and these render from a Config.
export {
  generateLegal,
  enabledDocs,
  renderMarkdown,
  renderNodes,
  derivePolicyVars,
  detectProcessorKeys,
  processorsMissingLocation,
  resolveProcessors,
  KNOWN_PROCESSORS,
  parseMarkdown,
  toContentNodes,
  toHtmlFragment,
  toPortableText,
  DOC_ORDER,
  DOC_SLUGS,
  LEGAL_PATHS,
  LEGAL_PATHS_FR,
  LEGAL_LOCALES,
  TEMPLATES,
  TEMPLATES_FR,
  defaultLegalLocale,
  legalLocale,
  legalLocales,
  legalPath,
  legalPaths,
  legalDescription,
  LEGAL_DESCRIPTIONS,
  CASL_SECTION_ID,
  stripHeadingIds,
} from './legal/index.ts';
export type {
  GenerateLegalOptions,
  LegalDoc,
  LegalOutput,
  PolicyVars,
  Processor,
  ProcessorStorage,
  KnownProcessorKey,
  Block,
  Span,
  DocSet,
  LegalLocale,
} from './legal/index.ts';

// robots.txt. A sibling of `generateLegal`: renders from a Config, not a
// DesignSystem, so it is not a `generate()` format either.
export { renderRobotsTxt } from './robots.ts';
export type { RenderRobotsOptions } from './robots.ts';

import { SCHEMA_LOCAL_PATH, type DesignSystem } from './schema.ts';
import { CONFIG_SCHEMA_LOCAL_PATH, CONFIG_VERSION, type Config } from './config.ts';

/**
 * A minimal but complete starter design system, used by `vitops init`. It
 * validates against the schema and generates real output in every format, so a
 * new project can `vitops generate` immediately and then tune from here.
 */
export function defaultConfig(): DesignSystem {
  return {
    // The installed copy, not the unpinned unpkg URL — see SCHEMA_LOCAL_PATH.
    $schema: SCHEMA_LOCAL_PATH,
    colors: {
      // Each hue is generated as an 11-step OKLCH scale from its seed.
      palette: {
        brand: { seed: '#2e9b73' },
        ink: { seed: '#3f4a5c' },
        sky: { seed: '#2f7bc0' },
        sun: { seed: '#d08a1f' },
        rose: { seed: '#c74a42' },
      },
      // role → hue. Tokens (--color-<target>-<role>-<variant>) derive from the
      // hue's scale; dark mode flips automatically. `kind: "surface"` marks the
      // page/panel colours, which get a bare `bg-<role>`; the bare-string form
      // means chromatic, so a signal colour says tint-or-solid rather than
      // leaving "how loud?" to a guess.
      roles: {
        neutral: { hue: 'ink', kind: 'surface' },
        surface: { hue: 'ink', kind: 'surface' },
        'ui-primary': 'brand',
        'brand-primary': 'brand',
        // `solid: 700` on the two whose seed lands at step 600 under 4.5:1 against its white
        // `text-on-<role>` (4.35:1 and 4.40:1): the WCAG 2 AA gate would refuse the starter config.
        info: { hue: 'sky', kind: 'chromatic', solid: 700 },
        success: 'brand',
        warning: 'sun',
        danger: { hue: 'rose', kind: 'chromatic', solid: 700 },
      },
      utilities: ['bg', 'text', 'icon', 'border'],
    },
    shadows: {
      sm: '0 1px 2px rgb(0 0 0 / 0.08)',
      md: '0 4px 6px rgb(0 0 0 / 0.12)',
      lg: '0 10px 15px rgb(0 0 0 / 0.18)',
    },
    fonts: {
      display: 'system-ui, -apple-system, "Segoe UI", sans-serif',
      sans: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
      mono: 'ui-monospace, "SF Mono", Menlo, monospace',
    },
    typeScale: {
      base: '1rem',
      names: ['2xs', 'xs', 's', 'm', 'l', 'xl', '2xl', '3xl'],
      baseStep: 4,
      baseline: 'm',
      ratio: 1.2,
      fluid: { minVw: '22.5rem', maxVw: '80rem', minRatio: 1.12 },
    },
    spaceScale: {
      base: '1rem',
      names: ['2xs', 'xs', 's', 'm', 'l', 'xl', '2xl', '3xl'],
      baseStep: 4,
      baseline: 'm',
      ratio: 1.25,
      fluid: { minVw: '22.5rem', maxVw: '80rem', minRatio: 1.2 },
    },
    patterns: {
      defaults: {
        ds: 'none',
        b: '1px solid var(--color-border-surface-muted)',
        br: '0.375rem',
        p: '1rem',
        fs: '1rem',
      },
      // No `card` key here: a radii key named after a pattern collides on `--br-<name>`,
      // shadowing that pattern's override hook and leaving its `-group` alias unreachable
      // (validate() warns about exactly this). `card` is in the `panel` group, which already
      // carries the same 0.5rem, so dropping it is value-preserving.
      radii: { circle: '50%' },
      groups: {
        control: {
          ds: 'var(--ds-default)',
          b: 'var(--b-default)',
          br: 'var(--br-default)',
          p: '0.5em 1em',
          fs: 'var(--fs-default)',
        },
        panel: {
          ds: 'var(--shadow-md)',
          b: 'var(--b-default)',
          br: '0.5rem',
          p: '1rem',
          fs: 'var(--fs-default)',
        },
      },
      z: { raised: 1, sticky: 100, overlay: 200, top: 1000 },
      items: {
        // Affordance tier: bare <button> and .btn share one zero-specificity rule,
        // so any explicit class (including .cta) overrides it.
        btn: {
          group: 'control',
          element: 'button',
          class: 'btn',
          fill: false,
          // Geometry resolves through the group alias layer (`--<prop>-btn-group`),
          // so the mapping to the `control` group lives in CSS and stays editable;
          // `overrides` restate only what this tier does differently.
          overrides: { b: '1px solid transparent', fs: 'inherit' },
          base: {
            display: 'inline-flex',
            'align-items': 'center',
            'justify-content': 'center',
            gap: '0.4em',
            padding: 'var(--p-btn-group)',
            'border-radius': 'var(--br-btn-group)',
            border: 'var(--b-btn-group)',
            'box-shadow': 'var(--ds-btn-group)',
            background: 'transparent',
            color: 'inherit',
            'font-family': 'inherit',
            'font-size': 'var(--fs-btn-group)',
            'font-weight': 'inherit',
            'text-decoration': 'none',
            cursor: 'pointer',
          },
          states: {
            hover: { step: 1, css: { 'background-color': 'var(--color-bg-surface-muted)' } },
            'focus-visible': { ring: true },
          },
          roles: [],
        },
        // Persuasion tier: opt-in, works on any element (<a>, <button>, <summary>).
        cta: {
          group: 'control',
          class: 'cta',
          fill: true,
          // `ui-primary`, not `brand-primary`: a CTA is a prominent *interface*
          // affordance, and its prominence already comes from fill/weight/padding.
          // Keeping it on the ui role means the whole interaction family (btn,
          // link, cta) shares one hue lineage — otherwise focus rings change
          // colour depending on which tier you tabbed onto. Brand stays reachable
          // as an explicit `.cta-brand-primary` variant.
          default_role: 'ui-primary',
          overrides: { p: '0.75em 1.5em', b: 'none', ds: 'var(--shadow-sm)', fs: 'inherit' },
          base: {
            display: 'inline-flex',
            'align-items': 'center',
            'justify-content': 'center',
            gap: '0.5em',
            padding: 'var(--p-cta-group)',
            'border-radius': 'var(--br-cta-group)',
            border: 'var(--b-cta-group)',
            'font-family': 'inherit',
            'font-size': 'var(--fs-cta-group)',
            'font-weight': '600',
            'text-decoration': 'none',
            cursor: 'pointer',
            color: 'var(--color-text-on-ui-primary)',
            'box-shadow': 'var(--ds-cta-group)',
          },
          states: {
            hover: { step: 1, lift: '1px' },
            active: { scale: 0.97 },
            'focus-visible': { ring: true },
          },
          roles: [],
        },
        card: {
          group: 'panel',
          class: 'card',
          base: {
            'border-radius': 'var(--br-card-group)',
            padding: '1.5rem',
            background: 'var(--color-bg-surface)',
            border: 'var(--b-card-group)',
            'box-shadow': 'var(--ds-card-group)',
          },
          states: {},
          roles: [],
        },
      },
    },
    typography: {
      families: {
        display: 'var(--font-display)',
        sans: 'var(--font-sans)',
        code: 'var(--font-mono, ui-monospace, monospace)',
      },
      // `text-wrap` is stated on every role because omitting it is NOT "inherit":
      // it is emitted at its identity (`wrap`) so role classes fully reset one
      // another, which would cancel the `pretty` a role inherits from body.
      roles: {
        display: {
          family: 'display',
          size: 'var(--text-3xl)',
          weight: 700,
          'line-height': '1.05',
          tracking: '-0.03em',
          'text-wrap': 'balance',
        },
        heading: {
          family: 'display',
          size: 'var(--text-xl)',
          weight: 600,
          'line-height': '1.3',
          'text-wrap': 'balance',
        },
        body: {
          family: 'sans',
          size: 'var(--text-m)',
          weight: 400,
          'line-height': '1.55',
          'text-wrap': 'pretty',
        },
      },
      // `body` binds base page typography to the body role, so prose inherits it
      // and the role's tokens stay the single place it's edited.
      headings: { body: 'body', h1: 'display', h2: 'heading', h3: 'heading' },
    },
    animations: {
      effects: {
        'fade-in': { kf: 'composite', vars: { 'opacity-from': 0 } },
        'slide-up': {
          kf: 'composite',
          vars: { 'translate-y-from': 'var(--slide-distance, 2rem)' },
        },
      },
      journeys: {
        // Each part must declare the `from` endpoint its keyframe reads — an
        // empty `slide` leaves slide-journey animating translate 0 → 0, i.e. a
        // journey that silently doesn't slide. Same var as the `slide-up`
        // effect above, so `--slide-distance` tunes both.
        base: {
          fade: { 'opacity-from': 0 },
          slide: { 'translate-y-from': 'var(--slide-distance, 2rem)' },
        },
        compose: [['fade'], ['slide'], ['fade', 'slide']],
      },
    },
  };
}

/**
 * A minimal but complete starter site config, used by `vitops init --site`.
 *
 * `designSystem.themes.default` embeds `defaultConfig()` directly — a scaffolded
 * `Config` cannot reference a separate `design-system.json`: `ConfigSchema`
 * requires `designSystem`, and there is no file-level `extends`, so the token set
 * must live inside the document. `site.environments.dev` ships `noindex,nofollow`
 * for free — it costs nothing and is the one fact a launch checklist most often
 * forgets to flip back.
 */
export function defaultSiteConfig(opts?: {
  name?: string | undefined;
  url?: string | undefined;
  locale?: string | undefined;
}): Config {
  const locale = opts?.locale ?? 'en';
  const url = opts?.url ?? 'https://example.com';
  return {
    // The installed copy, not the unpinned unpkg URL — see CONFIG_SCHEMA_LOCAL_PATH.
    $schema: CONFIG_SCHEMA_LOCAL_PATH,
    configVersion: CONFIG_VERSION,
    designSystem: {
      themes: { default: defaultConfig() },
      defaultColorScheme: 'light',
    },
    organization: {
      name: opts?.name ?? 'My Organization',
    },
    site: {
      defaultLocale: locale,
      // A new site starts strict. Lowering it is a recorded decision (`acceptedRisk`), not a default.
      accessibility: { standard: 'wcag21', level: 'AA' },
      locales: { [locale]: { name: 'English' } },
      environments: {
        production: { url },
        dev: { url, robots: 'noindex,nofollow' },
      },
    },
  };
}
