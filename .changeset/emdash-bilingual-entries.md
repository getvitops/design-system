---
'@getvitops/emdash': minor
---

Pages in more than one language:

- `loadEntry()` now asks EmDash for the page's language (`Astro.currentLocale`) explicitly. On a catch-all route, EmDash's request context did not carry it, so every language got the default language's entry.
- `loadEntry()` returns `fallbackLocale` when the page's language had no published translation and the default language's entry was served instead.
- New `entrySlug(Astro, slug, defaultLocale)` strips the language prefix from a catch-all route's slug. `/fr` alone reads as that language's home page.
- New `entryTranslations(collection, id, { defaultLocale })` lists where an entry's published translations live, for a language switcher.
- A legal document from `resolveLegalDoc()` now carries `translations`: its path in each language the site publishes it in.

A one-language site is unchanged.
