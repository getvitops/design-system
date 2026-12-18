---
'@getvitops/emdash': minor
---

**Image compare: a Loading option, and stated ratios now reserve space.**

- The Image compare block has a new **Loading** field. "Lazy" is the default and matches what every existing block already did. "First" is for a comparison in the first screen: it loads both images eagerly and gives the before image `fetchpriority="high"`. A lazy image is not requested until layout reaches it, so a comparison at the top of a page used to be the page's late LCP. Existing content is unchanged until an editor picks "First".
- A block image with a stated ratio now gets `width` and `height` even when the responsive AVIF transform falls back to the plain `<img>` (for example when Astro `site` / `EMDASH_SITE_URL` is not set). Before, that fallback had no size until the file loaded, then pushed the content below it down: about 0.085 CLS for an image compare. This applies to every block that goes through `BlockImage` (hero, image compare, and the others with a ratio field).

Not CSS; no format affected.
