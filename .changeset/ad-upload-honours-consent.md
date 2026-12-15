---
'@getvitops/utils': minor
'@getvitops/astro': minor
'@getvitops/core': patch
---

**Server-side Google Ads uploads now honour the visitor's `marketing` choice.** `createConversionRoute({ googleAdsOffline })` used to upload whenever a click id was on the `_ac` cookie. The decision to report is now one pure function, `planAdUpload`, and it reads the same `vitops_consent` cookie the banner wrote.

**Behaviour change**

- A visitor who **declined** `marketing` is never reported to Google Ads, even when a stale `_ac` cookie is still present. The notification email says so ("Not reported to Google Ads: the visitor declined marketing cookies."), so a client can tell why a paid lead is missing from the ad account.
- A visitor who **granted** it, or was **never asked**, is reported as before. A site with no consent banner is unaffected: a click id on `_ac` already shows the capture script passed the site's own gate.
- Every other skip (organic visit, no credentials in local dev, no `conversionActionId` for the event) stays quiet, as it was.

**Added**

- `@getvitops/utils/notify`: `planAdUpload()` with `AdUploadPlan`, `AdUploadPlanInput` and `AdUploadSkipKind`. It returns `{ enabled }` or `{ enabled: false, skip, skipKind }`, in the same shape as `planCrm` and `planNotifications`.
- `@getvitops/utils/tracking`: `readMarketingConsent(cookieHeader)` (`'granted' | 'declined' | 'unasked'`), plus `CONSENT_COOKIE` and `CONSENT_COOKIE_VERSION`. It is Worker-safe and mirrors `@getvitops/core`'s consent store without importing the DOM runtime. An unreadable, tampered or future-version cookie reads as `unasked`, never as a grant.
- `@getvitops/core`: a test pins the consent cookie name and version to the values the server reader expects. No runtime change.

No new Google Ads API surface in this change: the API version and Enhanced Conversions are separate work.

Affects the server route only; no CSS, so no format is affected. Other fixed-group packages: no consumer-facing change.
