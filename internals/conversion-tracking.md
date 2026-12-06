# Conversion tracking and notifications

Moved out of AGENTS.md so the root file stays small. Read this before changing the area; the root file keeps only the cross-package rules.

A visitor arrives on an ad with a click ID in the URL; `<Tracking />`
(`@getvitops/astro`) captures it into the first-party **`_ac`** cookie; when they later
submit a form or tap a `tel:`/`mailto:` link, `createConversionRoute()` reads the cookie back
and notifies whoever the config names. Three packages, split along the seams the rest of the
toolchain already uses:

| Layer                                         | Where                       | Why there                                                |
| --------------------------------------------- | --------------------------- | -------------------------------------------------------- |
| Attribution vocabulary + cookie               | `@getvitops/utils/tracking` | Framework-agnostic, needed on **both** sides of the wire |
| Plan / render / send                          | `@getvitops/utils/notify`   | Pure planner, I/O sender — `indexing/`'s split exactly   |
| Capture script, `<Tracking />`, route factory | `@getvitops/astro`          | Beside `analytics.ts` + `<Analytics />`                  |

Both `utils` entries are separate subpaths because they are the only modules that run in a
**Worker** rather than at build time — keeping them off `src/index.ts` is what stops a
conversion endpoint pulling `sharp` into its bundle. Neither may use a Node builtin.
`TrackingConfig`/`NotificationsConfig` are the inferred types of `@getvitops/config`'s
`TrackingSchema`/`NotificationsSchema` — utils imports its own configuration types rather than
mirroring them (see `@getvitops/config` above).

Eight things are load-bearing:

- **The capture demands consent; it does not merely read it.** `_ac` is a 90-day identifier
  tying a visitor to an ad, so it waits on `marketing` (configurable — `site.tracking.category`).
  The script calls `require()`, which is what _raises the banner_. It previously called
  `granted()` passively, and that is a permanent no-op: nothing else on a page demands
  `marketing`, so it was never offered, never granted, and `_ac` was never written — silently,
  on every gated site. The integration adds `marketing` to the offered categories when tracking
  is on, so there is a row for the category the script will ask about.
- **Only an arrival that carried something asks.** The demand is guarded on the URL actually
  holding a click ID or UTM. An organic visitor has nothing to attribute and is never
  interrupted — demand-driven consent applied to attribution.
- **The capture is synchronous; only the write waits.** Reading the query string is not storage
  and needs no permission; keeping it does. The click ID is in the URL only on the landing page,
  so deferring the _read_ would lose it. The script also listens for `vitops:consent` rather than
  calling `subscribe()`: `window.vitopsConsent` may still be the inline stub (which has no
  `subscribe`), and a grant can arrive later in the same page view.
- **The marker carries `data-consent` but NOT `data-vitops-tag`.** So `scan()` never tries to
  activate the script — it is ungated by design — while `clearCookies()`, which queries
  `[data-consent="…"]`, finds it and clears `_ac` on revoke.
- **`ConversionEvent` is the abstraction.** The event is the _fact_; how it reads belongs to the
  channel. That is what lets an SMS channel render 160 characters from the same event an email
  renders in full — the rule the legal templates already follow, applied here.
- **The plan is pure and says why anything is skipped.** `planNotifications` touches no network
  and no binding, so a misconfigured site can be told exactly why no notification will arrive.
  A silently unsent conversion notification is indistinguishable from no conversion.
- **`createConversionRoute()` is the one endpoint that has to answer a no-JS `<form method="post">`,
  and it has to answer strangers.** It parses `application/x-www-form-urlencoded` /
  `multipart/form-data` the same way it parses the fetch/beacon JSON path (`navigator.sendBeacon`
  sends a bare string as `text/plain`, not `application/json` — the parser branches on
  content-type, not on assuming JSON), and redirects a no-JS submission to
  `redirectTo`/`errorRedirectTo` rather than handing that visitor's full-page navigation a raw
  `{"success":true}` body. Being public and unauthenticated makes it a relay and a cost amplifier
  by default, so four generic checks ship in the factory rather than being left to each consumer:
  a honeypot (default field names mirror `render.ts`'s `OMIT_FIELDS`) that returns the same
  success response a bot would get for real, so it learns nothing; a best-effort `Origin` check
  against `context.canonical` (absence is never treated as a mismatch — plenty of legitimate
  requests omit it); a `Content-Length` cap; and a per-IP rate limit backed by an injectable
  `RateLimitStore` (an in-memory default, good for one Worker isolate, not a fleet — inject a
  KV/Durable-Object store for real cross-instance limiting).
- **Turnstile verification is a separate, opt-in layer, not one of the four generic checks.** Pass
  `turnstile: { secretKey }` and a submitted `cf-turnstile-response` token gets verified against
  Cloudflare's siteverify endpoint via `verifyTurnstileToken()` (`@getvitops/utils/security` — a
  Worker-safe subpath for the same reason `notify`/`tracking` are). The **secret** key is an env
  var, never config, mirroring every other credential in the toolchain; `site.security.turnstile
  .siteKey` stays public config and is what the legal templates read to name Turnstile in the
  generated privacy policy (see the Legal documents section). Before this existed, that field made
  the policy assert something nothing in the toolchain checked — a bare token in the submission
  is, by default, treated as absent-because-no-JS rather than rejected (`required: true` opts a
  specific form out of the no-JS promise deliberately, rather than by omission). The emdash template
  sets it from `site.security.turnstile.required` (default `true`), and `<ContactForm>` and
  `<wc-turnstile required>` read the same value, so the client never promises "the form will be sent
  without it" to a server that will refuse it: a required check that cannot load keeps the submit
  held, says the form cannot be sent right now, offers Try again and the organization's phone and
  email (`contactLinks()` validates both before they become `tel:`/`mailto:` links). The widget markup
  itself is the consumer's own — there is no `FormRenderer` for it to hook into, matching how the
  rest of the form is already hand-written.

The `email` channel uses Cloudflare Email Sending's **current** binding — structured
`env.EMAIL.send({ to, from, subject, html, text })`, not the legacy `EmailMessage` + hand-built
MIME. The binding is **passed in, never imported**, so utils takes no Cloudflare dependency.
Only transient codes are retried; `E_SENDER_NOT_VERIFIED` and friends are surfaced verbatim,
because nothing here can check whether the sending domain was onboarded
(`wrangler email sending enable <domain>`) and "send failed" would hide the one thing worth
knowing.

**TODO — `sms` and `persist` channels**, and the generic content+provider helpers behind them.
The seam is `NotificationsConfig` plus a sender with `sendEmail`'s signature; adding one should
mean a new file, a branch in `planNotifications` and a schema variant, touching neither
`ConversionEvent` nor the recipient cascade. Only `email` is implemented — one channel is not
enough to know what the abstraction should be.

`_ac` is disclosed by the generated cookie notice via `firstPartyCookies` in `legal/derive.ts`.
It is first-party, so no provider table would ever name it, and a site running attribution
alongside a cookieless analytics provider would otherwise be described as setting no cookies.

**Server-side ad uploads honour consent, decided by `planAdUpload`.** Reporting a conversion to
Google Ads sends personal data to an ad platform, so the visitor's `marketing` choice is checked on
the server and not only in the browser. `createConversionRoute` reads the `vitops_consent` cookie with
`readMarketingConsent()` (`utils/src/tracking/consent.ts`), which mirrors `core`'s consent store
without importing its DOM runtime; `core`'s `store.test.ts` pins the cookie name and version so the
two cannot drift. The rule, in `utils/src/notify/ad-upload-plan.ts`: a **decline always skips**, even
over a stale `_ac`; **granted** and **unasked** both go on to need a click id, because `_ac` is only
written after the site's own consent gate, so a click id is the evidence that keeps a no-banner site
working. An unreadable or future-version cookie is `unasked`, never a grant. Only the decline skip is
said aloud in the notification email; organic visits and missing credentials stay quiet. Hashed
email and phone (Enhanced Conversions for leads) have no site-side gate behind them, so they are sent
only for an explicit `granted` (`plan.sendIdentifiers`), and an upload with no click id exists only on
that basis. **The transport is the Data Manager API** (`notify/google-data-manager.ts`,
`events:ingest`), not `UploadClickConversions`: Google bars new integrations from the latter since
2026-06-15. Auth is the OAuth credential alone, minted with the `datamanager` scope; developer tokens
were sunset on 2026-09-09. The legacy `google-ads.ts` uploader stays for already-allowlisted accounts.
The request shape comes from Google's reference and has not been run against a live account: use
`validateOnly` once before trusting it.

**Meta Conversions API follows the same rule** (`notify/meta-capi.ts`, `planMetaUpload`): a decline
skips; `fbclid` on `_ac` or an `_fbp` cookie suffices for an unasked visitor; hashed email, phone and
name need an explicit grant. The access token rides as Meta's documented `access_token` query
parameter, so the URL is a secret: no error message may quote it (a test pins this). The pixel
bootstrap fires `PageView` only, so the server `Lead` is not double counted; `event_id` is sent for the
day a browser `Lead` is added. Unverified against a live pixel: use `testEventCode` first.

**The lead log (`site.notifications.persist`) is the durable record; the email stays the alert.**
`deliverToLeadStore()` (`utils/src/notify/leads.ts`) is the `persist` channel the notify seam had listed
as planned. Same shape as `crm/`: a pure plan with a stated skip, a pure `buildLeadRecord`, an executor
that never throws. `createConversionRoute({ leads })` writes it last of the deliveries, so the record
carries the CRM, campaign and ad outcomes, and before the email, so the email can say whether it was
saved. A form only: a beacon has no submitter. Configured with no store is a misconfiguration and is
said aloud in the email; not configured is silent.

What it keeps is a decision, not an accident. The consent evidence is the point (the visitor's
`marketing` choice, and for a list opt-in the time, IP, page and lists), plus enough identity to look a
person up. Click ids are kept **by name, never by value**: a value identifies a visit to an ad
platform and nothing here needs it. Everything expires.

`LeadStore` is one method wide so EmDash's `StorageCollection.put` satisfies it as-is
(`emdash/src/leads.ts`). Rows live in a plugin storage collection, not a vitops table: EmDash already
migrates `_plugin_storage` and builds the declared indexes, so there is no migration framework to
invent. The plugin declares the collection unconditionally; the write comes from the site's
`/api/track` route through `createLeadStore()` (`@getvitops/emdash/leads`, kept free of `.astro`
imports and of `emdash/runtime` in the plugin's own module, which is evaluated at config time).
`LEADS_INDEXES` is the access-pattern contract: only indexed fields can be queried, so a new lookup
means a new index there.

**Retention is pruned on write and when the Leads page opens, and the limit is stated rather than
hidden.** After a save, up to 50 rows past `retainUntil` are deleted; opening the admin page prunes up
to 1,000 more (`pruneAllExpiredLeads`). That needs no scheduler. It does not clear a site that has
stopped receiving submissions _and_ whose admin nobody opens. A scheduled prune needs EmDash's `cron`
hook, whose lifecycle for an integration-registered plugin is unverified, so it is not claimed.

**The Leads admin page** (`vitopsEmdash({ leads: true })`; `emdash/src/leads-route.ts`,
`admin/LeadsPage.tsx`) is admin-only (`plugins:manage`), because the log is personal information and
erasure is irreversible. It exists for what an inbox cannot do: find one person, export what is held
about them (an access request), erase everything for an address (an erasure request), and show a lead
a CRM never received. Three rules worth keeping: a CSV cell that starts with `=`, `+`, `-` or `@` is
quote-prefixed (`csvCell`), because a submitted field is untrusted text opened in a spreadsheet; erase
refuses anything that is not a full address, so a typo cannot delete; and the page says what erasure
does not reach (CRM, email-list tool, emails already sent) instead of implying completeness. An export
is capped and reports truncation, as does an erase that hits its pass limit. The pure logic is in
`leads-core.ts`, with no `emdash/runtime` import, because the route is evaluated at config time.
`@getvitops/emdash/leads` is a built `dist/` entry, not shipped source: `files` publishes only `dist`,
`src/astro` and `src/admin`, and `shipped-imports.test.ts` only guards the latter two.
