---
'@getvitops/create': minor
'@getvitops/astro': patch
---

**The EmDash template now wires server-side ad conversions.** `src/pages/api/track.ts` passes `googleAdsOffline` when `site.ads.google.reporting` is `"server"` and `metaCapi` when `site.ads.meta.reporting` is `"server"`. Nothing changes for a site that leaves both at the default.

Worker secrets read by the route:

- Google Ads: `VITOPS_GOOGLE_ADS_CLIENT_ID`, `VITOPS_GOOGLE_ADS_CLIENT_SECRET`, `VITOPS_GOOGLE_ADS_REFRESH_TOKEN` (minted with the `https://www.googleapis.com/auth/datamanager` scope), and optionally `VITOPS_GOOGLE_ADS_LOGIN_CUSTOMER_ID` for a client account under a manager account. There is no developer token.
- Meta: `VITOPS_META_CAPI_TOKEN`, and optionally `VITOPS_META_TEST_EVENT_CODE` while verifying in Events Manager > Test events (remove it afterwards).

A missing secret skips the report; it never fails a submission. Existing sites copy the new `track.ts` blocks by hand; the template is scaffolded once. `@getvitops/astro`: the `metaCapi.testEventCode` option accepts `undefined`.

Server route only; no CSS, so no format is affected.
