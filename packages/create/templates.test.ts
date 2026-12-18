import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vite-plus/test';
import { resolveConfig, TIER_LADDER, validateConfig } from '@getvitops/generator';
import { LEGAL_PATHS, enabledDocs } from '@getvitops/generator/legal';
// @ts-ignore — a cross-package source import; `allowImportingTsExtensions` is off here.
import { CONSENT_STUB, THEME_SCRIPT } from '../astro/src/inline-scripts.ts';
// @ts-ignore — a cross-package source import; `allowImportingTsExtensions` is off here.
import { SECTION_SLUG, vitopsBlockTypes } from '../emdash/src/block-types.ts';
import { AD_PLATFORMS } from '@getvitops/utils/ads';

/**
 * Scaffolded projects live OUTSIDE this monorepo, so every dependency
 * specifier in a template has to be resolvable by a bare `npm install` in an
 * empty directory. `workspace:*` and `catalog:` are not — they are pnpm
 * protocols that only mean something here, and the publish-time rewrite that
 * handles them for a package's OWN dependencies does not reach inside
 * `templates/**`, which ship as verbatim data.
 *
 * The failure is silent in the worst way: `vp create` succeeds, writes a
 * perfectly good-looking project, and the first `install` fails with an
 * unresolvable specifier — in the user's directory, not ours.
 */
const TEMPLATES = join(import.meta.dirname, 'templates');
const DEP_FIELDS = ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies'];

const templateNames = readdirSync(TEMPLATES, { withFileTypes: true })
  .filter((e) => e.isDirectory())
  .map((e) => e.name);

/**
 * `packages/create/assets/` is the source of truth for a few things shipped
 * into every scaffolded project — placeholder imagery, the SOP checklist —
 * but `vp create` copies only the one directory named by
 * `createConfig.templates[].template` (`vite-plus`'s `copyDir`, verbatim, no
 * exclusion list, no hook this repo owns). There is nowhere to put an "also
 * copy the shared assets" step, so each source subdirectory is physically
 * mirrored into every `templates/<name>/`. This asserts every mirror is
 * byte-identical to its source: a drift here is invisible until a scaffolded
 * project ships the wrong file.
 */
const ASSETS_DIR = join(import.meta.dirname, 'assets');
const MIRRORS: { from: string; to: string; only?: string[] }[] = [
  { from: 'placeholder', to: join('src', 'assets', 'placeholder') },
  // EmDash content (the seed, a block's image field) names an image by URL, and a file under
  // src/assets/ has none until the bundler hashes it, so the EmDash template also serves the
  // placeholders from public/.
  { from: 'placeholder', to: join('public', 'placeholder'), only: ['emdash'] },
  { from: 'sop', to: '.' },
];
const sourceFiles = (dir: string) =>
  new Map(readdirSync(dir).map((name) => [name, readFileSync(join(dir, name))]));

describe.each(templateNames)('template %s', (name) => {
  const pkg = JSON.parse(readFileSync(join(TEMPLATES, name, 'package.json'), 'utf8'));
  const deps = DEP_FIELDS.flatMap((f) => Object.entries(pkg[f] ?? {}));

  it('has no monorepo-only dependency specifiers', () => {
    const bad = deps.filter(([, range]) => /^(workspace|catalog):/.test(String(range)));
    expect(bad).toEqual([]);
  });

  it('tracks the toolchain rather than pinning a version that goes stale', () => {
    // A `^x.y.z` pin on a @getvitops/* package is a version that was current
    // the day it was written and silently is not any more — the emdash
    // template shipped `@getvitops/astro: ^0.7.0` through the whole 1.0
    // release, scaffolding projects a full major behind. `latest` is correct
    // here precisely because these move in lockstep with each other, and the
    // template's cooldown exempts them. Nothing else is exempt, so nothing else floats.
    const ours = deps.filter(([dep]) => dep.startsWith('@getvitops/'));
    expect(ours.length).toBeGreaterThan(0);
    for (const [, range] of ours) expect(range).toBe('latest');
  });

  it('gives every third-party dependency a semver range, never a tag', () => {
    // `latest` resolves to the newest release, whose exact-pinned dependencies can be fresher than
    // the cooldown (vite-plus 1.6.0 pinned `@oxc-project/*` two days old, so a scaffold failed with
    // ERR_PNPM_NO_MATURE_MATCHING_VERSION). A range lets pnpm pick the newest version that has
    // cleared the cooldown, and everything that version pins exactly is older still.
    for (const [dep, range] of deps) {
      if (dep.startsWith('@getvitops/')) continue;
      expect(range, dep).toMatch(/^(npm:@?[^@]+@)?[\^~>=<]*\d/);
    }
  });

  it('floats vite and vite-plus at what this repo tests, and keeps emdash inside the plugin peer range', () => {
    const dev = { ...pkg.dependencies, ...pkg.devDependencies };
    const floor = (r: string) => /(\d+\.\d+\.\d+)$/.exec(r)?.[1];
    // The two share no version number any more: from vite-plus 1.7.0 the core alias is versioned
    // 8.3.x (Vite's own line) while vite-plus stays 1.x. The invariant is therefore "the template
    // floors equal the root catalog's pins", which is what `vp check` and the tests ran against.
    const root = readFileSync(join(import.meta.dirname, '..', '..', 'pnpm-workspace.yaml'), 'utf8');
    const catalog = (key: string) => new RegExp(`^  ${key}: (.+)$`, 'm').exec(root)?.[1]?.trim();
    expect(floor(dev['vite'])).toBe(floor(catalog('vite')!));
    expect(floor(dev['vite-plus'])).toBe(floor(catalog('vite-plus')!));
    expect(dev['vite']).toMatch(/^npm:@voidzero-dev\/vite-plus-core@\^/);
    const ws = readFileSync(join(TEMPLATES, name, 'pnpm-workspace.yaml'), 'utf8');
    if (ws.includes('catalog:')) {
      expect(ws).toContain(`vite: ${dev['vite']}`);
      expect(ws).toContain(`vite-plus: ${dev['vite-plus']}`);
    }
    if (dev['emdash']) {
      const peer = JSON.parse(
        readFileSync(join(import.meta.dirname, '..', 'emdash', 'package.json'), 'utf8'),
      ).peerDependencies.emdash;
      const min = /^>=(\d+)\.(\d+)\.\d+ <(\d+)$/.exec(peer);
      const [maj, mnr] = floor(dev['emdash'])!.split('.').map(Number);
      expect(min).not.toBeNull();
      expect(maj).toBe(Number(min![3]) - 1);
      expect(mnr).toBeGreaterThanOrEqual(Number(min![2]));
      expect(dev['@emdash-cms/cloudflare']).toBe(dev['emdash']);
    }
  });

  it('pins Node via engines and devEngines, with no version files', () => {
    // `engines.node` is what the reusable CI workflows and Vite+ read; `devEngines` is what pnpm
    // enforces. One fact in two fields: they must agree, and no `.nvmrc` / `.node-version` may
    // exist to disagree with them.
    expect(pkg.engines?.node).toBe('^26');
    expect(pkg.devEngines?.runtime).toEqual({ name: 'node', version: '^26', onFail: 'download' });
    for (const f of ['.nvmrc', '.node-version']) {
      expect(existsSync(join(TEMPLATES, name, f))).toBe(false);
    }
  });

  it("applies the repo's release cooldown and exempts only our own toolchain", () => {
    // Every client install is held to the same cooldown this repo uses, so a template that ships
    // a shorter one (or none, which falls back to pnpm's one-day default) is a quieter supply-chain
    // posture than the repo that scaffolds it. `@getvitops/*` is exempt because releases land together.
    const root = readFileSync(join(import.meta.dirname, '..', '..', 'pnpm-workspace.yaml'), 'utf8');
    const age = /^minimumReleaseAge: (\d+)$/m.exec(root)?.[1];
    expect(age).toBe('4320');
    const ws = readFileSync(join(TEMPLATES, name, 'pnpm-workspace.yaml'), 'utf8');
    expect(/^minimumReleaseAge: (\d+)$/m.exec(ws)?.[1]).toBe(age);
    expect(ws).toMatch(/^\s+- '@getvitops\/\*'$/m);
    // Any other exemption must be an exact, temporary `name@x.y.z` (a security patch): a glob or
    // bare name exempts a package but not its exact-pinned dependencies, which is how the install broke.
    const block = /^minimumReleaseAgeExclude:\n((?:\s+- .+\n)+)/m.exec(ws)?.[1] ?? '';
    for (const line of block.trim().split('\n')) {
      const entry = line.replace(/^\s*- /, '').replace(/'/g, '');
      if (entry === '@getvitops/*') continue;
      expect(entry).toMatch(/^[^*]+@\d+\.\d+\.\d+$/);
    }
  });

  it("uses the same astro range as this repo's catalog", () => {
    // One bump place. A template left on an older range scaffolds a project a release behind the
    // Astro this repo builds and tests against.
    const catalog = readFileSync(
      join(import.meta.dirname, '..', '..', 'pnpm-workspace.yaml'),
      'utf8',
    );
    const range = /^ {2}astro: (\S+)$/m.exec(catalog)?.[1];
    expect(range).toBeDefined();
    expect(pkg.dependencies?.astro).toBe(range);
  });

  it('enables Oxfmt .astro formatting (config flag + declared compiler)', () => {
    // Oxfmt skips .astro silently unless `fmt.astro` is set AND `@astrojs/compiler-rs` is a
    // declared dependency (a transitive copy through astro is not a contract).
    const catalog = readFileSync(
      join(import.meta.dirname, '..', '..', 'pnpm-workspace.yaml'),
      'utf8',
    );
    const range = /^ {2}'@astrojs\/compiler-rs': (\S+)$/m.exec(catalog)?.[1];
    expect(range).toBeDefined();
    expect(pkg.devDependencies?.['@astrojs/compiler-rs']).toBe(range);
    const config = readFileSync(join(TEMPLATES, name, 'vite.config.ts'), 'utf8');
    expect(config).toMatch(/^\s*astro:\s*true,?\s*$/m);
  });

  it('ships a vitops.json that validates as a Config', () => {
    // A shipped config that fails validation is a scaffold that can run no
    // site-anchored command (legal/robots/search/ads/reviews/icons all default
    // to reading vitops.json) — see AGENTS.md's "Client onboarding" section.
    const raw = JSON.parse(readFileSync(join(TEMPLATES, name, 'vitops.json'), 'utf8'));
    const result = validateConfig(raw);
    expect(result.ok, result.ok ? '' : JSON.stringify(result.errors, null, 2)).toBe(true);
  });

  describe.each(MIRRORS.filter((m) => !m.only || m.only.includes(name)))(
    'mirrors assets/$from byte-for-byte into $to',
    ({ from, to }) => {
      it('matches', () => {
        const sourceFileMap = sourceFiles(join(ASSETS_DIR, from));
        const destDir = join(TEMPLATES, name, to);
        for (const [filename, expected] of sourceFileMap) {
          const actual = readFileSync(join(destDir, filename));
          expect(
            actual.equals(expected),
            `${to}/${filename} drifted from assets/${from}/${filename}`,
          ).toBe(true);
        }
      });
    },
  );
});

/**
 * `.agents/skills/setup/SKILL.md` has no external `packages/create/assets/`
 * home — it was authored directly in one template and copied — so it is
 * asserted byte-identical across templates directly rather than against a
 * shared source, the same drift risk `MIRRORS` guards for the other files.
 */
it('.agents/skills/setup/SKILL.md is identical across templates', () => {
  const SKILL_PATH = join('.agents', 'skills', 'setup', 'SKILL.md');
  const [first, ...rest] = templateNames.map((name) =>
    readFileSync(join(TEMPLATES, name, SKILL_PATH)),
  );
  for (const other of rest) expect(other.equals(first!)).toBe(true);
});

/**
 * Both templates ship a Report-Only CSP in `public/_headers`. Its `script-src` names
 * `<Head />`'s inline scripts by SHA-256, so it is only correct while those hashes
 * match the bytes `@getvitops/astro` emits. The scripts are constants in
 * `inline-scripts.ts` (the same ones `csp.ts` hashes and `Head.astro` emits), imported
 * by relative path rather than through a dependency — `create` ships data, not code,
 * and shouldn't depend on the astro package just to be tested against it.
 */
describe.each(templateNames)('template %s CSP', (name) => {
  const headers = readFileSync(join(TEMPLATES, name, 'public', '_headers'), 'utf8');
  const hash = (s: string) => `'sha256-${createHash('sha256').update(s, 'utf8').digest('base64')}'`;

  it('is Report-Only, so it cannot break a page', () => {
    expect(headers).toMatch(/^\s+Content-Security-Policy-Report-Only: /m);
    expect(headers).not.toMatch(/^\s+Content-Security-Policy: /m);
  });

  it("allows each <Head /> inline script by the hash of the bytes it emits, with no 'unsafe-inline'", () => {
    const policy = /Content-Security-Policy-Report-Only: (.*)/.exec(headers)![1]!;
    const scriptSrc = policy.split('; ').find((d) => d.startsWith('script-src '))!;
    expect(scriptSrc).toContain(hash(THEME_SCRIPT));
    expect(scriptSrc).toContain(hash(CONSENT_STUB));
    expect(scriptSrc).not.toContain('unsafe-inline');
  });
});

/**
 * `public/_headers` is the one place a scaffolded site gets security headers, so the header
 * RULES are held identical across templates (the comments differ: one covers a whole static
 * site, the other only the prerendered assets) and must carry the baseline. A CSP is allowed only
 * as Report-Only — an enforcing one would break pages (see the CSP tests below).
 */
it('every template ships the same public/_headers security baseline', () => {
  const rules = (file: string) =>
    file
      .split('\n')
      .filter((l) => /^\s+\S/.test(l))
      .join('\n');
  const files = templateNames.map((name) =>
    readFileSync(join(TEMPLATES, name, 'public', '_headers'), 'utf8'),
  );
  for (const file of files) {
    expect(file).toContain('X-Content-Type-Options: nosniff');
    expect(file).toContain('Referrer-Policy:');
    expect(file).toContain('Strict-Transport-Security: max-age=');
    // `includeSubDomains` / `preload` commit every subdomain to HTTPS and are hard to undo, so they
    // are the site owner's decision, not a scaffold default.
    expect(file).not.toMatch(/Strict-Transport-Security:.*(includeSubDomains|preload)/);
    expect(file).toContain('Cross-Origin-Opener-Policy: same-origin-allow-popups');
    expect(file).not.toMatch(/^\s*Content-Security-Policy:/m);
    expect(rules(file)).toBe(rules(files[0]!));
  }
});

/**
 * Every workflow in a template is a thin caller of this repo's reusable `site-*.yml` (see AGENTS.md's
 * CI/CD section). A caller naming a reusable workflow that doesn't exist, or one pinned to anything but the
 * moving `@v1` tag, fails only when it first runs — in the client's repo, on a push to `main`.
 */
describe.each(templateNames)('template %s workflows', (name) => {
  const dir = join(TEMPLATES, name, '.github', 'workflows');
  const reusable = join(import.meta.dirname, '..', '..', '.github', 'workflows');

  it.each(readdirSync(dir))('%s calls an existing reusable workflow pinned to @v1', (file) => {
    const uses = /uses: getvitops\/design-system\/\.github\/workflows\/(\S+)@(\S+)/.exec(
      readFileSync(join(dir, file), 'utf8'),
    );
    expect(uses, `${file} is not a thin caller`).not.toBeNull();
    expect(uses![2]).toBe('v1');
    expect(readdirSync(reusable)).toContain(uses![1]);
  });

  it('carries the back-merge caller only where there is a dev branch to merge into', () => {
    // The emdash template is prod-first: one branch, so nothing to back-merge.
    expect(readdirSync(dir).includes('backmerge.yml')).toBe(name !== 'emdash');
  });
});

/**
 * The emdash seed's navigation: three menus, and every URL in them must land on
 * a page the same seed creates. A seeded link that 404s is the first thing a new
 * site's visitor (and any later audit of its routes) finds.
 */
describe('emdash seed menus', () => {
  const seed = JSON.parse(readFileSync(join(TEMPLATES, 'emdash', 'seed', 'seed.json'), 'utf8')) as {
    menus: { name: string; items: { url: string; label: string }[] }[];
    content: { pages: { slug: string }[] };
  };

  it('ships exactly primary, footer-sitemap and footer-legal', () => {
    expect(seed.menus.map((m) => m.name)).toEqual(['primary', 'footer-sitemap', 'footer-legal']);
  });

  it('keeps the logo as the home link: primary holds Contact only', () => {
    const primary = seed.menus.find((m) => m.name === 'primary')!;
    expect(primary.items.map((i) => i.url)).toEqual(['/contact']);
  });

  it('points footer-legal at the four generated legal documents', () => {
    const legal = seed.menus.find((m) => m.name === 'footer-legal')!;
    expect(legal.items.map((i) => i.url)).toEqual([
      '/privacy',
      '/terms',
      '/cookies',
      '/accessibility',
    ]);
  });

  it('seeds no placeholder legal pages: the platform generates them', () => {
    expect(seed.content.pages.map((p) => p.slug)).not.toEqual(expect.arrayContaining(['privacy']));
    for (const slug of ['privacy', 'terms', 'cookies', 'accessibility'])
      expect(seed.content.pages.map((p) => p.slug)).not.toContain(slug);
  });

  it('resolves every menu item to a seeded page or a generated legal page', () => {
    const slugs = new Set(seed.content.pages.map((p) => p.slug));
    const generated = new Set(Object.values(LEGAL_PATHS));
    for (const menu of seed.menus)
      for (const item of menu.items) {
        if (generated.has(item.url)) continue;
        const slug = item.url === '/' ? 'home' : item.url.slice(1);
        expect(slugs.has(slug), `${menu.name}: ${item.url} has no seeded page`).toBe(true);
      }
  });

  it('enables every document a footer-legal link points at, so none of them 404s', () => {
    const cfg = resolveConfig(
      JSON.parse(readFileSync(join(TEMPLATES, 'emdash', 'vitops.json'), 'utf8')),
    );
    expect(enabledDocs(cfg).sort()).toEqual(['accessibility', 'cookies', 'privacy', 'terms']);
  });

  it('renders the generated pages from [...slug].astro and mounts the Legal admin page', () => {
    const read = (file: string) => readFileSync(join(TEMPLATES, 'emdash', file), 'utf8');
    expect(read('src/pages/[...slug].astro')).toMatch(
      /resolveLegalDoc\(config, Astro\.params\.slug/,
    );
    expect(read('astro.config.mjs')).toMatch(/legal: true/);
  });
});

/**
 * Magic link is how an editor gets into a dev site whose database was copied from prod (passkeys are
 * origin-bound). It needs the email plugin AND the binding it reads — `cloudflareEmail()` defaults to a
 * binding named `EMAIL` — and a missing half fails only at the first sign-in attempt, as "Email is not
 * configured".
 */
it('emdash template wires the email plugin to a matching send_email binding', () => {
  const read = (file: string) => readFileSync(join(TEMPLATES, 'emdash', file), 'utf8');
  expect(read('astro.config.mjs')).toMatch(/cloudflareEmail\(\{/);
  expect(read('wrangler.jsonc')).toMatch(/"send_email":\s*\[\s*\{\s*"name":\s*"EMAIL"\s*\}\s*\]/);
});

/**
 * Landing pages: a `blocks` field of `vitops_section` block types. A seed is applied once, at a site's
 * first boot, so the block type it carries is a SNAPSHOT of what the plugin defines — and a snapshot
 * drifts. A section field renamed in the plugin would leave every new scaffold with a block type its
 * renderer no longer reads, and nothing would error.
 */
describe('emdash template landing pages', () => {
  const read = (file: string) => readFileSync(join(TEMPLATES, 'emdash', file), 'utf8');
  const seed = JSON.parse(read('seed/seed.json'));

  it('seeds exactly the block types the plugin defines', () => {
    expect(seed.blockTypes).toEqual(JSON.parse(JSON.stringify(vitopsBlockTypes())));
  });

  it('has a landings collection whose layout field accepts only the section block type', () => {
    const landings = seed.collections.find((c: { slug: string }) => c.slug === 'landings');
    expect(landings?.urlPattern).toBe('/landings/{slug}');
    const layout = landings.fields.find((f: { slug: string }) => f.slug === 'layout');
    expect(layout.type).toBe('blocks');
    expect(layout.validation.allowedTypes).toEqual([SECTION_SLUG]);
  });

  it('renders it through the plugin’s block-type map, on demand and cache-tagged', () => {
    const route = read('src/pages/landings/[slug].astro');
    expect(route).toContain("loadEntryPage(Astro, 'landings', Astro.params.slug)");
    expect(route).toContain('blockTypeComponents');
    expect(route).not.toContain('prerender = true');
    expect(route).toContain('page.data.layout');
  });
});

/**
 * Public pages render on demand and are cached at the edge, with the cache tags EmDash returns, so
 * a publish is live without a rebuild. A route that prerenders again would freeze widget areas and
 * the design-system override at build time and bring back the rebuild-on-publish model.
 */
describe('emdash template rendering mode', () => {
  const read = (file: string) => readFileSync(join(TEMPLATES, 'emdash', file), 'utf8');

  it.each([
    'index',
    '[...slug]',
    'landings/[slug]',
    '[...lang]/posts/index',
    '[...lang]/posts/[slug]',
    '404',
  ])('src/pages/%s.astro does not prerender', (page) => {
    const route = read(`src/pages/${page}.astro`);
    expect(route).not.toMatch(/prerender\s*=\s*true/);
    expect(route).not.toContain('getStaticPaths');
  });

  it.each([
    'index',
    '[...slug]',
    'landings/[slug]',
    '[...lang]/posts/index',
    '[...lang]/posts/[slug]',
  ])('src/pages/%s.astro tags its response with the entry’s cache hint', (page) => {
    // `loadEntry`/`loadEntryPage`/`loadPosts` query and tag in the one correct order, so a route
    // that uses one cannot forget the hint; a hand-rolled route must still call `setPageCache`.
    expect(read(`src/pages/${page}.astro`)).toMatch(
      /(loadEntry(Page)?|loadPosts)\(Astro, |setPageCache\(Astro, cacheHint\)/,
    );
  });

  it('wires the route cache and rules from vitopsHosting()', () => {
    const config = read('astro.config.mjs');
    expect(config).toContain('cache,');
    expect(config).toContain('routeRules,');
  });

  it('applies public/_headers to rendered pages from middleware', () => {
    const middleware = read('src/middleware.ts');
    expect(middleware).toContain("'../public/_headers?raw'");
    expect(middleware).toContain('vitopsHeaders(headers)');
    expect(middleware).toContain('vitopsPreloadElements()');
  });

  it('ships no build-time content pull or local-database prepare', () => {
    const scripts = JSON.parse(read('package.json')).scripts as Record<string, string>;
    expect(scripts).not.toHaveProperty('pull-content');
    expect(scripts).not.toHaveProperty('prepare-local-db');
    for (const script of Object.values(scripts)) {
      expect(script).not.toMatch(/pull-content|prepare-db/);
    }
  });
});

describe('emdash template sitemap', () => {
  const read = (file: string) => readFileSync(join(TEMPLATES, 'emdash', file), 'utf8');

  it('lists the home entry as `/`, not the `/home` redirect', () => {
    // EmDash has no home-entry concept, so without this route its sitemap advertises `/home`
    // and never `/`. The route file is what EmDash prefers over its own (hasUserDefinedPublicRoute).
    const route = read('src/pages/sitemap-[collection].xml.ts');
    expect(route).toContain("from '@getvitops/emdash/sitemap'");
    expect(route).toContain("homeSlug: 'home'");
    expect(route).toContain('export const prerender = false');
    // The redirect stays for old links, and the home route is still where `home` is served.
    expect(read('astro.config.mjs')).toContain("'/home': '/'");
  });
});

/**
 * A reusable workflow only gets permissions its caller grants, and a repo's default token is read-only,
 * so a caller of `site-promote.yml` without them fails at startup (a red run with no logs). The static
 * template calls it (the emdash template is prod-first and has no promotion), and the promote job opens a PR, which needs both scopes.
 */
describe.each(templateNames.filter((n) => n !== 'emdash'))('%s promote.yml permissions', (name) => {
  it('grants what site-promote.yml asks for', () => {
    const promote = readFileSync(
      join(TEMPLATES, name, '.github', 'workflows', 'promote.yml'),
      'utf8',
    );
    expect(promote).toMatch(/permissions:\s*\n\s*contents: write\n\s*pull-requests: write/);
  });
});

/**
 * The emdash template is prod-first: one `main` branch deploying one production worker, with an
 * optional stage worker added by `vitops stage setup`. These pin the wiring that would quietly
 * bring the old dev → main flow back.
 */
describe('emdash prod-first workflows', () => {
  const wfDir = join(TEMPLATES, 'emdash', '.github', 'workflows');
  const wf = (name: string) => readFileSync(join(wfDir, name), 'utf8');

  it('ships exactly ci and deploy', () => {
    expect(readdirSync(wfDir).sort()).toEqual(['ci.yml', 'deploy.yml']);
  });

  it('deploys main to the production environment through the reusable workflow', () => {
    const deploy = wf('deploy.yml');
    expect(deploy).toContain('branches: [main]');
    expect(deploy).toContain('environment: production');
    expect(deploy).not.toMatch(/is-dev:\s*true/);
    expect(deploy).not.toContain('schema-from-url');
  });

  it('carries no dev worker script, secret or branch', () => {
    expect(existsSync(join(TEMPLATES, 'emdash', 'scripts', 'build-dev-wrangler.mjs'))).toBe(false);
    const pkg = readFileSync(join(TEMPLATES, 'emdash', 'package.json'), 'utf8');
    expect(pkg).not.toContain('deploy:dev');
    expect(pkg).not.toContain('DEV_D1_ID');
    expect(pkg).toContain('"deploy:stage"');
    expect(pkg).toContain('vitops emdash wrangler --env stage');
  });

  it('declares production only; stage is added by `vitops stage setup`', () => {
    const cfg = JSON.parse(readFileSync(join(TEMPLATES, 'emdash', 'vitops.json'), 'utf8')) as {
      site: { environments: Record<string, unknown> };
    };
    expect(Object.keys(cfg.site.environments)).toEqual(['production']);
  });

  it('builds for the environment the workflow names', () => {
    expect(readFileSync(join(TEMPLATES, 'emdash', 'astro.config.mjs'), 'utf8')).toContain(
      "siteEnv: process.env.VITOPS_SITE_ENV ?? 'production'",
    );
  });

  it('the static template, which has no database, carries no sync workflow', () => {
    for (const name of ['sync-dev.yml', 'sync-stage.yml', 'refresh-dev.yml']) {
      expect(existsSync(join(TEMPLATES, 'static', '.github', 'workflows', name))).toBe(false);
    }
  });
});

/**
 * `e2e/` holds the TEST-ONLY overlay `scripts/e2e-audit.mjs` lays over a scaffold (a page
 * using every block, a `blocks`-field collection, its route). A fresh `vp create` site must stay
 * as it is, so the overlay must never be inside a template or in what the package publishes.
 */
describe('e2e overlay is not shipped', () => {
  const pkg = JSON.parse(readFileSync(join(import.meta.dirname, 'package.json'), 'utf8'));

  it("is not in the package's published `files`", () => {
    // `templates` is a whitelist entry, so nothing outside it ships except the changelog.
    expect(pkg.files).toEqual(['templates', 'CHANGELOG.md']);
  });

  it.each(templateNames)('is not inside template %s', (name) => {
    const walk = (dir: string): string[] =>
      readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
        e.name === 'node_modules'
          ? []
          : e.isDirectory()
            ? walk(join(dir, e.name))
            : [join(dir, e.name)],
      );
    const files = walk(join(TEMPLATES, name));
    expect(files.filter((f) => /[\\/]e2e[\\/]/.test(f))).toEqual([]);
  });
});

/**
 * Skills every template gets from `@getvitops/skills` (linked by `skills experimental_sync` on
 * `prepare`) rather than copying at scaffold time, so they update with the package. A template
 * must therefore depend on both, gitignore the links the sync creates, and not also ship a copy
 * under the same name — two sources for one skill would drift, and the sync never replaces a
 * directory it did not create. (The set is written for EmDash sites; it is installed everywhere.)
 */
describe.each(templateNames)('template %s skills from @getvitops/skills', (templateName) => {
  const SKILLS = join(import.meta.dirname, '..', 'skills', 'skills');
  const names = readdirSync(SKILLS, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name);
  const template = join(TEMPLATES, templateName);
  const pkg = JSON.parse(readFileSync(join(template, 'package.json'), 'utf8'));
  const ignore = readFileSync(join(template, '_gitignore'), 'utf8').split('\n');

  it('depends on the package and the sync CLI, and runs the sync on prepare', () => {
    expect(pkg.dependencies['@getvitops/skills']).toBe('latest');
    expect(pkg.devDependencies.skills).toBeDefined();
    expect(pkg.scripts.prepare).toContain('skills experimental_sync');
    // CI defaults to a frozen lockfile, which a fresh clone or a package update would fail.
    expect(pkg.scripts.prepare).toContain('--no-frozen-lockfile');
  });

  it('restores modern-web-guidance from a lock file on prepare, and ignores what it installs', () => {
    // A GitHub-sourced skill, not an npm dependency: `skills experimental_install` restores it from
    // `skills-lock.json` (lock version 2, which needs `skills` >= 1.8). `--no-frozen-lockfile` because
    // CI is frozen by default and the skill is Google's, so a change upstream would otherwise fail
    // every site's install until someone updated the lock. It runs before the sync so
    // the sync merges the toolkit skills into the same lock instead of starting a second one.
    // No `-y` on the install: `skills` 1.11.0 rejects it there (SKILLS_UNKNOWN_OPTION) and the
    // command never prompted without it; `experimental_sync` still accepts `-y`.
    const lock = JSON.parse(readFileSync(join(template, 'skills-lock.json'), 'utf8'));
    expect(lock.skills['modern-web-guidance'].source).toBe('GoogleChrome/modern-web-guidance');
    expect(pkg.scripts.prepare).toMatch(
      /skills experimental_install -a claude-code --no-frozen-lockfile && skills experimental_sync/,
    );
    expect(pkg.devDependencies.skills).toMatch(/\^1\.(?:[89]|\d{2,})/);
    expect(ignore).toContain('.agents/skills/modern-web-guidance');
    expect(ignore).toContain('.claude/skills/modern-web-guidance');
  });

  it.each(names)('%s has valid frontmatter and is not also scaffolded', (name) => {
    const text = readFileSync(join(SKILLS, name, 'SKILL.md'), 'utf8');
    const front = /^---\nname: (.+)\ndescription: (.+)\n---\n/.exec(text);
    expect(front, `${name}/SKILL.md frontmatter`).not.toBeNull();
    expect(front![1]).toBe(name);
    expect(front![2]!.length).toBeGreaterThan(40);
    expect(readdirSync(join(template, '.agents', 'skills'))).not.toContain(name);
    // Toolkit skills are ignored by scope glob, so a new one needs no gitignore edit.
    const scope = /^(vitops|emdash)-/.exec(name)?.[1];
    expect(scope, `${name} must be prefixed vitops- or emdash-`).toBeDefined();
    expect(ignore).toContain(`.agents/skills/${scope}-*`);
    expect(ignore).toContain(`.claude/skills/${scope}-*`);
  });
});

/**
 * Every class a block renderer emits as a pattern (`cta`, `link`, `details`, …) needs an entry in
 * the template's `patterns.items`, or the generator never writes its CSS and the block renders
 * unstyled (the `.cta` gap that shipped through alpha.3).
 */
describe.each(templateNames)('template %s covers the patterns the blocks emit', (name) => {
  const site = JSON.parse(readFileSync(join(TEMPLATES, name, 'vitops.json'), 'utf8'));
  const items = Object.keys(site.designSystem.themes.default.patterns.items);
  it.each(['btn', 'cta', 'link', 'card', 'badge', 'tag', 'details', 'steps'])(
    'defines %s',
    (pattern) => {
      expect(items).toContain(pattern);
    },
  );
  it('defines ui-accent for heading accents', () => {
    expect(Object.keys(site.designSystem.themes.default.colors.roles)).toContain('ui-accent');
  });
});

/**
 * `playwright-cli` is how an agent sees a rendered page, in every scaffold. It is the CLI bundled in
 * the pinned `playwright` (not the standalone `@playwright/cli`, which pins a second, alpha
 * Playwright and browser), its upstream skill is written by `prepare`, and browser MCP servers are
 * denied so the default is enforced rather than suggested.
 */
describe.each(templateNames)('template %s sees pages through playwright-cli', (name) => {
  const dir = join(TEMPLATES, name);
  const pkg = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  const settings = JSON.parse(readFileSync(join(dir, '.claude', 'settings.json'), 'utf8'));

  it('pins playwright and installs its skill on prepare', () => {
    expect(pkg.devDependencies.playwright).toMatch(/^\^\d/);
    expect(pkg.devDependencies['@playwright/cli']).toBeUndefined();
    expect(pkg.scripts.prepare).toContain('playwright cli install --skills');
  });

  it('allows the CLI and denies browser MCP servers', () => {
    expect(settings.permissions.allow).toContain('Bash(vp exec playwright cli:*)');
    expect(settings.permissions.deny).toEqual(
      expect.arrayContaining(['mcp__claude-in-chrome__*', 'mcp__playwright__*']),
    );
  });

  it('ships the CLI config and gitignores generated output', () => {
    const cfg = JSON.parse(readFileSync(join(dir, '.playwright', 'cli.config.json'), 'utf8'));
    expect(cfg.outputDir).toBe('.playwright-cli');
    const ignore = readFileSync(join(dir, '_gitignore'), 'utf8');
    for (const line of ['.claude/skills/playwright-cli', '.playwright-cli/'])
      expect(ignore).toContain(line);
  });
});

/**
 * AGENTS.md is read in full at the start of every session, so it holds only what is always true and
 * says where to look for the rest; task-specific guidance belongs in a skill, loaded when the task
 * matches. The budget makes growth a decision rather than drift (the emdash one was 212 lines, a
 * third of it page-authoring detail that only matters when authoring pages).
 */
describe.each(templateNames)('template %s AGENTS.md stays lean', (name) => {
  const text = readFileSync(join(TEMPLATES, name, 'AGENTS.md'), 'utf8');
  const BUDGET: Record<string, number> = { emdash: 80, static: 55 };

  it('fits its line budget', () => {
    expect(text.split('\n').length).toBeLessThanOrEqual(BUDGET[name] ?? 55);
  });

  it('states the two rungs for its stack, and never EmDash guidance on a static site', () => {
    const stack = name === 'emdash' ? 'emdash' : 'astro';
    for (const rung of TIER_LADDER[stack].rungs) expect(text).toContain(rung);
    if (name === 'static') expect(text).not.toMatch(/vitops_|HTML block|emdash-/);
  });

  it('carries no version stamp, which would churn the file on every release', () => {
    expect(text).not.toMatch(/managed by `vitops agents sync` · @getvitops\/cli@/);
  });
});

it('skills-lock.json is identical across templates', () => {
  const lock = (dir: string) => readFileSync(join(dir, 'skills-lock.json'), 'utf8');
  const [first, ...rest] = templateNames.map((t) => lock(join(TEMPLATES, t)));
  for (const other of rest) expect(other).toBe(first);
});

describe('emdash template: server-side ad reporting secrets', () => {
  const track = readFileSync(
    join(import.meta.dirname, 'templates/emdash/src/pages/api/track.ts'),
    'utf8',
  );
  // `vitops ads setup|lint` tell an operator which Worker secrets to set from `AD_PLATFORMS`; the
  // route must read exactly those names or the advice sends them to set a secret nothing reads.
  for (const [provider, platform] of Object.entries(AD_PLATFORMS)) {
    if (!platform.server) continue;
    for (const name of [...platform.server.secrets, ...platform.server.optionalSecrets]) {
      it(`${provider}: track.ts reads ${name}`, () => {
        expect(track).toContain(`'${name}'`);
      });
    }
  }
});
