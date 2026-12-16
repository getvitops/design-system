---
'@getvitops/cli': patch
'@getvitops/utils': patch
---

**Fixed**

- **`vitops campaigns setup` creates Google contact groups straight after a first sign-in.** The refresh token a sign-in returns goes to the Worker secrets, which cannot be read back, and setup ran the sign-in in a child process. With only the client id and secret exported, list creation then stopped on "incomplete Google Contacts OAuth credential". Setup now signs in in its own process and creates the groups with the credential it just received, and it signs in again when Google lists still need ids and no refresh token is exported locally. Nothing is written to disk.
- **`campaigns setup` creates a list whose id slot is present but empty.** A list written as `googleContacts: {}` or `microsoft365: { folderId: "" }` was treated as already having an id, so setup reported "every list already has an id" while validation kept rejecting the config.
- **`campaigns connect --provider` no longer contradicts the config.** Passing a provider other than the one `site.campaigns.provider` names used to sign that provider in and write its secrets while signups kept going to the configured one. It now stops before any sign-in and asks you to change the config's provider first.
- **Microsoft 365: a failed duplicate check no longer drops the signup.** A network error or timeout on the "already in this folder?" lookup skipped creating the contact. Like the Google and Zoho lookups, it is now best effort, and the contact is created.
