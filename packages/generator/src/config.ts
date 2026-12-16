/**
 * The top-level configuration schema — the umbrella around a
 * `design-system.json`-compliant `designSystem`.
 *
 * **Three sections, one document.** A config is `{ designSystem, organization,
 * site }`:
 *
 *  - `designSystem` — the token set (named themes + which theme/appearance).
 *  - `organization` — the company: who it is, where it is, how to reach it, what
 *    it sells. Facts that stay true if the site is rebuilt from scratch.
 *  - `site` — this published site: locales, domains, environments, SEO,
 *    analytics, legal, icons, deployment. Facts about *a* presentation of the
 *    organization.
 *
 * The split is not cosmetic. The flat predecessor (`SiteConfig`) held the company
 * and the deployment as peers, so no single noun described it — and the
 * multi-site case was inexpressible. With three sections, several sites can share
 * one `organization` and override only `site`.
 *
 * Authored with `@zod/mini` (same instance the design-system schema uses), so the
 * two compose: `DesignSystemSchema` is embedded as `designSystem.themes.<theme>` and the
 * whole thing serialises to one JSON Schema via `z.toJSONSchema`. Everything a
 * generator needs derives from here: the `Config` type (`z.infer`), the
 * published JSON Schema (`configJsonSchema`), and runtime validation (`validateConfig`).
 *
 * Pure: no YAML/env/fs. `resolveConfig` takes an already-parsed object; a
 * thin loader (reading YAML, injecting `SITE_ENV`) lives outside this module.
 *
 * **This module is also its own package entry**, published as
 * `@getvitops/generator/config` (see `vite.config.ts`'s `pack.entry`) — the
 * `Config` schema, validator and resolvers on their own, importable without
 * pulling in `generate.ts`/`docs.ts`/`legal/`'s `node:fs`/`node:crypto`/
 * lightningcss, which `src/index.ts` (the main entry) also re-exports. This is
 * what makes `Config` bundleable in a Worker — an EmDash plugin's own admin
 * route, or anywhere else — without dragging in code that only ever runs at
 * build time. Keep this module's own import graph clean of those Node
 * builtins; that guarantee is the entire point of it existing separately.
 */
import * as z from '@zod/mini';
// The ad-platform capability table. Imported rather than mirrored: this direction is
// the allowed one (the generator already depends on utils; utils may never import
// the generator), and what a platform can do is one fact, not two.
import { AD_PLATFORMS } from '@getvitops/utils/ads';
import { TRACKED_PARAMS } from '@getvitops/utils/tracking';
import {
  AD_PROVIDERS,
  AdPropertySchema,
  AdProviderSchema,
  BIGIN_DATA_CENTERS,
  CAMPAIGN_PROVIDERS,
  CampaignsSchema,
  CRM_PROVIDERS,
  CrmProviderSchema,
  CrmSchema,
  DeploymentSchema,
  IndexNowSchema,
  IndexingSchema,
  LocalizableSchema,
  NotificationsSchema,
  ReviewLocationSchema,
  ReviewsSchema,
  SearchConsoleSchema,
  SearchConsoleSetupSchema,
  SecuritySchema,
  SeoSchema,
  ChromeSchema,
  AccessibilitySchema,
  TrackingSchema,
  type AdProvider,
  type CrmProviderConfig,
} from '@getvitops/config';
import { desc, DesignSystemPatchSchema, type DesignSystem } from './schema.ts';

// Re-exported so the generator's public API is unchanged: these moved to `@getvitops/config`.
export { AD_PROVIDERS, BIGIN_DATA_CENTERS, CAMPAIGN_PROVIDERS, CRM_PROVIDERS };
export type { AdProvider, CrmProviderConfig };

// ── Primitives ────────────────────────────────────────────────────────────────

const ImageRefSchema = z.union([
  z.string(),
  z.strictObject({
    src: z.string(),
    alt: z.string(),
    width: z.optional(z.number()),
    height: z.optional(z.number()),
  }),
]);

// Attribute bags on generated HTML — constrained to serialisable scalars so the
// exported JSON Schema still offers validation (vs. an opaque `unknown`).
const AttrValue = z.union([z.string(), z.number(), z.boolean()]);
const AttrsSchema = z.optional(z.record(z.string(), AttrValue));

const IsoDate = z.string().check(z.regex(/^\d{4}-\d{2}-\d{2}$/)); // YYYY-MM-DD
const Iso4217 = z.string().check(z.regex(/^[A-Z]{3}$/)); // currency code
const DayOfWeek = z.enum([
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
]);

// ── Design system ───────────────────────────────────────────────────────────────
// Each `themes` entry is a full `DesignSystem` plus a localised `displayName` and
// an optional `extends` (another entry's key). Entries are lenient (all top-level
// fields optional) so an extending entry can be a partial patch; the resolved
// theme is validated against the full `DesignSystemSchema` by `resolveTheme`.

const DesignSystemEntry = z.extend(DesignSystemPatchSchema, {
  displayName: desc(
    z.optional(LocalizableSchema),
    'Human-readable theme name (localisable). The label a theme picker would show — nothing reads it yet, because nothing builds more than one theme (see `themes`).',
  ),
  extends: desc(
    z.optional(z.string()),
    'Another `themes` key to inherit from; this entry then only supplies what it overrides.',
  ),
});

/**
 * The design system as a whole: the named themes plus the facts that describe the
 * system rather than any one theme.
 *
 * `themes` is nested rather than being the block itself because the block used to
 * BE the map — every key was a theme name, so there was nowhere to put
 * system-wide metadata without it colliding with a theme of that name.
 *
 * Note the two axes here are independent, and deliberately so. `defaultTheme`
 * picks a *theme* (an authored design system); `defaultColorScheme` picks an
 * *appearance* (light/dark), which every theme already has because the flip is
 * derived from one ramp rather than authored. "Theme `elegant`, appearance
 * follows the OS" has to be sayable, and a single union could not express it.
 */
const DesignSystemBlock = desc(
  z.strictObject({
    themes: desc(
      z.record(z.string(), DesignSystemEntry),
      'Named themes. `default` is the base; others may `extends` another and supply a partial patch. Light/dark is NOT a theme — the functional tokens flip per appearance within each one, so `default` already has both. Only the default theme is built today; multi-theme output and a picker are not wired yet.',
    ),
    defaultTheme: desc(
      z.optional(z.string()),
      'Which `themes` entry to use (convention: "default"). Validated against the map; selecting a non-default theme is not wired yet.',
    ),
    defaultColorScheme: desc(
      z.optional(z.enum(['light', 'dark', 'system'])),
      'Initial appearance. `"dark"` makes the site DARK-ONLY: the dark tokens become the `:root` appearance (with `color-scheme: dark`), no light block or `data-theme` flip is emitted, and the light-mode contrast checks are skipped — so a palette that only works dark (bright fills with dark text, for example) builds. Do not ship `<wc-color-scheme-toggle>` on such a site. `"system"` follows the OS via `prefers-color-scheme` and is what makes `<wc-color-scheme-toggle>`\'s "System" position resolve to anything — it removes the theme attribute, so without this the page falls through to light. It also gives a no-JS page the OS appearance. Defaults to `"light"`, because switching an existing site to `"system"` visibly flips it dark for dark-OS visitors.',
    ),
  }),
  'The design system: named themes plus the system-wide facts (which theme, which appearance). A bare design system, or a bare theme map, is accepted as shorthand for `{ themes: … }`.',
);

// ── Locales ─────────────────────────────────────────────────────────────────────

const LocaleSchema = z.strictObject({
  name: desc(z.string(), 'Display name of the locale (e.g. "English").'),
  tagline: desc(z.optional(z.string()), 'Site tagline in this locale.'),
  basePath: desc(z.optional(z.string()), 'URL prefix for this locale (e.g. "/fr").'),
});

// ── Domains ─────────────────────────────────────────────────────────────────────

const HttpRedirect = z.union([z.literal(301), z.literal(302), z.literal(307), z.literal(308)]);

const DomainAliasSchema = z.strictObject({
  domain: z.string(),
  redirectType: HttpRedirect,
  redirectTo: z.string(),
  environment: z.optional(z.string()),
});

// ── Contact / address (schema.org-aligned) ──────────────────────────────────────

const PostalAddressSchema = desc(
  z.strictObject({
    streetAddress: desc(
      z.optional(z.string()),
      'Street line. Optional: a business with no public street address (home-based, service-area) omits it, and the generated legal documents and JSON-LD simply leave the line out.',
    ),
    addressLocality: desc(z.string(), 'City.'),
    addressRegion: desc(z.optional(z.string()), 'State / province.'),
    postalCode: z.optional(z.string()),
    addressCountry: desc(z.string(), 'Country (ISO 3166-1 alpha-2 preferred).'),
  }),
  'schema.org `PostalAddress` field names, so JSON-LD generation is lossless.',
);

const ContactObjectSchema = z.strictObject({
  name: z.optional(z.string()),
  email: z.optional(z.email()),
  phone: z.optional(z.string()),
  address: z.optional(PostalAddressSchema),
});

// contact is either a string (location key reference) or an inline object
const ContactConfigSchema = z.union([z.string(), ContactObjectSchema]);

export type PostalAddress = z.infer<typeof PostalAddressSchema>;
export type ContactObject = z.infer<typeof ContactObjectSchema>;

// ── Locations (schema.org LocalBusiness) ────────────────────────────────────────

const GeoSchema = z.strictObject({
  latitude: z.number().check(z.gte(-90), z.lte(90)),
  longitude: z.number().check(z.gte(-180), z.lte(180)),
});

/** schema.org `OpeningHoursSpecification` — per-day open/close (24h `HH:MM`). */
const OpeningHoursSchema = z.strictObject({
  dayOfWeek: z.array(DayOfWeek),
  opens: z.string().check(z.regex(/^\d{2}:\d{2}$/)),
  closes: z.string().check(z.regex(/^\d{2}:\d{2}$/)),
});

/**
 * A dated deviation from the recurring `hours` — holiday hours, a one-off
 * closure, a temporary schedule. Same schema.org shape
 * (`OpeningHoursSpecification`), distinguished by carrying `validFrom`. A
 * full closure omits `opens`/`closes` rather than encoding an open interval.
 */
const SpecialHoursSchema = z.strictObject({
  validFrom: IsoDate,
  validThrough: z.optional(IsoDate),
  opens: z.optional(z.string().check(z.regex(/^\d{2}:\d{2}$/))),
  closes: z.optional(z.string().check(z.regex(/^\d{2}:\d{2}$/))),
});

// Common schema.org LocalBusiness subtypes (extend as needed).
const LocalBusinessType = z.enum([
  'LocalBusiness',
  'Store',
  'Restaurant',
  'CafeOrCoffeeShop',
  'ProfessionalService',
  'MedicalBusiness',
  'HealthAndBeautyBusiness',
  'HomeAndConstructionBusiness',
  'AutomotiveBusiness',
  'FinancialService',
  'LegalService',
  'RealEstateAgent',
  'Organization',
]);

// Platforms a location's listing can be pinned against. Mirrors the
// record-keyed-by-platform shape of `site.searchConsole`/`site.ads`.
const ListingPlatform = z.enum(['google', 'bing', 'apple']);

const LocationSchema = z.strictObject({
  slug: z.optional(LocalizableSchema),
  name: LocalizableSchema,
  email: z.optional(z.email()),
  phone: z.optional(z.string()),
  address: z.optional(PostalAddressSchema),
  geo: z.optional(GeoSchema),
  hours: z.optional(z.array(OpeningHoursSchema)),
  hoursSpecial: desc(
    z.optional(z.array(SpecialHoursSchema)),
    'Holiday/temporary hours, as dated deviations from the recurring `hours` — distinct from it because these carry a date range rather than a weekday.',
  ),
  type: z.optional(LocalBusinessType),
  description: z.optional(LocalizableSchema),
  areaServed: z.optional(z.array(z.string())),
  priceRange: z.optional(z.string()),
  paymentAccepted: z.optional(z.array(z.string())),
  currenciesAccepted: z.optional(Iso4217),
  knowsLanguage: z.optional(z.array(z.string())),
  photos: desc(
    z.optional(z.array(ImageRefSchema)),
    'Location photos (logo, storefront, interior, …) → JSON-LD `image`. Every listing platform (GBP, Bing Places, Apple Business Connect) wants these; none can derive them.',
  ),
  sameAs: desc(
    z.optional(z.array(z.url())),
    "This location's own profile URLs (its Google Business Profile, Bing Places listing, Apple Business Connect location, Facebook page, …) → JSON-LD `sameAs`. Distinct from `organization.sameAs`, which is the company overall — a multi-location org's locations do not share one GBP listing.",
  ),
  listings: desc(
    z.optional(z.partialRecord(ListingPlatform, z.string())),
    'External listing IDs for this location, keyed by platform — the Google Business Profile location id, the Bing Places business id, the Apple Business Connect location id. Not consumed by the generator today; recorded here so a future sync has a stable id to match against instead of risking a duplicate listing.',
  ),
});

// ── Organization (schema.org Organization) ──────────────────────────────────────

const OrganizationSchema = z.strictObject({
  name: desc(
    z.optional(LocalizableSchema),
    'Trading name, as a reader would recognise it (e.g. "Acme"). Localisable.',
  ),
  legalName: desc(
    z.optional(z.string()),
    'Registered legal name (e.g. "Acme Widgets Inc."). The generated legal documents prefer this over `name` — a policy is a statement by the legal entity.',
  ),
  foundingDate: desc(z.optional(IsoDate), 'Date the organization was founded (YYYY-MM-DD).'),
  logo: desc(z.optional(ImageRefSchema), 'Organization logo → JSON-LD `logo`.'),
  email: desc(
    z.optional(z.email()),
    'General contact address. Also the last fallback for privacy requests — see `contact`.',
  ),
  phone: desc(z.optional(z.string()), 'General contact telephone number.'),
  address: desc(
    z.optional(PostalAddressSchema),
    'Registered/mailing address. Its `addressRegion` and `addressCountry` are what the governing-law clause of the generated terms of service defaults to.',
  ),
  description: desc(
    z.optional(LocalizableSchema),
    'One or two sentences on what the organization does → JSON-LD `description` and a fallback for SEO. Localisable.',
  ),
  taxID: desc(z.optional(z.string()), 'Tax identification number.'),
  vatID: desc(z.optional(z.string()), 'VAT identification number.'),
  sameAs: desc(z.optional(z.array(z.url())), 'Profile URLs → JSON-LD `sameAs` (mirrors `links`).'),
});

// ── DNS ──────────────────────────────────────────────────────────────────────

const DnsRecordType = z.enum(['A', 'AAAA', 'CNAME', 'TXT', 'MX', 'NS', 'SRV', 'CAA', 'PTR', 'SOA']);

const DnsRecordSchema = z.strictObject({
  type: DnsRecordType,
  name: z.optional(z.string()),
  value: z.string(),
  ttl: z.optional(z.number().check(z.int(), z.positive())),
  proxied: z.optional(z.boolean()),
});

const DnsDomainSchema = z.strictObject({
  provider: z.optional(z.string()),
  nameservers: z.optional(z.array(z.string())),
  records: z.optional(z.array(DnsRecordSchema)),
});

// ── Environments ──────────────────────────────────────────────────────────────

const RobotsSchema = z.string(); // e.g. "index,follow" / "noindex,nofollow"

const EnvironmentSchema = z.strictObject({
  url: desc(
    z.url(),
    'Target origin of this environment: the domain it is (or will be) served on. May name a domain the site does not control yet.',
  ),
  defaultUrl: desc(
    z.optional(z.url()),
    "The worker's own hostname (`<name>.<account>.workers.dev`), written by `vitops hosting setup`. While set, and until `onDomain` is true, the environment is served from here: canonical URLs use it and robots is `noindex,nofollow`.",
  ),
  onDomain: desc(
    z.optional(z.boolean()),
    'Whether `url` is live. Only meaningful with `defaultUrl`: unset or false serves from `defaultUrl`; true serves from `url`. `vitops domain setup` flips it at cutover.',
  ),
  api: desc(z.optional(z.url()), 'API origin, when different from `url`.'),
  analytics: desc(z.optional(z.boolean()), 'Whether analytics fire in this environment.'),
  ads: desc(
    z.optional(z.boolean()),
    'Whether `site.ads` pixels fire in this environment. Defaults to `analytics`, then true — a preview deployment sending pageviews is survivable, one firing conversion pixels is not, so this can be turned off on its own.',
  ),
  robots: desc(z.optional(RobotsSchema), 'Robots policy (e.g. "noindex,nofollow" for dev).'),
  variant: desc(z.optional(z.string()), 'Active `abTesting.variants` key for this environment.'),
});

// ── A/B testing ─────────────────────────────────────────────────────────────────

const AbVariantSchema = z.strictObject({
  environment: z.string(),
  description: z.optional(z.string()),
  // Deliberate escape hatch: overrides are deep-merged into the raw config
  // before validation, so their shape is the config's own.
  overrides: z.optional(z.record(z.string(), z.unknown())),
});

/**
 * A runtime, per-visitor content experiment — deliberately separate from
 * `abTesting.variants` above, which targets a whole build/environment via
 * `overrides`. This is the opposite granularity: one page, cookie-pinned per
 * visitor, with the two variants written directly in the page itself (no
 * config-schema representation of "the content"). `site.experiments` is a
 * record so running more than one experiment on different pages at once is
 * just another key — nothing here assumes only one is active.
 */
const ExperimentSchema = z.strictObject({
  enabled: z.boolean(),
  category: desc(
    z.optional(z.enum(['analytics', 'marketing'])),
    "Consent category this experiment's assignment cookie waits on (default `analytics`) — independent of `site.tracking.category`, so an experiment never piggybacks on ad-attribution consent.",
  ),
  cookieName: desc(z.optional(z.string()), 'Default `_ab_<experiment key>`.'),
  cookieMaxAge: desc(z.optional(z.number().check(z.int(), z.positive())), 'Seconds.'),
  splitRatio: desc(
    z.optional(z.number().check(z.gte(0), z.lte(1))),
    'Fraction of new visitors auto-assigned to `variants[1]` (default 0.5). 0 means nobody is auto-assigned — a manually or query-param-set cookie still pins a visitor to `variants[1]`, which is what makes 0 a real blue/green-preview mode rather than a no-op.',
  ),
  variants: desc(
    z.tuple([z.string(), z.string()]),
    'Exactly two variant names, e.g. ["control", "new-form"]. `variants[0]` is the default a visitor with no assignment yet effectively sees.',
  ),
});

// ── Fonts (Astro Fonts API projection) ──────────────────────────────────────────
// Font *loading* — a serialisable projection of Astro's `fonts:[…]` config. A
// loader maps `provider` (string) → `fontProviders.<name>()`. Distinct from the
// design-system font *tokens* (`designSystem.themes.<theme>.fonts` / typography.families),
// which reference the same `cssVariable`.

const FontProvider = z.enum([
  'google',
  'fontsource',
  'adobe',
  'bunny',
  'fontshare',
  'googleicons',
  'npm',
  'local',
]);
const FontStyle = z.enum(['normal', 'italic']);
const FontDisplay = z.enum(['auto', 'block', 'swap', 'fallback', 'optional']);
const FontWeight = z.union([z.number(), z.string()]); // discrete, or a variable range like "100 900"

/** A local-font face (`provider: 'local'`). */
const FontVariantSchema = z.strictObject({
  src: z.array(z.string()),
  weight: z.optional(FontWeight),
  style: z.optional(FontStyle),
  unicodeRange: z.optional(z.array(z.string())),
  display: z.optional(FontDisplay),
});

export const SiteFontSchema = z.strictObject({
  name: z.string(),
  provider: FontProvider,
  cssVariable: z.string().check(z.regex(/^--/)),
  weights: z.optional(z.array(FontWeight)),
  styles: z.optional(z.array(FontStyle)),
  subsets: z.optional(z.array(z.string())),
  fallbacks: z.optional(z.array(z.string())),
  optimizedFallbacks: z.optional(z.boolean()),
  display: z.optional(FontDisplay),
  formats: z.optional(z.array(z.string())),
  unicodeRange: z.optional(z.array(z.string())),
  variants: z.optional(z.array(FontVariantSchema)), // local provider
  preload: desc(
    z.optional(
      z.union([
        z.boolean(),
        z.array(z.strictObject({ weight: FontWeight, style: z.optional(FontStyle) })),
      ]),
    ),
    'Emit `<Font preload />` for this family (true, or a list of weight/style faces).',
  ),
});

// ── Templates (nav / form / nodes) ──────────────────────────────────────────────

const PresentSchema = z.optional(z.record(z.string(), z.unknown()));

const NavItemSchema: z.ZodMiniType = z.strictObject({
  label: z.optional(LocalizableSchema),
  image: z.optional(ImageRefSchema),
  href: z.optional(z.string()),
  icon: z.optional(z.string()),
  attrs: AttrsSchema,
  itemAttrs: AttrsSchema,
  submenu: z.optional(
    z.strictObject({
      present: PresentSchema,
      get items() {
        return z.optional(z.array(NavItemSchema));
      },
    }),
  ),
});

const FormFieldType = z.enum([
  'text',
  'email',
  'tel',
  'url',
  'number',
  'password',
  'textarea',
  'select',
  'checkbox',
  // Several checkboxes under one name; the block renderer's own spelling, so a hand-written template
  // that copies a block's field list validates. `formTemplateFromBlock` writes `checkbox`.
  'checkboxes',
  'radio',
  'date',
  'file',
  'hidden',
]);

const FormFieldSchema = z.strictObject({
  name: z.string(),
  type: FormFieldType,
  label: z.optional(LocalizableSchema),
  required: z.optional(z.boolean()),
  validation: z.optional(z.string()), // regex source or named rule
  options: z.optional(
    z.union([z.string(), z.array(z.strictObject({ label: z.string(), value: z.string() }))]),
  ),
  attrs: AttrsSchema,
});

const ContentNodeSchema: z.ZodMiniType = z.strictObject({
  tag: z.string(),
  attrs: AttrsSchema,
  text: z.optional(z.string()),
  get children() {
    return z.optional(z.array(ContentNodeSchema));
  },
});

const TemplateSchema = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('nav'),
    tags: z.optional(z.array(z.string())),
    present: PresentSchema,
    items: z.optional(z.array(NavItemSchema)),
  }),
  z.strictObject({
    type: z.literal('form'),
    tags: z.optional(z.array(z.string())),
    present: PresentSchema,
    action: z.optional(z.string()),
    method: z.optional(z.enum(['get', 'post'])),
    fields: z.optional(z.array(FormFieldSchema)),
    submit: z.optional(z.record(z.string(), AttrValue)),
    honeypot: z.optional(z.boolean()),
  }),
  z.strictObject({
    type: z.literal('nodes'),
    tags: z.optional(z.array(z.string())),
    nodes: z.optional(z.array(ContentNodeSchema)),
  }),
]);

// ── Galleries / testimonials ────────────────────────────────────────────────────

const GalleryImageSchema = z.strictObject({
  src: z.string(),
  alt: LocalizableSchema,
  caption: z.optional(LocalizableSchema),
});

const GallerySchema = z.strictObject({
  title: z.optional(LocalizableSchema),
  tags: z.optional(z.array(z.string())),
  images: z.array(GalleryImageSchema),
});

const TestimonialItemSchema = z.strictObject({
  quote: LocalizableSchema,
  name: z.string(),
  role: z.optional(z.string()),
  rating: z.optional(z.number().check(z.gte(0), z.lte(5))),
  date: z.optional(IsoDate),
});

const TestimonialGroupSchema = z.strictObject({
  title: z.optional(LocalizableSchema),
  items: z.array(TestimonialItemSchema),
});

// ── Services (schema.org Offer) ─────────────────────────────────────────────────

const OfferSchema = z.strictObject({
  name: z.optional(LocalizableSchema),
  price: z.optional(z.union([z.string(), z.number()])),
  priceCurrency: z.optional(Iso4217),
  availability: z.optional(z.string()),
  url: z.optional(z.url()),
  validFrom: z.optional(IsoDate),
  priceValidUntil: z.optional(IsoDate),
});

const ServiceSchema = z.strictObject({
  name: LocalizableSchema,
  description: z.optional(LocalizableSchema),
  slug: z.optional(LocalizableSchema),
  offers: z.optional(z.array(OfferSchema)),
});

// ── SEO / social ─────────────────────────────────────────────────────────────

// ── Indexing ────────────────────────────────────────────────────────────────────

// ── Ad properties ───────────────────────────────────────────────────────────────

// ── Reviews ─────────────────────────────────────────────────────────────────────

// ── Plans & entitlements ───────────────────────────────────────────────────────

/**
 * The commercial plan/add-on a site is entitled to — distinct from a `Config`
 * section's own `enabled` flag. `enabled` answers "does this site do X at
 * all" (a capability switch); `plan` answers "is this client entitled to turn
 * X on" (a commercial switch one layer above). Absence means unrestricted,
 * matching every other opt-in block in `Config`. `key` is an open string, not
 * a closed enum, so a client-specific plan needs no schema change; `addons`
 * is checked against `PLAN_CAPABILITIES` below. The commercial catalogue
 * itself (plan names, pricing, which add-ons a plan bundles) stays
 * Portal-side — this only records which one a site has.
 */
const PlanSchema = z.strictObject({
  key: desc(
    z.string(),
    'Commercial plan identifier (e.g. "essentials", "growth") — open string, not a closed enum.',
  ),
  addons: desc(
    z.optional(z.array(z.string())),
    'Add-on keys this site is entitled to (e.g. "ab_testing", "server_side_tracking") — checked against PLAN_CAPABILITIES.',
  ),
});

// ── CRM ─────────────────────────────────────────────────────────────────────────

// ── Legal ───────────────────────────────────────────────────────────────────────

/**
 * Which template set the generated legal documents are written against. This is
 * a closed enum rather than a free string because an unrecognised value would
 * otherwise silently fall back to the wrong body of law; `validateConfig` rejects
 * anything without a registered template. Add a member here and a matching entry
 * in `legal/templates/index.ts` — the two are checked against each other.
 */
export const JURISDICTIONS = ['ca', 'qc'] as const;
const JurisdictionSchema = z.enum(JURISDICTIONS);
export type Jurisdiction = (typeof JURISDICTIONS)[number];

/**
 * The country each template set frames cross-border transfers as *leaving*.
 *
 * A jurisdiction's own country is not a transfer, so this is what filters the
 * disclosure lists — without it, `country: "Canada"` renders the incoherent
 * "outside of Canada, including Canada".
 *
 * It belongs to the **jurisdiction**, not to `organization.address`: a `ca` policy
 * says "outside of Canada" even for a business incorporated elsewhere. (The
 * address drives a different sentence — the terms' governing-law clause, via
 * `governingCountry`.) `satisfies` makes a new jurisdiction unable to forget it,
 * the same guard style as `TEMPLATES`.
 */
export const JURISDICTION_COUNTRIES = {
  ca: 'Canada',
  // Not a country: Law 25 frames transfers as leaving *Quebec*, so a provider
  // holding data elsewhere in Canada is a transfer for this template set.
  qc: 'Quebec',
} satisfies Record<Jurisdiction, string>;

/**
 * A third party that receives personal information. The generator derives the
 * ones it can see (analytics IDs, Turnstile, the deploy platform); this is for
 * the rest, which no other part of the config implies.
 *
 * Deliberately facts, not prose: the config records *what is true*, the template
 * owns *how it is said*. That keeps a policy correct when the wording changes.
 */
const ProcessorStorageSchema = z.strictObject({
  country: desc(
    z.string(),
    'A country or bloc where this provider stores or processes the information, as it should read in a sentence (e.g. "Canada", "the United States", "the European Union"). Naming the jurisdiction the policy is written for is meaningful: it says this information does not leave it.',
  ),
  scope: desc(
    z.optional(z.string()),
    'Which information is held there, as a noun phrase that reads after "in the case of" (e.g. "account and sign-in information", "mailbox contents"). Omit when this location holds everything the provider receives — a scoped entry claims LESS than an unscoped one, so omitting it is the safe default.',
  ),
});

const ProcessorSchema = z.strictObject({
  name: desc(z.string(), 'The provider, as a reader would recognise it (e.g. "Stripe").'),
  purpose: desc(
    z.string(),
    'Why they receive it, as a noun phrase that reads after "for" (e.g. "payment processing").',
  ),
  country: desc(
    z.optional(z.string()),
    'Shorthand for the common case where one country is both where they store it and whose laws reach it: asserts BOTH `storage: [{ country }]` AND `operatorCountry`. Reads inside a sentence (e.g. "the United States"). When the two differ — a Canadian region operated by a US company — state `storage` and `operatorCountry` instead; setting this alongside either is rejected.',
  ),
  storage: desc(
    z.optional(z.array(ProcessorStorageSchema)),
    'Where the information actually rests. Feeds the "stored or processed outside of <jurisdiction>" disclosure and nothing else. Several entries are allowed, each optionally scoped to a category of information — which is what makes a Canadian-region tenant holding identity data in the US expressible.',
  ),
  operatorCountry: desc(
    z.optional(z.string()),
    'The jurisdiction that can compel this provider to hand the information over — where it is established, or from which it is controlled. Reads after "the laws of" (e.g. "the United States"); a bloc is acceptable. A SEPARATE fact from `storage`, because privacy law cares about foreign *access*, not only foreign storage: a Canadian-region service run by a US company is `storage: [{ country: "Canada" }]` with `operatorCountry: "the United States"`.',
  ),
  privacyUrl: z.optional(z.url()),
});

// ── Accessibility statement ─────────────────────────────────────────────────────

/** The statute a statement cites. A closed list: AODA wording is only printed when named. */
export const ACCESSIBILITY_LAWS = ['aoda'] as const;
export type AccessibilityLaw = (typeof ACCESSIBILITY_LAWS)[number];

/** How the site was last checked, as the statement words it. */
export const ACCESSIBILITY_TESTING = [
  'automated',
  'keyboard',
  'screen-reader',
  'external-audit',
] as const;
export const ACCESSIBILITY_REVIEW_CADENCES = ['annually', 'semi-annually', 'quarterly'] as const;

/**
 * http(s) only. `z.url()` accepts any scheme (`javascript:` parses as a URL), and these end up as
 * links in a published page. The renderer drops an unsafe `href` regardless; this stops it being
 * written down in the first place.
 */
const HttpUrl = z.url().check(z.regex(/^https?:\/\//i));

/**
 * A legal document's meta description. One schema for all four documents, so they cannot drift.
 * Resolved by `legalDescription()` (`legal/descriptions.ts`).
 */
const LegalDescriptionSchema = desc(
  z.optional(LocalizableSchema),
  "Meta description of this document's page (what a search result shows under its title): a string for every language, or `{ en, fr }`. A language missing from the map gets the generated default in that language. Unset, a generated default naming the business is used, so legal pages never share the site tagline. On EmDash an editor can override it per page in the Legal admin.",
);

const AccessibilityStatementSchema = z.strictObject({
  enabled: z.boolean(),
  url: z.optional(z.url()),
  lastUpdated: z.optional(IsoDate),
  description: LegalDescriptionSchema,
  law: desc(
    z.optional(z.enum(ACCESSIBILITY_LAWS)),
    'The accessibility statute the statement cites. `aoda` (Accessibility for Ontarians with Disabilities Act) is the only member today. AODA wording is printed **only** when this is set, so a client outside Ontario never gets a statutory claim that is not theirs.',
  ),
  mandatory: desc(
    z.optional(z.boolean()),
    'The organization is legally required to conform (for AODA: 50 or more Ontario employees, or a public sector organization). The statement then says conformance is required rather than a goal. Not inferred from headcount: statute thresholds are not encoded here (see the `vitops-accessibility` skill for the tiers).',
  ),
  conformance: desc(
    z.optional(z.enum(['full', 'partial'])),
    'The site is fully or partially conformant with the target in `site.accessibility`. When unset the statement makes **no** conformance claim, only a goal. A claim needs `testedOn`, and `full` cannot be combined with `limitations`.',
  ),
  testedOn: desc(
    z.optional(IsoDate),
    'When the site was last tested. Required for any `conformance` claim.',
  ),
  testing: desc(
    z.optional(z.array(z.enum(ACCESSIBILITY_TESTING))),
    'How it was tested: `automated`, `keyboard`, `screen-reader`, `external-audit`.',
  ),
  auditor: desc(
    z.optional(z.string()),
    'Who ran an external audit, when `testing` includes `external-audit`.',
  ),
  limitations: desc(
    z.optional(
      z.array(
        z.strictObject({
          content: desc(z.string().check(z.minLength(1)), 'What is affected, in plain words.'),
          issue: desc(z.string().check(z.minLength(1)), 'What goes wrong, in plain words.'),
          alternative: desc(
            z.optional(z.string()),
            'How a person gets the same thing another way.',
          ),
          plannedFix: desc(z.optional(z.string()), 'When or whether it will be fixed.'),
        }),
      ),
    ),
    'Real, current accessibility problems. Only list what is true today. An empty or absent list prints "we are not aware of any current issues".',
  ),
  testedWith: desc(
    z.optional(
      z.strictObject({
        browsers: z.optional(z.array(z.string())),
        assistiveTech: z.optional(z.array(z.string())),
      }),
    ),
    'Overrides the browsers and assistive technology the statement lists as tested. The template has defaults; state only what was actually tested.',
  ),
  formats: desc(
    z.optional(z.array(z.string())),
    'Accessible formats offered on request, as plain nouns (`large print`, `accessible PDF`, `plain text`).',
  ),
  supports: desc(
    z.optional(z.array(z.string())),
    'Communication supports offered (`captioning`, `sign language interpretation`).',
  ),
  inPerson: desc(z.optional(z.string()), 'Where and when a person can ask in person.'),
  responseDays: desc(
    z.optional(z.int().check(z.positive())),
    'Business days within which a request or piece of feedback is answered. Used for both.',
  ),
  contact: desc(
    z.optional(ContactConfigSchema),
    'Who accessibility requests and feedback go to: an `organization.locations` key, or an inline contact. Falls back to `organization.contact`, then the primary location, then the organization email and address. Offer more than an email address.',
  ),
  feedbackUrl: desc(
    z.optional(HttpUrl),
    'An accessibility feedback form. Must itself be accessible and never the only route.',
  ),
  feedbackOwner: desc(
    z.optional(z.string()),
    'The role or team that reads feedback (`our web manager`).',
  ),
  policies: desc(
    z.optional(
      z.array(
        z.strictObject({
          title: desc(
            z.string().check(z.minLength(1)),
            'The document name, which becomes the link text and so must make sense on its own (no "click here").',
          ),
          url: z.optional(HttpUrl),
        }),
      ),
    ),
    'Accessibility policies and plans published on the site. Without a `url` the title is listed as available on request.',
  ),
  policiesOnRequest: desc(
    z.optional(z.boolean()),
    'Policies are available on request but not posted. Ignored when `policies` is set.',
  ),
  reviewCadence: desc(
    z.optional(z.enum(ACCESSIBILITY_REVIEW_CADENCES)),
    'How often the statement is reviewed.',
  ),
});

export type AccessibilityStatementConfig = z.infer<typeof AccessibilityStatementSchema>;

// ── The `site` section ──────────────────────────────────────────────────────────
// This published site: where it lives, what it says, how it is built. Everything
// here is a fact about a *presentation* of the organization — swap the site and
// these change while `organization` does not.

/**
 * What `vitops lint` leaves alone. A linter that cannot be told "this one is
 * deliberate" gets disabled wholesale, so the escape hatch has to be cheaper than
 * turning the command off. An inline `vitops-lint-ignore` comment covers one
 * place; this covers a place that is always exempt (vendored markup, a generated
 * page) or a class the site defines itself.
 */
const LintSchema = z.strictObject({
  ignore: desc(
    z.optional(z.array(z.string())),
    'File globs (relative to where `vitops lint` runs, e.g. `src/vendor/**`) that the linter skips entirely.',
  ),
  allowClasses: desc(
    z.optional(z.array(z.string())),
    'Class names the site defines itself (hand-written CSS, a third-party library) that the linter must not report as unresolvable.',
  ),
});

const SiteSectionSchema = z.strictObject({
  defaultLocale: desc(
    z.string(),
    'The locale used when none is specified; must be a `locales` key.',
  ),
  locales: desc(
    z.record(z.string(), LocaleSchema),
    'Locales the site is published in, keyed by BCP 47 tag (e.g. "en", "fr").',
  ),
  domains: desc(
    z.optional(
      z.strictObject({
        canonical: desc(
          z.url(),
          'The canonical origin used for absolute URLs, `<link rel="canonical">` and SEO, and the primary hostname: `https://example.com` (the apex, the default) or `https://www.example.com`. Once the site is live on it, `vitops domain setup` adds a Cloudflare Redirect Rule so the other one and plain HTTP answer 301 to it. Changing it on a live site can dip search rankings while Google moves its signals; the command warns when it does.',
        ),
        aliases: desc(
          z.optional(z.array(DomainAliasSchema)),
          'Alias domains and how they redirect to the canonical one.',
        ),
      }),
    ),
    'Canonical domain + redirecting aliases.',
  ),
  dns: desc(
    z.optional(z.record(z.string(), DnsDomainSchema)),
    'Desired DNS state per domain (provider, nameservers, records) — declarative reference, not applied automatically.',
  ),
  cloudflare: desc(
    z.optional(z.record(z.string(), z.unknown())),
    'Deliberate escape hatch for provider-specific Cloudflare settings — out of scope to model here.',
  ),
  google: desc(
    z.optional(
      z.strictObject({
        project: desc(
          z.string(),
          'Google Cloud project id that API usage is attributed to (quota and billing). One project per site keeps usage separate — Search Console today, Maps and anything else later. Sent as `x-goog-user-project`, which is required when the credential is a *user* one (an ADC login from `gcloud auth application-default login`, or `VITOPS_GOOGLE_*`): those use a shared OAuth client that carries no project of its own. A service-account credential belongs to a project already, so this is not needed for it. The identity must hold `serviceusage.services.use` on the project, and the APIs being called must be enabled there.',
        ),
      }),
    ),
    "This site's Google Cloud project. Not a secret — the credentials stay in the environment.",
  ),
  searchConsole: desc(
    z.optional(z.record(z.string(), SearchConsoleSetupSchema)),
    'Domains to onboard as Google Search Console *domain properties* via `vitops search setup`, keyed by bare hostname (mirrors `dns`). Credentials come from the environment (CLOUDFLARE_API_TOKEN + the Google OAuth vars) — never in this file. Set `google.project` when using a user credential.',
  ),
  environments: desc(
    z.record(z.string(), EnvironmentSchema),
    'Deploy environments (production, dev, …): URL, API origin, analytics toggle, robots policy, active A/B variant.',
  ),
  plan: desc(
    z.optional(PlanSchema),
    'Commercial plan/add-on entitlement, gating which capability fields below may be turned on. Absence means unrestricted.',
  ),
  abTesting: desc(
    z.optional(
      z.strictObject({
        enabled: z.boolean(),
        cookieName: z.optional(z.string()),
        cookieMaxAge: desc(z.optional(z.number().check(z.int(), z.positive())), 'Seconds.'),
        splitRatio: desc(
          z.optional(z.number().check(z.gte(0), z.lte(1))),
          'Fraction of traffic sent to the variant (0–1).',
        ),
        variants: desc(
          z.optional(z.record(z.string(), AbVariantSchema)),
          'Named variants; each targets an environment and may deep-merge config `overrides`.',
        ),
      }),
    ),
    'A/B testing: cookie-based split plus named variants whose `overrides` patch the config per environment.',
  ),
  experiments: desc(
    z.optional(z.record(z.string(), ExperimentSchema)),
    'Runtime, per-visitor content experiments — one config-schema-free page branches on a cookie the vitopsAbTesting() middleware assigns. Distinct from `abTesting`, which merges a whole build/environment variant at resolve time; this instead lets one page (e.g. a real, nav-linked /contact) run a copy test without a second URL or a second deploy. Keyed by an open experiment name so more than one can run at once.',
  ),
  fonts: desc(
    z.optional(z.array(SiteFontSchema)),
    'Font LOADING (a serialisable projection of the Astro Fonts API: provider, weights, subsets, preload). Font TOKENS live in `designSystem.themes.<theme>.fonts` and reference the same `cssVariable`.',
  ),

  tags: desc(
    z.optional(z.record(z.string(), z.unknown())),
    'Free-form content-tag taxonomy (site-specific; not interpreted by the generator).',
  ),
  postTypes: desc(
    z.optional(z.record(z.string(), z.unknown())),
    'Free-form content-type definitions (site-specific; not interpreted by the generator).',
  ),
  galleries: desc(
    z.optional(z.record(z.string(), GallerySchema)),
    'Named image galleries (title, tags, images with localisable alt/caption).',
  ),
  testimonials: desc(
    z.optional(z.record(z.string(), TestimonialGroupSchema)),
    'Named testimonial groups (quote, name, role, rating, date).',
  ),
  templates: desc(
    z.optional(z.record(z.string(), TemplateSchema)),
    'Named content templates rendered at SSR time: `nav` (menu trees), `form` (field lists + submit), or `nodes` (raw element trees).',
  ),
  navigation: desc(
    z.optional(
      z.strictObject({
        activeTemplate: desc(
          z.optional(
            z.strictObject({
              default: desc(z.optional(z.string()), 'A `templates` key.'),
              breakpoints: desc(
                z.optional(z.record(z.string(), z.string())),
                'Breakpoint name → `templates` key overrides.',
              ),
            }),
          ),
          'Which nav template is active, optionally per breakpoint.',
        ),
      }),
    ),
    'Site navigation settings (which nav template renders where).',
  ),
  chrome: desc(
    z.optional(ChromeSchema),
    'Page furniture: the masthead (top bar — position, glass/transparent surface, inset/floating layout, shadow/border, and a partial look per scroll state) and how its navigation behaves at each width (compact drawer or dropdown, mega tier). Read by `<Masthead />` and `<SiteNav />` via `resolveMasthead()` / `resolveNavOptions()`; a prop overrides a field per layout.',
  ),
  accessibility: desc(
    z.optional(AccessibilitySchema),
    'The accessibility target this site is held to: a WCAG `standard` and minimum `level` (`none`/`A`/`AA`/`AAA`), plus a recorded `acceptedRisk`. Sets whether a WCAG 2 contrast-ratio miss fails the build and whether `vitops audit` can fail. A target, not a claim of conformance.',
  ),
  seo: desc(
    z.optional(SeoSchema),
    'SEO defaults: site name, title/description defaults, robots policy, verification tokens, Open Graph + Twitter cards, and post-deploy indexing notification. Read by `<Seo />`, `vitops robots` and `vitops search notify`.',
  ),
  analytics: desc(
    z.optional(
      z.strictObject({
        googleAnalyticsId: z.optional(z.string()),
        plausibleDomain: z.optional(z.string()),
        googleTagManagerId: z.optional(z.string()),
        clarityId: desc(z.optional(z.string()), 'Microsoft Clarity project ID.'),
        matomo: desc(
          z.optional(
            z.strictObject({
              url: desc(z.string(), 'Instance base URL (self-hosted, or `*.matomo.cloud`).'),
              siteId: desc(z.string(), 'Site ID within that instance.'),
              cookies: desc(
                z.optional(z.boolean()),
                'Default false — Matomo runs cookieless (`disableCookies`), which is what lets the cookie notice state positively that it sets none.',
              ),
              abVariantDimensions: desc(
                z.optional(z.record(z.string(), z.number())),
                'Pre-created Matomo custom-dimension index per `site.experiments` key — Matomo requires the dimension to exist in the instance before a value can be pushed for it.',
              ),
            }),
          ),
          'Matomo instance.',
        ),
      }),
    ),
    'Analytics provider IDs (gated per environment via `environments.<env>.analytics`). Which provider is set is also what the generated privacy policy and cookie notice disclose — see `legal`.',
  ),
  notifications: desc(
    NotificationsSchema,
    'Where site notifications (form submissions, tracked calls) are sent, and whether submissions are also kept in the site database (`persist`). TODO: an `sms` channel — only `email` and `persist` are implemented.',
  ),
  tracking: desc(TrackingSchema, 'Ad-click attribution for conversion tracking.'),
  ads: desc(
    z.optional(z.partialRecord(AdProviderSchema, AdPropertySchema)),
    'Ad properties this site is linked to, keyed by platform. Read by `vitops ads setup` (ensure the DNS verification record), `vitops ads tags` (emit the consent-gated pixel), and the generated cookie notice (disclose what each pixel stores). Credentials never live here — the DNS write uses CLOUDFLARE_API_TOKEN from the environment.',
  ),
  reviews: desc(
    z.optional(ReviewsSchema),
    'Google Business Profile reviews to cache and display, keyed by `organization.locations`. Read by `vitops reviews`. Credentials never live here — a Google OAuth credential comes from the environment, same as `site.searchConsole`.',
  ),
  crm: desc(
    z.optional(CrmSchema),
    "Push form submissions into a client CRM (HubSpot, Zoho Bigin, or Jobber) alongside the notification email. Read by `createConversionRoute()`'s `crm` option and `vitops crm check`/`vitops crm setup`. Credentials never live here.",
  ),
  campaigns: desc(
    z.optional(CampaignsSchema),
    "Email-list signups (waitlist, blog updates, reports) subscribed through a campaign tool (Zoho Campaigns or SendFox). Independent of `site.crm`: a signup carries its own opt-in. Read by `createConversionRoute()`'s `campaigns` option. Credentials never live here.",
  ),
  security: desc(SecuritySchema, 'Security integrations (bot protection).'),
  legal: desc(
    z.optional(
      z.strictObject({
        jurisdiction: desc(
          z.optional(JurisdictionSchema),
          'Which legal template set the generated documents use. Default `ca`.',
        ),
        privacyPolicy: z.optional(
          z.strictObject({
            enabled: z.boolean(),
            url: z.optional(z.url()),
            lastUpdated: z.optional(IsoDate),
            description: LegalDescriptionSchema,
            privacyOfficer: desc(
              z.optional(ContactConfigSchema),
              'Who privacy requests go to. Falls back to `contact`, then `primaryLocation`.',
            ),
            privacyOfficerTitle: desc(
              z.optional(z.string()),
              'Title of the person in charge of the protection of personal information (e.g. "President"). Quebec Law 25 requires the title and contact details to be published; the `qc` templates print it beside the `privacyOfficer` contact. Not asserted when absent.',
            ),
            impactAssessments: desc(
              z.optional(z.boolean()),
              'Attests that a privacy impact assessment is carried out before personal information is communicated outside Quebec (Law 25, s. 17). The `qc` privacy policy states that assurance only when this is `true` — a fact the config cannot otherwise know, so it is never assumed.',
            ),
            retention: desc(
              z.optional(z.string()),
              'How long personal information is kept, in prose (e.g. "24 months after last contact").',
            ),
            processors: desc(
              z.optional(z.array(ProcessorSchema)),
              'Third parties that receive personal information and cannot be inferred from the rest of the config (payment processors, CRMs, mail senders). Known providers implied by `analytics`, `security` and `deployment` are added automatically — list only the rest.',
            ),
          }),
        ),
        termsOfService: z.optional(
          z.strictObject({
            enabled: z.boolean(),
            url: z.optional(z.url()),
            lastUpdated: z.optional(z.nullable(IsoDate)),
            description: LegalDescriptionSchema,
            governingLaw: desc(
              z.optional(z.string()),
              'Governing-law clause, in prose (e.g. "the Province of Ontario"). Defaults from the contact address.',
            ),
          }),
        ),
        accessibilityStatement: desc(
          z.optional(AccessibilityStatementSchema),
          'An accessibility statement generated from this block and `site.accessibility` (standard, level, high-contrast toggle). It asserts only what is declared: no conformance claim without `conformance` and `testedOn`, and `acceptedRisk` is never printed. Rendered by `vitops legal --doc accessibility`.',
        ),
        cookieConsent: z.optional(
          z.strictObject({
            enabled: z.boolean(),
            lastUpdated: desc(
              z.optional(IsoDate),
              'When the cookie notice last changed, printed on that page. Its own date: the privacy policy and terms each carry theirs.',
            ),
            description: LegalDescriptionSchema,
            type: desc(z.optional(z.enum(['opt-in', 'opt-out'])), 'Consent model.'),
            position: z.optional(z.enum(['top', 'bottom', 'center'])),
            categories: z.optional(z.array(z.string())),
          }),
        ),
      }),
    ),
    'Legal pages: which documents exist, where they live, and the facts the generated prose asserts.',
  ),
  icons: desc(
    z.optional(
      // LOOSE on purpose. The per-set keys below are the sets `iconMap` knows
      // semantically, but the value shape is "any iconify collection name → a
      // list of icons", which is open-ended by definition. A closed object
      // silently DROPPED unlisted collections (`icons: { ph: [...] }` vanished
      // in validateConfig with no error) while `generateIconInclude`'s parameter
      // type advertised `[prefix: string]` — so the config validated, the icons
      // never bundled, and the failure only showed as missing glyphs in prod.
      z.looseObject({
        ui: desc(z.optional(z.string()), 'Icon set used for UI chrome (e.g. "lucide", "ph").'),
        brand: desc(z.optional(z.string()), 'Icon set used for brand marks.'),
        weight: desc(
          z.optional(z.string()),
          'Weight for suffix-weighted sets like Phosphor ("regular" | "bold" | "duotone" | "fill" | "light" | "thin"). Ignored by sets that split weights across collections, e.g. Font Awesome.',
        ),
        sprite: desc(
          z.optional(z.boolean()),
          'Emit an SVG sprite (icons.svg) alongside the stylesheet, for consumers that cannot run an icon integration (Bricks/WordPress, EmDash renderers).',
        ),
        semantic: desc(z.optional(z.array(z.string())), 'Named semantic icons to include.'),
        'fa7-solid': z.optional(z.array(z.string())),
        'fa7-regular': z.optional(z.array(z.string())),
        'fa7-light': z.optional(z.array(z.string())),
        'fa7-thin': z.optional(z.array(z.string())),
        'fa7-brands': z.optional(z.array(z.string())),
        'simple-icons': z.optional(z.array(z.string())),
        'material-symbols': z.optional(z.array(z.string())),
        lucide: z.optional(z.array(z.string())),
        ph: z.optional(z.array(z.string())),
      }),
    ),
    'Icon sets and the specific icons to bundle from each (keys are iconify collection names).',
  ),
  favicon: desc(
    z.optional(
      z.strictObject({
        source: desc(z.string(), 'Source image (SVG/PNG) the favicon set is generated from.'),
        lowResSource: desc(
          z.optional(z.string()),
          'Alternate source for small raster sizes (16/32px) when the main source scales down poorly.',
        ),
        name: desc(
          z.optional(z.string()),
          'App name for the generated web manifest. Setting this AND `themeColor` emits `site.webmanifest` and links it, which gives supporting browsers the name, icons and colours for a cohesive theme. Neither alone does anything. Whether browsers may offer to install the site is a separate switch: `webmanifest.installable`.',
        ),
        themeColor: desc(
          z.optional(z.string()),
          'Browser UI colour, emitted as `<meta name="theme-color">` on every page — so it applies with or without a manifest. Note it is also half the manifest switch: see `name`.',
        ),
        backgroundColor: desc(
          z.optional(z.string()),
          'Background composited under the OPAQUE generated icons — `apple-touch-icon.png` and the maskable `icon-mask.png` — which are produced whether or not there is a manifest. Defaults to white, so a dark logo on a transparent source needs this set. It is also the manifest `background_color` when one is emitted, but it is not manifest-only.',
        ),
      }),
    ),
    'Favicon/PWA asset generation (consumed by `@getvitops/utils` favicon tooling).',
  ),
  webmanifest: desc(
    z.optional(
      z.strictObject({
        installable: desc(
          z.optional(z.boolean()),
          'Let browsers offer to install the site as an app (default false). On, the manifest says `display: "standalone"`, so Chromium and Edge show their install prompt and address-bar install icon. Off, it says `display: "browser"`: the manifest still themes the browser, but nothing offers to install it. No service worker is shipped either way.',
        ),
      }),
    ),
    'Web app manifest behaviour. The manifest itself is emitted when `favicon.name` and `favicon.themeColor` are both set.',
  ),
  deployment: desc(
    DeploymentSchema,
    'How the site is built and deployed (platform, commands, output directory) — informational for tooling.',
  ),
  lint: desc(
    z.optional(LintSchema),
    'Exemptions for `vitops lint`: file globs to skip and class names the site defines itself. A single deliberate exception belongs in an inline `vitops-lint-ignore` comment instead.',
  ),
});

// ── The `organization` section ──────────────────────────────────────────────────
// The company itself. `OrganizationSchema` above is the schema.org core; the
// section adds the things that describe the same entity rather than the site —
// where it operates, how to reach it, what it sells, where it can be found.
// Defined here rather than beside `OrganizationSchema` because it references
// `ServiceSchema`, which is declared further down.

const OrganizationSectionSchema = z.extend(OrganizationSchema, {
  contact: desc(
    z.optional(ContactConfigSchema),
    'Primary contact: either a `locations` key (string reference) or an inline name/email/phone/address object.',
  ),
  primaryLocation: desc(
    z.optional(z.string()),
    'The main `locations` key (for JSON-LD and defaults).',
  ),
  locations: desc(
    z.optional(z.record(z.string(), LocationSchema)),
    'Physical locations (schema.org LocalBusiness): address, geo, opening hours, service area.',
  ),
  services: desc(
    z.optional(z.record(z.string(), ServiceSchema)),
    'Services offered (schema.org Service/Offer): name, description, slug, price offers.',
  ),
  links: desc(
    z.optional(
      z.strictObject({
        googleMaps: z.optional(z.url()),
        instagram: z.optional(z.url()),
        facebook: z.optional(z.url()),
        x: z.optional(z.url()),
        linkedin: z.optional(z.url()),
        youtube: z.optional(z.url()),
        github: z.optional(z.url()),
      }),
    ),
    'Public profile URLs (also feed JSON-LD `sameAs` via `organization.sameAs`).',
  ),
});

// ── Top-level schema ────────────────────────────────────────────────────────────

/**
 * The `Config` document's own SHAPE version — distinct from `@getvitops/generator`'s
 * package version, which is CSS-release-driven (bumps on every design-system/CSS
 * change) and says nothing about whether `Config`'s shape moved. Bump this constant,
 * and add a new literal to `configVersion`'s union below, only when a future shape
 * change is disruptive enough to warrant a migration note — the same bar the
 * pre-3.0 flat-config migration (`MOVED_KEYS`) already set, now with a real field
 * to check instead of pattern-matching which keys are present after the fact.
 * Most releases add optional fields and need no bump at all.
 */
export const CONFIG_VERSION = 1;

export const ConfigSchema = z.strictObject({
  $schema: desc(
    z.optional(z.string()),
    'URL of the published config JSON Schema (stamped by `vitops init --site`) so editors provide autocomplete + validation.',
  ),
  configVersion: desc(
    z.optional(z.literal(CONFIG_VERSION)),
    'The config shape version (see `CONFIG_VERSION`) — absent reads as version 1, which is every config validated by this schema so far.',
  ),
  designSystem: DesignSystemBlock,
  organization: desc(
    z.optional(OrganizationSectionSchema),
    'The company: schema.org Organization details for JSON-LD (name, legalName, logo, tax IDs, sameAs), plus its contact, physical locations, services and public profiles. These stay true across sites — several sites can share one `organization` and differ only in `site`.',
  ),
  site: desc(
    SiteSectionSchema,
    'This published site: locales, domains, environments, content templates, SEO, analytics, legal documents, icons, favicon and deployment. Facts about a *presentation* of the organization rather than the organization itself.',
  ),
});

export type Config = z.infer<typeof ConfigSchema>;
/** The `organization` section — the company, independent of any one site. */
export type OrganizationConfig = z.infer<typeof OrganizationSectionSchema>;
/** The `site` section — one published presentation of the organization. */
export type SiteSection = z.infer<typeof SiteSectionSchema>;
/** One `fonts[]` entry — a serialisable projection of an Astro Fonts API family. */
export type SiteFont = z.infer<typeof SiteFontSchema>;
/** The `seo.indexing` block — what `vitops search notify` reads. */
export type SiteIndexing = z.infer<typeof IndexingSchema>;
/** IndexNow submission settings. The `key` is public by design. */
export type SiteIndexNow = z.infer<typeof IndexNowSchema>;
/** Google Search Console property settings. The credential is never in the config. */
export type SiteSearchConsole = z.infer<typeof SearchConsoleSchema>;
/** One `site.searchConsole` entry — a domain to onboard via `vitops search setup`. */
export type SiteSearchConsoleSetup = z.infer<typeof SearchConsoleSetupSchema>;
/** One `site.ads` entry — an ad property to link via `vitops ads setup`. */
export type SiteAdProperty = z.infer<typeof AdPropertySchema>;
/** The `site.reviews` block — what `vitops reviews` reads. */
export type SiteReviews = z.infer<typeof ReviewsSchema>;
/** One `site.reviews.locations` entry. */
export type SiteReviewLocation = z.infer<typeof ReviewLocationSchema>;
export type SitePlan = z.infer<typeof PlanSchema>;
export type SiteExperiment = z.infer<typeof ExperimentSchema>;

// ── JSON Schema + validation ────────────────────────────────────────────────────

export const CONFIG_SCHEMA_URL = 'https://unpkg.com/@getvitops/generator/config.schema.json';

/** The installed copy, not the unpinned unpkg URL — see `SCHEMA_LOCAL_PATH`'s twin. */
export const CONFIG_SCHEMA_LOCAL_PATH = './node_modules/@getvitops/generator/config.schema.json';

/** The published JSON Schema (draft-2020-12), derived from the zod schema. */
export const configJsonSchema = {
  $id: CONFIG_SCHEMA_URL,
  ...z.toJSONSchema(ConfigSchema, { target: 'draft-2020-12' }),
};

export type ConfigValidationResult =
  | { ok: true; data: Config; errors: [] }
  | { ok: false; data: undefined; errors: z.core.$ZodIssue[] };

type Issue = z.core.$ZodIssue;
const issue = (path: (string | number)[], message: string): Issue =>
  ({ code: 'custom', path, message }) as Issue;

/**
 * One entry per add-on key `site.plan.addons` can name: `label` is the human
 * name used in the validation error, `gates` answers whether the config
 * actually has the gated feature turned on. Kept beside `Config`/`validateConfig`
 * (not in `shared.ts`, despite that file's own small-lookup-table pattern —
 * `shared.ts` exists specifically to let `generate.ts` and `docs.ts` share data
 * without one importing the other, and neither of those needs this table;
 * `CRM_PROVIDER_BLOCKS` below is the closer precedent for "small map local to
 * `validateConfig`'s own concerns").
 *
 * `bookkeeping`/`support`/`software_licenses` — the Portal's other `feature_key`
 * values — intentionally have no entry here: they're pure Portal/billing
 * features with no `Config` counterpart, not a gap to fill in later.
 */
export interface PlanCapability {
  label: string;
  gates: (cfg: Config) => boolean;
}
export const PLAN_CAPABILITIES: Record<string, PlanCapability> = {
  ab_testing: {
    label: 'A/B testing',
    gates: (cfg) =>
      !!cfg.site.abTesting?.enabled ||
      Object.values(cfg.site.environments).some((e) => e.variant != null) ||
      // `site.experiments` (runtime, per-visitor — see ExperimentSchema) is a
      // separate mechanism from `abTesting` (build-time, whole-config
      // variants), added after this gate was first written, and was missed
      // here until found during downstream adoption planning: a site could
      // turn on a runtime experiment with no `ab_testing` add-on and this
      // check wouldn't catch it. Both mechanisms answer the same commercial
      // question — "is this site entitled to run an A/B test" — so both gate
      // the same add-on.
      Object.values(cfg.site.experiments ?? {}).some((e) => e.enabled),
  },
  server_side_tracking: {
    label: 'server-side conversion tracking',
    gates: (cfg) => !!cfg.site.tracking?.enabled,
  },
};

// ── Migration from the flat `SiteConfig` ────────────────────────────────────────

/**
 * Where each key of the old flat config now lives.
 *
 * This exists so the restructure fails with a sentence a reader can act on. Zod
 * reports a flat config as a dozen separate `unrecognized_keys` issues plus a
 * missing required `site` — an accurate description of the document that teaches
 * nobody where anything went. Checked first, and it short-circuits: once we know
 * the document is the old shape, every other error is downstream noise.
 */
const MOVED_KEYS: Record<string, 'site' | 'organization'> = {
  defaultLocale: 'site',
  locales: 'site',
  domains: 'site',
  dns: 'site',
  cloudflare: 'site',
  environments: 'site',
  abTesting: 'site',
  fonts: 'site',
  tags: 'site',
  postTypes: 'site',
  galleries: 'site',
  testimonials: 'site',
  templates: 'site',
  navigation: 'site',
  seo: 'site',
  analytics: 'site',
  notifications: 'site',
  tracking: 'site',
  security: 'site',
  legal: 'site',
  icons: 'site',
  favicon: 'site',
  deployment: 'site',
  contact: 'organization',
  primaryLocation: 'organization',
  locations: 'organization',
  services: 'organization',
  links: 'organization',
};

/**
 * Detect the pre-3.0 flat shape and name the moves.
 *
 * Keyed on a moved key sitting at the ROOT, not on the absence of `site` — a
 * config that simply forgot `site` should get the ordinary "required" error, and
 * a partially-migrated one (some keys moved, some not) is exactly the case worth
 * catching loudly.
 */
function migrationIssues(raw: unknown): Issue[] {
  if (typeof raw !== 'object' || raw == null || Array.isArray(raw)) return [];
  const found = Object.keys(raw).filter((k) => k in MOVED_KEYS);
  if (found.length === 0) return [];
  const moves = found.map((k) => `  ${k} → ${MOVED_KEYS[k]}.${k}`).join('\n');
  return [
    issue(
      [],
      'this is the pre-3.0 flat site config. The top level is now three sections — ' +
        '`designSystem`, `organization`, `site` — and these keys moved:\n' +
        `${moves}\n` +
        '`designSystem` and the fields already under `organization` stay where they are.',
    ),
  ];
}

/**
 * `unrecognized_keys` reports the offending keys structurally (`issue.keys`)
 * but zod's default message is a bare "Invalid input" — the same gap
 * `schema.ts`'s `explainRamp` works around for the design-system schema.
 * Config hits this on every keyed-record field (`site.ads`, `site.crm`'s
 * `fieldMap`, …), so it's a general post-processing step here rather than a
 * one-off. Not the same helper as `explainRamp`'s: that one also claims the
 * key was "ignored at generate time", which is true for a loose object's
 * silently-dropped extras but wrong here — a `partialRecord`'s key schema
 * (e.g. `AdProviderSchema`) genuinely rejects the config rather than
 * dropping the field, so this says "rejected", not "ignored".
 */
const explainUnrecognizedKeys = (issue: Issue): Issue => {
  if (issue.code !== 'unrecognized_keys') return issue;
  const keys = (issue as { keys?: string[] }).keys ?? [];
  if (!keys.length) return issue;
  return {
    ...issue,
    message: `unknown key${keys.length > 1 ? 's' : ''} ${keys.map((k) => `"${k}"`).join(', ')} — not part of the schema, rejected.`,
  };
};

/**
 * Validate a raw (already parsed) config: shape via zod, then the cross-field
 * integrity that JSON Schema can't express (referential keys, extends acyclicity).
 * These live only here — the published JSON Schema enforces shape, not integrity.
 */
export function validateConfig(input: unknown): ConfigValidationResult {
  const migration = migrationIssues(input);
  if (migration.length) return { ok: false, data: undefined, errors: migration };

  const parsed = z.safeParse(ConfigSchema, input);
  if (!parsed.success)
    return {
      ok: false,
      data: undefined,
      errors: parsed.error.issues.map(explainUnrecognizedKeys),
    };
  const cfg = parsed.data;
  const site = cfg.site;
  const org = cfg.organization;
  const errors: Issue[] = [];
  const has = (m: Record<string, unknown> | undefined, k: string) => !!m && k in m;

  if (!has(site.locales, site.defaultLocale))
    errors.push(
      issue(['site', 'defaultLocale'], `defaultLocale "${site.defaultLocale}" is not in locales`),
    );

  const themes = cfg.designSystem?.themes ?? {};
  const defaultTheme = cfg.designSystem?.defaultTheme;

  if (!has(themes, 'default') && defaultTheme == null)
    errors.push(issue(['designSystem', 'themes'], 'themes must include a "default" entry'));

  if (defaultTheme != null && !has(themes, defaultTheme))
    errors.push(
      issue(
        ['designSystem', 'defaultTheme'],
        `defaultTheme "${defaultTheme}" is not in designSystem.themes`,
      ),
    );

  for (const [key, entry] of Object.entries(themes)) {
    if (entry.extends != null && !has(themes, entry.extends))
      errors.push(
        issue(
          ['designSystem', 'themes', key, 'extends'],
          `extends "${entry.extends}" is not a themes key`,
        ),
      );
  }
  // extends acyclicity + each resolved theme is a complete DesignSystem
  for (const key of Object.keys(themes)) {
    try {
      resolveTheme(themes as Record<string, DesignSystemEntryT>, key);
    } catch (e) {
      errors.push(issue(['designSystem', 'themes', key], (e as Error).message));
    }
  }

  if (org?.primaryLocation != null && !has(org.locations, org.primaryLocation))
    errors.push(
      issue(
        ['organization', 'primaryLocation'],
        `primaryLocation "${org.primaryLocation}" is not in organization.locations`,
      ),
    );
  if (typeof org?.contact === 'string' && !has(org.locations, org.contact))
    errors.push(
      issue(
        ['organization', 'contact'],
        `contact "${org.contact}" is not an organization.locations key`,
      ),
    );

  for (const [name, v] of Object.entries(site.abTesting?.variants ?? {}))
    if (!has(site.environments, v.environment))
      errors.push(
        issue(
          ['site', 'abTesting', 'variants', name, 'environment'],
          `environment "${v.environment}" is not in site.environments`,
        ),
      );
  const canonical = site.domains?.canonical;
  if (canonical) {
    const u = URL.canParse(canonical) ? new URL(canonical) : undefined;
    if (u && u.protocol !== 'https:')
      errors.push(
        issue(
          ['site', 'domains', 'canonical'],
          `must use https: — the canonical redirect sends plain HTTP to it, so an http: canonical would point at an address that redirects`,
        ),
      );
    else if (u && (u.pathname !== '/' || u.search || u.hash || u.port))
      errors.push(
        issue(
          ['site', 'domains', 'canonical'],
          `must be a bare origin such as https://example.com, with no path, query or port`,
        ),
      );
  }
  for (const [i, a] of (site.domains?.aliases ?? []).entries())
    if (a.environment != null && !has(site.environments, a.environment))
      errors.push(
        issue(
          ['site', 'domains', 'aliases', i, 'environment'],
          `environment "${a.environment}" is not in site.environments`,
        ),
      );

  const templates = site.templates;
  const at = site.navigation?.activeTemplate;
  if (at?.default != null && !has(templates, at.default))
    errors.push(
      issue(
        ['site', 'navigation', 'activeTemplate', 'default'],
        `template "${at.default}" is not in site.templates`,
      ),
    );
  for (const [bp, tpl] of Object.entries(at?.breakpoints ?? {}))
    if (!has(templates, tpl))
      errors.push(
        issue(
          ['site', 'navigation', 'activeTemplate', 'breakpoints', bp],
          `template "${tpl}" is not in site.templates`,
        ),
      );

  // Legal. An enabled document is a promise to publish a specific, correct
  // sentence — so the inputs those sentences interpolate are required here
  // rather than allowed to render as a blank. `jurisdiction` needs no check:
  // the enum rejects an unregistered value at parse time.
  const privacy = site.legal?.privacyPolicy;
  /**
   * `country` is shorthand for BOTH `storage` and `operatorCountry`, so combining it
   * with either is genuinely ambiguous — is the shorthand narrowing the explicit
   * fact, or adding to it? Both readings are plausible and they make *contradictory
   * legal claims*, so this is rejected rather than resolved by a silent rule.
   *
   * Checked unconditionally, not gated on `privacy.enabled`: the fact is wrong
   * either way, and a document turned on later shouldn't surface it for the first
   * time. Here rather than as a `z.refine` on the schema because parse-time
   * rejection would make `resolveConfig` throw on the `vitops legal` path, which
   * has no formatting for a zod issue — `validateConfig` is where every other
   * cross-field legal requirement already lives, and it prints `path: message`.
   */
  for (const [i, p] of (privacy?.processors ?? []).entries())
    if (p.country != null && (p.storage != null || p.operatorCountry != null))
      errors.push(
        issue(
          ['site', 'legal', 'privacyPolicy', 'processors', i, 'country'],
          `processor "${p.name}": \`country\` is shorthand for BOTH \`storage\` and \`operatorCountry\`, so combining it with either makes the narrower claim ambiguous — drop \`country\` and state the two facts, or drop the two and keep the shorthand`,
        ),
      );
  if (typeof privacy?.privacyOfficer === 'string' && !has(org?.locations, privacy.privacyOfficer))
    errors.push(
      issue(
        ['site', 'legal', 'privacyPolicy', 'privacyOfficer'],
        `privacyOfficer "${privacy.privacyOfficer}" is not an organization.locations key`,
      ),
    );
  if (privacy?.enabled) {
    if (resolvePrivacyContact(cfg) == null)
      errors.push(
        issue(
          ['site', 'legal', 'privacyPolicy'],
          'privacyPolicy.enabled requires a contact for privacy requests — set site.legal.privacyPolicy.privacyOfficer, organization.contact, or organization.email/address',
        ),
      );
    if (site.domains?.canonical == null)
      errors.push(
        issue(
          ['site', 'legal', 'privacyPolicy'],
          'privacyPolicy.enabled requires site.domains.canonical — the policy states where information is held',
        ),
      );
  }

  // The accessibility statement. Same posture as the privacy policy: an enabled document is a public
  // statement, so what it needs is required here, and a claim it cannot support is rejected rather
  // than rendered.
  const statement = site.legal?.accessibilityStatement;
  const stPath = ['site', 'legal', 'accessibilityStatement'];
  if (typeof statement?.contact === 'string' && !has(org?.locations, statement.contact))
    errors.push(
      issue(
        [...stPath, 'contact'],
        `contact "${statement.contact}" is not an organization.locations key`,
      ),
    );
  if (statement?.enabled && resolveAccessibilityContact(cfg) == null)
    errors.push(
      issue(
        stPath,
        'accessibilityStatement.enabled requires a contact — set site.legal.accessibilityStatement.contact, organization.contact, or organization.email/address',
      ),
    );
  if (statement?.conformance != null && statement.testedOn == null)
    errors.push(
      issue(
        [...stPath, 'testedOn'],
        'a conformance claim needs the date the site was tested — set accessibilityStatement.testedOn, or remove `conformance`',
      ),
    );
  if (statement?.conformance === 'full' && (statement.limitations?.length ?? 0) > 0)
    errors.push(
      issue(
        [...stPath, 'conformance'],
        '`conformance: "full"` contradicts a non-empty `limitations` list — a site with known issues is partially conformant',
      ),
    );
  const level = site.accessibility?.level;
  if (statement?.mandatory && (level === 'none' || level === 'A'))
    errors.push(
      issue(
        [...stPath, 'mandatory'],
        `\`mandatory: true\` is incompatible with site.accessibility.level "${level}" — an organization required to conform is held to at least AA`,
      ),
    );
  for (const [i, p] of (statement?.policies ?? []).entries())
    if (GENERIC_LINK_TEXT.test(p.title.trim()))
      errors.push(
        issue(
          [...stPath, 'policies', i, 'title'],
          `policy title "${p.title}" is generic link text; it is read on its own by a screen reader, so name the document`,
        ),
      );

  // Indexing. Both defaults (the sitemap URL and the IndexNow key location) are
  // built from `domains.canonical`, so without it the block is unresolvable —
  // and the failure would otherwise surface at deploy time, as a submission
  // against `undefined/sitemap-index.xml`, rather than here.
  const indexing = site.seo?.indexing;
  if (indexing != null && site.domains?.canonical == null) {
    if (indexing.sitemapUrl == null)
      errors.push(
        issue(
          ['site', 'seo', 'indexing', 'sitemapUrl'],
          'site.seo.indexing needs site.domains.canonical to derive the sitemap URL — set one, or state sitemapUrl explicitly',
        ),
      );
    if (indexing.indexNow != null && indexing.indexNow.keyLocation == null)
      errors.push(
        issue(
          ['site', 'seo', 'indexing', 'indexNow', 'keyLocation'],
          'site.seo.indexing.indexNow needs site.domains.canonical to derive the key location — set one, or state keyLocation explicitly',
        ),
      );
  }

  // Ad properties. The capability table decides what is even askable of a platform,
  // so a token set on a platform that has no domain verification is not a harmless
  // extra field — it is a belief about what will happen on the next `ads setup`,
  // and nothing will. Better said here than discovered by the record never being
  // checked by anyone.
  for (const [provider, entry] of Object.entries(site.ads ?? {})) {
    if (entry == null) continue;
    const platform = AD_PLATFORMS[provider as AdProvider];
    const at = ['site', 'ads', provider];
    if (entry.domainVerification != null && platform.verification.method === 'none')
      errors.push(
        issue(
          [...at, 'domainVerification'],
          `${platform.name} has no domain verification — ${platform.verification.reason ?? 'nothing verifies a domain there'}. Remove the token; linking is the tag and the account id.`,
        ),
      );
    if (entry.domainVerification != null && entry.domain == null && site.domains?.canonical == null)
      errors.push(
        issue(
          [...at, 'domain'],
          `site.ads.${provider}.domainVerification needs a domain to put the record on — set site.domains.canonical, or state site.ads.${provider}.domain explicitly`,
        ),
      );
    if (entry.callTracking != null && !platform.websiteCallTracking)
      errors.push(
        issue(
          [...at, 'callTracking'],
          `${platform.name} cannot put a forwarding number on the website — only Google Ads can (Microsoft's exist only inside the ad, and only in the US/UK/AU). For a per-platform number, provision one with a call-tracking provider and state it in site.tracking.phoneNumbers.sources.${provider}.`,
        ),
      );
    if (entry.callTracking != null && site.tracking?.enabled !== true)
      errors.push(
        issue(
          [...at, 'callTracking'],
          `site.ads.${provider}.callTracking needs site.tracking.enabled: true — the capture script is what rewrites the tel: links Google's tag leaves untouched`,
        ),
      );
    if (entry.callTracking != null && entry.pixelId == null)
      errors.push(
        issue(
          [...at, 'callTracking'],
          `site.ads.${provider}.callTracking is addressed as AW-…/<label>, so it needs pixelId (the AW- conversion ID)`,
        ),
      );
    if (entry.accountId == null && entry.pixelId == null)
      errors.push(
        issue(
          at,
          `site.ads.${provider} identifies nothing — set accountId (the advertising account) and/or pixelId (the tag: ${platform.tag.needs} is what its snippet needs)`,
        ),
      );
  }

  // Call-tracking numbers. A tracking number is only ever shown by the capture script, and
  // Google supplies its own, so two settings that cannot both be true are rejected here
  // rather than discovered as a visitor shown one number while the call is attributed to another.
  const phones = site.tracking?.phoneNumbers;
  if (phones != null) {
    if (site.tracking?.enabled !== true)
      errors.push(
        issue(
          ['site', 'tracking', 'phoneNumbers'],
          'site.tracking.phoneNumbers needs site.tracking.enabled: true — the capture script is what swaps the number',
        ),
      );
    if (phones.sources.google != null && site.ads?.google?.callTracking != null)
      errors.push(
        issue(
          ['site', 'tracking', 'phoneNumbers', 'sources', 'google'],
          'site.ads.google.callTracking is set, so Google supplies its own forwarding number — remove the google entry here, or two numbers compete for one visitor',
        ),
      );
    if (Object.keys(phones.sources).length === 0)
      errors.push(
        issue(
          ['site', 'tracking', 'phoneNumbers', 'sources'],
          'site.tracking.phoneNumbers.sources is empty, so no visitor is ever shown a tracking number — add a number per platform, or remove phoneNumbers',
        ),
      );
  }

  // Masthead tone and shadow name things the design system defines. Checked only against a theme
  // that states them directly: a theme that `extends` another inherits roles and shadows this
  // pass cannot see, and a false rejection of a working config is worse than a missed typo.
  const mast = site.chrome?.masthead;
  const dsTheme = themes[defaultTheme ?? 'default'];
  if (mast && dsTheme && dsTheme.extends == null) {
    const role = mast.tone?.replace(/:solid$/, '');
    const roles = dsTheme.colors?.roles;
    if (role != null && roles != null && !has(roles, role))
      errors.push(
        issue(
          ['site', 'chrome', 'masthead', 'tone'],
          `"${role}" is not a colors.roles key — a masthead tone must name one of: ${Object.keys(roles).join(', ')}`,
        ),
      );
    const shadows = dsTheme.shadows;
    const named: Array<[string[], string | undefined]> = [
      [['elevation', 'shadow'], mast.elevation?.shadow],
      ...Object.entries(mast.states ?? {}).map(([state, st]): [string[], string | undefined] => [
        ['states', state, 'elevation', 'shadow'],
        st?.elevation ? st.elevation.shadow : undefined,
      ]),
    ];
    for (const [path, shadow] of named)
      if (shadow != null && shadows != null && !has(shadows, shadow))
        errors.push(
          issue(
            ['site', 'chrome', 'masthead', ...path],
            `"${shadow}" is not a designSystem.shadows key — one of: ${Object.keys(shadows).join(', ')}`,
          ),
        );
  }

  // Review locations. Each key must name a real physical location, and one with
  // a Google listing on record — `vitops reviews` has nothing to fetch otherwise,
  // and a key that merely typos an `organization.locations` entry would silently
  // fetch zero reviews rather than error.
  for (const [key, entry] of Object.entries(site.reviews?.locations ?? {})) {
    const at = ['site', 'reviews', 'locations', key];
    if (!has(org?.locations, key))
      errors.push(issue(at, `"${key}" is not an organization.locations key`));
    else if (org?.locations?.[key]?.listings?.google == null)
      errors.push(
        issue(
          at,
          `organization.locations.${key} has no listings.google id — record the GBP location id there first`,
        ),
      );
    if (entry.accountId == null && site.reviews?.accountId == null)
      errors.push(
        issue(
          [...at, 'accountId'],
          `no accountId — set site.reviews.accountId or site.reviews.locations.${key}.accountId`,
        ),
      );
  }

  // CRM. `provider` decides which block is required — a config naming a
  // provider with no matching block is a config `planCrm` in
  // `@getvitops/utils/crm` would report as off with a reason, but stopping it
  // at validation is louder than discovering it at first submission. One
  // table rather than a hand-written `if` per provider, so a fourth provider
  // added to `CRM_PROVIDERS` with no matching entry here is a type error
  // (`Record<CrmProviderConfig, …>`) instead of a silently unchecked block.
  if (site.crm) {
    const at = ['site', 'crm'];
    const CRM_PROVIDER_BLOCKS: Record<CrmProviderConfig, 'hubspot' | 'bigin' | 'jobber'> = {
      hubspot: 'hubspot',
      bigin: 'bigin',
      jobber: 'jobber',
    };
    const block = CRM_PROVIDER_BLOCKS[site.crm.provider];
    if (site.crm[block] == null)
      errors.push(
        issue(
          [...at, block],
          `site.crm.provider is "${site.crm.provider}" but site.crm.${block} is missing`,
        ),
      );
    const knownTrackingKeys = new Set([...TRACKED_PARAMS, 'landingPage', 'referrer', 'ab_variant']);
    for (const key of Object.keys(site.crm.trackingFields ?? {})) {
      if (!knownTrackingKeys.has(key))
        errors.push(
          issue(
            [...at, 'trackingFields', key],
            `"${key}" is not a recognised _ac attribution key — a typo'd key silently maps nothing`,
          ),
        );
    }
  }

  // Campaigns. Same shape as the CRM check above: the provider decides which per-list id and
  // which block is required, and a list missing its id would only fail at first signup.
  if (site.campaigns) {
    const at = ['site', 'campaigns'];
    const provider = site.campaigns.provider;
    // What each provider needs: the per-list id slot, and the block beside `lists` if it has one.
    const needs: Record<
      typeof provider,
      {
        idKey?: 'zohoCampaigns' | 'sendfox' | 'googleContacts' | 'microsoft365';
        block?: 'zohoCampaigns' | 'microsoft365' | 'zohoContacts';
      }
    > = {
      'zoho-campaigns': { idKey: 'zohoCampaigns', block: 'zohoCampaigns' },
      sendfox: { idKey: 'sendfox' },
      'google-contacts': { idKey: 'googleContacts' },
      'microsoft-365': { idKey: 'microsoft365', block: 'microsoft365' },
      // Labels only: Zoho's API cannot add a contact to a category, so a list has no id slot.
      'zoho-contacts': { block: 'zohoContacts' },
    };
    const { idKey, block } = needs[provider];
    if (block && site.campaigns[block] == null)
      errors.push(
        issue(
          [...at, block],
          `site.campaigns.provider is "${provider}" but site.campaigns.${block} is missing`,
        ),
      );
    for (const [key, list] of Object.entries(site.campaigns.lists)) {
      if (idKey && list[idKey] == null)
        errors.push(
          issue(
            [...at, 'lists', key, idKey],
            `list "${key}" has no ${idKey} id, but site.campaigns.provider is "${provider}"`,
          ),
        );
    }
  }

  // Plan entitlement. A gated feature turned on with no matching add-on is
  // rejected here rather than silently allowed — the toolchain enforcement
  // `site.plan` exists for in the first place (see PLAN_CAPABILITIES' docblock).
  for (const [key, cap] of Object.entries(PLAN_CAPABILITIES)) {
    if (cap.gates(cfg) && !(site.plan?.addons ?? []).includes(key))
      errors.push(
        issue(
          ['site', 'plan', 'addons'],
          `${cap.label} is enabled but site.plan doesn't list the "${key}" add-on`,
        ),
      );
  }

  if (errors.length) return { ok: false, data: undefined, errors };
  return { ok: true, data: cfg, errors: [] };
}

/**
 * Warning strings for an enabled `site.experiments` entry whose site also
 * configures Matomo but has no matching `abVariantDimensions` index — the
 * Matomo custom-dimension push for that experiment is silently skipped
 * without one, since Matomo requires the dimension to exist in the instance
 * first. A warning, not a `validateConfig` error, the same way
 * `localeConsistencyWarnings` (`@getvitops/astro/i18n.ts`) is: the pageview
 * still ships correctly, just without that one dimension, so this shouldn't
 * block a build — mirrors that function's shape (pure, `[]` when nothing to
 * warn about) rather than adding a `warnings` field to `ConfigValidationResult`.
 */
export function experimentDimensionWarnings(
  site:
    | {
        experiments?: Record<string, { enabled: boolean }>;
        analytics?: { matomo?: { abVariantDimensions?: Record<string, number> } };
      }
    | null
    | undefined,
): string[] {
  if (!site?.experiments || !site.analytics?.matomo) return [];
  const dimensions = site.analytics.matomo.abVariantDimensions ?? {};
  const warnings: string[] = [];
  for (const [key, experiment] of Object.entries(site.experiments)) {
    if (experiment.enabled && dimensions[key] == null)
      warnings.push(
        `experiments.${key}: Matomo is configured but site.analytics.matomo.abVariantDimensions.${key} ` +
          `isn't set — this experiment's variant won't reach Matomo as a custom dimension until you ` +
          `create the dimension in your Matomo instance and record its index here.`,
      );
  }
  return warnings;
}

/**
 * Resolve who privacy requests go to: the explicit privacy officer, else the
 * organization's contact, else its primary location, else the organization itself.
 *
 * Exported because `validateConfig` and the legal-document derivation must agree
 * on it exactly — a config that validates must be one the policy can render, and
 * two copies of this precedence would drift into a policy with a blank address.
 *
 * Note every candidate but the first now lives in `organization`, and the first
 * (`site.legal.privacyPolicy.privacyOfficer`) still dereferences against
 * `organization.locations` — the officer is a person at the company, named by the
 * site because a company may publish more than one policy.
 */
export function resolvePrivacyContact(cfg: Config): ContactObject | undefined {
  const org = cfg.organization;
  // A location's `name` is Localizable and a contact's is a plain string; the
  // name is not used in the rendered address, so drop it rather than pick a locale.
  const deref = (c: string | ContactObject | undefined): ContactObject | undefined => {
    if (c == null) return undefined;
    if (typeof c !== 'string') return c;
    const loc = org?.locations?.[c];
    return loc && { email: loc.email, phone: loc.phone, address: loc.address };
  };
  const candidates = [
    deref(cfg.site.legal?.privacyPolicy?.privacyOfficer),
    deref(org?.contact),
    deref(org?.primaryLocation),
    org && { email: org.email, phone: org.phone, address: org.address },
  ];
  // A contact with no reachable channel is not a contact — skip to the next.
  return candidates.find((c) => c != null && (c.email != null || c.address != null));
}

/**
 * Link text that means nothing on its own. A screen reader user often lists a page's links out of
 * context, so each must name where it goes (WCAG 2.4.9). Exported for the statement's own test.
 */
export const GENERIC_LINK_TEXT =
  /^(click here|click|here|link|this link|this|read more|more|learn more|details|info)$/i;

/**
 * Who accessibility requests and feedback go to. The same shape and precedence as
 * `resolvePrivacyContact`: the statement's own contact, then the organization's. A contact with no
 * reachable channel is skipped, since a statement that says "contact us" with nothing to contact is
 * worse than no statement.
 *
 * Exported because `validateConfig` and the document derivation must agree on it exactly.
 */
export function resolveAccessibilityContact(cfg: Config): ContactObject | undefined {
  const org = cfg.organization;
  const deref = (c: string | ContactObject | undefined): ContactObject | undefined => {
    if (c == null) return undefined;
    if (typeof c !== 'string') return c;
    const loc = org?.locations?.[c];
    return loc && { email: loc.email, phone: loc.phone, address: loc.address };
  };
  const candidates = [
    deref(cfg.site.legal?.accessibilityStatement?.contact),
    deref(org?.contact),
    deref(org?.primaryLocation),
    org && { email: org.email, phone: org.phone, address: org.address },
  ];
  return candidates.find(
    (c) => c != null && (c.email != null || c.phone != null || c.address != null),
  );
}

/**
 * Warnings for an enabled accessibility statement: things that are legal but probably not what the
 * author meant. Not errors, so they never block a build, and a separate pure function rather than a
 * `warnings` field on `ConfigValidationResult` (the shape `experimentDimensionWarnings` uses).
 */
export function accessibilityStatementWarnings(cfg: Config): string[] {
  const st = cfg.site.legal?.accessibilityStatement;
  if (!st?.enabled) return [];
  const out: string[] = [];
  const c = resolveAccessibilityContact(cfg);
  const channels = [c?.email, c?.phone, c?.address].filter((x) => x != null).length;
  if (channels === 1 && c?.email != null)
    out.push(
      'accessibilityStatement: the only contact channel is an email address. Offer at least one more (a phone number, a postal address) so asking for an accessible format is itself accessible.',
    );
  if (st.testing?.includes('external-audit') && st.auditor == null)
    out.push(
      'accessibilityStatement: `testing` includes `external-audit` but `auditor` is not set.',
    );
  if (st.conformance != null && st.lastUpdated == null)
    out.push(
      'accessibilityStatement: a conformance claim is stated without `lastUpdated`, so a reader cannot tell how current it is.',
    );
  const level = cfg.site.accessibility?.level;
  if (level === 'none' || level === 'A')
    out.push(
      `accessibilityStatement: site.accessibility.level is "${level}", so the statement will name that as the target. Most accessibility law asks for AA.`,
    );
  return out;
}

/**
 * Warnings for a site that keeps its form submissions (`site.notifications.persist`): the lead log
 * holds names, addresses, phone numbers and IPs, and a visitor is owed a statement of how long. Not
 * errors, so they never block a build; the same shape as `accessibilityStatementWarnings`.
 *
 * The privacy policy states the period itself, derived from `retentionDays` (`leadRetention` in
 * `legal/derive.ts`), so the one way it goes wrong is that the policy is not being generated.
 */
export function leadLogWarnings(cfg: Config): string[] {
  const persist = cfg.site.notifications?.persist;
  if (!persist) return [];
  const out: string[] = [];
  const policy = cfg.site.legal?.privacyPolicy;
  if (!policy?.enabled)
    out.push(
      'notifications.persist keeps form submissions (names, emails, phone numbers, IPs), but `site.legal.privacyPolicy` is not enabled, so no generated policy tells visitors how long they are kept. Enable it, or state the period in your own policy.',
    );
  else if (policy.retention)
    out.push(
      '`site.legal.privacyPolicy.retention` and `site.notifications.persist` both state a retention period, and the privacy policy publishes both. Check they agree: the first is your own wording, the second is what the lead log actually enforces.',
    );
  return out;
}

/** Longer than this, a search result cuts the description off. */
export const LEGAL_DESCRIPTION_MAX = 160;

/**
 * Warnings for a `site.legal.<doc>.description` that a search result would truncate. Not errors,
 * so they never block a build; the same shape as `accessibilityStatementWarnings`.
 */
export function legalDescriptionWarnings(cfg: Config): string[] {
  const legal = cfg.site.legal;
  const blocks = {
    privacyPolicy: legal?.privacyPolicy,
    termsOfService: legal?.termsOfService,
    cookieConsent: legal?.cookieConsent,
    accessibilityStatement: legal?.accessibilityStatement,
  };
  const out: string[] = [];
  for (const [name, block] of Object.entries(blocks)) {
    const value = block?.description;
    if (value == null) continue;
    const entries: [string, string][] =
      typeof value === 'string' ? [['', value]] : Object.entries(value);
    for (const [locale, text] of entries)
      if (text.trim().length > LEGAL_DESCRIPTION_MAX)
        out.push(
          `legal.${name}.description${locale ? `.${locale}` : ''} is ${text.trim().length} characters; search results cut descriptions off at about ${LEGAL_DESCRIPTION_MAX}.`,
        );
  }
  return out;
}

// ── Theme resolution (extends) ──────────────────────────────────────────────────

type DesignSystemEntryT = Partial<DesignSystem> & { displayName?: unknown; extends?: string };

/**
 * Resolve a design-system theme by following its `extends` chain and deep-merging
 * base → child (child wins; arrays replace wholesale, correct for token overrides).
 * Throws on unknown keys or an `extends` cycle. The result is a plain
 * `DesignSystem` (validate it against `DesignSystemSchema` for completeness).
 */
export function resolveTheme(
  designSystem: Record<string, DesignSystemEntryT>,
  key: string,
): DesignSystem {
  const chain: DesignSystemEntryT[] = [];
  const seen = new Set<string>();
  let cur: string | undefined = key;
  while (cur != null) {
    if (seen.has(cur)) throw new Error(`extends cycle in designSystem at "${cur}"`);
    seen.add(cur);
    const entry: DesignSystemEntryT | undefined = designSystem[cur];
    if (entry == null) throw new Error(`designSystem theme "${cur}" not found`);
    chain.unshift(entry);
    cur = entry.extends;
  }
  const out: Record<string, unknown> = {};
  for (const entry of chain) {
    const { extends: _e, displayName: _d, ...ds } = entry;
    deepMerge(out, ds as Record<string, unknown>);
  }
  return out as DesignSystem;
}

/**
 * Normalise the two `designSystem` shorthands to the canonical
 * `{ themes: { … } }` shape.
 *
 * Both are keyed off what CANNOT be a theme name in the other reading:
 *  - `colors` → a bare `DesignSystem` was written inline.
 *  - `themes` → already canonical.
 *  - neither → the legacy bare theme map, from before the block gained
 *    system-wide fields. Every config authored against the old schema takes this
 *    branch, which is what keeps the change forgiving at runtime even though the
 *    published JSON Schema moved.
 */
function normaliseDesignSystem(raw: Record<string, unknown>): void {
  const ds = raw.designSystem as Record<string, unknown> | undefined;
  if (ds == null || typeof ds !== 'object') return;
  if ('themes' in ds) return;
  raw.designSystem = 'colors' in ds ? { themes: { default: ds } } : { themes: ds };
}

/**
 * Resolve a raw (already-parsed) config into a validated `Config`:
 *  1. strip YAML nulls,
 *  2. normalise the `designSystem` shorthands to `{ themes: … }`,
 *  3. apply the active A/B variant's `overrides` (by `siteEnv`),
 *  4. validate (shape + cross-field).
 * Pure — no YAML/env access. A loader supplies `siteEnv`.
 *
 * Steps 2 and 3 are in this order deliberately. Normalising first means an
 * `abTesting` override always addresses the canonical shape
 * (`designSystem.themes.<name>`), whatever shorthand the base config used. With
 * the merge first, an override's key path depended on how the base happened to be
 * written — so the same patch hit a different place in two configs that were
 * otherwise equivalent.
 *
 * The A/B lookup reads `site.environments` / `site.abTesting`, and the overrides
 * still deep-merge at the **root** — a variant patches whichever section it names,
 * which is what lets one target `designSystem` and another `site.seo`.
 */
export function resolveConfig(input: unknown, siteEnv = 'production'): Config {
  const raw = stripNulls(input) as Record<string, unknown>;

  normaliseDesignSystem(raw);

  const site = raw.site as Record<string, unknown> | undefined;
  const envConfig = (site?.environments as Record<string, { variant?: string }> | undefined)?.[
    siteEnv
  ];
  if (envConfig?.variant) {
    const overrides = (
      site?.abTesting as { variants?: Record<string, { overrides?: Record<string, unknown> }> }
    )?.variants?.[envConfig.variant]?.overrides;
    if (overrides) {
      // An override may itself use a shorthand; normalise it to the same shape or
      // deepMerge would nest a bare map under the canonical one.
      normaliseDesignSystem(overrides);
      deepMerge(raw, overrides);
    }
  }

  const result = validateConfig(raw);
  if (!result.ok) {
    const msg = result.errors
      .map((e) => `  ${e.path.join('.') || '<root>'}: ${e.message}`)
      .join('\n');
    throw new Error(`Invalid config:\n${msg}`);
  }
  return result.data;
}

// ── Accepting either config kind ────────────────────────────────────────────────

/**
 * The default file name for the umbrella `Config`. Pure data, so it is safe to import
 * from a Worker; the filesystem check that notices a leftover pre-rename file lives in
 * `legacy-config.ts`, which is Node-only.
 *
 * Named for the toolchain, not for one output: the document carries the design system
 * and the organization as well as the site, and those serve more than websites.
 */
export const CONFIG_FILENAME = 'vitops.json';

/**
 * Is this raw config a full `Config` rather than a bare `design-system.json`?
 *
 * The discriminator is **total**, not a heuristic, and both halves are load-
 * bearing: `ConfigSchema` cannot validate without a `designSystem` (it is a
 * required key), and `DesignSystemSchema` is strict, so a `designSystem` key in a
 * design system is an `unrecognized_keys` error. No document can be read as both,
 * and no document that is neither reaches here without failing validation anyway.
 *
 * The restructure did not weaken this: `designSystem` stayed at the root
 * precisely so the discriminator kept working unchanged.
 *
 * Deliberately shape-based rather than filename-based: consumers name this file
 * whatever suits them (`company.json`, `vitops.json`, `vitops.config.json`), and a
 * rule keyed to a name would silently stop working the moment someone renamed it.
 */
export function isConfig(raw: unknown): boolean {
  return typeof raw === 'object' && raw != null && !Array.isArray(raw) && 'designSystem' in raw;
}

/** What a config file turned out to hold. */
export interface ResolvedInput {
  /** The design system to build from — a resolved theme, if the input was a full `Config`. */
  designSystem: DesignSystem;
  /** The whole config, when that is what the input was. */
  config?: Config;
  /** Which `themes` key was selected. Absent for a bare `design-system.json`. */
  theme?: string;
}

/**
 * Resolve a raw config of either kind into the design system to build from.
 *
 * Every entry point that used to take a `design-system.json` goes through this,
 * so a consumer who keeps their tokens inside the larger config points the
 * same option at that file instead of maintaining a second one. The config
 * is handed back too, because the parts of generation that depend on site-level
 * facts (`designSystem.defaultColorScheme`, the legal documents, the icon
 * sprite) would otherwise need the same path declared a second time.
 *
 * The returned `designSystem` is **not** validated here — the caller does that,
 * so it can say which file and which theme the errors belong to. Validation of
 * the config itself has already happened (`resolveConfig` throws).
 */
export function resolveInput(
  raw: unknown,
  opts: { theme?: string; siteEnv?: string } = {},
): ResolvedInput {
  if (!isConfig(raw)) {
    if (opts.theme != null)
      throw new Error(
        `theme "${opts.theme}" was requested, but this is a design-system.json — it holds one ` +
          'design system and no `themes` map. Point at a full config to select a theme.',
      );
    return { designSystem: raw as DesignSystem };
  }
  const config = resolveConfig(raw, opts.siteEnv);
  const themes = (config.designSystem?.themes ?? {}) as Record<string, DesignSystemEntryT>;
  const theme = opts.theme ?? config.designSystem?.defaultTheme ?? 'default';
  if (!(theme in themes))
    throw new Error(
      `designSystem.themes has no "${theme}" entry (found: ${Object.keys(themes).join(', ') || 'none'})`,
    );
  return { designSystem: resolveTheme(themes, theme), config, theme };
}

// ── Helpers ─────────────────────────────────────────────────────────────────────

/** Strip nulls (YAML `~`/`null`) → undefined so optional fields validate. */
export function stripNulls(obj: unknown): unknown {
  if (obj === null) return undefined;
  if (Array.isArray(obj)) return obj.map(stripNulls);
  if (obj && typeof obj === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
      const stripped = stripNulls(value);
      if (stripped !== undefined) result[key] = stripped;
    }
    return result;
  }
  return obj;
}

/** Deep-merge `source` into `target` (in place). Arrays replace wholesale. */
export function deepMerge(target: Record<string, unknown>, source: Record<string, unknown>) {
  for (const key of Object.keys(source)) {
    const s = source[key];
    const t = target[key];
    if (
      s &&
      typeof s === 'object' &&
      !Array.isArray(s) &&
      t &&
      typeof t === 'object' &&
      !Array.isArray(t)
    ) {
      deepMerge(t as Record<string, unknown>, s as Record<string, unknown>);
    } else {
      target[key] = s;
    }
  }
}

// ── Design-system patch write-back ──────────────────────────────────────────
// Shared by @getvitops/vite's dev-only `/__vitops/design-system` endpoint and
// the EmDash design-system-editor plugin route (see AGENTS.md's "live theme
// editor" and "EmDash plugin as the design-system editing surface" sections)
// — one place "patch a config file's design-system subtree" lives, rather
// than each consumer inventing its own copy.

/**
 * Where the design system lives inside a config file on disk.
 *
 * `[]` for a `design-system.json` — the file *is* the design system. For a
 * site config it is under `designSystem`, and this reads the **raw** object
 * rather than the resolved one because a write-back has to land where the
 * author actually put it. `resolveConfig` normalises the two shorthands in
 * memory; a writer that assumed the canonical shape would grow a second
 * `themes` key beside the author's bare map and silently stop editing
 * anything.
 */
export function designSystemPath(raw: unknown, theme = 'default'): string[] {
  if (!isConfig(raw)) return [];
  const ds = (raw as Record<string, unknown>).designSystem as Record<string, unknown>;
  if (ds != null && typeof ds === 'object') {
    if ('themes' in ds) return ['designSystem', 'themes', theme];
    // A bare `DesignSystem` written inline — one theme, and it is `default`.
    if ('colors' in ds) return ['designSystem'];
  }
  return ['designSystem', theme]; // the legacy bare theme map
}

export const getAt = (obj: unknown, path: string[]): unknown =>
  path.reduce<unknown>((cur, k) => (cur as Record<string, unknown>)?.[k], obj);

/** Return a copy of `obj` with `path` replaced by `value`. Creates missing objects. */
export function setAt(obj: unknown, path: string[], value: unknown): unknown {
  if (!path.length) return value;
  const [head, ...rest] = path as [string, ...string[]];
  const base = (typeof obj === 'object' && obj !== null ? obj : {}) as Record<string, unknown>;
  return { ...base, [head]: setAt(base[head], rest, value) };
}

/**
 * Recursively merge a patch into a config, returning a new value rather than
 * mutating either argument. Plain objects merge key-wise; everything else
 * (scalars, and arrays — a token list is replaced, not appended) is
 * overwritten by the patch. Distinct from `deepMerge` above (which mutates
 * `target` in place and requires both sides to already be objects) — this one
 * has to handle `base` being `undefined` (a patch targeting a path that
 * doesn't exist yet) and a patch that is itself a scalar or array.
 */
export function mergePatch(base: unknown, patch: unknown): unknown {
  const isPlain = (v: unknown): v is Record<string, unknown> =>
    typeof v === 'object' && v !== null && !Array.isArray(v);
  if (!isPlain(base) || !isPlain(patch)) return patch;
  const out: Record<string, unknown> = { ...base };
  for (const [k, v] of Object.entries(patch)) out[k] = mergePatch(base[k], v);
  return out;
}

/** Printed width a rewritten config file is wrapped to — matches the repo formatter's default. */
const PRINT_WIDTH = 100;

/**
 * Serialize a config the way a formatter would: 2-space indent, but arrays of
 * scalars kept on one line when they fit.
 *
 * `JSON.stringify(v, null, 2)` explodes every array onto its own lines, so
 * writing back a two-key patch would reflow a whole `design-system.json` — a
 * diff nobody can review, for a change of two values. Matching the
 * prevailing style keeps the write surgical, which is the whole point of
 * saving to source rather than copying a patch by hand.
 */
export function formatConfig(value: unknown, col = 0, indent = 0): string {
  const pad = ' '.repeat(indent);
  if (Array.isArray(value)) {
    if (!value.length) return '[]';
    if (value.every((v) => v === null || typeof v !== 'object')) {
      const inline = `[${value.map((v) => JSON.stringify(v)).join(', ')}]`;
      if (col + inline.length <= PRINT_WIDTH) return inline;
    }
    const items = value.map((v) => `${pad}  ${formatConfig(v, indent + 2, indent + 2)}`);
    return `[\n${items.join(',\n')}\n${pad}]`;
  }
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>);
    if (!entries.length) return '{}';
    const items = entries.map(([k, v]) => {
      const head = `${pad}  ${JSON.stringify(k)}: `;
      return head + formatConfig(v, head.length, indent + 2);
    });
    return `{\n${items.join(',\n')}\n${pad}}`;
  }
  return JSON.stringify(value) ?? 'null';
}
