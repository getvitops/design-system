/**
 * @vitest-environment happy-dom
 *
 * `<wc-turnstile>` when the Cloudflare script cannot load (an ad blocker, a CSP, no network).
 * It used to cancel every submit for ever: a visitor with JavaScript could not send the form at
 * all, while one without could. The decisions are in `utils/turnstile.test.ts`; this is the wiring.
 */
import { beforeAll, beforeEach, describe, expect, it, vi } from 'vite-plus/test';

beforeAll(async () => {
  await import('./WCTurnstile.ts');
});

const MARKUP = `
  <form action="/send" method="post">
    <input name="email" />
    <wc-turnstile sitekey="0x4AAAAAAAbcdefGHIJ">
      <p data-turnstile-fallback>The spam check needs JavaScript.</p>
    </wc-turnstile>
    <button>Send</button>
  </form>`;

async function mount() {
  document.body.innerHTML = MARKUP;
  await new Promise((r) => requestAnimationFrame(r));
  const form = document.querySelector('form') as HTMLFormElement;
  const el = document.querySelector('wc-turnstile') as HTMLElement;
  return { form, el };
}

/**
 * Let the script load fail. happy-dom has JavaScript file loading disabled, so the element's
 * appended Cloudflare `<script>` errors on its own, which is the blocked-by-an-ad-blocker case.
 */
const scriptFails = () => new Promise((resolve) => setTimeout(resolve, 20));

const submit = (form: HTMLFormElement) => {
  const event = new Event('submit', { cancelable: true, bubbles: true });
  form.dispatchEvent(event);
  return event;
};

beforeEach(() => {
  document.head.innerHTML = '';
  document.body.innerHTML = '';
  // `requestSubmit` is not implemented in every happy-dom; a submit it dispatches is what matters.
  vi.restoreAllMocks();
});

describe('<wc-turnstile> when the script cannot load', () => {
  it('holds a submit while the check is still loading', async () => {
    const { form } = await mount();
    form.querySelector('input')!.dispatchEvent(new Event('focusin', { bubbles: true }));
    // Synchronously after the first interaction, before the failure has landed.
    expect(submit(form).defaultPrevented).toBe(true);
  });

  it('stops holding submits once the script is blocked, so the form can still be sent', async () => {
    const { form, el } = await mount();
    form.querySelector('input')!.dispatchEvent(new Event('focusin', { bubbles: true }));
    await scriptFails();
    // Told what happened, in the status region.
    expect(el.querySelector('.turnstile__status')!.textContent).toContain('could not load');
    // And the next submit goes through, token-less, as it does with no JS. The server decides.
    expect(submit(form).defaultPrevented).toBe(false);
  });

  it('sends the submit it was holding when the script turns out to be blocked', async () => {
    const { form } = await mount();
    const requestSubmit = vi.fn();
    form.requestSubmit = requestSubmit;
    form.querySelector('input')!.dispatchEvent(new Event('focusin', { bubbles: true }));
    expect(submit(form).defaultPrevented).toBe(true); // held, waiting for a token
    await scriptFails();
    expect(requestSubmit).toHaveBeenCalledTimes(1);
  });
});

describe('<wc-turnstile> status region', () => {
  it('exists from upgrade, empty and never hidden, so a message is a change and not a reveal', async () => {
    const { el } = await mount();
    const status = el.querySelector<HTMLElement>('.turnstile__status')!;
    expect(status).not.toBeNull();
    expect(status.getAttribute('role')).toBe('status');
    expect(status.textContent).toBe('');
    expect(status.hasAttribute('hidden')).toBe(false);
  });
});

const REQUIRED_MARKUP = `
  <form action="/send" method="post">
    <input name="email" />
    <wc-turnstile sitekey="0x4AAAAAAAbcdefGHIJ" required contact-phone="613-555-0123" contact-email="hi@acme.ca">
      <p data-turnstile-fallback>The spam check needs JavaScript.</p>
    </wc-turnstile>
    <button>Send</button>
  </form>`;

async function mountRequired() {
  document.body.innerHTML = REQUIRED_MARKUP;
  await new Promise((r) => requestAnimationFrame(r));
  const form = document.querySelector('form') as HTMLFormElement;
  const el = document.querySelector('wc-turnstile') as HTMLElement;
  return { form, el };
}

describe('<wc-turnstile required> when the script cannot load', () => {
  it('says the form cannot be sent, names a retry and the contact details, and keeps holding', async () => {
    const { form, el } = await mountRequired();
    const requestSubmit = vi.fn();
    form.requestSubmit = requestSubmit;
    form.querySelector('input')!.dispatchEvent(new Event('focusin', { bubbles: true }));
    expect(submit(form).defaultPrevented).toBe(true); // held while loading
    await scriptFails();
    const status = el.querySelector('.turnstile__status')!;
    expect(status.textContent).toContain('cannot be sent right now');
    expect(status.textContent).not.toContain('will be sent without it');
    expect(status.querySelector('a[href="tel:6135550123"]')).not.toBeNull();
    expect(status.querySelector('a[href="mailto:hi@acme.ca"]')).not.toBeNull();
    const retry = el.querySelector<HTMLButtonElement>('.turnstile__retry')!;
    expect(retry.hidden).toBe(false);
    // The held submit is not replayed, and a new one is still refused.
    expect(requestSubmit).not.toHaveBeenCalled();
    expect(submit(form).defaultPrevented).toBe(true);
  });

  it('Try again hides itself and loads the check once more', async () => {
    const { form, el } = await mountRequired();
    form.querySelector('input')!.dispatchEvent(new Event('focusin', { bubbles: true }));
    await scriptFails();
    const retry = el.querySelector<HTMLButtonElement>('.turnstile__retry')!;
    retry.click();
    expect(retry.hidden).toBe(true);
    expect(el.querySelector('.turnstile__status')!.textContent).toContain('again');
  });

  it('renders no retry button when the check is not required', async () => {
    const { el } = await mount();
    expect(el.querySelector('.turnstile__retry')).toBeNull();
  });
});
