---
name: vitops-emdash-contact-form
description: How the contact form works on this site — the on-demand `/api/track` route, no-JS behaviour, where submissions go, spam protection and Turnstile, and the privacy-policy inventory. Use when adding or changing a form, fixing submissions that don't arrive, setting up notifications, CRM or Turnstile, or touching `src/pages/api/track.ts`.
---

# Contact form

The `vitops_form` block posts a plain `<form method="post">` to `src/pages/api/track.ts`
(built with `createConversionRoute()`). It is a POST, so the route cache never stores it, and it
also answers the conversion beacons.

- **No JavaScript needed.** The route answers a form post with a 303 back to the page plus
  `?sent=1#<prefix>-sent` or `?error=1#<prefix>-error`, and the block's two notices are revealed
  by that fragment. `<prefix>` is the block's anchor, else `form-<block key>`; the form posts it
  as the hidden `_form` field and `formReturn()` (`@getvitops/astro/routes`) builds both targets,
  so several forms can share a page (a footer sign-up beside a contact form). A `track.ts` that
  still hard-codes `#form-sent` shows no notice for a block form: use `formReturn()`.
- **Where submissions go:** `site.notifications.email` (or the primary location's `email`) and
  `site.crm` when set. **With neither, the route refuses the post** rather than accept a message
  nobody receives, so set `site.notifications.email` before launch and run `vitops email setup` for
  its sender domain. A failed CRM write never fails the request; it is stated in the notification
  email, which is the durability floor.
- **Spam protection:** a honeypot field, the route's origin / size / per-IP rate checks, and
  Cloudflare Turnstile once `vitops turnstile setup` has put the public key in
  `site.security.turnstile.siteKey` and saved the Worker secret `VITOPS_TURNSTILE_SECRET` (never in
  `vitops.json`). With a key set the route fails closed if the secret is missing: a stage worker
  added after the widget has none until `vitops turnstile setup --rotate-secret` rotates it and
  writes it to every worker.
  `site.security.turnstile.required` (default `true`) is the one switch: it makes a token-less post a
  refusal, which means the form needs JavaScript, and `<ContactForm>` reads the same value, so a spam
  check that cannot load says "cannot be sent right now" with a retry and the organization's phone and
  email instead of promising a send the route would refuse. Set it `false` to keep a no-JS submit
  working and accept that a bot can then skip the token. Turnstile is category `necessary` (it protects the form being sent), loads only when a
  visitor first uses the form, and its origin is allowed in the Report-Only CSP in
  `public/_headers`.
- **Privacy policy inventory.** `vitops legal` derives "what personal information we collect" from
  `site.templates` entries of type `form`, not from the editor's block, so a form added in the admin
  is invisible to it. When you add or change form fields, mirror them in a `site.templates` form
  entry in `vitops.json`, or the generated policy under-reports.
- A field named `phone` submits as `tel` (the route reserves `phone` and `event`).
- **Choices as tags.** A "Choose one (buttons)" or "Tick any number" row with "Show choices as:
  Tags" (`look: 'tags'` in `<ContactForm fields>`) draws its options as outlined tags that show a
  tick when chosen. The inputs, names and values are unchanged, so the route, the notification
  and the CRM see the same submission. Outside a form, `<TagSelect>` renders the same group.
- **A form written in code, not edited in the CMS** (a static `.astro` page): use
  `<ContactForm />` from `@getvitops/astro/components/ContactForm.astro`, not a hand-written
  `<form>`. It is the same form the `vitops_form` block renders: name, email, phone and message by
  default, or `fields={[{ label, type, required, name, options }]}`, posting to `/api/track` with the
  honeypot, the `_next` return path, both notices and `<wc-turnstile>` when the site key is set. The
  traps it removes: a hand-rolled input named `phone` is **dropped** by the route (the number never
  reaches the notification or CRM), a filled `website` / `honeypot` field makes the route report
  success and deliver nothing, and a success-page query parameter replays on refresh. Put a heading
  and intro in its slot; mirror its fields in a `site.templates` form entry for the privacy policy.
- The per-IP rate limit is per Worker isolate; add a KV-backed `RateLimitStore` if you need a
  fleet-wide one.
- **Email-list signups (`site.campaigns`).** `api/track.ts` passes `site.campaigns` to
  `createConversionRoute()` and reads the provider's Worker secrets (`campaignsCredentials()`). Five
  providers: `zoho-campaigns` and `sendfox` (campaign tools), `google-contacts`, `microsoft-365` and
  `zoho-contacts` (a signup becomes a contact in a Google group / Microsoft 365 folder / Zoho Contacts
  book, for a client with no campaign tool). `zoho-contacts` cannot group (Zoho's API has no category
  membership): the list label goes in the contact's notes, and `zohoContacts.book` (`org` is visible
  to the whole Zoho org, `personal` is one user's) must be chosen on purpose. The visitor's tick of the form's `subscribe` box is the gate. Run `vitops campaigns connect`
  (secrets), then for Google/Microsoft 365 `vitops campaigns setup` (creates each list's group
  or folder and records the id), then `vitops campaigns check`. **A contact list has no unsubscribe
  state**: the client must honour unsubscribe requests by hand, and the notification email says so.
  Microsoft 365 is app-only: restrict the app to the one mailbox or it can read every mailbox in the
  tenant. Detail: `vp exec vitops docs config site.campaigns`.
