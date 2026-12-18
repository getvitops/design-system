/**
 * Render `<ContactForm />` for real (Astro's container API). The pure field decisions are tested in
 * `@getvitops/utils/contact-form`; this proves the component turns them into the markup the
 * conversion route understands. Runs only under `vitest run -c vitest.container.config.ts` (from
 * packages/astro), like the other `*.container-test.ts` files.
 */
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it, vi } from 'vitest';
// @ts-ignore: `.astro` modules have no declaration under the plain tsconfig.
import ContactForm from './ContactForm.astro';
// @ts-ignore: `.astro` modules have no declaration under the plain tsconfig.
import FormNotices from './FormNotices.astro';

const head = vi.hoisted(
  () =>
    ({ turnstileSiteKey: null }) as {
      turnstileSiteKey: string | null;
      turnstileRequired?: boolean;
      turnstileContact?: { phone: string | null; email: string | null };
      consentRequester?: {
        names: Record<string, string>;
        details: Record<string, string>;
        address: string[];
        phone: string | null;
        email: string | null;
      } | null;
    },
);
vi.mock('virtual:getvitops/head', () => ({ default: head }));

async function render(props: Record<string, unknown> = {}, path = '/contact/') {
  const container = await AstroContainer.create();
  return container.renderToString(ContactForm as never, {
    props,
    request: new Request(`https://acme.ca${path}`),
  });
}

describe('<ContactForm />', () => {
  it('is a no-JS form posting to the conversion route, with the return path as _next', async () => {
    head.turnstileSiteKey = null;
    const html = await render();
    expect(html).toContain('<form method="post" action="/api/track"');
    expect(html).toContain('<input type="hidden" name="_next" value="/contact/"');
  });

  it('defaults to name, email, phone and message, and submits the phone as `tel`', async () => {
    const html = await render();
    for (const name of ['name', 'email', 'tel', 'message'])
      expect(html).toMatch(new RegExp(`name="${name}"`));
    expect(html).not.toContain('name="phone"');
    expect(html).toContain('<textarea');
    expect(html).toMatch(/type="email"[^>]*name="email"|name="email"[^>]*type="email"/);
  });

  it('takes the fields it is given, and still keeps clear of the route-reserved names', async () => {
    const html = await render({
      fields: [
        { label: 'Your name', required: true },
        { label: 'Phone', name: 'phone', type: 'tel' },
      ],
    });
    expect(html).toContain('name="your_name"');
    expect(html).toContain('name="tel"');
    expect(html).not.toContain('name="phone"');
    expect(html).not.toContain('name="email"');
  });

  it('draws a choice group as tags when its row asks, with the same inputs', async () => {
    const html = await render({
      fields: [
        { label: 'Topics', type: 'checkboxes', options: 'Web\nSEO', look: 'tags' },
        { label: 'Budget', type: 'radio', options: 'Small\nLarge', look: 'tags', required: true },
      ],
    });
    expect(html).toContain('<fieldset class="form-group tag-select"');
    expect(html).toMatch(
      /<label class="tag-select__option"><input type="checkbox" name="topics" value="Web"/,
    );
    expect(html).toMatch(/<input type="radio" name="budget" value="Small" required/);
    expect(html).not.toContain('custom-check__box');
  });

  it('carries a honeypot the route recognises, hidden from assistive tech and the tab order', async () => {
    const html = await render();
    expect(html).toMatch(/<input[^>]*name="website"[^>]*tabindex="-1"/);
    expect(html).toContain('aria-hidden="true"');
  });

  it('renders both messages, for the no-JS round trip to reveal one by fragment', async () => {
    const html = await render();
    expect(html).toContain('id="form-sent"');
    expect(html).toContain('id="form-error"');
    expect(html).toContain('Thanks. Your message has been sent.');
  });

  it("keeps today's ids by default and posts `form` as `_form`", async () => {
    const html = await render();
    expect(html).toContain('id="form-1-name"');
    expect(html).toContain('<input type="hidden" name="_form" value="form"');
  });

  it('takes every id from its root `id`, so a second form needs only that', async () => {
    const html = await render({ id: 'newsletter', fields: [{ label: 'Email', type: 'email' }] });
    expect(html).toContain('id="newsletter"');
    expect(html).toContain('id="newsletter-1-email"');
    expect(html).toContain('id="newsletter-sent"');
    expect(html).toContain('id="newsletter-error"');
    expect(html).toContain('name="_form" value="newsletter"');
  });

  it('never repeats an id when a sign-up and a contact form share a page', async () => {
    const html =
      (await render()) +
      (await render({ idPrefix: 'signup', subscribeList: 'news', subscribeOnly: true }));
    const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
    expect(ids.length).toBeGreaterThan(0);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('ignores an unsafe prefix rather than writing it into an id or a redirect', async () => {
    const html = await render({ idPrefix: '"><b>' });
    expect(html).toContain('name="_form" value="form"');
    expect(html).not.toContain('<b>');
  });

  describe('who asks for consent (SOR/2012-36, s. 4)', () => {
    const requester = {
      names: { en: 'Acme Lawn Care', fr: 'Acme Entretien' },
      details: { en: '/privacy#commercial-electronic-messages' },
      address: ['1 Bank St', 'Ottawa, ON K1P 1A1'],
      phone: null,
      email: 'hello@acme.ca',
    };

    it('names the requester and links the privacy policy CASL section, on the checkbox', async () => {
      head.consentRequester = requester;
      const html = await render({ subscribeList: 'news' });
      expect(html).toContain('Email me news and offers');
      expect(html).toMatch(/aria-describedby="form-subscribe-help"/);
      expect(html).toMatch(
        /id="form-subscribe-help"[^>]*>\s*Emails from Acme Lawn Care\. You can unsubscribe at any time\./,
      );
      expect(html).toContain('href="/privacy#commercial-electronic-messages"');
    });

    it('prints the address and a contact when there is no privacy policy', async () => {
      head.consentRequester = { ...requester, details: {} };
      const html = await render({ subscribeList: 'news', subscribeOnly: true });
      expect(html).toContain('1 Bank St · Ottawa, ON K1P 1A1 · hello@acme.ca');
      expect(html).not.toContain('#commercial-electronic-messages');
    });

    it('survives a custom label', async () => {
      head.consentRequester = requester;
      const html = await render({ subscribeList: 'news', subscribeLabel: 'Send me the blog' });
      expect(html).toContain('Send me the blog');
      expect(html).toContain('Emails from Acme Lawn Care.');
    });

    it('speaks the page language', async () => {
      head.consentRequester = requester;
      const g = globalThis as Record<string, unknown>;
      g['__vitopsDefaultLocale'] = 'fr';
      try {
        const html = await render({ subscribeList: 'news' });
        expect(html).toContain('Courriels de Acme Entretien.');
        expect(html).toContain('Envoyez-moi des nouvelles et des offres par courriel');
      } finally {
        delete g['__vitopsDefaultLocale'];
      }
    });

    it('is absent from a plain enquiry form', async () => {
      head.consentRequester = requester;
      expect(await render()).not.toContain('subscribe-help');
      head.consentRequester = null;
    });
  });

  it('leaves its notices out with `notices={false}`, for a form inside a dialog', async () => {
    const html = await render({ idPrefix: 'quote', notices: false });
    expect(html).toContain('name="_form" value="quote"');
    expect(html).not.toContain('quote-sent');
    expect(html).not.toContain('form-notice--target');
  });

  it('renders the notices on their own with <FormNotices>, same ids and roles', async () => {
    const container = await AstroContainer.create();
    const html = await container.renderToString(FormNotices as never, {
      props: { idPrefix: 'quote', successIcon: 'check' },
      request: new Request('https://acme.ca/'),
    });
    expect(html).toMatch(/id="quote-sent"[^>]*role="status"[^>]*tabindex="-1"/);
    expect(html).toMatch(/id="quote-error"[^>]*role="alert"[^>]*tabindex="-1"/);
    expect(html).toContain('#icon-check');
    expect(html).toContain('Thanks. Your message has been sent.');
  });

  it('puts the notices after the form, so the rhythm gives the form no margin from them', async () => {
    const html = await render();
    expect(html.indexOf('<form')).toBeGreaterThan(-1);
    expect(html.indexOf('id="form-sent"')).toBeGreaterThan(html.indexOf('</form>'));
    expect(html.indexOf('id="form-error"')).toBeGreaterThan(html.indexOf('</form>'));
  });

  it('renders a radio group as one fieldset of radios sharing a name, required on each', async () => {
    const html = await render({
      fields: [{ label: 'Plan', type: 'radio', options: 'Basic\nPro', required: true }],
    });
    expect(html).toContain('<legend class="form-group__label">');
    expect(html.match(/<input type="radio" name="plan"/g)).toHaveLength(2);
    expect(html).toContain('value="Pro"');
    expect(html.match(/required/g)!.length).toBeGreaterThanOrEqual(2);
    expect(html).toContain('custom-check__indicator--dot');
  });

  it('emits no Turnstile widget, and no third-party reference, without a site key', async () => {
    head.turnstileSiteKey = null;
    const html = await render();
    expect(html).not.toContain('wc-turnstile');
    expect(html).not.toContain('challenges.cloudflare.com');
  });

  it('emits the widget when the site has a key, and lets a prop override or disable it', async () => {
    head.turnstileSiteKey = '0xSITE';
    expect(await render()).toContain('<wc-turnstile sitekey="0xSITE"');
    expect(await render({ turnstileSiteKey: '0xOTHER' })).toContain('sitekey="0xOTHER"');
    expect(await render({ turnstileSiteKey: null })).not.toContain('wc-turnstile');
  });

  it('renders the widget as required, with the organization contact, by default', async () => {
    head.turnstileSiteKey = '0xSITE';
    head.turnstileRequired = true;
    head.turnstileContact = { phone: '613-555-0123', email: 'hi@acme.ca' };
    const html = await render();
    expect(html).toContain('required');
    expect(html).toContain('contact-phone="613-555-0123"');
    expect(html).toContain('contact-email="hi@acme.ca"');
  });

  it('omits required and the contact details when the site does not require the check', async () => {
    head.turnstileSiteKey = '0xSITE';
    head.turnstileRequired = false;
    head.turnstileContact = { phone: '613-555-0123', email: 'hi@acme.ca' };
    const html = await render();
    const tag = /<wc-turnstile[^>]*>/.exec(html)![0];
    expect(tag).not.toContain('required');
    expect(tag).not.toContain('contact-');
    expect(
      /<wc-turnstile[^>]*\brequired/.exec(await render({ turnstileRequired: true })),
    ).not.toBeNull();
    delete head.turnstileRequired;
    delete head.turnstileContact;
  });

  it('only posts to a same-site path, so the action cannot be pointed off-site', async () => {
    const html = await render({ action: 'https://evil.example/collect' });
    expect(html).toContain('action="/api/track"');
    expect(html).not.toContain('evil.example');
  });

  it('puts extra attributes on the outer element', async () => {
    const html = await render({ id: 'enquiry', class: 'wide' });
    expect(html).toMatch(/<div[^>]*id="enquiry"[^>]*class="[^"]*form-block[^"]*wide/);
  });
});
