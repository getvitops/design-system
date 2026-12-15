---
'@getvitops/astro': minor
---

Bilingual routing from `site.locales`. When the site config names more than one language, the integration sets Astro's `i18n`:

- The default language stays at the bare URL and every other one is served under its prefix (`/fr/…`). This is Astro's default strategy, the one EmDash supports.
- A project that writes its own `i18n` block keeps it.
- `vitops({ site: { i18n: false } })` turns the derivation off.
- A one-language site is unchanged.

Integrations listed before `vitops()` (EmDash) read `i18n` before it is set, so `i18nFromConfig(config)` returns the same block for `defineConfig({ i18n })`.

New `<LanguageSwitcher links={[{ lang, href, label }]} />` (`@getvitops/astro/components/LanguageSwitcher.astro`):

- links the other languages of the page
- shows the current language as plain text with `aria-current`
- gives each link `hreflang` and `lang`
- renders nothing with fewer than two links

New default strings in English and French: `language`, `skipToContent`, `homeNamed`. No CSS change.
