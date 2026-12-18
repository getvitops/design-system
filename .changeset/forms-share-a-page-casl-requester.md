---
'@getvitops/utils': minor
'@getvitops/astro': minor
'@getvitops/emdash': minor
'@getvitops/generator': minor
'@getvitops/cli': minor
'@getvitops/create': minor
'@getvitops/skills': patch
---

**Several forms can share a page, sign-up forms say who is asking for consent, and a duplicate-id check.**

**Forms no longer collide.** A sign-up and a contact form on one page used to render the same ids
(`form-sent`, `form-error`, `form-1-name`, …). The second form's success and error messages never
appeared, and its labels pointed at the first form's inputs. Now each form's ids start with its own
prefix:

- **`@getvitops/emdash`:** `vitops_form` uses its anchor when set, otherwise `form-<block key>`. The
  form in `vitops_dialog` uses `<dialog id>-form`. Editors do nothing.
- **`@getvitops/astro`:** `<ContactForm>` takes a new `idPrefix` prop, which defaults to its `id`,
  then to `form`. So `<ContactForm id="newsletter" …>` beside a plain `<ContactForm />` is enough. A
  single form with no `id` renders the same ids as before.
- **Hidden `_form` field.** Every form posts its prefix in a hidden `_form` field. The conversion
  route never passes it to the notification email, the CRM or the lead store.
- **New `formReturn()`** (`@getvitops/astro/routes`, `@getvitops/utils/contact-form`) builds the
  no-JS redirect targets from `_next` and `_form`. **`@getvitops/utils/contact-form`** also adds
  `safeFormId()`, plus a third `idPrefix` argument to `resolveFields()`.

**Breaking for existing EmDash sites:** update `src/pages/api/track.ts`. An old route redirects to
`#form-sent`, which a `vitops_form` block no longer renders (it renders `#form-<key>-sent`), so after
a submit **no message shows**. Delete the file's local `safeNext()` and replace the `next`/`page`/`sent`/`failed`
lines with:

```ts
import { createConversionRoute, formReturn, toNotifyContext } from '@getvitops/astro/routes';

let { sent, failed } = formReturn(null);
if (isForm) {
  try {
    ({ sent, failed } = formReturn(await request.clone().formData()));
  } catch {
    // A body that will not parse is the route's own 400; the redirect falls back to the root.
  }
}
```

`vitops lint --fix` can't make this change: it's code in a site's own route, not a class name. New
scaffolds (`@getvitops/create`) already ship it.

**Sign-up forms identify who is asking.** CASL's regulations (SOR/2012-36, s. 4) require a request
for consent to give:

- the requester's business name,
- a mailing address plus a phone number, email address or web address,
- a statement that consent can be withdrawn.

The default wording gave none of these. This is a visible copy change on every form with
`subscribeList`.

- **New line on every opt-in.** `<ContactForm>` and `vitops_form` add a line under the opt-in checkbox
  and under the `subscribeOnly` statement. It reads "Emails from {organization.name}. You can unsubscribe at any
  time." and links "Our contact details" to the privacy policy's CASL section. In French it reads "Courriels de …".
  - **No privacy policy:** when `site.legal.privacyPolicy` is off, the line prints the organization's
    address and email or phone instead of the link.
  - **Custom labels:** the line is separate from `subscribeLabel`, so custom wording keeps it.
  - Whether a link is enough for a request (as opposed to the messages themselves) isn't settled. The
    `vitops-privacy` skill's `casl.md` explains this; counsel decides.
- **New default labels** state the purpose: "Email me news and offers" and "By subscribing, you
  agree to receive news and offers by email." (French too).
- **Privacy policy section (`@getvitops/generator`).** It now names the business and the website,
  and its heading carries the id `commercial-electronic-messages` in HTML and `ContentNode` output.
  Editing the text means an EmDash privacy page marked as reviewed reads as changed until someone
  reviews it again.
  - Legal templates can mark a heading with a trailing `{#id}`. Markdown output removes it
    (`stripHeadingIds`).
  - `CASL_SECTION_ID` is exported.
- **Build warning.** With `site.campaigns` set, the Astro integration warns when the config can't
  give the requester's name, or when it has neither a privacy policy nor an address and contact.
  The warning names the missing fields.

**Duplicate-id check (`@getvitops/cli`, `@getvitops/utils/audit`).**

- `vitops emdash check-prerender` warns about a page that renders the same id twice, and fails
  under `--strict`.
- `vitops audit` reports repeated ids on each served page. It reports them only and never fails a
  page.
- The shared `duplicateIds(html)` is exported from `@getvitops/utils/audit`.

**Refused form posts no longer 404 (`@getvitops/astro`).** `vitopsHeaders()` (the `_headers`
middleware) set headers on a `Response.redirect()`, whose headers are immutable, and the throw
became a 404. So when the route refused a post (no notification email, or a missing Turnstile
secret), a no-JS visitor saw a 404 page instead of the form's error message. It now copies the
response first.

**A dialog's form shows its result after a no-JS submit (`@getvitops/emdash`, `@getvitops/astro`).**
A submit reloads the page with the dialog closed, and its success or error message was inside
the closed dialog, so the visitor saw nothing. Without JavaScript nothing can reopen a modal.

- **Dialog messages move outside the dialog.** `vitops_dialog` now renders the messages after the
  dialog, beside its button, and the URL fragment moves focus there.
- **New dialog fields.** Editors can now set the dialog form's button text and both messages, which
  were fixed to the defaults before.
- **Formatting and icons on both blocks.** Messages on `vitops_dialog` and `vitops_form` accept
  `[text](url)` links and `**bold**`. An unsafe URL stays plain text. Two new fields, `successIcon` and
  `errorIcon`, put an icon before each message; there is none by default.
- **`<FormNotices>` (`@getvitops/astro`)** renders those two messages on their own.
  `<ContactForm notices={false}>` leaves them out of the form, so a form in a `<Dialog>` can place
  them outside it. `<ContactForm>` also takes `successIcon`, `errorIcon` and `spriteBase`.

No pattern-CSS change in any format.
