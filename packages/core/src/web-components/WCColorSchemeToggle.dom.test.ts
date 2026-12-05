/**
 * @vitest-environment happy-dom
 *
 * `<wc-color-scheme-toggle>` forms. Which form is *displayed* under `variant="auto"` is a container
 * query, which happy-dom cannot evaluate — that is checked in a real browser. What needs a DOM
 * here is that each form renders the right controls, that both drive the same state, and that the
 * apply / persist / announce path is the same whichever form was used.
 */
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vite-plus/test';

const STORAGE_KEY = 'vitops-color-scheme';
const tick = () => new Promise((r) => setTimeout(r, 0));

function stubMedia(): void {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
    onchange: null,
  }));
}

type Toggle = HTMLElement & { scheme: string; updateComplete: Promise<boolean> };

async function mount(attrs = ''): Promise<Toggle> {
  document.body.innerHTML = `<wc-color-scheme-toggle ${attrs}></wc-color-scheme-toggle>`;
  const el = document.querySelector('wc-color-scheme-toggle') as Toggle;
  await el.updateComplete;
  await tick();
  return el;
}

const buttons = (el: Toggle) => [...el.shadowRoot!.querySelectorAll<HTMLButtonElement>('button')];
const select = (el: Toggle) => el.shadowRoot!.querySelector<HTMLSelectElement>('select');

async function pick(el: Toggle, value: string): Promise<void> {
  const s = select(el)!;
  s.value = value;
  s.dispatchEvent(new Event('change', { bubbles: true }));
  await el.updateComplete;
}

beforeAll(async () => {
  await import('./WCColorSchemeToggle.ts');
});

beforeEach(() => {
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
  document.documentElement.style.removeProperty('color-scheme');
  delete (window as { vitopsConsent?: unknown }).vitopsConsent;
  stubMedia();
});

describe('<wc-color-scheme-toggle> group (default)', () => {
  it('renders three buttons and no select', async () => {
    const el = await mount();
    expect(buttons(el)).toHaveLength(3);
    expect(select(el)).toBeNull();
  });

  it('marks the current scheme pressed and applies a click', async () => {
    const el = await mount();
    buttons(el)[2]!.click();
    await el.updateComplete;
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(buttons(el).map((b) => b.getAttribute('aria-pressed'))).toEqual([
      'false',
      'false',
      'true',
    ]);
  });
});

describe('labels', () => {
  it('keeps each button named by its label text when labels are hidden, and adds a title', async () => {
    const el = await mount('labels="hidden"');
    expect(buttons(el).map((b) => b.textContent!.trim())).toEqual(['System', 'Light', 'Dark']);
    expect(buttons(el).map((b) => b.title)).toEqual(['System', 'Light', 'Dark']);
  });

  it('adds no title when the label can be drawn', async () => {
    const el = await mount();
    expect(buttons(el).every((b) => !b.hasAttribute('title'))).toBe(true);
  });

  it('uses the translated labels in every form', async () => {
    const el = await mount('variant="menu" light-label="Clair" group-label="Thème"');
    const s = select(el)!;
    expect(s.getAttribute('aria-label')).toBe('Thème');
    expect([...s.options].map((o) => o.textContent!.trim())).toEqual(['System', 'Clair', 'Dark']);
  });
});

describe('variant="menu"', () => {
  it('renders a named select and no buttons, set to the stored scheme', async () => {
    localStorage.setItem(STORAGE_KEY, 'dark');
    const el = await mount('variant="menu"');
    expect(buttons(el)).toHaveLength(0);
    const s = select(el)!;
    expect(s.getAttribute('aria-label')).toBe('Color scheme');
    expect(s.value).toBe('dark');
  });

  it('applies, stores and announces a choice', async () => {
    const el = await mount('variant="menu"');
    const seen: string[] = [];
    el.addEventListener('scheme-change', (e) => seen.push((e as CustomEvent).detail.scheme));
    await pick(el, 'dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem(STORAGE_KEY)).toBe('dark');
    expect(seen).toEqual(['dark']);
  });

  it('clears storage when System is chosen again', async () => {
    const el = await mount('variant="menu"');
    await pick(el, 'light');
    await pick(el, 'system');
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(document.documentElement.dataset.theme).toBeUndefined();
  });

  it('applies but does not store while preferences consent is refused', async () => {
    (window as { vitopsConsent?: unknown }).vitopsConsent = {
      require: () => false,
      granted: () => false,
    };
    const el = await mount('variant="menu"');
    await pick(el, 'dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
  });
});

describe('variant="auto"', () => {
  it('renders both forms, so the container query has one to hide', async () => {
    const el = await mount('variant="auto"');
    expect(buttons(el)).toHaveLength(3);
    expect(select(el)).not.toBeNull();
  });

  it('keeps the two in step whichever one is used', async () => {
    const el = await mount('variant="auto"');
    await pick(el, 'dark');
    expect(buttons(el)[2]!.getAttribute('aria-pressed')).toBe('true');

    buttons(el)[1]!.click();
    await el.updateComplete;
    expect(select(el)!.value).toBe('light');
  });
});
