# Email campaigns (`site.campaigns`)

Read this before changing the area. It sits beside [crm.md](crm.md): a CRM write answers "someone
wants to be contacted", a campaign signup answers "someone wants a stream of messages about one
topic". The two carry different consent, so they are different blocks.

`site.campaigns` (`@getvitops/utils/campaigns`) subscribes an opted-in visitor to a list in a
campaign tool, server-side, from the same `createConversionRoute()` every conversion reaches.
Providers today: **Zoho Campaigns** and **SendFox** (campaign tools), and **Google Contacts** and
**Microsoft 365** and **Zoho Contacts** (contact lists, see below). HubSpot (a subscription type on the same Forms
submission) and Jobber are open items, below. One provider per site.

## Why a separate block, and why routed by intent

- **Consent is per purpose.** Under CASL a contact-form enquiry gives limited implied consent for
  related replies; a list signup is express consent to a stream and needs a record and an
  unsubscribe. Whatever the topology, the toolkit has to tell the two apart.
- **Subscription state lives where the email is sent.** Confirmations, unsubscribes and bounces
  happen in the campaign tool. A CRM can record a fact ("opted in to the waitlist on 2026-11-26"),
  never reliably "is subscribed" unless a vendor sync writes state back. So this module only
  _asks_ the tool to subscribe and never mirrors state anywhere.
- **No dependence on a vendor sync.** Bigin → Zoho Campaigns exists, but it is configured in
  Zoho's UI, allows one sync per account (so separate lists become segments), and cannot be
  declared or checked from config. A client with only a newsletter should also not need a CRM.
- **Zoho clients call the Campaigns API directly**, with their own refresh token (scope
  `ZohoCampaigns.contact.CREATE`), not through Bigin.

## Load-bearing rules

- **The opt-in field is the gate**, `campaigns.consentField` (default `subscribe`), not the
  `marketing` cookie category. Ticking the box is the consent, as submitting a contact form is the
  necessary processing for an enquiry. A dedicated signup form renders the field as a hidden input:
  pressing its own "Join the waitlist" button is the express request. An unticked box submits
  nothing, so "absent" and "declined" are the same, which is the safe reading.
- **A plan is pure** (`plan.ts`): it says which lists, or why not, from config, credentials and
  the submission. An unknown list key is reported, never guessed at; with no list named, the only
  unambiguous case is exactly one configured list. `Object.hasOwn` guards the key lookup, so a
  form cannot name `constructor`.
- **A failed signup never fails the request**, and `deliverToCampaigns()` never throws. It returns
  `null` when nothing was asked for, so an ordinary enquiry adds no line to the notification email.
- **The notification email is the consent record.** `describeCampaignsResult()` puts the opt-in
  time, page and IP in the Delivery line. There is no separate store; the email is the
  durability floor, as it is for the CRM.
- **Campaigns run before the CRM**, so a configured CRM can record the opt-in as a fact on the
  contact (`CrmDeps.signup`, appended to the record's message: Bigin Description, Jobber note).
  `campaigns.mirrorToCrm: false` turns that off for clients who already sync the CRM to the
  campaign tool; a signup-only form (opted in, no message of its own) then skips the CRM write and
  the email says why. The fact is "opted in", never "subscribed".
- **Credentials are a function of `locals`**, never config:
  `VITOPS_ZOHO_CAMPAIGNS_CLIENT_ID` / `_CLIENT_SECRET` / `_REFRESH_TOKEN`, `VITOPS_SENDFOX_TOKEN`,
  `VITOPS_GOOGLE_CONTACTS_CLIENT_ID` / `_CLIENT_SECRET` / `_REFRESH_TOKEN`,
  `VITOPS_ZOHO_CONTACTS_CLIENT_ID` / `_CLIENT_SECRET` / `_REFRESH_TOKEN`,
  `VITOPS_M365_CLIENT_ID` / `_CLIENT_SECRET`. `vitops campaigns connect` writes them to every worker;
  the template's `api/track.ts` reads them (`CAMPAIGN_SECRETS` in the CLI must match it).
- **Zoho answers 200 for most failures**; success is classified on the body (`status: "success"`),
  the same lesson as `jobber.ts`. One Zoho call per list, each isolated from the others.
- **`legal/` follows the config.** A configured, enabled `site.campaigns` raises the CASL
  paragraph without needing a newsletter-named form field, and names the provider as a processor.

## Open items (each stated, none guessed)

- **Zoho Campaigns' Canadian host is verified live, not documented.** `ca` is
  `campaigns.zohocloud.ca`, confirmed against a Canadian-DC account; Zoho's docs name no `.ca` host.
- **SendFox's `lists` shape is unverified.** Its help centre shows `lists[]` as form pairs, its
  developer docs an integer array. `sendfox.ts` sends JSON with an integer array; confirm on a
  test account. Double opt-in is an account-level SendFox setting, a setup requirement rather
  than a request flag.
- **Operator and storage jurisdiction.** SendFox's `operatorCountry` is the United States (Sumo Group Inc.,
  Delaware, checked against its live policy 2026-11-27); its storage is unset because the policy names no
  hosting location. Zoho Campaigns' is unset on purpose: Zoho's policy names the whole group as joint
  controllers and hosted data centers are per entity, so no single country is true.
- **HubSpot** is not a provider yet. It should ride on the existing Forms submission with
  `legalConsentOptions` rather than a second contact write. Until then the CRM signup fact is not
  rendered for a HubSpot CRM, because `hubspot.ts` does not read `message`.
- **Jobber** is undecided. It has no list-subscription API found so far; introspect its GraphQL
  schema on a live dev app for a marketing-consent or tag field. Outcomes: add it as a provider;
  or tag the client through the existing `site.crm` Jobber path with no double opt-in; or drop it.
- **Not built yet:** the `site.campaigns` projection for the portal (`UNPROJECTED` states why).
- **`campaigns check` is unverified against live accounts**, like the executors: SendFox's `GET /lists`
  pagination keys come from a third-party mirror (it follows a `next_page_url` only when it stays on
  `api.sendfox.com`), and Zoho's `getmailinglists` response shape is from Zoho's docs. SendFox's API
  needs a paid plan (402 on Free), which both the subscribe and the check say by name.

## Contact-list providers (`google-contacts`, `microsoft-365`, `zoho-contacts`)

For a client with no campaign tool: a signup becomes a **contact in an address book** the client
already owns, in a group (Google) or folder (Microsoft 365) per list, so they can send to it from
their mailbox. Same block, same opt-in gate, same plan; only the executor differs.

- **They keep no subscription state.** An address book has no unsubscribe, bounce or confirmation.
  Honouring an unsubscribe request is the client's job, by hand. `describeCampaignsResult()` says so
  in the notification email on every signup (`CONTACT_LIST_PROVIDERS`), because nothing else will.
- **Find-or-create, then join.** One lookup of the contact, a create if absent, then one group
  membership call per list. A lookup that fails never blocks the create: a duplicate contact is
  recoverable, a dropped signup is not.
- **Google:** `people:searchContacts` reads a cache that Google says to warm with an empty query,
  and it is not read-your-writes, so two signups seconds apart can still duplicate. Accepted.
  Groups are joined with `contactGroups/{id}/members:modify`; the reference does not say whether
  `createContact` takes `memberships`, so it is not used. A Google OAuth app left in **Testing**
  issues refresh tokens that expire after 7 days: use an Internal Workspace app or publish it.
- **Microsoft 365 is app-only** (client credentials). A Worker cannot persist a rotated delegated
  refresh token; an app secret never needs a person to sign in again. The price: `Contacts.ReadWrite`
  as an _application_ permission reaches **every mailbox in the tenant**, so the registration must be
  restricted to the one `microsoft365.mailbox` (application access policy or RBAC for Applications).
  `connect` prints this; `check` against another mailbox returning 403 is the proof.
- **`vitops campaigns setup`** creates the group/folder behind each list with no id yet and records
  it with `patchCampaigns`. Create-only: it never renames, deletes or adopts an existing group.
  It reads the raw config file, because a list awaiting its id is exactly what `validateConfig` rejects.
- **Zoho Mail is not a provider.** Its Mail group API manages organization distribution lists
  (admin scopes), which is a different thing. The standalone **Zoho Contacts** app is what
  `zoho-contacts` targets (below).
- **`zoho-contacts` is contact-only: it does not group.** Zoho's public API cannot put a contact in a
  category. A live probe (2026-12-06, Canadian account, four rounds) found `categories` is a
  recognised contact key that Zoho validates, but no shape was accepted on create or update (Zoho's
  own read format `["<id>,<name>"]`, names, ids, objects; hyphenated or not), and no category-side
  endpoint exists (`POST /categories/{id}/contacts` is a 404; a `contacts` key on a category update is
  "extra key"). So each list's label is written into the contact's `notes`
  (`Signed up on the website: <labels>`) and the client groups by hand. Lists are therefore bare
  labels with no id slot: no `setup` step, `check` only verifies the credentials. Revisit if Zoho
  documents membership.
  - Config: `site.campaigns.zohoContacts = { dataCenter: "com" | "ca", book: "org" | "personal" }`.
    Only `com` (docs sample) and `ca` (probed) are accepted; other regions' hosts are unverified.
  - **`book` has no default.** `org` contacts are visible to every user in the Zoho organization;
    `personal` is the connected user's own book (`accounts/self`). The client chooses on purpose, and
    `connect` warns about `org`.
  - **Zoho answers HTTP 200 for failures**: success is the body's `status_code` (201 create, 400/500
    errors), and an **empty search or empty book is a body `404`**, not an empty list. Auth scheme is
    `Zoho-oauthtoken`. Scopes: `zohocontacts.contactapi.CREATE` and `.READ`.
  - Dedupe is by exact (case-insensitive) address via `contacts?q=`. An address already in the book
    is left alone, so a second list for the same person is not recorded (updating would overwrite
    the client's notes).
- **Unverified, so handled defensively** (like the other executors): whether Graph's `$filter` supports
  `emailAddresses/any(...)` on contacts. The dedupe lookup tries it and creates anyway if Graph
  rejects it. Confirm on a test tenant and record the result here.

## The form opt-in

`<ContactForm subscribeList="waitlist">` (and the `vitops_form` block's three matching fields)
renders what the route reads, decided purely by `resolveSubscribe()` in `@getvitops/utils/contact-form`:

- **`checkbox`** (default): an unticked box named `subscribe` (value `yes`) plus a hidden `list`.
- **`only`**: a dedicated signup. The consent field is a hidden input, because pressing the form's own
  button is the express request, and a visible statement says what the visitor is agreeing to (CASL
  asks that the purpose be clear). The default statement is overridden by `subscribeLabel`.
- An unsafe list key is dropped, never repaired: a silently renamed key would subscribe a visitor
  to a different list than the editor meant. The two field names default to `site.campaigns`'s and
  are overridable per form; nothing reads the config at render time.
- Rendering reserves the two names, so an author's own `subscribe`/`list` field becomes
  `subscribe_2`/`list_2` instead of shadowing the opt-in. `resolveFields`' `reserved` argument is
  optional, so a form with no opt-in is unchanged.
- `formTemplateFromBlock` adds the checkbox to the `site.templates` entry (not the hidden `only` control,
  whose email field is already there), so `vitops legal` describes it.

No retry queue, no client-side path, and no shared connector framework: two providers with
different transports (a form POST per list, one JSON POST for all lists) are evidence against a
shared abstraction, the same restraint `crm.md` records.
