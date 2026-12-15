---
'@getvitops/emdash': patch
---

**Fixed: `vitopsHosting()` route rules no longer cache EmDash's admin and API.** Astro matches route rules by URL path, so the `/[...slug]` rule (one day) also covered `/_emdash/...`. EmDash's sign-in redirect has no `private, no-store`, so an anonymous visit to `/_emdash/admin/device` cached its 302 to the login page, and every editor, signed in or not, was sent there: `emdash login` could never be approved. A new `'/_emdash/[...path]': { maxAge: 0 }` rule outranks the catch-all. A site that spreads `routeRules` gets it on upgrade; one that set its own copy of the rule can drop it.
