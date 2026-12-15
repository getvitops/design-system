---
'@getvitops/astro': minor
'@getvitops/emdash': minor
---

Server-rendered components now write their default visitor-facing text in the page's language, English or Canadian French: the cookie banner, contact form labels and messages, navigation and breadcrumb labels, footer headings and opening hours, carousel and gallery labels, the review card, and the EmDash blocks (banner, cards, carousel, embed consent notice, hero, logos, nav, reviews, testimonial and others). The language is Astro's `currentLocale` when i18n routing is on, else `site.defaultLocale`, else English. A French-only site therefore gets French defaults with no routing.

English pages render the same as before. Every prop, label and CMS field that set a string still overrides the default. Opening hours in French go through `Intl` ("lun.–ven.", "9 h 00"). `LegalPage` notices and the review date follow the page language; the legal document text itself is still English until the French templates land.

New subpath `@getvitops/astro/ui-strings` (`ui()`, `pageLocale()`, `uiEn`, `uiFr`). The French wording has not been reviewed by a translator: have a fluent reader check it before a French launch.
