---
'@getvitops/config': minor
'@getvitops/utils': minor
---

**Zoho Campaigns: Canadian data centre.** `site.campaigns.zohoCampaigns.dataCenter` now accepts `"ca"` (the published JSON Schema enum gains it), and the executor sends `listsubscribe` to `campaigns.zohocloud.ca`. Before, a Canadian Zoho account could not use Campaigns at all: the schema rejected `ca` because Zoho's docs name no Canadian Campaigns host.

The host was verified against a live Canadian account rather than the docs. Note it is `zohocloud.ca`, not the `zoho.<tld>` pattern every other region uses (`campaigns.zoho.ca` does not resolve). The OAuth token host for `ca` (`accounts.zohocloud.ca`) was already in place, so existing `ca` Bigin setups reuse the same refresh-token flow, minted with scope `ZohoCampaigns.contact.CREATE`.

**Migration:** none. Additive; every existing config is still valid. A Canadian-account site sets `dataCenter: "ca"`.

No CSS, web-component or generator output change (not format-specific). Other fixed-group packages: no consumer-facing change in this package.
