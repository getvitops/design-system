---
'@getvitops/utils': minor
'@getvitops/astro': minor
---

**Server-side Google Ads uploads move to the Data Manager API, and can report from a hashed email or phone.** Google no longer accepts new integrations on `ConversionUploadService.UploadClickConversions`: since 2026-06-15 a project that sent no uploads between 2025-12-17 and 2026-06-15 gets `CUSTOMER_NOT_ALLOWLISTED_FOR_THIS_FEATURE`. A site this toolchain onboards is a new integration, so `createConversionRoute({ googleAdsOffline })` now calls `events:ingest` instead.

**Behaviour change**

- **Credentials:** no developer token. Google sunset them on 2026-09-09. The OAuth refresh token must now be minted with the `https://www.googleapis.com/auth/datamanager` scope, and its identity needs access to the Google Ads account. A token minted for the old API will answer 403 and the notification email says so. `developerToken` stays on `GoogleAdsCredentials` as an optional, ignored field.
- **Identifiers:** the submitter's email and phone are sent, SHA-256 hashed, **only when the visitor granted `marketing`**. `unasked` and `declined` never send them. A click id alone still uploads for `granted` and `unasked`, as before.
- **No click id needed:** a visitor who granted `marketing` and submitted an email or phone is reported even with no `gclid`.
- The legacy `uploadClickConversion` is kept for accounts that are already allowlisted; its API version moves from v17 (sunset) to v26.

**Added:** `@getvitops/utils/notify`: `ingestGoogleConversion`, `buildIngestBody`, `normaliseEmailForGoogle`, `toE164`, `sha256Hex`. `planAdUpload` gains `hasIdentity` and returns `sendIdentifiers`.

**Not yet verified against a live account.** The request follows Google's published reference. Run one upload with `validateOnly` against a real account before relying on it; the module's docblock names the two shapes the docs did not confirm.

Server route only; no CSS, so no format is affected. Other fixed-group packages: no consumer-facing change.
