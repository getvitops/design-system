---
'@getvitops/astro': patch
---

`createConversionRoute` now starts the server-side Google Ads and Meta reports before the email-list and CRM writes and runs them alongside, instead of one after another. A form post with all four configured answers sooner; every outcome is still known before the notification email is sent, so the email and the lead log report them as before.

Server route only; no CSS, so no format is affected.
