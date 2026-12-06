---
'@getvitops/utils': minor
---

Per-page CSS keeps less inline: `splitCore()` now puts every top-level node after the components layer into the shared core file: `@layer utilities`, the token `:root` blocks, `@property` and a site's scoped styles. Only the remaining pattern rules are filtered per page and inlined. On the emdash template the inline `<style>` drops from about 100 KB to about 62 KB (12 KB gzipped) per page, and the cached core grows from 45 KB to 85 KB (15 KB gzipped). The cascade is unchanged: the layer order is fixed in the core, and unlayered rules win whatever their position. tailwind format only.
