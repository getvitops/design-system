import react from '@astrojs/react';
import { cloudflareEmail } from '@emdash-cms/cloudflare/plugins';
import vitops, { i18nFromConfig } from '@getvitops/astro';
import { resolveOrganizationName } from '@getvitops/astro/routes';
import { vitopsEmdash, vitopsHosting } from '@getvitops/emdash';
import { defineConfig } from 'astro/config';
import emdash from 'emdash/astro';
import config from './vitops.json' with { type: 'json' };

// vitops.json's organization.name is the one build-time-readable source for a
// display name — EmDash's own getSiteSettings() only resolves inside a live
// Worker request (AsyncLocalStorage + a DB binding), so it can't be read here
// even though it's what Layout.astro shows on rendered pages. See AGENTS.md's
// "EmDash plugin as the design-system editing surface".
const organizationName = resolveOrganizationName(config) ?? 'My EmDash Site';

// One sender for everything this site emails: form notifications read
// site.notifications.email.from, and so do magic-link sign-in and invites below.
// `vitops setup all` writes it (noreply@send.<your-domain>) and onboards that domain.
const senderEmail =
  typeof config.site?.notifications?.email === 'object'
    ? config.site.notifications.email.from
    : undefined;

// Hosting seam: adapter + EmDash database/storage for the configured target.
// Default 'cloudflare' (Workers + D1 + R2 — see wrangler.jsonc / src/worker.ts).
// To move to a Node host (VPS / docker-compose / k8s) later:
//   pnpm add @astrojs/node better-sqlite3
// then pass { target: 'node' } here (or set the HOSTING env var, which wins).
// Content lives in the database and media in storage, so switching hosts is a
// data migration, not a rewrite — see README "Hosting".
const { adapter, database, storage, cache, routeRules } = await vitopsHosting();

// Favicon/PWA colours come from vitops.json rather than a second copy here that
// drifts when the palette changes: the browser-UI colour is the `brand-primary`
// role's hue seed. (The page background behind the maskable icon is a computed
// ramp step, not a config value, so `backgroundColor` below stays a literal.)
const colors = config.designSystem?.themes?.default?.colors ?? {};
const roleHue = (role) =>
  typeof colors.roles?.[role] === 'string' ? colors.roles[role] : colors.roles?.[role]?.hue;
const brandColor = colors.palette?.[roleHue('brand-primary')]?.seed ?? '#2e9b73';

export default defineConfig({
  output: 'server',
  adapter,
  // Public pages render on demand and are cached at the edge. `cache` is the route-cache provider
  // for the hosting target and `routeRules` sets the lifetimes; each page passes its EmDash
  // `cacheHint` (setPageCache), so a publish purges exactly the pages it changed.
  cache,
  routeRules,
  // The seed's `pages` collection serves entries at `/{slug}` (urlPattern), and `home` lives at `/`.
  // Old `/home` links keep working here; the sitemap lists `/` (src/pages/sitemap-[collection].xml.ts).
  redirects: { '/home': '/' },
  // Languages: nothing until site.locales in vitops.json names a second one. Then the default
  // language stays at the bare URL and each other one is served under its prefix (`/fr/…`), EmDash
  // offers per-language entries and menus, and the layout shows a language switcher. Set here rather
  // than left to vitops(), because EmDash reads it before vitops() runs.
  i18n: i18nFromConfig(config),
  image: {
    layout: 'constrained',
    responsiveStyles: true,
  },
  integrations: [
    // The EmDash admin UI (/_emdash/admin) is a React app.
    react(),
    emdash({
      database,
      storage,
      // Pages are route-cached and the cache key ignores cookies, so a server-injected editor toolbar
      // would appear and vanish with whoever primed the cache. 'client' shows the edit pill from a
      // small script instead, and loads the edit view from an `?_edit` URL that is never cached.
      toolbar: 'client',
      // Vitops design-system blocks (link/button, image compare, copy snippet,
      // banner, disclosure, accordion, hero, carousel, gallery, cards, marquee) in the
      // editor slash menu. Narrow them with `vitopsEmdash({ blocks: { exclude } })`. Default 'integration'
      // script delivery: Layout.astro renders <Head /> from @getvitops/astro,
      // which emits the web-component runtime tags.
      //
      // designSystemEditor mounts a live <wc-theme-editor> admin page at
      // /design-system — edits are visible site-wide on the next request (no
      // rebuild) and auto-sync back to source once site.deployment.repo and
      // a VITOPS_GITHUB_TOKEN secret are set (see SETUP.html) — see
      // AGENTS.md's "EmDash plugin as the design-system editing surface".
      // Until then the live half still works; only the sync half is skipped.
      //
      // legal: true adds the "Legal pages" admin page and dashboard notice for the privacy policy,
      // terms, cookie notice and accessibility statement that src/pages/[...slug].astro renders
      // from site.legal in vitops.json. Each shows a review notice until an admin marks it
      // reviewed there; an EmDash page at the same slug overrides the generated one.
      //
      // leads adds the "Leads" admin page (search by email, CSV export, erase) for the submissions
      // /api/track keeps when site.notifications.persist is set in vitops.json. It follows that
      // setting, so a site that keeps no leads has no empty page in its menu.
      //
      // cloudflareEmail sends magic-link sign-in, invites and account recovery
      // through Cloudflare Email Sending (the EMAIL binding in wrangler.jsonc).
      // Magic link is how an editor gets into a site whose database was copied
      // from another origin: a passkey only works at the origin it was
      // registered on, so a dev database refreshed from prod
      // (the sync-dev workflow) would otherwise lock everyone out of dev. The
      // cloned users already exist, so the same email signs in on both origins,
      // and `vitops emdash db copy` re-points the copied Site URL at the target so
      // the link lands there rather than on production. `siteUrl` is deliberately
      // not set here: it would also pin the passkey origin to whatever address
      // vitops.json names.
      // `from` is site.notifications.email.from in vitops.json, and must be on a
      // domain onboarded with Cloudflare Email Sending (`vitops setup all`, or
      // `vitops email setup`) — usually the `send.` subdomain, not the apex (see
      // AGENTS.md's "Sender-domain onboarding"). Without it, magic link answers
      // "Email is not configured".
      plugins: [
        vitopsEmdash({
          designSystemEditor: { config, siteEnv: process.env.VITOPS_SITE_ENV ?? 'production' },
          legal: true,
          leads: Boolean(config.site?.notifications?.persist),
          // 'client' hides the raw class and CSS fields from every block once the client edits
          // the site themselves. 'developer' (default) offers them.
          // editorMode: 'client',
        }),
        cloudflareEmail({
          from: {
            email: senderEmail ?? 'cms@send.my-emdash-site.example.com',
            name: organizationName,
          },
        }),
      ],
      // 1.0's runtime migration mode defaults to 'auto' (apply pending core
      // migrations on first request) — fine for local dev, but a deploy
      // should have already migrated before traffic arrives. 'check' 503s a
      // request instead of migrating behind it if the explicit `emdash
      // migrate` step in site-deploy-emdash.yml (see AGENTS.md's CI/CD
      // section) was skipped or failed. `dev: 'auto'` keeps the convenient
      // first-run behaviour for `pnpm dev`.
      migrations: { runtime: 'check', dev: 'auto' },
    }),
    vitops({
      // EmDash serves /sitemap.xml from the database, dating each entry from its updated_at.
      // It cannot list src/pages routes, so a build writes public/pages-sitemap.xml for those
      // (git-dated) — and nothing at all while there are none. `/` is excluded because
      // index.astro only renders the `home` entry, so its commit date would be the template's,
      // not the content's — EmDash's `/sitemap-pages.xml` lists it, via the home-aware route in
      // src/pages/sitemap-[collection].xml.ts. `vitops search notify` finds and submits both.
      sitemap: { exclude: ['/'] },
      // name + themeColor emit site.webmanifest, for browser theming only. Browsers offer to
      // install the site as an app only with `site.webmanifest.installable: true` in vitops.json.
      favicon: {
        source: 'src/assets/logo.svg',
        name: organizationName,
        themeColor: brandColor,
        backgroundColor: '#ffffff',
      },
      // inject: false — Layout.astro imports the generated stylesheet, so
      // EmDash's /_emdash/admin routes don't inherit the design system while
      // your pages (and EmDash previews rendered through the layout) do.
      //
      // vitops.json is the umbrella Config — organization + site facts plus the
      // design system at designSystem.themes.default — so css.input points
      // there instead of a bare design-system.json. legal/fonts/search/ads/
      // reviews all read the same file (see AGENTS.md's "Client onboarding").
      css: { format: 'tailwind', inject: false, input: 'vitops.json' },
      // The /design-system admin page embeds public/vitops/design-system-editor.html in an
      // iframe; this writes it, with its manifest, editor.js and editor.css, without loading
      // the editor on public pages.
      editorManifest: true,
      // The environment this build is for: the deploy workflow sets VITOPS_SITE_ENV=stage for the
      // stage worker, so its URL, robots, Turnstile key and analytics come from environments.stage.
      site: { input: 'vitops.json', siteEnv: process.env.VITOPS_SITE_ENV ?? 'production' },
    }),
  ],
});
