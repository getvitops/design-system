---
name: laws
description: The thirty Laws of UX grouped by theme, with what each applies to and which toolkit pattern already embodies it.
verified: 2026-12-05
sources:
  - https://lawsofux.com
---

# The laws

Summaries are paraphrased; each link goes to the law's own page. lawsofux.com lists the laws
without grouping, so the themes below are ours. **Already covered by** means the toolkit's pattern
embodies the law, so there is nothing to check as long as you use the pattern.

## Perception and grouping

- **[Law of Proximity](https://lawsofux.com/law-of-proximity/)**: things placed close together are read as related. _Applies to:_ spacing between and within groups. _Already covered by:_ `rhythm`, `region`, `subgrid`.
- **[Law of Common Region](https://lawsofux.com/law-of-common-region/)**: things inside a shared boundary are read as a group. _Applies to:_ cards, panels, form sections. _Already covered by:_ `card`.
- **[Law of Similarity](https://lawsofux.com/law-of-similarity/)**: things that look alike are read as the same kind. _Applies to:_ link, button and heading styling. _Already covered by:_ the pattern and `.font-<role>` classes.
- **[Law of Uniform Connectedness](https://lawsofux.com/law-of-uniform-connectedness/)**: things joined by a line or shape are read as more related than unjoined ones. _Applies to:_ steps, timelines, connected controls. _Already covered by:_ the steps and flow options.
- **[Law of Prägnanz](https://lawsofux.com/law-of-pr%C3%A4gnanz/)**: people read ambiguous or complex shapes in the simplest form available. _Applies to:_ layout complexity, icon and illustration design.
- **[Von Restorff Effect](https://lawsofux.com/von-restorff-effect/)**: among similar items, the one that differs is remembered. _Applies to:_ calls to action, highlighted plans or offers. _Already covered by:_ the `btn` / `cta` tiers; emphasis only works if little else is emphasised.
- **[Aesthetic-Usability Effect](https://lawsofux.com/aesthetic-usability-effect/)**: attractive interfaces are perceived as easier to use. _Applies to:_ visual polish choices. It can hide real usability problems, so it is no substitute for testing.
- **[Selective Attention](https://lawsofux.com/selective-attention/)**: people attend to what serves their goal and filter out the rest. _Applies to:_ banners, promotions and anything that looks like an advert.

## Choice and decisions

- **[Hick's Law](https://lawsofux.com/hicks-law/)**: more and more complex options mean slower decisions. _Applies to:_ navigation, menus, forms, pricing tables. _Already covered by:_ the `btn` / `cta` tiers keep one primary action per view.
- **[Choice Overload](https://lawsofux.com/choice-overload/)**: too many options can stop people choosing at all. _Applies to:_ the same places as Hick's Law, when the options are comparable.
- **[Pareto Principle](https://lawsofux.com/pareto-principle/)**: a minority of causes produces most effects. _Applies to:_ deciding which features and links get prominence.
- **[Cognitive Bias](https://lawsofux.com/cognitive-bias/)**: systematic errors shape perception and decisions. _Applies to:_ persuasion and defaults. Be careful that using a bias does not become a dark pattern.
- **[Occam's Razor](https://lawsofux.com/occams-razor/)**: of equal explanations, prefer the one with fewest assumptions. _Applies to:_ choosing between two designs that serve the same need; take the simpler.
- **[Tesler's Law](https://lawsofux.com/teslers-law/)**: some complexity cannot be removed, only moved between the system and the user. _Applies to:_ forms and settings: decide who carries the burden.

## Memory and mental effort

- **[Cognitive Load](https://lawsofux.com/cognitive-load/)**: the mental effort an interface demands. _Applies to:_ everything; the question to ask when a page feels heavy.
- **[Working Memory](https://lawsofux.com/working-memory/)**: the small store that holds what a task needs right now. _Applies to:_ multi-step flows, comparing items across screens.
- **[Miller's Law](https://lawsofux.com/millers-law/)**: working memory holds roughly seven items, give or take. _Applies to:_ list and menu length. Treat it as a rough guide; it is not a limit on how many items a list may have.
- **[Chunking](https://lawsofux.com/chunking/)**: grouping information into meaningful pieces makes it easier to take in. _Applies to:_ long content, phone numbers, form sections. _Already covered by:_ `rhythm`, `subgrid`.
- **[Serial Position Effect](https://lawsofux.com/serial-position-effect/)**: the first and last items in a series are remembered best. _Applies to:_ the order of navigation items and list entries; put the important ones at the ends.
- **[Mental Model](https://lawsofux.com/mental-model/)**: people hold a simplified picture of how a system works. _Applies to:_ labels, structure and flows; designs that match the picture feel intuitive.
- **[Jakob's Law](https://lawsofux.com/jakobs-law/)**: people expect your site to work like the others they use. _Applies to:_ navigation placement, form behaviour, how controls look. The main law to weigh when a design is deliberately unconventional.

## Action and time

- **[Fitts's Law](https://lawsofux.com/fittss-law/)**: a target is slower to reach the smaller and farther it is. _Applies to:_ buttons, links and tap targets, especially on touch. _Already covered by:_ `btn` sizing; check hand-built controls.
- **[Doherty Threshold](https://lawsofux.com/doherty-threshold/)**: responses under roughly 400ms keep people and the system in step. _Applies to:_ interaction feedback, loading, animation. _Already covered by:_ `vitops audit` performance budgets.
- **[Postel's Law](https://lawsofux.com/postels-law/)**: be liberal in what you accept, conservative in what you send. _Applies to:_ form input (formats, spacing, casing) and error handling.
- **[Paradox of the Active User](https://lawsofux.com/paradox-of-the-active-user/)**: people skip instructions and start using things. _Applies to:_ onboarding and help text; make the interface self-explanatory instead of documenting it.
- **[Parkinson's Law](https://lawsofux.com/parkinsons-law/)**: work expands to fill the time given. _Applies to:_ task length; short, bounded tasks (autofill, defaults) get finished.

## Motivation and experience

- **[Goal-Gradient Effect](https://lawsofux.com/goal-gradient-effect/)**: people speed up as a goal nears. _Applies to:_ multi-step forms and checkouts; show progress. _Already covered by:_ the steps pattern.
- **[Zeigarnik Effect](https://lawsofux.com/zeigarnik-effect/)**: unfinished tasks stay in mind more than finished ones. _Applies to:_ progress indicators and saved drafts.
- **[Flow](https://lawsofux.com/flow/)**: a state of absorbed, focused enjoyment. _Applies to:_ long interactions; interruptions such as pop-ups and banners break it.
- **[Peak-End Rule](https://lawsofux.com/peak-end-rule/)**: people judge an experience by its most intense moment and its ending. _Applies to:_ confirmation pages, success states, error recovery.
