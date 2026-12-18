/**
 * Every `vitops` command, in one list.
 *
 * Help, `--help --json`, the unknown-command message, deprecation warnings and the steps
 * `vitops setup` runs are all read from here, so none of them can drift from what dispatches.
 *
 * Shape (9.x): each tool is a noun with the same two verbs, `setup` (idempotent: create what is
 * missing) and `check` (read-only: report drift, exit 1). Top-level `vitops setup` runs every
 * `<noun> setup` that declares a `setupStep`. The pre-9.x spellings (`setup crm`, `ads lint`,
 * `emdash db guard-dev`, …) stay as aliases until 10.0.
 */
import {
  AD_PROVIDERS,
  BIGIN_DATA_CENTERS,
  CAMPAIGN_PROVIDERS,
  CRM_PROVIDERS,
} from '@getvitops/config/providers';
import { MEDIA_MANIFEST_PATH } from '@getvitops/utils/media';
import { REVIEWS_CACHE_PATH } from '@getvitops/utils/reviews';
import { SNAPSHOT_PATH } from '@getvitops/utils/indexing';
import { withCloudflareSession } from '../auth/index.ts';
import { cmdAdsCheck, cmdAdsLint, cmdAdsSetup, cmdAdsTags } from '../commands/ads.ts';
import { cmdAudit } from '../commands/audit.ts';
import {
  cmdAgents,
  cmdDocs,
  cmdFavicon,
  cmdGenerate,
  cmdIcons,
  cmdInit,
  cmdLegal,
  cmdLint,
  cmdMedia,
  cmdReviews,
  cmdRobots,
  cmdValidate,
} from '../commands/build.ts';
import {
  cmdCampaignsCheck,
  cmdCampaignsConnect,
  cmdCampaignsSetup,
} from '../commands/campaigns.ts';
import { cmdCrmCheck, cmdCrmConnect, cmdCrmSetup } from '../commands/crm.ts';
import { cmdEmailCheck, cmdEmailSetup } from '../commands/email.ts';
import {
  cmdBuild,
  cmdCheckPrerender,
  cmdCheckSeed,
  cmdLintContent,
  cmdFormTemplate,
  cmdPrepareDb,
} from '../commands/emdash.ts';
import {
  cmdDbCopy,
  cmdDbGuardDev,
  cmdDbMarkSynced,
  cmdDbRehearsal,
  cmdDbRewriteConfig,
  cmdDbSnapshot,
  cmdEmdashWrangler,
  cmdSchemaDiffOrApply,
  cmdSchemaExport,
} from '../commands/emdash-env.ts';
import { cmdReport } from '../commands/report.ts';
import { cmdSearchNotify, cmdSearchSetup } from '../commands/search.ts';
import {
  cmdSetupDomain,
  cmdSetupHosting,
  cmdSetupRepo,
  cmdSetupStage,
  cmdSetupTurnstile,
  runSetup,
  SETUP_NOTES,
  siteFacts,
  type OrchestratedStep,
} from '../commands/setup.ts';
import type { Registry } from './dispatch.ts';
import {
  CHECK,
  CONFIG_INPUT,
  DRY,
  DS_INPUT,
  f,
  flagInfo,
  JSON_OUT,
  SITE,
  SITE_ENV,
  THEME,
  withFlags,
  type Args,
} from './flags.ts';
import type { Command, Group } from './types.ts';

/** The release that removes every 9.x alias. */
const V10 = '10.0.0';

/**
 * Run a command that writes to Cloudflare inside one session: a one-hour token minted from
 * `VITOPS_CF_BOOTSTRAP_TOKEN` and revoked on exit. Never on `--dry`: minting a token is a
 * mutation. Without a bootstrap token this is a pass-through.
 */
const cf =
  (fn: (a: Args) => unknown) =>
  (a: Args): Promise<unknown> =>
    a.flag('dry') ? Promise.resolve(fn(a)) : withCloudflareSession(async () => fn(a));

/** `<noun> check` for an infrastructure step is its `setup` with `--check` forced on. */
const asCheck = (fn: (a: Args) => unknown) => (a: Args) =>
  fn(withFlags(a, { check: true, dry: false }));

const PLATFORM = {
  platform: f.oneOf(['cloudflare', 'node'] as const, 'Hosting platform', { default: 'cloudflare' }),
};

// ── Shared prose ────────────────────────────────────────────────────────────────────────────────

const NOTES = {
  generate: `Formats: tailwind (self-contained tailwind.css + tokens.json), css (bundled styles.css +
tokens.json + design-manifest.json), design (DESIGN.md only, the agent-facing brief: pair it with
--out . to write it beside AGENTS.md, or compose --format css,design). bricks is deprecated and
removed in 10.0.0.

--site emits legal/*.html into the output directory when the site config is a different file from
--input; a site config passed as --input already supplies it.`,
  validate: `Checks the schema, then what a schema cannot: that every role points at a palette hue that
exists, that every var() an authored declaration references resolves to a token this config emits,
and that the colour grammar is current. --json prints { ok, kind, issues, warnings }.`,
  agents: `Only the fenced <!-- vitops:start --> block of --out is written: added at the top when
absent, replaced in place when present, everything else left alone. Links the packaged skills
into .agents/skills and .claude/skills.`,
  lint: `Exemptions (all honoured under --strict):
  vitops-lint-ignore        In any comment: skips findings on that line and the next.
  vitops-lint-ignore-file   In any comment: skips the whole file.
  "site.lint" in vitops.json { "ignore": ["src/vendor/**"], "allowClasses": ["my-class"] }

Responsive md-* classes are real in css/bricks and inert in tailwind, so --format matters.
--fix rewrites only pre-1.0 colour-grammar token references and <main class="centered">; every
other finding is a judgement call. Run this after a major bump: it is the migration tool for
anything the changelog says was renamed. --json prints { ok, scanned, issues }.`,
  legal: `Generated from your config: a starting point, not legal advice. Review before publishing,
and make sure the config describes what your site actually does. html suits plain sites,
portable-text suits EmDash.`,
  robots: `Reads the resolved environment's robots directive (falling back to site.seo.robots), the
same fact \`vitops search notify\`'s noindex gate reads. A directive containing noindex disallows
every user agent and emits no Sitemap line; otherwise it allows everything and links the sitemap.`,
  reviews: `Reviews live only on the legacy Business Profile v4 API, and the calling GCP project must be
allowlisted by Google first (a 403 says so). Auth is user OAuth (VITOPS_GOOGLE_CLIENT_ID /
_CLIENT_SECRET / _REFRESH_TOKEN, or an ADC login) scoped to business.manage. Commit the cache: a
build should not need a live Google credential. Review JSON-LD is off by default
(site.reviews.schema): a business marking up reviews of itself is not eligible for rich results.`,
  media: `Needs ffmpeg on PATH: it is an external tool, not an npm dependency, and this command fails
rather than quietly skipping. Commit the outputs and the manifest, because ffmpeg output is not
reproducible across versions. Use --force when you mean to re-encode.`,
  audit: `Needs the optional packages: vp add -D playwright @axe-core/playwright lighthouse && vp exec
playwright install chromium. The page list is the built sitemap plus links in the seed's menus; only
when neither exists are / /privacy /terms /cookies /contact guessed. A pass means no automated axe
violations and the budgets held: it is NOT AODA certification; report.md lists the manual checks.
Each page gets three Lighthouse runs and keeps the median of each metric (--runs). The preview this
starts is compressed as the Cloudflare edge would compress it, since astro preview never is.`,
  report: `The issue tracker is public. Without --submit this files nothing: it prints the redacted
draft and a prefilled new-issue URL. Redaction is a net, not a guarantee.`,
  searchSetup: `For each domain: ensures the apex verification TXT in Cloudflare, verifies ownership (DNS_TXT,
retried while DNS propagates; a still-unverified domain is PENDING, not failed), adds the
sc-domain: property, and adds any delegatedOwners. DNS is only ever created. Credentials:
CLOUDFLARE_API_TOKEN (Zone:DNS:Edit + Zone:Read) and VITOPS_GOOGLE_CLIENT_ID / _CLIENT_SECRET /
_REFRESH_TOKEN (siteverification + webmasters), or an Application Default Credentials login plus
site.google.project. Granting a Google Group access has no API and is surfaced as a reminder.`,
  searchNotify: `Google exposes no "request indexing" API and its sitemap ping was removed in 2023: this
resubmits the sitemap through the Search Console API and verifies with --check. IndexNow reaches
Bing, Yandex, Naver, Seznam and Yep; Google does not participate. Credentials: a service account
(VITOPS_GSC_SERVICE_ACCOUNT or GOOGLE_APPLICATION_CREDENTIALS, preferred) or the user OAuth
credential \`search setup\` uses. An environment whose robots policy says noindex is refused.`,
  adsSetup: `Meta, TikTok, Pinterest and Snapchat verify a domain by DNS TXT, and that record is what this
creates (in Cloudflare; created only, never edited or deleted). Google Ads, LinkedIn, Reddit and
Microsoft Ads have no domain verification: linking there is the tag and the account ID. No
platform Marketing API is called. The verification token is not a secret (it is published in DNS),
so it lives in the config and is prompted for on the first run.`,
  adsCheck: `Two parts: the lint (a click-ID parameter attribution does not capture, a pixel while
site.tracking is off, a property with no tag ID) and the drift check (each verification record is
in DNS). Exits 1 on any finding.`,
  adsTags: `Prints each pixel as an INERT, consent-gated <script>: type="text/plain" with the library URL
on data-src, so an undecided visitor's page issues no third-party request. For stacks with no Astro
integration; @getvitops/core's consent runtime activates them.`,
  crmCheck: `Two parts: the Worker holds the CRM's secrets (names only), and every fieldMap/trackingFields
target exists in the live CRM (HubSpot: contact properties; Bigin: Contacts fields; Jobber has no
live check yet). HubSpot rejects a submission naming an unknown property and Bigin silently drops
it, so this is the only way to see a broken mapping before a real submission does. A part with no
credential to run with (VITOPS_HUBSPOT_ACCESS_TOKEN, VITOPS_ZOHO_*, a Cloudflare token) reports
"not checked". Exits 1 on a missing secret or field.`,
  crmSetup: `Connects the CRM when the Worker lacks its secrets (\`crm connect\`), then creates what the CRM
is missing: HubSpot contact properties named by fieldMap/trackingFields. Bigin has no such API, so
it prints the fields to add by hand; Jobber needs none. Idempotent.`,
  crmConnect: `Zoho Bigin and Jobber: signs the client's account in through a browser redirect to
127.0.0.1, against the agency's own OAuth app, and stores the refresh token. HubSpot: reads
VITOPS_HUBSPOT_ACCESS_TOKEN or prompts for the private-app token. Every credential is written as a
Worker secret to production and, when it exists, stage. Use it to re-authenticate; \`crm setup\`
runs it when needed.`,
  campaignsCheck: `Two parts: the Worker holds the provider's secrets, and every configured list exists in the
live account (Zoho Campaigns, SendFox, Google Contacts, Microsoft 365; Zoho Contacts lists are
labels and have no ids). A part with no credential reports "not checked".`,
  campaignsSetup: `Connects the account when the Worker lacks its secrets (\`campaigns connect\`), then creates
the Google contact group or Microsoft 365 contact folder behind every list with no id yet and
records the id. google-contacts and microsoft-365 keep no unsubscribe state, so unsubscribe
requests are honoured by hand (the notification email says so).`,
  emailSetup: `The onboarded entity is an EXACT name, usually a subdomain (send.example.com), never the apex
a from address names. When the exact domain is absent but a sibling in the same zone is onboarded,
this is reported blocked rather than enabling the apex too, which would rewrite _dmarc.<domain>.
Needs CLOUDFLARE_API_TOKEN (Zone:Read + an Email Sending scope). Deferred while the domain's zone is
not in the Cloudflare account yet.`,
  emailCheck: `Meant to run before a deploy. With no CLOUDFLARE_API_TOKEN it reports "not checked" and exits
0, so a CI job without the secret never fails on the check itself. Skip per site with
site.notifications.email.verifySender: false when the scan cannot see the real from address.`,
  repo: `Creates the GitHub repo (via \`gh\`), pushes main, makes it the default branch, and requests main
branch protection + an open production environment. A project with .github/workflows/deploy-dev.yml
(the static template, older sites) keeps the dev → main flow. Branch protection and environment
reviewers 403 on a private repo without GitHub Pro/Team: that is reported as blocked, never failed.`,
  hosting: `Provisions the production D1 database + R2 bucket (cloudflare), pins the D1 id in wrangler.jsonc,
records the workers.dev hostname as environments.production.defaultUrl, and sets the
CLOUDFLARE_ACCOUNT_ID repo secret once \`vitops repo setup\` has run. With VITOPS_CF_BOOTSTRAP_TOKEN it
also mints the CI token and stores it as CLOUDFLARE_API_TOKEN. A dev-main project provisions the
-dev pair instead.`,
  stage: `Adds the optional stage worker: a <name>-stage D1 database and R2 bucket, site.environments.stage
(noindex), the deploy-stage and sync-stage workflows, and a stage GitHub environment. A new empty
database gets a copy of production; an existing one is never overwritten here.`,
  domain: `Plans and checks the consistency between wrangler.jsonc's workers.dev/custom-domain state and
vitops.json's environments/domains/robots. It NEVER edits wrangler.jsonc or deploys: cutover
overwrites the zone's DNS record and can take a live site down, so that step is manual, on purpose.
Once the site is live on site.domains.canonical, it adds one Cloudflare Redirect Rule: the www/apex
counterpart (either scheme) and plain HTTP answer 301 to https://<canonical host>, path and query
kept. Write https://example.com (apex, the default) or https://www.example.com to choose. It warns
when that changes the host search engines know as canonical, since rankings can dip while Google
moves its signals. It only adds or patches its own rule (ref vitops_canonical_host), never replaces
the ruleset, and only creates a proxied AAAA 100:: placeholder for a counterpart with no records.
Needs Zone > Single Redirect > Edit and DNS Write.`,
  turnstile: `Creates a managed Turnstile widget for every hostname the site will use (the production domain,
stage.<domain>, both workers.dev hostnames) unless one covers them, and writes the PUBLIC site key to
site.security.turnstile.siteKey. Hostnames are only ever added. The SECRET is written as the
VITOPS_TURNSTILE_SECRET Worker secret, never to a file. Needs "Account > Turnstile > Edit".`,
  setup: `Runs every \`<tool> setup\` below in order, as separate processes under one Cloudflare session;
--check runs each \`<tool> check\` instead. A tool whose block is absent from vitops.json is skipped.
A step that waits on something that arrives later (the client's zone, the first deploy) is
deferred, not failed, and a rerun resumes it. --json prints { ok, steps, deferred, issues }.`,
  emdash: `Pages render on demand (cached at the edge), so prepare-db and check-prerender matter only to a
site that still prerenders a route.`,
};

// ── Commands ────────────────────────────────────────────────────────────────────────────────────

const setupFlags = { ...DRY, ...CHECK };

const commands: Command[] = [
  // Build
  {
    path: ['generate'],
    summary: 'Generate the design-system output for one or more formats',
    area: 'build',
    audience: 'human',
    flags: {
      ...DS_INPUT,
      format: f.string('tailwind | css | design | bricks (deprecated), comma-separated', {
        short: 'f',
        default: 'tailwind',
        value: '<list>',
      }),
      out: f.string('Output directory', { short: 'o', default: 'dist', value: '<dir>' }),
      ...THEME,
      site: f.string('Site config, when it is a different file from --input', { value: '<path>' }),
      'site-env': f.string('Environment whose values apply', {
        value: '<env>',
        env: 'VITOPS_SITE_ENV',
      }),
    },
    notes: NOTES.generate,
    run: cmdGenerate,
  },
  {
    path: ['init'],
    summary: 'Scaffold a starter design-system.json (or vitops.json with --site)',
    area: 'build',
    audience: 'human',
    flags: {
      out: f.string('Where to write (default: design-system.json, or vitops.json with --site)', {
        short: 'o',
        value: '<path>',
      }),
      force: f.boolean('Overwrite an existing file'),
      site: f.boolean('Write a site config that embeds a starter design system'),
      name: f.string('organization.name, with --site', { value: '<name>' }),
      url: f.string('The production URL, with --site', { value: '<url>' }),
    },
    run: cmdInit,
  },
  {
    path: ['validate'],
    summary: 'Validate a design system or site config against its schema',
    area: 'build',
    audience: 'agent',
    positionals: [{ name: 'file', description: 'Same as --input', optional: true }],
    flags: { ...DS_INPUT, ...SITE_ENV, ...JSON_OUT },
    notes: NOTES.validate,
    run: cmdValidate,
  },
  {
    path: ['lint'],
    summary: 'Report classes that resolve to nothing and primitives you re-implemented',
    area: 'build',
    audience: 'agent',
    positionals: [
      {
        name: 'files',
        description: 'Lint these paths instead of scanning --src',
        optional: true,
        variadic: true,
      },
    ],
    flags: {
      ...DS_INPUT,
      ...THEME,
      format: f.oneOf(['tailwind', 'css', 'bricks'] as const, 'The format you build', {
        short: 'f',
        default: 'tailwind',
      }),
      src: f.string('Directory to scan', { short: 's', default: 'src', value: '<dir>' }),
      strict: f.boolean('Also fail on suggestions, not only on classes that resolve to nothing'),
      fix: f.boolean('Rewrite renamed token references and the <main> layout class'),
      ...JSON_OUT,
    },
    notes: NOTES.lint,
    run: cmdLint,
  },
  {
    path: ['favicon'],
    summary: 'Generate a favicon set from a source image',
    area: 'build',
    audience: 'human',
    flags: {
      source: f.string('Source SVG or PNG (required)', { short: 's', value: '<svg|png>' }),
      input: f.string('Old spelling of --source', { short: 'i', hidden: true }),
      out: f.string('Output directory', { short: 'o', default: 'public', value: '<dir>' }),
      'low-res': f.string('Simplified source for the 16px icon', { value: '<path>' }),
      background: f.string('Background under the maskable icons (default: #ffffff)', {
        value: '<hex>',
      }),
    },
    run: cmdFavicon,
  },
  {
    path: ['media'],
    summary: 'Encode raw video into web-ready WebM + MP4 + poster',
    area: 'build',
    audience: 'human',
    flags: {
      raw: f.string('Directory of unprocessed video, walked recursively', {
        default: 'raw',
        value: '<dir>',
      }),
      out: f.string('Where the encoded outputs go', {
        short: 'o',
        default: 'src/assets/processed',
        value: '<dir>',
      }),
      'max-width': f.string('Cap the output width (default: 1920; 0 disables scaling)', {
        value: '<px>',
      }),
      crf: f.string("Quality on VP9's 0-63 scale, lower is better (default: 32)", { value: '<n>' }),
      'max-bitrate': f.string('Optional ceiling, e.g. 2M or 800k', { value: '<rate>' }),
      audio: f.boolean('Keep the audio track (default: dropped)'),
      'poster-time': f.string('Timestamp of the poster frame (default: 0)', { value: '<s>' }),
      outputs: f.string('Comma-separated: webm | mp4 | poster (default: all three)', {
        value: '<list>',
      }),
      manifest: f.string('Cache file', { default: MEDIA_MANIFEST_PATH, value: '<path>' }),
      force: f.boolean('Re-encode everything, ignoring the cache'),
      ...DRY,
    },
    notes: NOTES.media,
    run: cmdMedia,
  },
  {
    path: ['audit'],
    summary: 'Performance + accessibility budgets over a built site (Lighthouse + axe)',
    area: 'build',
    audience: 'human',
    flags: {
      dir: f.string('Project directory', { default: '.', value: '<path>' }),
      url: f.string('Audit an already-running server instead of `astro preview`', {
        value: '<base>',
      }),
      build: f.boolean('Run `astro build` first'),
      port: f.string('Port for `astro preview` (default: 4398)', { value: '<n>' }),
      pages: f.string('Extra comma-separated paths', { value: '<list>' }),
      'no-defaults': f.boolean('Never guess the default pages'),
      seed: f.string('EmDash seed to read menus from (default: seed/seed.json)', {
        value: '<path>',
      }),
      out: f.string('Report directory', { short: 'o', default: '.vitops/audit', value: '<dir>' }),
      lcp: f.string('LCP budget (default: 2500)', { value: '<ms>' }),
      cls: f.string('CLS budget (default: 0.1)', { value: '<n>' }),
      tbt: f.string('Total Blocking Time budget (default: 200)', { value: '<ms>' }),
      impact: f.string('axe impacts that fail a page (default: serious,critical)', {
        value: '<list>',
      }),
      'form-factor': f.oneOf(['mobile', 'desktop'] as const, 'Lighthouse profile', {
        default: 'mobile',
      }),
      runs: f.string('Lighthouse runs per page, median kept (default: 3)', { value: '<n>' }),
      compress: f.boolean(
        'Compress a local --url server as the edge would (always on for the preview this starts)',
      ),
      warn: f.boolean('Report without failing (exit 0)'),
      record: f.boolean('On a pass, record the test date in the accessibility statement'),
      ...SITE,
    },
    notes: NOTES.audit,
    run: cmdAudit,
  },

  // Content and site files
  {
    path: ['legal'],
    summary: 'Render the privacy policy, terms, cookie notice and accessibility statement',
    area: 'content',
    audience: 'human',
    flags: {
      ...SITE,
      doc: f.list('privacy | terms | cookies | accessibility (default: those enabled)', {
        short: 'd',
        value: '<name>',
      }),
      format: f.oneOf(['md', 'html', 'portable-text'] as const, 'Output format', {
        short: 'f',
        default: 'md',
      }),
      out: f.string('Write files here (default: stdout)', { short: 'o', value: '<dir>' }),
      locale: f.string('en | fr', { value: '<locale>' }),
    },
    notes: NOTES.legal,
    run: cmdLegal,
  },
  {
    path: ['robots'],
    summary: "Render robots.txt from the environment's robots directive",
    area: 'content',
    audience: 'human',
    flags: {
      ...SITE,
      out: f.string('Write robots.txt here (default: stdout)', { short: 'o', value: '<dir>' }),
    },
    notes: NOTES.robots,
    run: cmdRobots,
  },
  {
    path: ['icons'],
    summary: 'Report which icons the source uses, and build the sprite',
    area: 'content',
    audience: 'agent',
    flags: {
      ...SITE,
      src: f.string('Source to scan for icon usage', { default: 'src', value: '<dir>' }),
      sprite: f.boolean('Also build the SVG sprite'),
      out: f.string('Where to write icons.svg with --sprite', {
        short: 'o',
        default: 'dist',
        value: '<dir>',
      }),
      ...JSON_OUT,
    },
    run: cmdIcons,
  },
  {
    path: ['reviews'],
    summary: 'Fetch and cache Google Business Profile reviews',
    area: 'content',
    audience: 'human',
    flags: {
      ...SITE,
      location: f.string('Fetch only this site.reviews.locations key', { value: '<key>' }),
      cache: f.string('Cache to read and write', { default: REVIEWS_CACHE_PATH, value: '<path>' }),
      out: f.string('Also write the selected reviews per location as JSON here', {
        short: 'o',
        value: '<dir>',
      }),
      ...DRY,
      check: f.boolean('Fetch and diff against the cache; exit 1 on drift'),
    },
    notes: NOTES.reviews,
    run: cmdReviews,
  },

  // Agents and reference
  {
    path: ['agents'],
    summary: 'Link the agent skills and keep the managed block at the top of AGENTS.md',
    area: 'agents',
    audience: 'human',
    flags: {
      input: f.string('design-system.json or site config (default: discovered)', {
        short: 'i',
        value: '<path>',
      }),
      ...THEME,
      out: f.string('Doc file to update', { short: 'o', default: 'AGENTS.md', value: '<path>' }),
      'docs-dir': f.string('Deprecated (removed in 10.0.0): write the docs as files instead', {
        value: '<dir>',
      }),
      stack: f.oneOf(
        ['emdash', 'astro', 'other'] as const,
        'Which ladder the block states (default: detected from package.json)',
      ),
    },
    notes: NOTES.agents,
    aliases: [{ path: ['agents', 'sync'] }],
    run: cmdAgents,
  },
  {
    path: ['docs'],
    summary: 'Print a live design-system reference, rendered from your config',
    area: 'agents',
    audience: 'agent',
    positionals: [
      { name: 'topic', description: 'Topic or lookup (none: list them)', optional: true },
      {
        name: 'name',
        description: 'A pattern, token prefix, block type, class group or config path',
        optional: true,
      },
    ],
    flags: {
      ...DS_INPUT,
      ...THEME,
      all: f.boolean('Print every page, concatenated'),
      stack: f.oneOf(
        ['emdash', 'astro', 'other', 'bricks'] as const,
        'Answer for this stack (default: detected from package.json)',
      ),
      ...JSON_OUT,
    },
    run: cmdDocs,
  },
  {
    path: ['report'],
    summary: 'Draft a redacted issue against the toolchain (files it only with --submit)',
    area: 'agents',
    audience: 'agent',
    flags: {
      type: f.oneOf(['bug', 'deprecation', 'improvement'] as const, 'Issue type (required)'),
      title: f.string('Issue title (required)', { value: '<text>' }),
      'body-file': f.string('Your draft, in your own words (required)', { value: '<path>' }),
      package: f.string(
        'Affected package: core, generator, utils, cli, vite, astro, config, create, skills, emdash',
        {
          value: '<name>',
        },
      ),
      format: f.string('Output format involved (css, tailwind, design, bricks)', {
        value: '<fmt>',
      }),
      platform: f.string('Default: detected from package.json', { value: '<platform>' }),
      ...CONFIG_INPUT,
      search: f.boolean('List possible duplicate issues first (needs `gh`)'),
      submit: f.boolean('File the issue publicly, after a confirmation on a TTY'),
      yes: f.boolean('Skip that confirmation. Only after the person approved the draft'),
      'reported-by': f.oneOf(['agent', 'human'] as const, 'Who is reporting (default: agent)'),
    },
    notes: NOTES.report,
    run: cmdReport,
  },

  // Onboarding: the orchestrator, then each tool.
  {
    path: ['setup'],
    summary: 'Run every tool’s setup in one pass (or every check, with --check)',
    area: 'onboarding',
    audience: 'human',
    flags: {
      ...SITE,
      ...setupFlags,
      ...JSON_OUT,
      public: f.boolean('Create the repo public, for the repo step'),
      ...PLATFORM,
      'no-resources': f.boolean('Skip D1/R2 in the hosting step'),
    },
    notes: `${NOTES.setup}\n\n${SETUP_NOTES}`,
    aliases: [{ path: ['setup', 'all'], removeIn: V10 }],
    run: (a) => runSetup(a, orchestratedSteps(a)),
  },
  {
    path: ['repo', 'setup'],
    summary: 'GitHub repo and branch policy',
    area: 'onboarding',
    audience: 'human',
    flags: {
      ...setupFlags,
      public: f.boolean('Create the repo public (default: private)'),
      'require-approval': f.boolean("Gate production deploys on an admin's approval"),
      ...PLATFORM,
      'no-resources': f.boolean(
        'Shown for parity with the hosting step; this step provisions nothing',
      ),
    },
    notes: NOTES.repo,
    aliases: [{ path: ['setup', 'repo'], removeIn: V10 }],
    setupStep: {
      order: 10,
      name: 'repo',
      argv: (a) => [
        '--platform',
        a.str('platform'),
        ...(a.flag('public') ? ['--public'] : []),
        ...(a.flag('no-resources') ? ['--no-resources'] : []),
      ],
    },
    run: cmdSetupRepo,
  },
  {
    path: ['repo', 'check'],
    summary: 'Report drift in the repo and branch policy',
    area: 'onboarding',
    audience: 'human',
    flags: { ...PLATFORM },
    run: asCheck(cmdSetupRepo),
  },
  {
    path: ['hosting', 'setup'],
    summary: 'Production D1 + R2, repo secrets and the CI token (or a Node target)',
    area: 'onboarding',
    audience: 'human',
    flags: {
      ...setupFlags,
      ...PLATFORM,
      'no-resources': f.boolean(
        'Skip D1/R2: a static Workers Assets project has nothing to provision',
      ),
      'refresh-token': f.boolean(
        'Mint the CI token again (after the client zone joins the account)',
      ),
    },
    notes: NOTES.hosting,
    aliases: [{ path: ['setup', 'hosting'], removeIn: V10 }],
    setupStep: {
      order: 20,
      name: 'hosting',
      argv: (a) => [
        '--platform',
        a.str('platform'),
        ...(a.flag('no-resources') ? ['--no-resources'] : []),
      ],
    },
    run: cf(cmdSetupHosting),
  },
  {
    path: ['hosting', 'check'],
    summary: 'Report drift in hosting resources and secrets',
    area: 'onboarding',
    audience: 'human',
    flags: { ...PLATFORM, 'no-resources': f.boolean('Skip D1/R2') },
    run: asCheck(cmdSetupHosting),
  },
  {
    path: ['stage', 'setup'],
    summary: 'Optional stage worker, pulled from production',
    area: 'onboarding',
    audience: 'human',
    flags: setupFlags,
    notes: NOTES.stage,
    aliases: [{ path: ['setup', 'stage'], removeIn: V10 }],
    run: cf(cmdSetupStage),
  },
  {
    path: ['stage', 'check'],
    summary: 'Report drift in the stage worker',
    area: 'onboarding',
    audience: 'human',
    run: asCheck(cmdSetupStage),
  },
  {
    path: ['turnstile', 'setup'],
    summary: 'Turnstile widget for every hostname the site will use, plus its secret',
    area: 'onboarding',
    audience: 'human',
    flags: {
      ...SITE,
      ...setupFlags,
      'no-write': f.boolean('Do not write the site key back to the config'),
      'no-secret': f.boolean("Do not store the new widget's secret"),
      'rotate-secret': f.boolean(
        "Rotate an existing widget's secret and write it to prod and stage (the old one stays valid for two hours)",
      ),
    },
    notes: NOTES.turnstile,
    aliases: [{ path: ['setup', 'turnstile'], removeIn: V10 }],
    setupStep: { order: 30, name: 'turnstile' },
    run: cf(cmdSetupTurnstile),
  },
  {
    path: ['turnstile', 'check'],
    summary: 'Exit 1 if no widget or site key is set up',
    area: 'onboarding',
    audience: 'human',
    flags: { ...SITE },
    run: asCheck(cmdSetupTurnstile),
  },
  {
    path: ['email', 'setup'],
    summary: 'Onboard a sending domain on Cloudflare Email Sending',
    area: 'onboarding',
    audience: 'human',
    positionals: [{ name: 'domain', description: 'Onboard this exact name', optional: true }],
    flags: {
      ...SITE,
      ...setupFlags,
      src: f.string('Source to scan for from: literals', { default: 'src', value: '<dir>' }),
      'no-prompt': f.boolean('Never ask before enabling a domain (the default off a TTY)'),
      timeout: f.string('Cap on each DNS-propagation wait, in seconds', {
        default: '5',
        value: '<s>',
      }),
      'write-from': f.boolean(
        'With no sender in the config, pick noreply@send.<domain> and write site.notifications.email.from',
      ),
    },
    notes: NOTES.emailSetup,
    aliases: [{ path: ['setup', 'email'], argv: ['--write-from'], removeIn: V10 }],
    setupStep: {
      order: 40,
      name: 'email',
      argv: () => ['--write-from', '--no-prompt'],
      check: ['email', 'check', '--strict'],
    },
    run: cf(cmdEmailSetup),
  },
  {
    path: ['email', 'check'],
    summary: "Deploy guard: warn when a from domain isn't onboarded",
    area: 'onboarding',
    audience: 'human',
    flags: {
      ...SITE,
      src: f.string('Source to scan for from: literals', { default: 'src', value: '<dir>' }),
      strict: f.boolean('Exit 1 on drift (the default warns and exits 0)'),
      skip: f.boolean('Skip the check (same as VITOPS_SKIP_EMAIL_CHECK)'),
    },
    notes: NOTES.emailCheck,
    run: cmdEmailCheck,
  },
  {
    path: ['crm', 'setup'],
    summary: 'Connect the CRM if needed, then create the properties it is missing',
    area: 'onboarding',
    audience: 'human',
    flags: {
      ...SITE,
      ...DRY,
      provider: f.oneOf(CRM_PROVIDERS, 'CRM, when site.crm has none yet'),
      'data-center': f.oneOf(
        BIGIN_DATA_CENTERS,
        'Bigin data centre (default: the config’s, else ca)',
      ),
      port: f.string('Loopback port for the browser redirect (default: 8976)', { value: '<n>' }),
    },
    notes: NOTES.crmSetup,
    aliases: [{ path: ['setup', 'crm'], removeIn: V10 }],
    setupStep: { order: 50, name: 'crm', requires: 'crm' },
    run: cf(cmdCrmSetup),
  },
  {
    path: ['crm', 'check'],
    summary: "The Worker holds the CRM's secrets and every mapped field exists",
    area: 'onboarding',
    audience: 'human',
    flags: { ...SITE },
    notes: NOTES.crmCheck,
    run: cmdCrmCheck,
  },
  {
    path: ['crm', 'connect'],
    summary: "Sign the client's CRM in and store its credentials as Worker secrets",
    area: 'onboarding',
    audience: 'human',
    flags: {
      ...SITE,
      provider: f.oneOf(
        CRM_PROVIDERS,
        'CRM (default: site.crm.provider; written to the config when absent)',
      ),
      'data-center': f.oneOf(
        BIGIN_DATA_CENTERS,
        'Bigin data centre (default: the config’s, else ca)',
      ),
      port: f.string('Loopback port for the browser redirect (default: 8976)', { value: '<n>' }),
      ...DRY,
      check: f.boolean('Report which secrets each worker holds (names only); exit 1 if missing'),
    },
    notes: NOTES.crmConnect,
    run: cf(cmdCrmConnect),
  },
  {
    path: ['campaigns', 'setup'],
    summary: 'Connect the email-list account if needed, then create missing lists',
    area: 'onboarding',
    audience: 'human',
    flags: {
      ...SITE,
      ...DRY,
      provider: f.oneOf(CAMPAIGN_PROVIDERS, 'Provider, when site.campaigns has none yet'),
      port: f.string('Loopback port for the browser redirect', { value: '<n>' }),
    },
    notes: NOTES.campaignsSetup,
    aliases: [{ path: ['setup', 'campaigns'], removeIn: V10 }],
    setupStep: { order: 60, name: 'campaigns', requires: 'campaigns' },
    run: cf(cmdCampaignsSetup),
  },
  {
    path: ['campaigns', 'check'],
    summary: "The Worker holds the provider's secrets and every configured list exists",
    area: 'onboarding',
    audience: 'human',
    flags: { ...SITE },
    notes: NOTES.campaignsCheck,
    run: cmdCampaignsCheck,
  },
  {
    path: ['campaigns', 'connect'],
    summary: "Sign the client's email-list account in and store the Worker secrets",
    area: 'onboarding',
    audience: 'human',
    flags: {
      ...SITE,
      provider: f.oneOf(CAMPAIGN_PROVIDERS, 'Provider (default: site.campaigns.provider)'),
      port: f.string('Loopback port for the browser redirect', { value: '<n>' }),
      ...DRY,
      check: f.boolean('Report which secrets each worker holds (names only); exit 1 if missing'),
    },
    run: cf(cmdCampaignsConnect),
  },
  {
    path: ['search', 'setup'],
    summary: 'Onboard site.searchConsole domains as Search Console domain properties',
    area: 'onboarding',
    audience: 'human',
    flags: {
      ...SITE,
      ...setupFlags,
      domain: f.string('Scope to a single site.searchConsole entry', { value: '<name>' }),
    },
    notes: NOTES.searchSetup,
    aliases: [{ path: ['setup', 'search'], removeIn: V10 }],
    setupStep: { order: 70, name: 'search', requires: 'searchConsole' },
    run: cmdSearchSetup,
  },
  {
    path: ['search', 'check'],
    summary: 'Exit 1 if a domain is not fully onboarded',
    area: 'onboarding',
    audience: 'human',
    flags: {
      ...SITE,
      domain: f.string('Scope to a single site.searchConsole entry', { value: '<name>' }),
    },
    run: asCheck(cmdSearchSetup),
  },
  {
    path: ['search', 'notify'],
    summary: 'Tell search engines a deploy happened (sitemap + IndexNow)',
    area: 'onboarding',
    audience: 'ci',
    flags: {
      ...SITE,
      sitemap: f.string('Sitemap URL or local path (default: from the config)', { value: '<src>' }),
      urls: f.string('Comma-separated URLs to submit, skipping the diff', { value: '<list>' }),
      all: f.boolean('Submit every URL in the sitemap, not only what changed'),
      ...DRY,
      check: f.boolean('Ask Google whether seo.indexing.priorityUrls are indexed; exit 1 if not'),
      'new-key': f.boolean('Print a fresh IndexNow key and exit'),
      'write-key': f.string('Write the IndexNow key file into <dir>', { value: '<dir>' }),
      snapshot: f.string('Changed-URL state file', { default: SNAPSHOT_PATH, value: '<path>' }),
    },
    notes: NOTES.searchNotify,
    run: cmdSearchNotify,
  },
  {
    path: ['ads', 'setup'],
    summary: "Ensure each ad platform's domain-verification DNS record",
    area: 'onboarding',
    audience: 'human',
    flags: {
      ...SITE,
      ...setupFlags,
      provider: f.oneOf(AD_PROVIDERS, 'Scope to one site.ads entry'),
      'no-prompt': f.boolean('Never ask for a missing token; fail with the field name instead'),
      'no-write': f.boolean("Don't write an answered token back into the config"),
    },
    notes: NOTES.adsSetup,
    aliases: [{ path: ['setup', 'ads'], removeIn: V10 }],
    setupStep: { order: 80, name: 'ads', requires: 'ads' },
    run: cmdAdsSetup,
  },
  {
    path: ['ads', 'check'],
    summary: 'Report ad-property gaps and verification drift',
    area: 'onboarding',
    audience: 'human',
    flags: { ...SITE, provider: f.oneOf(AD_PROVIDERS, 'Scope to one site.ads entry') },
    notes: NOTES.adsCheck,
    run: cmdAdsCheck,
  },
  {
    path: ['ads', 'lint'],
    summary: 'The lint half of `ads check`, on its own',
    area: 'onboarding',
    audience: 'ci',
    flags: { ...SITE },
    run: cmdAdsLint,
  },
  {
    path: ['ads', 'tags'],
    summary: 'Print the consent-gated pixel snippets',
    area: 'onboarding',
    audience: 'human',
    flags: {
      ...SITE,
      provider: f.oneOf(AD_PROVIDERS, "Print one platform's tag"),
      strategy: f.oneOf(['idle', 'async', 'interaction'] as const, 'Load strategy', {
        default: 'idle',
      }),
    },
    notes: NOTES.adsTags,
    run: cmdAdsTags,
  },
  {
    path: ['domain', 'setup'],
    summary:
      'Plan the custom-domain cutover (never performs it); redirect www/apex and HTTP to the canonical host',
    area: 'onboarding',
    audience: 'human',
    flags: {
      ...SITE,
      ...setupFlags,
      domain: f.string('Print the manual cutover steps for this apex', { value: '<apex>' }),
    },
    notes: NOTES.domain,
    aliases: [{ path: ['setup', 'domain'], removeIn: V10 }],
    setupStep: { order: 90, name: 'domain' },
    run: cf(cmdSetupDomain),
  },
  {
    path: ['domain', 'check'],
    summary: 'Exit 1 if the domain state is inconsistent or the canonical redirect is missing',
    area: 'onboarding',
    audience: 'human',
    flags: { ...SITE },
    run: asCheck(cmdSetupDomain),
  },

  // EmDash
  {
    path: ['emdash', 'build'],
    summary: 'astro build; fail on a block with no renderer, then check prerendered pages',
    area: 'build',
    audience: 'human',
    positionals: [
      { name: 'dir', description: 'Build output (default: dist/client)', optional: true },
    ],
    flags: { strict: f.boolean('Passed through to check-prerender') },
    run: cmdBuild,
  },
  {
    path: ['emdash', 'check-seed'],
    summary: 'Check every vitops_* block in a seed (types, fields, select values)',
    area: 'build',
    audience: 'agent',
    positionals: [{ name: 'file', description: 'Seed (default: seed/seed.json)', optional: true }],
    run: cmdCheckSeed,
  },
  {
    path: ['emdash', 'lint-content'],
    summary:
      'Check saved content for unknown classes/variables, literal colours and hand-built patterns (warn-only)',
    area: 'build',
    audience: 'agent',
    flags: {
      ...DS_INPUT,
      ...THEME,
      ...JSON_OUT,
      file: f.string('A content export, an entry or a seed', { value: '<file>' }),
      url: f.string('A URL that answers with an entry as JSON', { value: '<url>' }),
    },
    run: cmdLintContent,
  },
  {
    path: ['emdash', 'form-template'],
    summary: 'Copy a vitops_form block into site.templates',
    area: 'build',
    audience: 'human',
    flags: {
      from: f.string('Seed or content export containing a vitops_form block', { value: '<file>' }),
      name: f.string('Template key (default: contact)', { value: '<key>' }),
      site: f.string('Site config', { default: 'vitops.json', value: '<path>' }),
      ...DRY,
    },
    run: cmdFormTemplate,
  },
  {
    path: ['emdash', 'prepare-db'],
    summary: 'Migrate and seed the local D1 a prerendering build reads from',
    area: 'ci',
    audience: 'ci',
    notes: 'Only for a site that still prerenders. SKIP_PREPARE_LOCAL_DB=1 skips it.',
    run: () => cmdPrepareDb(),
  },
  {
    path: ['emdash', 'check-prerender'],
    summary: 'Fail if a prerendered page is not a real page',
    area: 'ci',
    audience: 'ci',
    positionals: [
      { name: 'dir', description: 'Build output (default: dist/client)', optional: true },
    ],
    flags: {
      strict: f.boolean(
        'Also fail on unstyled type roles, broken links, h1 count and orphan forms',
      ),
      site: f.string('Site config', { default: 'vitops.json', value: '<path>' }),
    },
    run: cmdCheckPrerender,
  },
  {
    path: ['emdash', 'wrangler'],
    summary: "Write the stage worker's wrangler config from the generated one",
    area: 'ci',
    audience: 'ci',
    flags: {
      env: f.oneOf(['stage'] as const, 'Environment', { default: 'stage' }),
      in: f.string('Generated config (default: dist/server/wrangler.json)', { value: '<file>' }),
      out: f.string('Where to write', { value: '<file>' }),
    },
    run: cmdEmdashWrangler,
  },
  {
    path: ['emdash', 'db', 'copy'],
    summary: "Copy production's D1 into stage, dev or a rehearsal database",
    area: 'ci',
    audience: 'ci',
    flags: {
      target: f.oneOf(['stage', 'dev', 'rehearse'] as const, 'Target database'),
      id: f.string('Rehearsal run id', { value: '<run>' }),
      ...DRY,
    },
    run: cmdDbCopy,
  },
  {
    path: ['emdash', 'db', 'snapshot'],
    summary: 'Dump a database to four SQL files',
    area: 'ci',
    audience: 'ci',
    flags: {
      out: f.string('Directory', { value: '<dir>' }),
      target: f.oneOf(['stage', 'dev', 'prod'] as const, 'Database (default: dev)'),
    },
    run: cmdDbSnapshot,
  },
  {
    path: ['emdash', 'db', 'guard'],
    summary: 'Exit 1 if the target changed since the last sync',
    area: 'ci',
    audience: 'ci',
    flags: {
      target: f.oneOf(['stage', 'dev'] as const, 'Database (default: dev until 10.0.0)'),
      force: f.boolean('Pass even when it changed'),
    },
    aliases: [
      { path: ['emdash', 'db', 'guard-dev'], removeIn: V10, quiet: true },
      {
        path: ['emdash', 'db', 'guard-stage'],
        argv: ['--target', 'stage'],
        removeIn: V10,
        quiet: true,
      },
    ],
    run: cmdDbGuardDev,
  },
  {
    path: ['emdash', 'db', 'mark-synced'],
    summary: 'Record that the target now equals production',
    area: 'ci',
    audience: 'ci',
    flags: { target: f.oneOf(['stage', 'dev'] as const, 'Database (default: dev)') },
    run: cmdDbMarkSynced,
  },
  {
    path: ['emdash', 'db', 'rehearsal'],
    summary: 'Create or delete the throwaway rehearsal database',
    area: 'ci',
    audience: 'ci',
    positionals: [{ name: 'action', description: 'create | drop' }],
    flags: { id: f.string('Rehearsal run id', { value: '<run>' }) },
    run: cmdDbRehearsal,
  },
  {
    path: ['emdash', 'db', 'rewrite-config'],
    summary: "Point a wrangler config's DB binding at a rehearsal database",
    area: 'ci',
    audience: 'ci',
    flags: {
      id: f.string('Rehearsal run id', { value: '<run>' }),
      in: f.string('Generated config (default: dist/server/wrangler.json)', { value: '<file>' }),
      out: f.string('Where to write', { value: '<file>' }),
    },
    run: cmdDbRewriteConfig,
  },
  {
    path: ['emdash', 'schema', 'diff'],
    summary: "What would be replayed from one instance's schema onto another's",
    area: 'ci',
    audience: 'ci',
    flags: {
      from: f.string('Source instance URL or export file', { value: '<url|file>' }),
      to: f.string('Target instance URL', { value: '<url>' }),
      json: f.boolean('JSON output'),
      markdown: f.boolean('Markdown output'),
      check: f.boolean('Exit 1 on drift'),
    },
    notes:
      'Additions only; differences and target-only items are reported, never changed. Tokens: EMDASH_TOKEN_FROM / EMDASH_TOKEN_TO.',
    run: (a) => cmdSchemaDiffOrApply('diff', a),
  },
  {
    path: ['emdash', 'schema', 'apply'],
    summary: 'Apply those additions to --to; stops at the first failure',
    area: 'ci',
    audience: 'ci',
    flags: {
      from: f.string('Source instance URL or export file', { value: '<url|file>' }),
      to: f.string('Target instance URL', { value: '<url>' }),
      ...DRY,
    },
    run: (a) => cmdSchemaDiffOrApply('apply', a),
  },
  {
    path: ['emdash', 'schema', 'export'],
    summary: "Save a site's schema (EMDASH_TOKEN) to compare after a reset",
    area: 'ci',
    audience: 'ci',
    flags: {
      url: f.string('Site URL', { value: '<site>' }),
      out: f.string('File to write', { value: '<file>' }),
    },
    run: cmdSchemaExport,
  },
];

const groups: Group[] = [
  { path: ['repo'], summary: 'GitHub repo and branch policy', area: 'onboarding' },
  {
    path: ['hosting'],
    summary: 'Cloudflare D1/R2, repo secrets and the CI token',
    area: 'onboarding',
  },
  { path: ['stage'], summary: 'The optional stage worker', area: 'onboarding' },
  { path: ['turnstile'], summary: 'Turnstile widget and secret', area: 'onboarding' },
  { path: ['email'], summary: 'Sender-domain onboarding and the deploy guard', area: 'onboarding' },
  { path: ['crm'], summary: 'Form submissions into the client CRM', area: 'onboarding' },
  { path: ['campaigns'], summary: 'Email-list signups (site.campaigns)', area: 'onboarding' },
  {
    path: ['search'],
    summary: 'Search Console onboarding and deploy notification',
    area: 'onboarding',
  },
  { path: ['ads'], summary: 'Ad-platform domain verification, tags and gaps', area: 'onboarding' },
  { path: ['domain'], summary: 'Workers.dev and custom-domain consistency', area: 'onboarding' },
  {
    path: ['emdash'],
    summary: 'Build-time steps for an EmDash site',
    area: 'build',
    notes: NOTES.emdash,
  },
  {
    path: ['emdash', 'db'],
    summary: "Move an EmDash site's database between environments",
    area: 'ci',
  },
  {
    path: ['emdash', 'schema'],
    summary: 'Compare and replay EmDash collections and fields',
    area: 'ci',
  },
];

export const registry: Registry = { commands, groups };

/**
 * The steps `vitops setup` runs: every command with a `setupStep`, in order. With --check, each
 * step's check command instead. `--input`/`--site-env` are passed on to a step that takes them.
 */
export function orchestratedSteps(a: Args): OrchestratedStep[] {
  const facts = siteFacts(a.str('input'));
  const check = a.flag('check');
  return commands
    .filter((c) => c.setupStep)
    .sort((x, y) => x.setupStep!.order - y.setupStep!.order)
    .map((c) => {
      const step = c.setupStep!;
      const noun = c.path[0]!;
      const target = check ? (step.check ?? [noun, 'check']) : c.path;
      const targetCommand = commands.find(
        (t) => t.path.join(' ') === target.filter((w) => !w.startsWith('-')).join(' '),
      );
      const takes = new Set(flagInfo(targetCommand?.flags ?? {}).map((fl) => fl.name));
      const argv = [
        ...target,
        ...(takes.has('input') ? ['--input', a.str('input')] : []),
        ...(takes.has('site-env') ? ['--site-env', a.str('site-env')] : []),
        ...(check ? [] : [...(a.flag('dry') ? ['--dry'] : []), ...(step.argv?.(a) ?? [])]),
      ];
      return {
        name: step.name,
        argv,
        skip:
          step.requires && !facts[step.requires]
            ? `no site.${step.requires} in ${a.str('input')}`
            : undefined,
      };
    });
}
