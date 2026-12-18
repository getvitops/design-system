---
name: casl
description: Canada's Anti-Spam Legislation (CASL) for email, SMS and other commercial electronic messages sent because of a website sign-up or form.
verified: 2026-12-17
sources:
  - https://laws-lois.justice.gc.ca/eng/acts/E-1.6/page-1.html
  - https://laws-lois.justice.gc.ca/eng/acts/E-1.6/page-2.html
  - https://laws-lois.justice.gc.ca/eng/acts/E-1.6/page-4.html
  - https://laws-lois.justice.gc.ca/eng/acts/E-1.6/FullText.html
  - https://fightspam-combattrelepourriel.ised-isde.canada.ca/site/canada-anti-spam-legislation/en
  - https://laws-lois.justice.gc.ca/eng/regulations/SOR-2012-36/FullText.html
  - https://crtc.gc.ca/eng/archive/2012/2012-548.htm
---

# CASL

Information only, not legal advice. Never say a client's newsletter or CRM follow-up "is CASL compliant".
CASL is federal and applies to messages sent to or from Canada, so Ontario clients are covered. A client
may knowingly accept risk; that is their call.

## What the Act says (Justice Laws, current to 2026-10-19, last amended 2026-01-01)

- **Commercial electronic message (CEM), s. 1(2):** a message where it is reasonable to conclude one purpose is
  to encourage participation in a commercial activity (offers, advertising, promoting a person who does these).
- **Rule, s. 6(1):** do not send a CEM unless the recipient consented (express or implied) and the message
  complies with s. 6(2): it identifies the sender, gives contact information, and has an unsubscribe mechanism.
- **Express consent request, s. 10(1):** must clearly and simply state the purpose(s), prescribed identifying
  information about the requester, and other prescribed information.
- **What the request must include, SOR/2012-36 s. 4** (CRTC regulations, consolidation current to
  2026-06-17; read through search summaries, Justice Laws refuses automated fetches): sought
  separately for each act in ss. 6 to 8, and including (a) the name the requester carries on business
  under, (b)-(c) on whose behalf it is sought, if anyone's, (d) a mailing address plus a phone number,
  email address or web address, and (e) a statement that consent can be withdrawn. CRTC bulletin
  2012-548: consent needs a positive act, so no pre-checked box.
- **A link in place of those details: not settled.** s. 3(2) allows a link for the messages
  themselves, not explicitly for a request. Commentary is split (Osler calls it an open question).
  What the toolkit does: `<ContactForm>` / `vitops_form` state the name, the purpose and "you can
  unsubscribe at any time" inline, and link the address and contact to the privacy policy's
  `#commercial-electronic-messages` section (printing them inline when there is no privacy policy).
  A client's counsel decides whether the link suffices.
- **Implied consent, s. 10(9):** only in listed cases, such as an existing business or non-business
  relationship (generally the two years before the message, s. 10(10)), or an address conspicuously published
  or disclosed where the message is relevant to the recipient's role.
- **Unsubscribe, s. 11:** free, by the same or another practical electronic means, giving an address or web
  link, valid at least 60 days after sending; honour it within 10 business days.
- **Burden of proof, s. 13:** whoever claims consent has the onus of proving it. Keep records of who consented,
  when, to what, and how.
- **Penalties, s. 20(4):** administrative monetary penalties up to $1,000,000 (individual) or $10,000,000 (any
  other person) per the text read. Re-check before quoting.
- **Private right of action:** the consolidation shows ss. 47 to 51 as "Repealed before coming into force,
  2008, c. 20, s. 3". This skill could not reconcile that with other published accounts of a suspended right
  of action. Unverified. Do not tell a client either way.

## Pre-checked boxes (secondary source)

A search summary of CRTC bulletins 2012-548/549 said express consent must be opt-in (an unchecked box the
person ticks), not pre-ticked, and not bundled with terms of use. The CRTC pages returned 403 to fetch, so this
is unverified. Check on crtc.gc.ca.

## Status of change

No CASL amending bill turned up in a 2026 search, and the fightspam overview (last modified 2024-07-15) lists
none. Could not determine more than that. Bill C-36 (see `pipeda.md`) is a privacy bill, not a CASL one.

## Where the toolchain touches it

- Newsletter or marketing sign-up forms and any `site.crm` push (HubSpot, Bigin, Jobber) that later leads to
  marketing messages. Collecting an email on a contact form is not, by itself, consent to marketing email.
- Transactional notifications to the site owner (`site.notifications`) are the client's own business messages;
  whether any given message is a CEM is a legal question.
- The toolchain stores no consent record for email marketing. If a client sends marketing email, ask where the
  proof of consent (date, wording, source) will live. Report the gap; do not build one unasked.

## What to do

Flag: pre-ticked marketing boxes, sign-ups with no stated purpose, no unsubscribe path, no record of consent.
Tell the user the risk, record the client's decision, and carry on.

## How to re-check

- Act and regulations: laws-lois.justice.gc.ca (S.C. 2010, c. 23 / E-1.6), "current to" date.
- Guidance and news: fightspam-combattrelepourriel.ised-isde.canada.ca ("Spam news"); crtc.gc.ca CASL pages.
- Bills: parl.ca/legisinfo.

## Contact-list providers have no unsubscribe

`site.campaigns` with `provider: "google-contacts"`, `"microsoft-365"` or `"zoho-contacts"` files a signup as a contact in
the client's address book. Unlike Zoho Campaigns or SendFox, an address book has no unsubscribe link,
no confirmation and no bounce handling, so the client owes an unsubscribe by hand (CASL asks for it
to be honoured promptly) and the notification email says so on every signup. If the client sends bulk
mail from that group, a mailbox is a poor place to do it: suggest a campaign tool.
