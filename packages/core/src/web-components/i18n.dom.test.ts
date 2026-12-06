/**
 * @vitest-environment happy-dom
 *
 * Elements on a French page speak French: the catalog in `utils/i18n.ts` is chosen by the nearest
 * `lang`, and an author's own label attribute still wins over it.
 */
import { afterEach, beforeAll, describe, expect, it } from 'vite-plus/test';

beforeAll(async () => {
  await import('./WCCopy.ts');
  await import('./WCStepper.ts');
  await import('./WCNotifications.ts');
  await import('./WCTabs.ts');
});

afterEach(() => {
  document.body.innerHTML = '';
  document.documentElement.removeAttribute('lang');
});

const tick = async (): Promise<void> => {
  await Promise.resolve();
  await Promise.resolve();
};

describe('French page', () => {
  it('<wc-copy> names its button in French, from <html lang>', async () => {
    document.documentElement.setAttribute('lang', 'fr-CA');
    document.body.innerHTML = '<wc-copy value="x">x</wc-copy>';
    const el = document.querySelector('wc-copy') as HTMLElement & {
      updateComplete: Promise<boolean>;
    };
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('.copy__button')!.getAttribute('aria-label')).toBe(
      'Copier dans le presse-papiers',
    );
  });

  it('<wc-copy> keeps an author label', async () => {
    document.body.innerHTML =
      '<div lang="fr"><wc-copy value="x" label="Copier le code">x</wc-copy></div>';
    const el = document.querySelector('wc-copy') as HTMLElement & {
      updateComplete: Promise<boolean>;
    };
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('.copy__button')!.getAttribute('aria-label')).toBe(
      'Copier le code',
    );
  });

  it('<wc-stepper> labels its buttons from the nearest lang', async () => {
    document.body.innerHTML = `
      <div lang="fr-CA"><wc-stepper>
        <ol class="stepper"><li class="stepper__item"><a href="#a">A</a></li><li class="stepper__item"><a href="#b">B</a></li></ol>
        <form><section id="a" data-step><h2>A</h2></section><section id="b" data-step><h2>B</h2></section></form>
      </wc-stepper></div>`;
    await tick();
    const labels = [...document.querySelectorAll('.stepper__actions button')].map(
      (b) => b.textContent,
    );
    expect(labels).toEqual(['Suivant', 'Retour']);
  });

  it('<wc-notifications> names its region in French', async () => {
    document.body.innerHTML = '<div lang="fr"><wc-notifications></wc-notifications></div>';
    await tick();
    expect(document.querySelector('wc-notifications')!.getAttribute('aria-label')).toBe(
      'Notifications',
    );
  });

  it('<wc-tabs> falls back to "Onglet n" for an unnamed section', async () => {
    document.body.innerHTML =
      '<div lang="fr"><wc-tabs class="tabs"><section><p>a</p></section><section><p>b</p></section></wc-tabs></div>';
    await tick();
    const tabs = [...document.querySelectorAll('[role="tab"]')].map((t) => t.textContent?.trim());
    expect(tabs).toEqual(['Onglet 1', 'Onglet 2']);
  });

  it('an English page is unchanged', async () => {
    document.body.innerHTML = '<wc-copy value="x">x</wc-copy>';
    const el = document.querySelector('wc-copy') as HTMLElement & {
      updateComplete: Promise<boolean>;
    };
    await el.updateComplete;
    expect(el.shadowRoot!.querySelector('.copy__button')!.getAttribute('aria-label')).toBe(
      'Copy to clipboard',
    );
  });
});
