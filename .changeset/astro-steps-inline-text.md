---
'@getvitops/astro': minor
'@getvitops/emdash': patch
---

Two more `@getvitops/astro` components that the EmDash blocks already rendered:

- `<Steps steps={[{ title, text, date }]} level layout cards timeline compact animated />` (`@getvitops/astro/components/Steps.astro`): the `.steps` sequence or timeline. Not `<Stepper>`, which is a form shown one step at a time.
- `<InlineText text="See the [guide](/guide), **today**." />` (`@getvitops/astro/components/InlineText.astro`): inline text with safe links and bold, and no `set:html`. `linkRuns()` comes with it, from `@getvitops/astro/components/inline-text.ts`.

`vitops_steps` now renders through `<Steps>`, and the block renderers' inline text through `<InlineText>`. The classes on a `vitops_steps` list are the same, but the tone and reveal classes now come after the pattern's modifiers.
