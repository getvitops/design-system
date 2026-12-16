/**
 * @vitest-environment happy-dom
 *
 * Only the `save-endpoint` attribute's wiring — everything else about this
 * element is exercised manually (see AGENTS.md's "The live theme editor";
 * this is deliberately quarantined tooling, not a tier-2 component). What's
 * worth pinning: the probe/save requests target `save-endpoint` when set
 * (so mounting this inside an EmDash admin page instead of a `vite dev`
 * server needs no other change), and fall back to the historical
 * `/__vitops/design-system` when it's absent.
 */
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vite-plus/test';

/** Every field `boot()`/`build()` touches, all empty — enough to complete
 * without needing to assert on rendered content. */
const MANIFEST = {
  colors: { ramps: [], steps: [], palette: {}, roles: [], roleTokens: {} },
  typography: { roles: [], hooks: {}, families: {}, specs: {} },
  scales: { text: [], space: [] },
  fonts: {},
  patterns: { defaults: {}, radii: {}, groups: {}, items: [] },
  shadows: {},
  reverseIndex: {},
};

function stubFetch(writable: boolean): { fetchImpl: typeof fetch; urls: string[] } {
  const urls: string[] = [];
  const fetchImpl = (async (url: string) => {
    urls.push(url);
    if (url.endsWith('.json')) return { ok: true, json: async () => MANIFEST } as Response;
    return { ok: true, json: async () => ({ writable }) } as Response;
  }) as unknown as typeof fetch;
  return { fetchImpl, urls };
}

beforeAll(async () => {
  await import('./WCThemeEditor.ts');
});

describe('<wc-theme-editor> save-endpoint', () => {
  it('probes the custom save-endpoint, not the default, when set', async () => {
    const { fetchImpl, urls } = stubFetch(true);
    vi.stubGlobal('fetch', fetchImpl);
    document.body.innerHTML =
      '<wc-theme-editor manifest="/vitops/design-manifest.json" save-endpoint="/_emdash/api/plugins/vitops/design-system"></wc-theme-editor>';
    await new Promise((r) => setTimeout(r, 0));
    await new Promise((r) => setTimeout(r, 0));

    expect(urls).toContain('/_emdash/api/plugins/vitops/design-system');
    expect(urls).not.toContain('/__vitops/design-system');
    vi.unstubAllGlobals();
  });

  it('falls back to /__vitops/design-system when save-endpoint is absent', async () => {
    const { fetchImpl, urls } = stubFetch(false);
    vi.stubGlobal('fetch', fetchImpl);
    document.body.innerHTML =
      '<wc-theme-editor manifest="/vitops/design-manifest.json"></wc-theme-editor>';
    await new Promise((r) => setTimeout(r, 0));
    await new Promise((r) => setTimeout(r, 0));

    expect(urls).toContain('/__vitops/design-system');
    vi.unstubAllGlobals();
  });
});

/**
 * Only colour is per-scheme. Every generic control writes `:root`, even while
 * the page is dark; only a role remap writes the dark block.
 */
describe('<wc-theme-editor> scheme scope', () => {
  const DARK = ':root[data-brx-theme="dark"], :root[data-theme="dark"]';
  const SCOPED = {
    ...MANIFEST,
    colors: {
      ramps: ['blue', 'red'],
      steps: [],
      palette: {},
      roles: [{ name: 'info', ramp: 'blue', kind: 'chromatic' }],
      roleTokens: {
        red: {
          chromatic: {
            light: { bg: 'var(--color-red-100)' },
            dark: { bg: 'var(--color-red-900)' },
          },
        },
      },
    },
    typography: {
      roles: ['display'],
      hooks: { ff: { prop: 'font-family', key: 'fontFamily' } },
      families: {},
      specs: {},
    },
    fonts: { sans: 'system-ui', mono: 'ui-monospace' },
  };

  async function mount(): Promise<void> {
    vi.stubGlobal('fetch', (async (url: string) =>
      url.endsWith('.json')
        ? ({ ok: true, json: async () => SCOPED } as Response)
        : ({ ok: false } as Response)) as unknown as typeof fetch);
    document.body.innerHTML = '<wc-theme-editor></wc-theme-editor>';
    for (let i = 0; i < 3; i++) await new Promise((r) => setTimeout(r, 0));
  }

  const css = (): string => document.getElementById('ds-overrides')?.textContent ?? '';
  const select = (label: string): HTMLSelectElement => {
    const row = [...document.querySelectorAll('.ed-row')].find(
      (r) => r.querySelector('.ed-label')?.getAttribute('title') === label,
    );
    return row?.querySelector('select') as HTMLSelectElement;
  };

  beforeEach(() => {
    document.head.innerHTML = '';
    localStorage.clear();
    document.documentElement.dataset.theme = 'dark';
  });
  afterEach(() => {
    delete document.documentElement.dataset.theme;
    vi.unstubAllGlobals();
  });

  it('writes a typography edit made in dark mode to :root, not the dark block', async () => {
    await mount();
    const ff = select('--display-ff');
    ff.value = 'var(--font-mono)';
    ff.dispatchEvent(new Event('change'));

    expect(css()).toContain(':root {\n  --display-ff: var(--font-mono);');
    expect(css()).not.toContain(DARK);
  });

  it('still writes a role remap to both blocks', async () => {
    await mount();
    const role = select('--info');
    role.value = 'red';
    role.dispatchEvent(new Event('change'));

    expect(css()).toContain('--color-bg-info: var(--color-red-100);');
    expect(css()).toContain(`${DARK} {\n  --color-bg-info: var(--color-red-900);`);
  });

  it('drops stale dark-only overrides left by earlier versions', async () => {
    localStorage.setItem(
      'vitops:ds-overrides',
      JSON.stringify({ light: [], dark: [['--display-ff', 'var(--font-mono)']], roles: [] }),
    );
    await mount();

    expect(css()).not.toContain('--display-ff');
    expect(JSON.parse(localStorage.getItem('vitops:ds-overrides') as string).dark).toEqual([]);
  });
});
