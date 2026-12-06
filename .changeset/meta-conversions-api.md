---
'@getvitops/utils': minor
'@getvitops/astro': minor
'@getvitops/config': patch
---

**Meta Conversions API: server-side Lead reporting.** `createConversionRoute({ metaCapi })` reports a form submission to Meta as a `Lead`, and a tap on a phone or email link as a `Contact`, from the server instead of the browser pixel. Set `site.ads.meta.reporting` to `"server"` (it was Google-only) and give the route the pixel id and an access token from the environment. The token is never config.

**Consent**, matching the Google upload: a visitor who **declined** `marketing` is never reported (the notification email says so). A click identifier (`fbclid` on `_ac`, or the `_fbp` cookie, which the pixel sets only after consent) is enough for a visitor who was never asked. Hashed email, phone and name are sent only on an explicit grant.

**No double counting:** the generated pixel bootstrap fires `PageView` only, so the server event is the only `Lead` Meta sees. Each event carries an `event_id`, so a site that later fires a browser `Lead` with the same `eventID` is de-duplicated by Meta.

**Added:** `@getvitops/utils/notify`: `planMetaUpload`, `sendMetaConversion`, `buildMetaBody`, `describeMetaResult`, `metaEventName`, `fbcFromClickId`. The route result gains `meta`, and the lead log records a `meta` delivery.

**Not yet verified against a live pixel.** Built from Meta's published reference (Graph API v27.0). Send one event with `testEventCode` and check Events Manager > Test events before relying on it.

Server route only; no CSS, so no format is affected. `@getvitops/config`: description text only. Other fixed-group packages: no consumer-facing change.
