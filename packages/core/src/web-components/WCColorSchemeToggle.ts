import { localizeDefaults } from './utils/i18n.js';
import { css, nothing, type CSSResultGroup } from 'lit';
import { html } from '@lit-labs/signals';
import { BaseElement } from './BaseElement.js';
// Type-only, and it must stay that way: this element ships in `elements.js` and
// the consent gate is a separate Lit-free bundle, so a value import would drag
// the gate — and its top-level `scan()` — into every page with a theme toggle.
import type {} from '../consent/runtime.js';

/**
 * Mirrors `CONSENT_EVENT` in `../consent/store.js`, deliberately copied rather
 * than imported — the same arrangement, for the same reason, as
 * `@getvitops/astro`'s `analytics.ts` mirroring the category vocabulary.
 *
 * Importing it made `store.ts` a shared chunk between `elements.js` and
 * `consent.js`, so every page with a theme toggle fetched an extra 688-byte
 * module for one string, including sites with no consent gate at all. The
 * bundles are meant to be independent; `store.test.ts` pins the two spellings
 * together so this can't drift.
 */
const CONSENT_EVENT = 'vitops:consent';

type ColorScheme = 'system' | 'light' | 'dark';

/**
 * Color scheme toggle web component.
 *
 * Offers System, Light and Dark in one of three forms (`variant`):
 *
 * - `group` (default): a segmented control of three buttons.
 * - `menu`: a dropdown. The visible trigger shows the current scheme's icon; a transparent native
 *   `<select>` sits over it, so a phone gets its own picker and a keyboard gets arrow keys with no
 *   code of ours.
 * - `auto`: both are rendered and a container query shows the dropdown while the nearest
 *   container is narrower than 30rem (the framework's `sm`, the same hand-over `<SiteNav>` tiers
 *   use), the group otherwise. Only one is displayed, so only one is ever in the tab order. To
 *   move the threshold, override `display` on `::part(group)` and `::part(menu)` from outside.
 *
 * `labels` controls the text beside each icon: `auto` (default) shows it when the container is at
 * least 400px wide, `visible` always, `hidden` never. A hidden label is still the control's
 * accessible name; it is only visually hidden.
 *
 * Hidden until JS loads (progressive enhancement).
 *
 * @example
 * ```html
 * <wc-color-scheme-toggle></wc-color-scheme-toggle>
 * <wc-color-scheme-toggle variant="auto" labels="hidden"></wc-color-scheme-toggle>
 *
 * For a page that is not English, name the group and the three choices: `group-label`,
 * `system-label`, `light-label` and `dark-label` (the defaults are English).
 * ```
 *
 * @fires scheme-change - When the color scheme changes, with detail: { scheme: 'system' | 'light' | 'dark' }
 *
 * The chosen scheme always applies immediately; **remembering** it across visits
 * goes through the `preferences` consent category when the site has a gate — see
 * `_persist()`. Picking a non-`system` scheme is therefore what raises the banner
 * on a site that gates nothing else.
 * @fallback partial the page follows `prefers-color-scheme`; the toggle itself needs JS
 */
export class WCColorSchemeToggle extends BaseElement {
  static styles: CSSResultGroup = [
    BaseElement.styles,
    css`
      :host {
        display: none;
        --_icon-light: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Ccircle cx='12' cy='12' r='5'/%3E%3Cline x1='12' y1='1' x2='12' y2='3'/%3E%3Cline x1='12' y1='21' x2='12' y2='23'/%3E%3Cline x1='4.22' y1='4.22' x2='5.64' y2='5.64'/%3E%3Cline x1='18.36' y1='18.36' x2='19.78' y2='19.78'/%3E%3Cline x1='1' y1='12' x2='3' y2='12'/%3E%3Cline x1='21' y1='12' x2='23' y2='12'/%3E%3Cline x1='4.22' y1='19.78' x2='5.64' y2='18.36'/%3E%3Cline x1='18.36' y1='5.64' x2='19.78' y2='4.22'/%3E%3C/svg%3E");
        --_icon-dark: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z'/%3E%3C/svg%3E");
        --_icon-system: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='2' y='3' width='20' height='14' rx='2' ry='2'/%3E%3Cline x1='8' y1='21' x2='16' y2='21'/%3E%3Cline x1='12' y1='17' x2='12' y2='21'/%3E%3C/svg%3E");
        --_icon-chevron: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E");
      }

      :host(:defined) {
        display: inline-flex;
      }

      /* ── Group form ─────────────────────────────────────────────── */
      .toggle__group {
        display: inline-flex;
        border-radius: var(--color-scheme-toggle-radius, 0.5rem);
        overflow: hidden;
        border: var(--color-scheme-toggle-border, 1px solid oklch(0.5 0 0 / 0.2));
      }

      .toggle__segment {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 0.375rem;
        padding: var(--color-scheme-toggle-padding, 0.5rem 0.75rem);
        border: none;
        background: var(--color-scheme-toggle-bg, oklch(0.95 0 0));
        color: var(--color-scheme-toggle-color, oklch(0.3 0 0));
        font-size: var(--color-scheme-toggle-font-size, 0.875rem);
        font-family: inherit;
        cursor: pointer;
        transition:
          background-color 0.15s ease,
          color 0.15s ease;
      }

      .toggle__segment:not(:last-child) {
        border-inline-end: 1px solid oklch(0.5 0 0 / 0.15);
      }

      .toggle__segment:hover {
        background: var(--color-scheme-toggle-hover-bg, oklch(0.9 0 0));
      }

      .toggle__segment[aria-pressed='true'] {
        background: var(--color-scheme-toggle-active-bg, oklch(0.25 0.02 260));
        color: var(--color-scheme-toggle-active-color, oklch(0.95 0 0));
      }

      .toggle__segment:focus-visible {
        outline: 2px solid var(--color-scheme-toggle-focus-color, oklch(0.6 0.2 250));
        outline-offset: 2px;
        z-index: 1;
        position: relative;
      }

      /* ── Menu form ──────────────────────────────────────────────── */
      .toggle__menu {
        position: relative;
        display: inline-flex;
        align-items: center;
        gap: 0.375rem;
        padding: var(--color-scheme-toggle-padding, 0.5rem 0.75rem);
        border: var(--color-scheme-toggle-border, 1px solid oklch(0.5 0 0 / 0.2));
        border-radius: var(--color-scheme-toggle-radius, 0.5rem);
        background: var(--color-scheme-toggle-bg, oklch(0.95 0 0));
        color: var(--color-scheme-toggle-color, oklch(0.3 0 0));
        font-size: var(--color-scheme-toggle-font-size, 0.875rem);
        transition:
          background-color 0.15s ease,
          color 0.15s ease;
      }

      .toggle__menu:hover {
        background: var(--color-scheme-toggle-hover-bg, oklch(0.9 0 0));
      }

      .toggle__menu:has(.toggle__select:focus-visible) {
        outline: 2px solid var(--color-scheme-toggle-focus-color, oklch(0.6 0.2 250));
        outline-offset: 2px;
      }

      /* The real control: invisible, covering the whole trigger, so a tap or click opens the
         platform's own picker. 16px stops iOS zooming the page when it takes focus. */
      .toggle__select {
        position: absolute;
        inset: 0;
        inline-size: 100%;
        block-size: 100%;
        margin: 0;
        opacity: 0;
        cursor: pointer;
        font: inherit;
        font-size: max(16px, 1em);
      }

      .toggle__chevron {
        inline-size: 0.875em;
        block-size: 0.875em;
        flex-shrink: 0;
        background: currentColor;
        mask-image: var(--_icon-chevron);
        mask-size: contain;
        mask-repeat: no-repeat;
      }

      /* TODO(support): appearance: base-select (Chromium-only). Gives the picker the toggle's
         own colours and an icon per option; every other engine shows its native, text-only
         picker. Revisit once it is Baseline widely available. */
      @supports (appearance: base-select) {
        .toggle__select,
        .toggle__select::picker(select) {
          appearance: base-select;
        }

        .toggle__select::picker-icon {
          display: none;
        }

        .toggle__select::picker(select) {
          padding: 0.25rem;
          border: var(--color-scheme-toggle-border, 1px solid oklch(0.5 0 0 / 0.2));
          border-radius: var(--color-scheme-toggle-radius, 0.5rem);
          background: var(--color-scheme-toggle-bg, oklch(0.95 0 0));
          color: var(--color-scheme-toggle-color, oklch(0.3 0 0));
        }

        .toggle__select option {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.375rem 0.625rem;
          border-radius: calc(var(--color-scheme-toggle-radius, 0.5rem) / 2);
          font-size: var(--color-scheme-toggle-font-size, 0.875rem);
        }

        .toggle__select option:hover,
        .toggle__select option:focus-visible {
          background: var(--color-scheme-toggle-hover-bg, oklch(0.9 0 0));
        }

        .toggle__select option:checked {
          background: var(--color-scheme-toggle-active-bg, oklch(0.25 0.02 260));
          color: var(--color-scheme-toggle-active-color, oklch(0.95 0 0));
        }

        .toggle__select option::checkmark {
          display: none;
        }

        .toggle__select option::before {
          content: '';
          inline-size: 1em;
          block-size: 1em;
          background: currentColor;
          mask-size: contain;
          mask-repeat: no-repeat;
        }

        .toggle__select option[value='system']::before {
          mask-image: var(--_icon-system);
        }
        .toggle__select option[value='light']::before {
          mask-image: var(--_icon-light);
        }
        .toggle__select option[value='dark']::before {
          mask-image: var(--_icon-dark);
        }
      }

      /* ── Icons ──────────────────────────────────────────────────── */
      .toggle__icon {
        inline-size: 1em;
        block-size: 1em;
        flex-shrink: 0;
        background: currentColor;
        mask-size: contain;
        mask-repeat: no-repeat;
      }

      .toggle__icon--light {
        mask-image: var(--_icon-light);
      }
      .toggle__icon--dark {
        mask-image: var(--_icon-dark);
      }
      .toggle__icon--system {
        mask-image: var(--_icon-system);
      }

      /* ── Labels ─────────────────────────────────────────────────────
         Visually hidden rather than display: none, so a button whose
         label is not drawn keeps its accessible name. */
      .toggle__label {
        position: absolute;
        inline-size: 1px;
        block-size: 1px;
        margin: -1px;
        padding: 0;
        overflow: hidden;
        clip-path: inset(50%);
        white-space: nowrap;
      }

      @container (min-width: 400px) {
        .toggle__label {
          position: static;
          inline-size: auto;
          block-size: auto;
          margin: 0;
          overflow: visible;
          clip-path: none;
        }
      }

      :host([labels='visible']) .toggle__label {
        position: static;
        inline-size: auto;
        block-size: auto;
        margin: 0;
        overflow: visible;
        clip-path: none;
      }

      :host([labels='hidden']) .toggle__label {
        position: absolute;
        inline-size: 1px;
        block-size: 1px;
        margin: -1px;
        overflow: hidden;
        clip-path: inset(50%);
      }

      /* ── variant="auto": both forms are in the DOM, one is displayed ── */
      :host([variant='auto']) .toggle__menu {
        display: none;
      }

      @container (width < 30rem) {
        :host([variant='auto']) .toggle__group {
          display: none;
        }
        :host([variant='auto']) .toggle__menu {
          display: inline-flex;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .toggle__segment,
        .toggle__menu {
          transition: none;
        }
      }
    `,
  ];

  static properties = {
    scheme: { type: String, reflect: true },
    variant: { type: String, reflect: true },
    labels: { type: String, reflect: true },
    groupLabel: { type: String, attribute: 'group-label' },
    systemLabel: { type: String, attribute: 'system-label' },
    lightLabel: { type: String, attribute: 'light-label' },
    darkLabel: { type: String, attribute: 'dark-label' },
  };

  declare scheme: ColorScheme;
  /** `group` (segmented buttons), `menu` (dropdown) or `auto` (dropdown below 30rem, group above). */
  declare variant: 'group' | 'menu' | 'auto';
  /** Text beside each icon: `auto` (from 400px), `visible` or `hidden`. */
  declare labels: 'auto' | 'visible' | 'hidden';
  /** Accessible name of the group. Set the four label attributes for a non-English page. */
  declare groupLabel: string;
  declare systemLabel: string;
  declare lightLabel: string;
  declare darkLabel: string;

  private _mediaQuery: MediaQueryList | null = null;
  private _boundMediaHandler: ((e: MediaQueryListEvent) => void) | null = null;

  constructor() {
    super();
    this.variant = 'group';
    this.labels = 'auto';
    this.groupLabel = 'Color scheme';
    this.systemLabel = 'System';
    this.lightLabel = 'Light';
    this.darkLabel = 'Dark';
    this.init();
  }

  init() {
    this.scheme = WCColorSchemeToggle.readStored() ?? 'system';
  }

  /**
   * Where the explicit choice is remembered across navigations.
   *
   * MUST match the key used by the pre-paint script in `@getvitops/astro`'s
   * `<Head />` — that script applies the stored value before first paint, so the
   * page doesn't render light and then flip once this component upgrades.
   * `head.test.ts` in `@getvitops/astro` asserts the two stay in step.
   */
  static readonly STORAGE_KEY = 'vitops-color-scheme';

  /**
   * Read the persisted choice; storage can throw in private/partitioned modes.
   *
   * Deliberately **not** gated on consent, unlike the write. A value already in
   * storage was either consented to or predates the gate; refusing to read it
   * would throw away the visitor's own setting to protect them from themselves.
   */
  static readStored(): ColorScheme | null {
    try {
      const v = localStorage.getItem(WCColorSchemeToggle.STORAGE_KEY);
      return v === 'light' || v === 'dark' || v === 'system' ? v : null;
    } catch {
      return null;
    }
  }

  /**
   * Persist the choice, if we're allowed to.
   *
   * The scheme itself always applies — `_applyColorScheme()` is not gated, so the
   * click does what the visitor asked immediately. Only the *storage* waits on the
   * `preferences` category, which is the honest split: remembering a choice across
   * visits is the part that needs permission, and changing the current page is not.
   *
   * `require()` both asks and registers the demand, so picking a scheme on a site
   * with no analytics is what puts the banner up — the one interaction that needs
   * the permission is the one that requests it. If it is refused, nothing is
   * written and `_onConsent` picks it up should the visitor grant it later.
   *
   * **No gate on the page means no gate**, not deny: a site that never enabled
   * `consent` keeps storing exactly as before. `<Head />` emits an inline stub
   * whenever the gate *is* enabled, so an absent `window.vitopsConsent` here is a
   * reliable "this site has no gate" rather than "consent.js hasn't loaded yet".
   */
  private _persist(): void {
    const consent = window.vitopsConsent;
    if (!consent || consent.require('preferences')) this._write();
  }

  /**
   * Flush the current scheme once `preferences` is granted.
   *
   * A standing listener rather than a promise on the outstanding `require()`,
   * because a grant can arrive long after the click that asked for it — the
   * visitor declines the banner, keeps browsing, then enables preferences from
   * "Cookie settings". A one-shot promise resolves `false` at the decline and
   * never fires again, which left the toggle visibly on Dark, permission given,
   * and nothing stored: the setting silently reverted on the next navigation.
   *
   * Listening for the event rather than calling `subscribe()` also sidesteps the
   * load-order problem — this element can upgrade before `consent.js` evaluates,
   * so there may be no API object to subscribe to yet, but the event fires either
   * way.
   */
  private _onConsent = (): void => {
    if (window.vitopsConsent?.granted('preferences')) this._write();
  };

  private _write(): void {
    try {
      // 'system' is the absence of a choice, so clear rather than store it —
      // that way a visitor who returns to System follows the OS again.
      if (this.scheme === 'system') localStorage.removeItem(WCColorSchemeToggle.STORAGE_KEY);
      else localStorage.setItem(WCColorSchemeToggle.STORAGE_KEY, this.scheme);
    } catch {
      /* storage unavailable — the toggle still works for this page */
    }
  }

  connectedCallback(): void {
    super.connectedCallback();
    localizeDefaults(this, {
      groupLabel: 'colorScheme.group',
      systemLabel: 'colorScheme.system',
      lightLabel: 'colorScheme.light',
      darkLabel: 'colorScheme.dark',
    });

    // Listen for system preference changes
    this._mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    this._boundMediaHandler = this._handleMediaChange.bind(this);
    this._mediaQuery.addEventListener('change', this._boundMediaHandler);

    // Fires on the gate's startup publish and on every change thereafter.
    document.addEventListener(CONSENT_EVENT, this._onConsent);

    this._applyColorScheme();
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();

    if (this._mediaQuery && this._boundMediaHandler) {
      this._mediaQuery.removeEventListener('change', this._boundMediaHandler);
    }

    document.removeEventListener(CONSENT_EVENT, this._onConsent);

    // Deliberately does NOT clear `color-scheme` / `data-theme`: the colour
    // scheme is a document-level user preference, not this element's state.
    // Tearing it down on disconnect meant unmounting the toggle (a view
    // transition, or a second toggle replacing this one) silently reverted the
    // page to light.
  }

  private _handleMediaChange(_e: MediaQueryListEvent): void {
    // Only need to re-render if in system mode to update visual state
    if (this.scheme === 'system') {
      this.requestUpdate();
    }
  }

  private _applyColorScheme(): void {
    const root = document.documentElement;

    if (this.scheme === 'system') {
      root.style.removeProperty('color-scheme');
      // No attribute = no explicit choice. The generated dark block keys off
      // [data-theme="dark"] (and Bricks' [data-brx-theme="dark"]), so removing it
      // falls back to the light token set.
      delete root.dataset.theme;
    } else {
      root.style.colorScheme = `${this.scheme} only`;
      root.dataset.theme = this.scheme;
    }
  }

  /** Shared by both forms: apply, remember (if allowed), announce. */
  private _choose(newScheme: ColorScheme): void {
    if (this.scheme === newScheme) return;

    this.scheme = newScheme;
    this._applyColorScheme();
    this._persist();

    this.dispatchEvent(
      new CustomEvent('scheme-change', {
        detail: { scheme: this.scheme },
        bubbles: true,
        composed: true,
      }),
    );
  }

  protected updated(changedProperties: Map<string, unknown>): void {
    if (changedProperties.has('scheme')) {
      this._applyColorScheme();
    }
    // The options' `selected` bindings set each option's state, but a select whose options
    // arrive in the same render is only reliably in step once its own value is set after them.
    const picker = this.shadowRoot?.querySelector<HTMLSelectElement>('.toggle__select');
    if (picker && picker.value !== this.scheme) picker.value = this.scheme;
  }

  private _label(scheme: ColorScheme): string {
    return scheme === 'system'
      ? this.systemLabel
      : scheme === 'light'
        ? this.lightLabel
        : this.darkLabel;
  }

  private _renderGroup() {
    const segment = (scheme: ColorScheme) => html`
      <button
        class="toggle__segment"
        part=${scheme}
        type="button"
        title=${this.labels === 'hidden' ? this._label(scheme) : nothing}
        aria-pressed=${this.scheme === scheme}
        @click=${() => this._choose(scheme)}
      >
        <span class="toggle__icon toggle__icon--${scheme}" aria-hidden="true"></span>
        <span class="toggle__label">${this._label(scheme)}</span>
      </button>
    `;
    return html`
      <div class="toggle__group" role="group" aria-label=${this.groupLabel} part="group">
        ${segment('system')} ${segment('light')} ${segment('dark')}
      </div>
    `;
  }

  private _renderMenu() {
    const option = (scheme: ColorScheme) => html`
      <option value=${scheme} .selected=${this.scheme === scheme}>${this._label(scheme)}</option>
    `;
    return html`
      <div class="toggle__menu" part="menu">
        <span class="toggle__icon toggle__icon--${this.scheme}" aria-hidden="true"></span>
        <span class="toggle__label" aria-hidden="true">${this._label(this.scheme)}</span>
        <span class="toggle__chevron" aria-hidden="true"></span>
        <select
          class="toggle__select"
          part="select"
          aria-label=${this.groupLabel}
          @change=${(e: Event) =>
            this._choose((e.target as HTMLSelectElement).value as ColorScheme)}
        >
          ${option('system')} ${option('light')} ${option('dark')}
        </select>
      </div>
    `;
  }

  render() {
    if (this.variant === 'menu') return this._renderMenu();
    if (this.variant === 'auto') return html`${this._renderGroup()} ${this._renderMenu()}`;
    return this._renderGroup();
  }
}

if (!customElements.get('wc-color-scheme-toggle')) {
  customElements.define('wc-color-scheme-toggle', WCColorSchemeToggle);
}

declare global {
  interface HTMLElementTagNameMap {
    'wc-color-scheme-toggle': WCColorSchemeToggle;
  }
}
