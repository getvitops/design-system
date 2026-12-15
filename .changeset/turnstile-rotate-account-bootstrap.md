---
'@getvitops/utils': minor
'@getvitops/cli': minor
'@getvitops/create': patch
'@getvitops/skills': patch
---

**`@getvitops/cli`: `vitops setup turnstile --rotate-secret`.** An existing widget's secret cannot be read back, so a stage worker added after the widget had no `VITOPS_TURNSTILE_SECRET` and its contact form failed closed, while `vitops setup stage` claimed `setup turnstile` would write it. `--rotate-secret` rotates the widget's secret with Cloudflare's two-hour grace period (the old secret keeps working, so production never stops verifying) and writes the new value to every site worker, production and stage. Without the flag nothing changes: an existing widget keeps its secret, and the plan now has a `secret` row saying so. Cloudflare allows one rotation every two hours. `setup stage` now points at `--rotate-secret`.

**`@getvitops/cli`: an account-owned bootstrap token works.** `VITOPS_CF_BOOTSTRAP_TOKEN` may now be an account-owned token (Account > Account API Tokens > Edit) as well as a user-owned one (User > API Tokens > Edit). Cloudflare refuses an account-owned token on the user endpoints (9109 "Valid user-level authentication not found"); minting now falls back to `/accounts/<id>/tokens` when `CLOUDFLARE_ACCOUNT_ID` is set, and says to set it when it is not.

**`@getvitops/cli`: `setup turnstile --dry` no longer crashes on a stale token.** A dry run mints no session, so it reads with `CLOUDFLARE_API_TOKEN` alone. An account it cannot read is now a blocked row in the plan (exit 1) instead of an error, and when a bootstrap token is set the message says a real run would mint its own token and not use the stale one.

**`@getvitops/utils`:** `rotateWidgetSecret()` in `./turnstile`; `listPermissionGroups()` takes `{ accountId }` and returns the `bootstrap` (token and endpoint base) that `mintToken()`/`revokeToken()` now accept; `TurnstilePlan` has a `secret` step and `TurnstileState` an `unreadable` reason. Existing calls with a bare token string behave as before.

**`@getvitops/create`:** `SETUP.html` documents both bootstrap token kinds and `--rotate-secret` for a stage added later. **`@getvitops/skills`:** the contact-form skill names the same fix. No pattern CSS changes (no format affected).
