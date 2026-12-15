# Server-side conversion reporting

`site.ads.google.reporting: "server"` and `site.ads.meta.reporting: "server"` make the site's
`/api/track` route report each conversion to the ad platform itself, instead of the browser tag. It
survives ad blockers and lost cookies, and it can match a lead by a hashed email or phone.

Only Google and Meta can do this. `vitops ads check` fails `reporting: "server"` on any other platform.

## Consent rules (not configurable)

- A visitor who **declined** `marketing` cookies is never reported. The notification email says so.
- A visitor who **granted** it, or was **never asked**, is reported when there is a click identifier:
  `gclid`/`gbraid`/`wbraid` (Google) or `fbclid` / the `_fbp` cookie (Meta). Those only exist after the
  site's own consent gate.
- A hashed email, phone (and for Meta, first and last name) is sent **only on an explicit grant**. A
  granted visitor can be reported with no click id at all; a never-asked one cannot.

## Google Ads

Uses Google's **Data Manager API** (`events:ingest`), because Google stopped accepting new
integrations on the old `UploadClickConversions` route in June 2026. There is no developer token.

1. In Google Ads, create a conversion action for **imported (offline) conversions** (type
   `UPLOAD_CLICKS`). A website-tag action cannot receive uploads. Put its numeric id in
   `conversionActionId` (one, or `{ form, call, email }`).
2. Mint an OAuth refresh token with the `https://www.googleapis.com/auth/datamanager` scope, signed in
   as a person with access to that Google Ads account.
3. Set the Worker secrets: `VITOPS_GOOGLE_ADS_CLIENT_ID`, `VITOPS_GOOGLE_ADS_CLIENT_SECRET`,
   `VITOPS_GOOGLE_ADS_REFRESH_TOKEN`, and `VITOPS_GOOGLE_ADS_LOGIN_CUSTOMER_ID` only when the account
   sits under a manager (MCC) account.

An action with no `conversionActionId` keeps firing from the browser, so setting `reporting` early
never drops a conversion.

## Meta

Uses the **Conversions API**. A form is a `Lead`; a tap on a phone or email link is a `Contact`.

1. Events Manager → the pixel → Settings → Conversions API → generate an access token.
2. Set the Worker secret `VITOPS_META_CAPI_TOKEN`.
3. For the first submission, also set `VITOPS_META_TEST_EVENT_CODE` from Events Manager → Test events,
   submit a form, confirm the event appears there, then delete that secret.

The generated pixel fires `PageView` only, so the server `Lead` is not counted twice.

## Checking it works

- Missing secrets **skip** the report, they never fail a submission. A skipped report is silent in
  the email (only a decline and a failure are stated), so test deliberately.
- A failed report is stated in the notification email ("⚠ Not reported to …") and on the lead in
  the Leads admin page when `site.notifications.persist` is on.
- Neither integration has been confirmed against a live account by the toolkit yet. Check the first
  conversion arrives in Google Ads (Conversions → the action's diagnostics) and in Meta Test events
  before telling a client it is live.
