---
'@getvitops/utils': minor
'@getvitops/generator': patch
---

**The tailwind bundle marks where the shared "core" ends, and `splitCore()` cuts the compiled sheet there.** `emitTailwind` now writes one inert rule (`.vitops-core-end`, exported as `CORE_END_RULE` from `@getvitops/utils/purge/page`) into the `components` layer right after `patterns/reveal.css`, the last layout-family partial. `splitCore(css)` in `@getvitops/utils/purge` takes the compiled stylesheet and returns `core` (theme, base, tokens, utilities and the layout/animation part of `components`) and `patterns` (the rest, with `@layer components {}` reopened so it stands alone), and removes the marker. Core loads first, so source order inside the layer, and therefore the cascade, is unchanged. The marker is a custom-property-only rule that no markup matches, so it has no visual effect and a purge drops it. Nothing links the two sheets separately yet.
