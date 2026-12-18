/** Types for the virtual module the getvitops() integration provides to <Head />. */
declare module 'virtual:getvitops/head' {
  interface FaviconLink {
    rel: string;
    href: string;
    type?: string;
    sizes?: string;
  }
  /** Mirrors `HeadFont` in src/fonts.ts. `preload` is Astro's `PreloadFilter`. */
  interface HeadFont {
    cssVariable: string;
    preload: boolean | { weight?: string | number; style?: string }[];
  }
  /**
   * Mirrors `HeadTrackingData` in src/integration.ts. Its own named interface
   * (not inlined into `HeadData` below) so the drift guard's line-by-line key
   * regex doesn't pick up its fields as false top-level `HeadData` matches.
   */
  interface HeadTrackingData {
    enabled: boolean;
    category: string;
    cookies: string[];
    abVariantCookie: string | null;
  }
  /** Mirrors `HeadPolyfillData` in src/polyfills.ts. Named for the same reason as `HeadTrackingData`. */
  interface HeadPolyfillData {
    enable: string[];
    disable: string[];
  }
  // Keep these keys in step with `HeadData` in src/integration.ts — the two are
  // hand-duplicated (an ambient `declare module` in a shipped .d.ts cannot import
  // from src), and `head.test.ts` asserts the key sets match.
  /**
   * Mirrors `ConsentRequester` (minus `missing`) in src/consent-requester.ts. Named, like
   * `HeadTrackingData`, so the drift guard does not read its fields as `HeadData` keys.
   */
  interface HeadConsentRequester {
    names: Record<string, string>;
    details: Record<string, string>;
    address: string[];
    phone: string | null;
    email: string | null;
  }
  interface HeadData {
    favicons: boolean;
    faviconLinks: FaviconLink[];
    themeColor: string | null;
    webComponents: boolean;
    /** Which element entry `<Head />` loads: the on-demand `loader.js`, or the all-in-one `elements.js`. */
    componentLoading: 'auto' | 'eager';
    /** A dark-only site: `<Head />` omits the stored colour-scheme bootstrap (nothing to flip to). */
    darkOnly: boolean;
    polyfills: HeadPolyfillData;
    wcBase: string;
    editor: boolean;
    sitemap: string | null;
    /** Families registered by `getvitops({ fonts })`, for `<Font />`. */
    fonts: HeadFont[];
    site: string | null;
    // Structurally `GetvitopsSeoOptions` (src/seo.ts). Left loose here because
    // this file can't import from src, and <Seo /> re-types it on the way into
    // `resolveSeo`, which is where the real contract is enforced.
    seo: Record<string, unknown>;
    // Likewise `GetvitopsAnalyticsOptions` (src/analytics.ts) — re-typed by
    // <Analytics /> on the way into `resolveAnalytics`.
    analytics: Record<string, unknown>;
    consent: boolean;
    consentCategories: string[];
    consentPolicyUrl: string | null;
    consentRuntime: boolean;
    // Structurally `ResolvedTracking` (src/tracking.ts) — resolved in the
    // integration rather than the component because its warnings belong beside
    // the others, and the offered consent categories it checks against are known
    // only there.
    tracking: HeadTrackingData | null;
    // Enabled `site.experiments`, keyed the same way, resolved to their cookie
    // names — re-typed by <Analytics /> on the way into `resolveAnalytics`.
    experiments: Record<string, { cookieName: string }>;
    // `site.analytics.matomo.abVariantDimensions`, passed through unchanged.
    matomoAbVariantDimensions: Record<string, number>;
    // The site config's `site.ads` block plus this environment's switch —
    // structurally `{ enabled, properties }` (src/ads.ts), re-typed by <Ads /> on
    // the way into `resolveAds`. Read in the integration because that is where the
    // site config is already parsed, and because a pixel is a `marketing` demand
    // the banner must have a row for.
    ads: { enabled: boolean; properties: Record<string, unknown> } | null;
    turnstileSiteKey: string | null;
    // `site.security.turnstile.required` (default true) and the contact details a failed spam check offers.
    turnstileRequired: boolean;
    turnstileContact: { phone: string | null; email: string | null };
    // Who an email-list opt-in names as asking for consent (SOR/2012-36, s. 4): the organization's
    // name per site locale, the privacy policy's CASL section per legal language, and the
    // address/contact printed when there is no privacy policy.
    consentRequester: HeadConsentRequester | null;
  }
  const data: HeadData;
  export default data;
}

/**
 * The committed `.vitops/reviews.json` cache as a build-time import — for components that
 * render in a Worker and so cannot read the file (the EmDash `vitops_reviews` block). Always
 * defined: with no cache file it is `{ version: 1, locations: {} }`.
 */
declare module 'virtual:getvitops/reviews' {
  // Structurally `ReviewCache` from `@getvitops/utils/reviews` (an ambient module in a
  // shipped .d.ts cannot import from src). Kept loose on purpose: callers re-type it on the
  // way into `selectReviews`, which is where the real contract is.
  const cache: {
    version: 1;
    locations: Record<string, { reviews: Record<string, unknown>[] } & Record<string, unknown>>;
  };
  export default cache;
}

/** Types for the virtual module the getvitops() integration provides to <Icon />. */
declare module 'virtual:getvitops/icons' {
  // Keep these keys in step with `IconsData` in src/integration.ts, for the same
  // reason as HeadData above; `icons.test.ts` asserts the key sets match.
  //
  // Note what is NOT here: a resolver function. The module is JSON.stringify'd,
  // so only data crosses. <Icon /> imports the pure `resolveIcon` from
  // @getvitops/utils and feeds it these values.
  interface IconsData {
    engine: 'inline' | 'sprite' | 'none';
    /** Absolute project root — where `@iconify-json/*` is resolved from. */
    root: string;
    ui: string;
    brand: string;
    weight: string | null;
    /** Consumer aliases applied before the semantic map (legacy names, content values). */
    overrides: Record<string, string>;
    /** Public href of the sprite, or null when none is emitted. */
    sprite: string | null;
  }
  const data: IconsData;
  export default data;
}
