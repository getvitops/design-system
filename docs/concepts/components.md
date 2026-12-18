---
type: "Design Concept"
title: "Vitops components — which tier provides a pattern, and what to write"
description: "Every UI pattern across the three tiers (CSS classes, wc-* web components, and the platform wrappers: Astro components, Bricks elements and EmDash blocks): which tiers provide it, which call to make, and how the tiers compose."
resource: "design-system.json"
tags: [components, web-components, astro, bricks, emdash, tiers, design-system]
generator: "@getvitops/generator"
---

# Components

A pattern is provided by up to **three tiers**, and they **compose** rather than compete:

1. **CSS framework classes** — every pattern expressible in pure HTML/CSS. Reach here first.
2. **Web components** (`<wc-*>`, Lit) — only where a pattern genuinely benefits from
   progressive enhancement. The slotted markup is the fallback and must be usable with no JS;
   the element parses and augments it in place.
3. **Platform wrappers** — authoring conveniences that generate the correct markup at build
   time, using the classes and elements of tiers 1 and 2. They must not require runtime JS.
   Where a pattern has a web component, the wrapper emits that tag **with the accessible
   fallback inside it**. Three platforms:
   - **Astro components** (`@getvitops/astro`)
   - **Bricks elements** (WordPress / Bricks Builder)
   - **EmDash blocks** (`@getvitops/emdash`) — Portable Text blocks an editor inserts;
     each is an adapter over the pattern's Astro component

**Astro, Bricks and EmDash are the same tier**, not tiers 3, 4 and 5. They are siblings chosen
by which platform you are on — neither outranks the others. (An EmDash site is an Astro site,
so it uses the Astro components directly in templates and the blocks inside editor content.)
The tables below give them separate columns because they are separate packages, not separate
levels.

## Choosing

**Use the highest tier available for your stack, and write only its call.** In Astro
that is the Astro component; in Bricks the element; anywhere else the classes, plus the
`<wc-*>` tag when one exists.

The trap is composing two tiers by hand. When `wraps` below says the Astro component
emits the tag, that one call is the whole composition —
`<wc-tree><Tree /></wc-tree>` nests two elements on one tree. A tier-3 component that
would need runtime JS is in the wrong tier: build a web component instead and have the wrapper
emit its tag.

## Every pattern

| Pattern | Tiers | What to write |
| --- | --- | --- |
| `badge` | css · astro · emdash | `.badge` — a STATIC label. Use `tag` if it is dismissable or editable. `<Badges items={[{ label, icon, href, class, style }]} kind="badge\|tag" />` renders a `.cluster` row of them, each with its own tone. |
| `banner` | css · emdash | `.banner`; wrap in `<wc-dismissable>` for a close button that works. `<Banner>` (see `dismissable`) does both. |
| `breadcrumbs` | css · astro | `<Breadcrumbs items={[{ label, href }, …, { label }]} />`. The last item is the current page (`aria-current`, never a link). Emits the `BreadcrumbList` JSON-LD from the same items unless `schema={false}`. Hand-written: `<nav aria-label="Breadcrumb" class="breadcrumbs"><ol><li>…`. No JS. |
| `btn` | css · emdash | `<button>` gets it with no class; `.btn` carries it to other tags. `fill: false`, so states drive `color`. |
| `callout` | css · astro · emdash | `<Callout heading level primary={{ label, href }} secondary={{ label, href }} center class="tone tone--tint">Body</Callout>`, or by hand `.callout.tone` with a `.callout__body` and `.callout__actions`. A call-to-action band that stays on the page — NOT `banner`, which is a dismissible announcement. |
| `card` | css · wc · astro · emdash | `<Cards>` — it emits `<wc-cards>` itself, so do NOT add your own wrapper. `<Subgrid>` is the same grid without the click enhancement. `<PostList posts={[{ title, href, excerpt, date, eyebrow, image }]} image={Image} />` is `<Cards>` for a list of posts: a linked heading, an excerpt and a `<time>` in the page language on shared rows; `image` is a component rendered as `<Image image={post.image} />` (EmDash passes `Image` from `emdash/ui`). In EmDash, `vitops_posts` lists a collection. |
| `carousel` | css · wc · astro · bricks · emdash | `<Carousel slides={…} label="…" />` — it emits `<wc-carousel>` itself, so do NOT add your own wrapper. `.carousel` is the shell and `.carousel__track` the scroller; add `loop` for the cloned infinite strip (`autoplay` implies it). |
| `centered` | css · bricks | `.centered` as a track grid. Children land in `measure` — give it a track child to lay out inside. |
| `cluster` | css | `.cluster` plus an alignment variant. |
| `code` | css | Element selectors on `pre`/`code`; no class needed. |
| `color-field` | wc | Not written by hand: `renderProjectionHtml` wraps a `color` widget in it. The text input is the whole fallback (and the only submitted control); the picker is `<wc-oklch-color-picker>`, the control the theme editor uses. Load it with `<ConfigForm colorPicker>` or `import "@getvitops/core/color-field"`. Its own bundle: the picker is a Lit element with a canvas, which a form with no colour field should not download. |
| `color-scheme-toggle` | css · wc · bricks | `<wc-color-scheme-toggle></wc-color-scheme-toggle>`. `variant` is `group` (default), `menu` (a native `<select>` under an icon trigger) or `auto` (dropdown while the nearest container is under 30rem, the group above; move the threshold with `display` on `::part(group)` / `::part(menu)`); `labels` is `auto` (text from 400px), `visible` or `hidden` (icons only, the name stays for assistive tech). A header wants `variant="auto"`. Renamed from `<color-scheme-toggle>` in 4.0. Shadow DOM, so it is absent rather than broken without JS. While scripts run and the element has not upgraded yet its box (~15.5rem × 2.3rem for the default group, smaller for the other forms) is reserved (`--color-scheme-toggle-reserve-inline` / `-block` to resize), so it does not shift the header. |
| `color-wheel` | wc | Not shipped. Registered by its own module and imported by nothing yet, so the tag is inert in a consumer project. |
| `combobox` | css · wc · astro | `<Combobox name inputId options={[…]} />` with your own `<label for>`. With no JS it is an `<input list>` + `<datalist>`: native autocomplete. What is typed is what is submitted, so it suggests and does not constrain; use `<select>` for a closed set. Do NOT wrap it in `<wc-combobox>`: it emits its own. By hand: `<wc-combobox class="combobox"><input class="combobox__input" list="x"><datalist id="x">…</datalist></wc-combobox>`. |
| `comment` | css · astro | `<Comments comments={[{ author, date, body, replies }]} heading />` renders a `.comment-thread` of `.comment` articles; with EmDash, map `getComments({ collection, contentId, threaded: true })` onto it in the post template. The body is escaped text, never HTML. |
| `config-form` | wc · astro | `<ConfigForm id schema paths output><form method="post">…</form></ConfigForm>`, with the fields from `renderStepHtml` / `renderProjectionHtml` (`@getvitops/utils/forms`). With no JS it is a plain form posting the names `formToConfig` parses and the server validates. Its own Lit-free bundle (`@getvitops/core/config-form`): the validator and the form codec. Do NOT wrap it in `<wc-config-form>`: it emits its own. `paths` narrows the schema to the fields shown; `novalidate` lets the server decide a submit. |
| `config-preview` | wc · astro | `<ConfigPreview for="<wc-config-form id>" base="<script id>" />` beside a `<ConfigForm>`; it emits its own `<wc-config-preview>`, so do NOT wrap it. It loads `@getvitops/generator/preview` (a colour engine) only when the first edit arrives, and no JS means no preview, stated rather than excused. A contrast failure or an unknown palette hue is reported and the last good CSS stays. |
| `consent` | css · wc · astro | `<CookieConsent />`. Its own Lit-free bundle so a site needing consent does not download a rendering framework. |
| `contrast-toggle` | css · wc · astro | `<ContrastToggle />` — it emits `<wc-contrast-toggle>` itself, so do NOT add your own wrapper. Set `site.accessibility.contrastToggle: true` so a baseline contrast miss warns instead of failing the build (the generated `[data-contrast="more"]` layer is the conforming version it switches to). |
| `copy` | css · wc · bricks · emdash | `<wc-copy value="…">` around the text to copy; the element renders its own button and announces "Copied" or "Copy failed" (`copied-label` / `failed-label` set the words). |
| `counter` | css · wc · astro · emdash | `<Counter value="94%" />` — it emits `<wc-counter>` itself, so do NOT add your own wrapper. The final value is parsed from the fallback text, never passed separately. |
| `cta` | css · astro · emdash | `.cta` on any element — usually `<a>`, since a CTA navigates. Filled, with role variants. `<ActionLink label href variant="link\|btn\|cta" role startIcon endIcon newTab />` renders any of the three with sprite icons at either end. |
| `details` | css · astro · emdash | `<Details>` — or hand-write `<details>`. No JS at either tier; `::details-content` animates in CSS. `<Accordion items={[{ summary, body, open }]} name schema />` is a `.accordion` group of them: `name` makes opening one close the others, `schema` adds `FAQPage` JSON-LD. |
| `dialog` | css · astro · emdash | `<Dialog id title trigger={{ label }}>…</Dialog>` — a trigger and a native `<dialog class="dialog">` with `.dialog__header` (title + close), `.dialog__body` and an optional `footer` slot. No JS: the trigger is `command="show-modal" commandfor`, the close button `command="close"`, and `closedby="any"` adds backdrop dismiss. "A form in a modal" is `<ContactForm notices={false}>` in the body plus `<FormNotices idPrefix>` after the dialog (a no-JS submit reloads with the dialog closed, so its result notice must sit outside it); in EmDash, the `vitops_dialog` block with its form switch on. Hand-written in an HTML block: the same markup, which the sanitizer keeps (`command`, `commandfor`, `closedby`). |
| `dismissable` | css · wc · astro · bricks · emdash | `<wc-dismissable>` around any banner/notification containing a `[data-dismiss]` control. `<Banner message tone dismissible />` emits it around a `.banner` (do NOT wrap it again). |
| `drawer` | css · astro | `<Drawer>` — `<dialog class="drawer">` plus an Invoker Commands trigger. No JS. |
| `dropdown` | css | Not a component: a dropdown is the native Popover API plus anchor positioning. A trigger with `popovertarget`, a `[popover]` panel, and `anchor-name` / `position-anchor` (`<Popover anchorName positionArea>` sets them). Add `.dropdown--show-on-hover` to the wrapper to reveal on hover as well as click. The `.dropdown-trigger` / `.dropdown-menu` / `.dropdown-icon` helpers live in `patterns/nav.css`. |
| `embed` | css · astro · emdash | `<Embed provider url title category ratio />` resolves the address through the provider rules and renders all of it. By hand: `.embed` around an `<iframe class="embed__frame" data-consent="marketing" data-consent-src="…">` with NO `src`, and a `.embed__placeholder`. The consent runtime assigns the address after the grant; the placeholder holds a real link. Never give the iframe a live `src`. |
| `entries` | css · wc · astro · bricks · emdash | `<Entries entries={[{ heading, pairs: [{ term, value }] }]} />` — it emits `<wc-entries>` itself, so do NOT add your own wrapper. By hand: `<wc-entries>` around `<h3>` + `<dl>` pairs. The tier-2 exemplar: semantic pairs with no JS, a table with it. |
| `field` | css · wc · astro | `<Field label help error optional><input name … /></Field>`: the label nests the control, so no `id`/`for` is needed. With no JS it is a labelled control and a server `error` is already under it. It is not form-associated: the native control still submits, validates and takes focus. Do NOT wrap it in `<wc-field>`: it emits its own. By hand: `<wc-field class="field"><label class="field__control"><span class="field__label">Name</span><input name="n"></label><small class="field__help">…</small></wc-field>`. Use `.form-group` for a field whose label and control are siblings. |
| `flow` | css · astro · emdash | `<Flow nodes={[{ label, sub }]} links={[…]} column />`, or by hand: `<ol class="flow">` of `<li class="flow__item">`, each a `.flow__node` (`.flow__label`, optional `.flow__sub`) and, except the last, a `.flow__link` whose text is the arrow label. It wraps by itself (no container query), so the connector is a direction-neutral line; `flow--column` forces one node per row and draws a down arrow. |
| `format` | wc · astro | `<Format type="relative" value="2026-11-03T14:05:00Z">November 3, 2026</Format>`: the slot is the no-JS text, and `title` keeps it after upgrade. `type` is `relative`, `date`, `datetime`, `time`, `number`, `percent` or `currency` (needs `currency="CAD"`). `fields="year"` shows only those date parts and `now` formats the current date instead of `value` (`<Format type="date" fields="year" now>2026</Format>`). Anything it cannot format is left as written. Do NOT wrap it in `<wc-format>`: it emits its own. By hand: `<wc-format type="relative"><time datetime="…">text</time></wc-format>`. |
| `forms` | css · astro · emdash | Wrap text controls in `.form-group` or `.input-group` — a bare `<input>` gets browser defaults. For a contact or enquiry form use `<ContactForm />` (name, email, phone, message, or `fields={[{ label, type, required }]}`): a real `<form method="post">` to `createConversionRoute()` with the honeypot and, when `site.security.turnstile.siteKey` is set, Turnstile. Do not hand-write that form: the route drops a field named `phone` (it is the tel-click payload) and treats `website`/`honeypot` as bot traps, and `<ContactForm>` submits a phone as `tel`. In EmDash, `vitops_form` is the same form with editor-defined fields. |
| `gallery` | css · wc · astro · emdash | `<Gallery images={…} label="…" />` — it emits `<wc-gallery>` wrapping a `<Carousel />` (which emits its own `<wc-carousel>`) itself, so do NOT add your own wrapper around either. Each thumbnail is a plain `<a href="#slide-id">` into the carousel's own `<li id="slide-id">` inside a single `<dialog class="lightbox-dialog">` (see `lightbox`), so it is a working modal lightbox — WITH prev/next — before any script runs. Stepping between images is the carousel's job, not the gallery's. |
| `grouped` | css | `.group-inline` / `.group-block` to join adjacent controls. |
| `horizontal-scroll` | css | `.horizontal-scroll` for a snap strip. |
| `icon` | css · astro · bricks | `<Icon name="menu" />`. Names are semantic and resolve per configured set; a name containing `:` passes through. |
| `image-compare` | css · wc · bricks · emdash | `<wc-image-compare>` with two images (`slot="before"`, `slot="after"`). Without JS both are visible, stacked; add a `<div class="image-compare__switch" role="radiogroup" aria-label="…">` of two labelled radios (`value="before"`, `value="after"`, one shared unique `name`) after the images and they share one frame instead, the radios choosing which shows and the size not changing on upgrade. `vitops_imageCompare` renders that switch, labelled with its before/after fields. |
| `language-switcher` | astro | `<LanguageSwitcher links={[{ lang, href, label }, …]} />`: links to the other languages of the current page, the current one plain text with `aria-current`. Each link carries `hreflang` and `lang`; write each label in its own language. Renders nothing with fewer than two links. No JS. |
| `lightbox` | css | The single `<dialog class="lightbox-dialog">` a gallery opens — it wraps ONE `.carousel` (`lightbox-dialog__track`) of every image, not one dialog per image. Use `gallery` for the thumbnail grid that drives it — `<Gallery />` emits both, and the carousel inside already owns prev/next/dots/keys/swipe. |
| `link` | css · astro · emdash | `<a>` gets it at zero specificity; `.link` for other tags. `<InlineText text="See the [guide](/guide), **today**." />` turns a plain string (an editor field, a config value) into inline text with safe `.link` links and bold, with no `set:html`; `<TextBody text>` does the same for a multiline string, as paragraphs and `- ` / `1. ` lists. `.stretched-link` makes one link cover its positioned ancestor (whole-card click, no JS — but the card text stops being selectable); `.raised` lifts content back above that overlay. |
| `list` | css · astro | `<FilteredList items={[{ label, href, description }]} />` — a searchable list: a GET search form filtered on the server from `?q=`, so it works with no JS and needs an on-demand page. `.facet-list` is the checkbox list beside it. |
| `location-pages` | astro · emdash | `<LocationPage location={…} defaultLocale>` and `<ServicePage service={…} defaultLocale providerName>`: one `organization.locations` / `organization.services` entry as a page (name, address, hours table, photos, offers) plus its `LocalBusiness` / `Service` JSON-LD, with a slot for your own copy. In EmDash, `vitops_location` places one location in content (a build-time import of `organization.locations`, `virtual:getvitops/organization`, served by `vitops()`). Nothing scaffolds the route: write `src/pages/locations/[slug].astro` with `getStaticPaths()` over the record and `resolveSlug()` from `@getvitops/astro/schemas/graph-adapters.ts` (the idiom is in LocationPage's docblock). The key of the record, not the `slug`, is the entry's identity. |
| `logo` | css · astro · emdash | `<Logo name image nameDisplay layout rowFrom />`: one brand, image + name. `name` is always required; `nameDisplay` `visible` (alt="" + text), `hidden` (alt = name, for a wordmark) or `tooltip` (alt = name, `aria-hidden` copy on hover/focus). Stacked by default; `layout="row"`, or `rowFrom="md"` (= `md-flex-row`) for a row from a container breakpoint; `layout="overlay"` puts the name on the mark; `nameFirst` reorders visually; `fill` lets a wordmark take its parent width. By hand: `.logo` > `img.logo__mark` + `.logo__name`. |
| `logos` | css · astro · emdash | `<Logos logos={[{ name, image, href, nameDisplay }]} label grayscale height kicker note link />`, or by hand `<ul class="logos">` of `.logos__item`, each holding a `.logo` (see `logo`); `--logos-height` sizes them. A bare image (alt = the name) or `.logos__name` text still works. A still grid; `marquee` is the scrolling version. |
| `longform` | css | `.longform` on the wrapper of text an editor wrote (a post body, a Portable Text field): its direct `h2` children take a section-heading size instead of the page-title size of the `title` role, and lists with no class get their markers back (Tailwind's preflight removes them). A block inside keeps its own type and lists. In EmDash, `<VitopsContent>` adds it to every plain run of blocks. |
| `marquee` | css · wc · astro · emdash | `<Marquee>` around one `.marquee__content`, or `<wc-marquee>` by hand. Scrolls via CSS alone; JS only removes the seam. |
| `masonry` | css | `.masonry` — CSS columns based. |
| `masthead` | css · astro | `<Masthead config={site}>` from `site.chrome.masthead` (position `static\|sticky\|fixed`, surface `solid\|glass\|transparent`, layout `full\|inset\|floating`, `inset` and `height` lengths — fluid ones like `clamp(3.5rem, 8cqi, 4.5rem)` are fine — elevation shadow/border, and `states`: a partial look per scroll state — `atStart`, `atEnd`, `scrollingToEnd`, `scrollingToStart`, later wins, animated — taking `layout`, `height`, `inset`, `surface`, `elevation` (or `false`) and `hidden`; e.g. a full-width banner at the top that floats once scrolled, a bar hidden until first scroll, hide-on-scroll). A prop overrides one field for a layout. A state that hides the bar at the start, or changes its size or layout, makes it `fixed`. Slots `brand` (default: `organization.logo` linked to `brandHref`, `logo={false}` to omit), default (the `<SiteNav>`), `actions`. Pure CSS: states are `scroll-state()` queries that only override a settled bar, so a browser without them (Firefox today) shows a visible, solid, elevated one. It never takes `role="banner"`: a body-level `<header>` already is the landmark, and `.banner` means the announcement bar. |
| `media` | css | `.media` for a figure/body pair; `.tile` for the stacked form. `.media--reverse` puts the figure at the end (alternate it per row for a zig-zag list); `.media--stack` drops the body below the figure when both do not fit (no breakpoint: `--media-body-min`, default 20rem). With both, the figure still sits on top once stacked. |
| `multi-field` | css · wc · bricks | `<wc-multifield name type placeholder min max protect-defaults>` around the field(s) to repeat (each child is an entry), or around `.field__row` `<details>` fieldsets (what `renderProjectionHtml` writes for a keyed map: the last row blank, so with no JS filling it in adds an entry and emptying a row's key drops it). Light DOM: every control is native and submits with the form. Events `multi-field-change\|add\|delete\|clear`. |
| `nav` | css | `.menu` / `.navbar`. See `navbar` and `navshell` for the newer shells. |
| `navbar` | css | `.navbar` with `--start/--center/--end`. |
| `navshell` | css · astro | `<NavShell>` with a `nav` slot, plus `<NavShellToggle>` if the toggle must live outside the shell. |
| `notification` | css · wc · astro | `<Notifications />` once per layout, in the same place on every page; it emits its own `<wc-notifications>`, so do NOT wrap it. Show one with `element.show({ message, title?, tone?, duration?, actions? })` or `document.dispatchEvent(new CustomEvent("vitops:notify", { detail }))`. A server-rendered `<div class="notification" role="status">` inside it is the no-JS fallback and is adopted into the stack on upgrade. `tone` is `info`, `success`, `warning` or `danger`. For something the visitor must act on use a banner or a dialog, not this; for one message that closes itself without a stack use `.notification` in `<wc-dismissable>`. |
| `oklch-color-picker` | wc | Not used directly: `<wc-color-field>` imports it when its picker is first opened. It is a canvas control with no meaning without JS. |
| `overlay` | css | `.overlay` for a scrim. |
| `popover` | css · astro | `<Popover>` — native Popover API + CSS Anchor Positioning. No JS. |
| `pull-quote` | css · astro · emdash | `.pull-quote`. Note the type role `quote` is separate. `<Testimonial quote author role rating date schema itemName />` is a quote with attribution and optional stars. In EmDash, `vitops_testimonial` is a quote with attribution and optional stars; its `Review` JSON-LD is opt-in, because Google ignores reviews a business writes about itself. |
| `range` | css · wc · astro | A single slider needs no element: a bare `<input type="range">` is themed by `forms.css` (accent-color). For its value shown, or for two thumbs, use `<Range name label min max value output />` or `<Range names labels values />`: with no JS those are native range inputs (two submit as two fields). Every input needs a label. Do NOT wrap it in `<wc-range>`: it emits its own. |
| `reveal` | css | `.reveal` — scroll-driven, no JS. `.reveal-h` animates `height: auto` through the page-wide `interpolate-size` (set on `:root` by the animation engine). |
| `review` | css · astro · emdash | `<ReviewCard review={…} />` — one card, from `vitops reviews`' `.vitops/reviews.json` cache. Put several inside `<Carousel>` slides or `<Marquee>` items; there is no group component and no `wc-review`. In EmDash, `vitops_reviews` is that whole row: it reads the cache as a build-time import (`virtual:getvitops/reviews`, served by `vitops()`; empty when the file is absent), picks reviews with `selectReviews()`, and lays them out as a grid, carousel or marquee. A new review appears after `vitops reviews` is re-run, committed and the site rebuilt. |
| `scroll-based` | css | Scroll-timeline driven; no JS. |
| `scroll-button` | css · astro | `<BackToTop />` (or `site.chrome.backToTop`, rendered by `<SiteFooter config>`) for a floating link that shows once the page has scrolled; `<ScrollCue />` as the LAST child of a `position: relative` hero, a chevron to the end of that section that hides once scrolling starts. Plain `<a href="#…">`; hiding is a `scroll-state()` query, so a browser without it (Firefox today) shows both always. The hero block has a `scrollCue` toggle. |
| `scroll-edges` | css · astro | `<ScrollEdges>` (or `.scroll-edges` with the two `aria-hidden` `.scroll-edges__start` / `__end` children by hand) for a horizontally scrolling strip that fades at an edge while there is more that way. The scroll-state vocabulary is the masthead's (`at-start`, `at-end`) on the inline axis; hooks `--scroll-edges-fade`, `--scroll-edges-bg`, `--scroll-edges-<state>-fade-opacity`. `scroll-state()` cannot style the scroller itself, so the fades are sticky child elements. Without it (Firefox today) both fades stay on. Give a strip with nothing focusable in it `focusable` + a `label`. |
| `scroll-target` | css · astro | `<Toc headings={headings} />` (Astro's `MarkdownHeading[]`) or `.scroll-target-group` by hand. The current section is `:target-current` where `scroll-target-group` exists (Chromium); elsewhere `polyfills.js` loads an IntersectionObserver that sets `.is-current` + `aria-current="location"`. |
| `section` | css · emdash | `.section.region` > `.centered` > `.section__inner` holding `.section__head` (kicker, heading, sub) and `.section__body`. `.section--split` puts the head beside the body when wide. `.section--backdrop` with a `.section__backdrop` image puts a decorative photo behind the band, darkened by the tone solid. In EmDash it is a block TYPE (`vitops_section`) with a Portable Text body that accepts any other block — see `vitopsBlockTypes()`. In a Portable Text field, where a block cannot hold blocks, `vitops_band` is a marker that opens a section around the blocks after it; render the field with `<VitopsContent>` (`@getvitops/emdash/astro`). |
| `separator` | css | `.separator`, optionally with text or an ornament. |
| `sitenav` | css · astro · bricks · emdash | `.sitenav` with `--bp-*` and a drawer direction. `<details>` + Invoker Commands, no JS. In Astro: `<SiteNav {...await loadNavMenus(getMenu)} />` renders EmDash menu `primary` (the default: dropdowns from `md`, drawer below) and, if they exist, `primary-mobile` (depth-1 nav below `md`) and `primary-mega` (mega panels from `xl`) — adding the menu in the admin is the whole change. An item's `titleAttr` is its description. Per-site behaviour lives in `site.chrome.nav` — `<SiteNav {...nav} {...resolveNavOptions(site)} />` sets `compact` (`drawer` \| `dropdown`: an anchored, columnar panel under the toggle), `drawerSide`, the breakpoints and depths. For a mega panel's featured column pass `megaPanel={VitopsMegaPanel}` (`@getvitops/emdash/astro`): it renders the widget area `mega-<item slug>` (or the item's `mega-area:<name>` class) and nothing when there is none. `<SiteFooter sitemap legal name config={site}>` renders `footer-sitemap` + `footer-legal` + the copyright line, plus `organization.logo` and a contact column (address, tel:/mailto: links, one location's hours, profile links) from the same config: nothing to hand-write, `contact={false}` / `logo={false}` to omit, a `brand` slot to replace the logo, `location` to pick whose hours. For a menu inside page content (a site map, a section's links, footer-style columns) use `.navlist` — plain nested lists, `--inline` / `--columns` — or, in EmDash, the `vitops_nav` block (menu, layout `list\|inline\|columns\|subnav\|sitenav`, depth 1–3, heading, tone). `.subnav` is a section's sub-navigation bar: `<nav class="subnav">` holding a `.subnav__label` (the section name) and an inline `.navlist`; `.subnav--end` pushes the last link to the far end. Name each `<nav>` uniquely: the header is `Primary` and the footer `Site map` / `Legal`, and the block never reuses those. |
| `split` | css · astro · bricks · emdash | `.split` plus a ratio class. Pure CSS; `md-split-1-2` for the responsive form. `<Hero heading level body primary secondary split cards scrollCue>` is a page opener on it, with the image in the `media` slot (`.centered` when not split). |
| `split-link` | css · astro · bricks · emdash | `<SplitLink label href items={[{ label, href }]} />`: the text is a real link (a landing page, a table of contents) and the caret beside it opens a dropdown of related links; slot your own panel content instead of `items` if you need it. Markup: `.split-link` > `a.split-link__link` + `button.split-link__toggle[popovertarget]` + `[popover=auto].split-link__panel`, with a matching `anchor-name` / `position-anchor` pair. No JS: the popover gives Escape (focus returns to the caret), light dismiss and the tab order (Tab enters the panel, Shift+Tab returns); `deferred.js` closes it when focus leaves the group. In EmDash, the `vitops_splitLink` block. `<SiteNav>` composes the same parts with a `<details>` instead, because its items also live in the drawer. |
| `split-panel` | css · wc · bricks | `<wc-split-panel>` with two children. Unenhanced they simply stack. |
| `stack` | css | `.stack` for overlapping cards. |
| `stats` | css · emdash | `<ul class="stats">` of `.stats__item`, each figure a `<Counter>`. `.stats--tiles` adds `.stats__group` and `.stats__delta`; `data-state="up\|down"` colours the delta through the success/danger roles. |
| `status` | css · astro · emdash | `.status` > `span.status-dot.status-dot-<role>` + the label: a state said with a coloured dot and words (the dot is `aria-hidden`; the text carries the meaning). `<Badges kind="status" items={[{ label, role }]} />` renders a row; in EmDash, `vitops_badges` with the Status style, where the tone picks the role. `.status-dot--pulse` animates the dot. |
| `stepper` | css · wc · astro | `<Stepper steps>` around one `<form>` of `<section id data-step><h2>…</h2>…</section>`s: with no JS a complete long form with `#anchor` links, with JS one step at a time. `<StepperNav steps current status hrefFor>` is the same `.stepper` list for a flow where each step is its own page (no JS at all). Do NOT wrap `<Stepper>` in `<wc-stepper>`: it emits its own. Its own Lit-free bundle (`@getvitops/core/stepper`, ~1 KB gzipped), outside `elements.js`. |
| `steps` | css · astro · emdash | `<Steps steps={[{ title, text, date }]} level layout="column\|row\|grid" cards timeline compact animated />` (not `<Stepper>`, a one-step-at-a-time form), or by hand: `<ol class="steps tone">` of `<li class="steps__item">` each holding a `.steps__body` with a real heading. The number is a CSS counter and the connector line a pseudo-element; `.steps--row` runs it sideways when wide; `.steps--cards` puts each step in a card and `.steps--animated` draws the connector on scroll. `.steps--timeline` swaps the number for a dot, and a `<time class="steps__date">` first in the body dates an item (a history, a project schedule). The marker size and card geometry are the `steps` entry of `patterns.items` (`--steps-marker-size`, the `content` group tokens). |
| `sticky` | css | `.sticky-header` etc. Pure CSS. |
| `subgrid` | css · astro · emdash | `<Subgrid>` — emits `<ul class="subgrid" role="list">`; author `<li class="card subgrid-card">` items yourself, so tranches align across the set. `<Pricing plans={[{ name, price, period, yearly, note, features, cta: { label, href }, featured }]} />` is the `.pricing-grid` of plan cards on the same subgrid (in EmDash, `vitops_pricing`). |
| `svg` | css | `.svg-*` helpers for inline SVG. |
| `table` | css · astro · emdash | `.table` inside `.table-wrapper`. See `entries` for the responsive-to-table pattern. `<ComparisonTable columns={[corner, …options]} rows={[{ label, cells }]} highlight={n} />` is `.table--comparison`: options as columns, features as row headers, yes/no cells as a decorative `.table__mark` with "Included"/"Not included" in `.sr-only`, one column `data-highlight`. In EmDash, `vitops_comparison`; EmDash's own table block covers a plain table. |
| `tabs` | css · wc · astro · emdash | `<Tabs items={[{ label, body }]} />`, or `<Tabs>` around your own `<section><h3>…</h3>…</section>` panels. With no JS every panel is readable under its heading. `orientation="vertical"` runs the list down the side; `variant="segmented"` makes it a joined button bar (`.tabs--segmented`, built on `.group` and `.bordered`); `hash` writes the selected panel into the URL; `selected` sets the first tab. Do NOT wrap it in `<wc-tabs>`: it emits its own. By hand: `<wc-tabs class="tabs">` around `<section>`s that each open with a heading. In EmDash, `vitops_tabs` takes text panels; for panels of any blocks use the markers: `vitops_tabsStart` (optional, the set's options), a `vitops_tab` before each panel's blocks, then `vitops_tabsEnd`, grouped server-side by `<VitopsContent>` and the section body. |
| `tag` | css · astro · emdash | `<Tag label role removeHref />` — an editable/dismissable label; `removeHref` makes the remove control a link to the URL without this tag, so it works with no JS. A row of them is `<Badges kind="tag">`, and in EmDash the `vitops_badges` block with the Tag style. Its group is `label`, not `tag`. |
| `tag-select` | css · astro | `<TagSelect legend name options={[…]} multiple={false} selected={[…]} />`: a question answered by picking tags, as real checkboxes (default, pick any) or radios (`multiple={false}`). Submits like that group, no JS; a chosen tag shows a tick as well as a colour, and where `:has()` is missing the native box stays visible. By hand: `<fieldset class="tag-select"><legend>…</legend><div class="tag-select__options"><label class="tag-select__option"><input type="checkbox" name value><span>…</span></label></div></fieldset>`. Not `chip`. In `<ContactForm>` and `vitops_form`, a radio or checkboxes row with `look: 'tags'`. |
| `text-effects` | css | `.typing`, `.text-highlight`, … CSS animation only. |
| `theme-editor` | css · wc | `<wc-theme-editor manifest="…">`. TOOLING, not a page pattern — the one deliberate tier-2 exception, quarantined in its own opt-in bundle. |
| `tone` | css | Add `.tone` and set `--tone-bg` / `--tone-fg` / `--tone-border` / `--tone-solid` / `--tone-on-solid` as custom properties — never a class built from a value, which Tailwind cannot see. `@getvitops/emdash`'s `resolveTone(tone, color)` writes them: role, then semantic fallbacks, then `neutral`, or a palette `color` escape hatch. `.accent` colours a run inside a heading. |
| `tooltip` | css · astro | `<Tooltip id label>text</Tooltip>` for what a control does, `<Tooltip toggle>` for a "?" that reveals more than a phrase (touch and screen readers). Not an element: the markup is `.tooltip-trigger` + a `.tooltip` popover, linked by `popovertarget` (the no-JS click toggle), and `deferred.js` adds hover, keyboard focus and Escape, a per-pair anchor, `role="tooltip"`, and `aria-describedby` (plain) or `aria-expanded` (toggletip). |
| `tree` | css · wc · astro · emdash | `<Tree items={…} />` — it emits `<wc-tree>` itself, so do NOT add your own wrapper. In EmDash, `vitops_tree` takes an indented outline (one node per line, indent to nest, `\| badge` for a chip) and builds the tree from it; it never sets `descriptionHtml`. |
| `turnstile` | css · wc · emdash | `<wc-turnstile sitekey="…">` inside a `<form>`, around a paragraph saying the spam check needs JavaScript. Pair it with `createConversionRoute({ turnstile })`; the `vitops_form` block does both. |
| `widget-area` | css · emdash | Editor-managed regions: `<VitopsWidgetArea name="footer-columns" />` (`@getvitops/emdash/astro`) renders an area from Widgets in the admin — titled groups, a menu as a labelled `<nav>`, content as Portable Text. In a page, the `vitops_widgetArea` block places one. An area holding a `core:*` component widget falls back to EmDash's own renderer, and an area cannot hold another. Saving a widget or area purges every cached page that shows it, so an edit is live on the next request with no deploy. |

## Web components

Shipped as feature-detected, deferred ES-module bundles. `elements.js` carries the
registered set; `<wc-consent>` and `<wc-theme-editor>` ship separately, the
first so a site needing consent does not download a rendering framework, the second because it
is tooling and opt-in per consumer.

| Tag | Pattern | Ships in | With no JS | What JS adds over the fallback |
| --- | --- | --- | --- | --- |
| `<wc-cards>` | `card` | `elements.js` | full | whole-card click that keeps the card text selectable |
| `<wc-carousel>` | `carousel` | `elements.js` | full | opt-in cloned loop, autoplay, and real prev/next + dot controls where `::scroll-button()`/`::scroll-marker` are missing |
| `<wc-color-field>` | `color-field` | `@getvitops/core/color-field` | full | offers the OKLCH picker beside a colour text input: dragging writes the hex into the input, typing a hex moves the picker |
| `<wc-color-scheme-toggle>` | `color-scheme-toggle` | `elements.js` | partial | light/dark/system control as a segmented group, a dropdown, or either by container width, with or without text; persists the choice (consent-gated) |
| `<wc-color-wheel>` | `color-wheel` | `(none — not yet bundled)` | none | hue/chroma wheel with harmony strategies (complementary, triad, …) |
| `<wc-combobox>` | `combobox` | `elements.js` | full | a filtered ARIA 1.2 listbox (aria-activedescendant, arrow/Enter/Escape keys, a live result count) in place of the browser datalist popup |
| `<wc-config-form>` | `config-form` | `@getvitops/core/config-form` | full | validates the form against a JSON Schema as you type and shows each message in its `<wc-field>`, stops a submit that has errors, adds a row to a keyed map as the blank one is used (until `<wc-multifield>` takes over), and exposes the config document the form describes |
| `<wc-config-preview>` | `config-preview` | `@getvitops/core/config-preview` | none | previews a config form’s edits on the page it is made on: regenerates the design system’s token layers from the document the form describes and injects them after the page stylesheet, with a toggle and a reset |
| `<wc-consent>` | `consent` | `@getvitops/core/consent` | full | the permission gate itself — activates `type="text/plain"` tags on grant |
| `<wc-contrast-toggle>` | `contrast-toggle` | `elements.js` | full | starts checked under `prefers-contrast: more` and remembers the choice (consent-gated); the checkbox already works with no JS |
| `<wc-copy>` | `copy` | `elements.js` | partial | clipboard write plus success feedback |
| `<wc-counter>` | `counter` | `elements.js` | full | animates from a start value to the value already in the fallback text, on intersection |
| `<wc-dismissable>` | `dismissable` | `elements.js` | partial | fade-out + removal, optional auto-dismiss |
| `<wc-entries>` | `entries` | `elements.js` | full | parses heading + `<dl>` pairs into a table above a breakpoint |
| `<wc-field>` | `field` | `elements.js` | full | links the help text and the error to the control with `aria-describedby`, writes validation messages under the field once the control is left or a submit reports it, accepts `setError()` from a host that validates against a schema, and adds a `maxlength` counter |
| `<wc-format>` | `format` | `elements.js` | full | replaces the authored text with a locale-aware relative time, date, number, percentage or currency read from the machine value, and keeps a relative time current; `fields` limits a date to parts of it and `now` formats the current date, so a prerendered copyright year stays current |
| `<wc-gallery>` | `gallery` | `elements.js` | full | a real `showModal()` open, neighbour preload and the thumbnail→full-image view-transition morph |
| `<wc-image-compare>` | `image-compare` | `elements.js` | full | drag handle revealing the before/after image |
| `<wc-marquee>` | `marquee` | `elements.js` | full | fills the track with enough copies to scroll seamlessly |
| `<wc-multifield>` | `multi-field` | `elements.js` | full | Add, Remove and Clear for a repeated field or fieldset, with `min`, `max` and `protect-defaults`; a row of a keyed map is an open `<details>` titled by its key |
| `<wc-notifications>` | `notification` | `elements.js` | full | the one labelled, top-layer region a page's notifications stack in: `show()` and a `vitops:notify` event, persistent unless `duration` is set, a countdown that pauses on hover and focus, announced through `ariaNotify()` or the shared live region, held back while a modal dialog is open, focus handed to a neighbour on close |
| `<wc-oklch-color-picker>` | `oklch-color-picker` | `(none of its own — a dynamic import from @getvitops/core/color-field, on first open)` | none | OKLCH L/C/H picker |
| `<wc-range>` | `range` | `elements.js` | full | overlays two native range inputs on one track with thumbs that cannot cross and a filled span between them, and keeps an `<output>` current |
| `<wc-split-panel>` | `split-panel` | `elements.js` | partial | draggable divider between two panels |
| `<wc-stepper>` | `stepper` | `@getvitops/core/stepper` | full | shows one section of a long form at a time with Back and Next, stops a forward move at the first invalid step, marks the current link `aria-current="step"`, and follows the URL fragment |
| `<wc-tabs>` | `tabs` | `elements.js` | full | a WAI-ARIA tablist (arrow/Home/End keys, automatic activation, roving tabindex) built from the headings, one panel shown at a time, URL-fragment deep links |
| `<wc-theme-editor>` | `theme-editor` | `@getvitops/core/editor` | none | live `:root` token overrides, export as CSS or a config patch |
| `<wc-tree>` | `tree` | `elements.js` | partial | WAI-ARIA tree semantics, roving-tabindex keyboard navigation, filter, expand/collapse all, hash deep-linking |
| `<wc-turnstile>` | `turnstile` | `elements.js` | partial | loads Cloudflare Turnstile on first interaction with the form and holds a submit until its token arrives |

`<wc-color-wheel>`, `<wc-oklch-color-picker>` are **registered but in no bundle** (loaded on demand by another element, or kept for the design-edit surface). The tags are inert in a consumer project — they are listed so that "the tag does nothing" is documented rather than discovered.

## Astro components

| Component | Pattern | Emits |
| --- | --- | --- |
| `@getvitops/astro/components/Badges.astro` | `badge` | tier-1 markup — no web component |
| `@getvitops/astro/components/Breadcrumbs.astro` | `breadcrumbs` | tier-1 markup — no web component |
| `@getvitops/astro/components/Callout.astro` | `callout` | tier-1 markup — no web component |
| `@getvitops/astro/components/Cards.astro` | `card` | the `<wc-cards>` tag, fallback inside |
| `@getvitops/astro/components/PostList.astro` | `card` | the `<wc-cards>` tag, fallback inside |
| `@getvitops/astro/components/Carousel.astro` | `carousel` | the `<wc-carousel>` tag, fallback inside |
| `@getvitops/astro/components/Combobox.astro` | `combobox` | the `<wc-combobox>` tag, fallback inside |
| `@getvitops/astro/components/Comments.astro` | `comment` | tier-1 markup — no web component |
| `@getvitops/astro/components/ConfigForm.astro` | `config-form` | the `<wc-config-form>` tag, fallback inside |
| `@getvitops/astro/components/ConfigPreview.astro` | `config-preview` | the `<wc-config-preview>` tag, fallback inside |
| `@getvitops/astro/CookieConsent.astro` | `consent` | the `<wc-consent>` tag, fallback inside |
| `@getvitops/astro/components/ContrastToggle.astro` | `contrast-toggle` | the `<wc-contrast-toggle>` tag, fallback inside |
| `@getvitops/astro/components/Counter.astro` | `counter` | the `<wc-counter>` tag, fallback inside |
| `@getvitops/astro/components/ActionLink.astro` | `cta` | tier-1 markup — no web component |
| `@getvitops/astro/components/Details.astro` | `details` | tier-1 markup — no web component |
| `@getvitops/astro/components/Accordion.astro` | `details` | tier-1 markup — no web component |
| `@getvitops/astro/components/Dialog.astro` | `dialog` | tier-1 markup — no web component |
| `@getvitops/astro/components/Banner.astro` | `dismissable` | the `<wc-dismissable>` tag, fallback inside |
| `@getvitops/astro/components/Drawer.astro` | `drawer` | tier-1 markup — no web component |
| `@getvitops/astro/components/Embed.astro` | `embed` | tier-1 markup — no web component |
| `@getvitops/astro/components/Entries.astro` | `entries` | the `<wc-entries>` tag, fallback inside |
| `@getvitops/astro/components/Field.astro` | `field` | the `<wc-field>` tag, fallback inside |
| `@getvitops/astro/components/Flow.astro` | `flow` | tier-1 markup — no web component |
| `@getvitops/astro/components/Format.astro` | `format` | the `<wc-format>` tag, fallback inside |
| `@getvitops/astro/components/ContactForm.astro` | `forms` | tier-1 markup — no web component |
| `@getvitops/astro/components/FormNotices.astro` | `forms` | tier-1 markup — no web component |
| `@getvitops/astro/components/Gallery.astro` | `gallery` | the `<wc-gallery>` tag, fallback inside |
| `@getvitops/astro/components/Icon.astro` | `icon` | tier-1 markup — no web component |
| `@getvitops/astro/components/LanguageSwitcher.astro` | `language-switcher` | tier-1 markup — no web component |
| `@getvitops/astro/components/InlineText.astro` | `link` | tier-1 markup — no web component |
| `@getvitops/astro/components/TextBody.astro` | `link` | tier-1 markup — no web component |
| `@getvitops/astro/components/FilteredList.astro` | `list` | tier-1 markup — no web component |
| `@getvitops/astro/components/LocationPage.astro` | `location-pages` | tier-1 markup — no web component |
| `@getvitops/astro/components/ServicePage.astro` | `location-pages` | tier-1 markup — no web component |
| `@getvitops/astro/components/Logo.astro` | `logo` | tier-1 markup — no web component |
| `@getvitops/astro/components/Logos.astro` | `logos` | tier-1 markup — no web component |
| `@getvitops/astro/components/Marquee.astro` | `marquee` | the `<wc-marquee>` tag, fallback inside |
| `@getvitops/astro/components/Masthead.astro` | `masthead` | tier-1 markup — no web component |
| `@getvitops/astro/components/NavShell.astro` | `navshell` | tier-1 markup — no web component |
| `@getvitops/astro/components/NavShellToggle.astro` | `navshell` | tier-1 markup — no web component |
| `@getvitops/astro/components/Notifications.astro` | `notification` | the `<wc-notifications>` tag, fallback inside |
| `@getvitops/astro/components/Popover.astro` | `popover` | tier-1 markup — no web component |
| `@getvitops/astro/components/Testimonial.astro` | `pull-quote` | tier-1 markup — no web component |
| `@getvitops/astro/components/Range.astro` | `range` | the `<wc-range>` tag, fallback inside |
| `@getvitops/astro/components/ReviewCard.astro` | `review` | tier-1 markup — no web component |
| `@getvitops/astro/components/BackToTop.astro` | `scroll-button` | tier-1 markup — no web component |
| `@getvitops/astro/components/ScrollCue.astro` | `scroll-button` | tier-1 markup — no web component |
| `@getvitops/astro/components/ScrollEdges.astro` | `scroll-edges` | tier-1 markup — no web component |
| `@getvitops/astro/components/Toc.astro` | `scroll-target` | tier-1 markup — no web component |
| `@getvitops/astro/components/SiteNav.astro` | `sitenav` | tier-1 markup — no web component |
| `@getvitops/astro/components/SiteFooter.astro` | `sitenav` | tier-1 markup — no web component |
| `@getvitops/astro/components/Hero.astro` | `split` | tier-1 markup — no web component |
| `@getvitops/astro/components/SplitLink.astro` | `split-link` | tier-1 markup — no web component |
| `@getvitops/astro/components/Badges.astro` | `status` | tier-1 markup — no web component |
| `@getvitops/astro/components/Stepper.astro` | `stepper` | the `<wc-stepper>` tag, fallback inside |
| `@getvitops/astro/components/StepperNav.astro` | `stepper` | tier-1 markup — no web component |
| `@getvitops/astro/components/Steps.astro` | `steps` | tier-1 markup — no web component |
| `@getvitops/astro/components/Subgrid.astro` | `subgrid` | tier-1 markup — no web component |
| `@getvitops/astro/components/Pricing.astro` | `subgrid` | tier-1 markup — no web component |
| `@getvitops/astro/components/ComparisonTable.astro` | `table` | tier-1 markup — no web component |
| `@getvitops/astro/components/Tabs.astro` | `tabs` | the `<wc-tabs>` tag, fallback inside |
| `@getvitops/astro/components/Tag.astro` | `tag` | tier-1 markup — no web component |
| `@getvitops/astro/components/Badges.astro` | `tag` | tier-1 markup — no web component |
| `@getvitops/astro/components/TagSelect.astro` | `tag-select` | tier-1 markup — no web component |
| `@getvitops/astro/components/Tooltip.astro` | `tooltip` | tier-1 markup — no web component |
| `@getvitops/astro/components/Tree.astro` | `tree` | the `<wc-tree>` tag, fallback inside |

## Bricks elements

Controls, defaults and seeded children for each are in [the elements reference](../bricks/elements.md).

| Element | Pattern |
| --- | --- |
| `vitops-carousel` | `carousel` |
| `vitops-centered` | `centered` |
| `vitops-color-scheme-toggle` | `color-scheme-toggle` |
| `vitops-copy-button` | `copy` |
| `vitops-dismissable` | `dismissable` |
| `vitops-entries` | `entries` |
| `vitops-icon` | `icon` |
| `vitops-image-compare` | `image-compare` |
| `vitops-multi-field` | `multi-field` |
| `vitops-sitenav` | `sitenav` |
| `vitops-split` | `split` |
| `vitops-split-link` | `split-link` |
| `vitops-split-panel` | `split-panel` |

## EmDash blocks

Portable Text block `_type`s from `@getvitops/emdash`. Repeating patterns are
repeater fields. A Portable Text block cannot contain other blocks, so a pattern that must hold
them is a schema-level block TYPE with a Portable Text body instead — `vitops_section`,
from `vitopsBlockTypes()`. Its body accepts every `vitops_*` block below.

| Block | Pattern | Renders via |
| --- | --- | --- |
| `vitops_badges` | `badge` | `<Badges />` |
| `vitops_banner` | `banner` | tier-1 markup |
| `vitops_actionLink` | `btn` | tier-1 markup |
| `vitops_callout` | `callout` | `<Callout />` |
| `vitops_cards` | `card` | `<Cards />`, `<PostList />` |
| `vitops_posts` | `card` | `<Cards />`, `<PostList />` |
| `vitops_carousel` | `carousel` | `<Carousel />` |
| `vitops_copyButton` | `copy` | tier-1 markup |
| `vitops_stats` | `counter` | `<Counter />` |
| `vitops_actionLink` | `cta` | `<ActionLink />` |
| `vitops_details` | `details` | `<Details />`, `<Accordion />` |
| `vitops_accordion` | `details` | `<Details />`, `<Accordion />` |
| `vitops_dialog` | `dialog` | `<Dialog />` |
| `vitops_banner` | `dismissable` | `<Banner />` |
| `vitops_embed` | `embed` | `<Embed />` |
| `vitops_entries` | `entries` | `<Entries />` |
| `vitops_flow` | `flow` | `<Flow />` |
| `vitops_form` | `forms` | `<ContactForm />`, `<FormNotices />` |
| `vitops_gallery` | `gallery` | `<Gallery />` |
| `vitops_imageCompare` | `image-compare` | tier-1 markup |
| `vitops_actionLink` | `link` | `<InlineText />`, `<TextBody />` |
| `vitops_location` | `location-pages` | `<LocationPage />`, `<ServicePage />` |
| `vitops_logo` | `logo` | `<Logo />` |
| `vitops_logos` | `logo` | `<Logo />` |
| `vitops_logos` | `logos` | `<Logos />` |
| `vitops_marquee` | `marquee` | `<Marquee />` |
| `vitops_testimonial` | `pull-quote` | `<Testimonial />` |
| `vitops_reviews` | `review` | `<ReviewCard />` |
| `vitops_section` | `section` | tier-1 markup |
| `vitops_band` | `section` | tier-1 markup |
| `vitops_nav` | `sitenav` | `<SiteNav />`, `<SiteFooter />` |
| `vitops_hero` | `split` | `<Hero />` |
| `vitops_splitLink` | `split-link` | `<SplitLink />` |
| `vitops_stats` | `stats` | tier-1 markup |
| `vitops_badges` | `status` | `<Badges />` |
| `vitops_steps` | `steps` | `<Steps />` |
| `vitops_pricing` | `subgrid` | `<Subgrid />`, `<Pricing />` |
| `vitops_comparison` | `table` | `<ComparisonTable />` |
| `vitops_tabs` | `tabs` | `<Tabs />` |
| `vitops_tabsStart` | `tabs` | `<Tabs />` |
| `vitops_tab` | `tabs` | `<Tabs />` |
| `vitops_tabsEnd` | `tabs` | `<Tabs />` |
| `vitops_badges` | `tag` | `<Tag />`, `<Badges />` |
| `vitops_tree` | `tree` | `<Tree />` |
| `vitops_form` | `turnstile` | tier-1 markup |
| `vitops_widgetArea` | `widget-area` | tier-1 markup |

### Web components with no block, on purpose

Every shipped `wc-*` element either has a block above or a stated reason here
(`emdashExempt` in the manifest, enforced by `tiers.test.ts`):

- `breadcrumbs` — site chrome: the layout renders it in the same place on every page, and an editor-placed copy would duplicate it
- `centered` — a layout primitive: an editor composes it inside a section body or an HTML block, and a block per primitive would turn the editor into a page builder
- `cluster` — a layout primitive: an editor composes it inside a section body or an HTML block, and a block per primitive would turn the editor into a page builder
- `code` — a styling hook other blocks and the design system apply (a class or custom properties), not something an editor places
- `wc-color-field` — configuration tooling for a site owner, emitted by `renderProjectionHtml` rather than placed by an editor
- `wc-color-scheme-toggle` — site chrome (header/footer), not page content; belongs in the nav/layout
- `wc-color-wheel` — developer tooling, not page content
- `wc-combobox` — a form control, composed inside a form (vitops_form) rather than placed as page content
- `comment` — visitor comments belong to an entry, not to its content: a post template renders `<Comments>` from `getComments()` under the body, where an editor cannot misplace or duplicate it
- `wc-config-form` — configuration tooling for a site owner, not page content a visitor reads or an editor places
- `wc-config-preview` — configuration tooling for a site owner, not page content a visitor reads or an editor places
- `wc-consent` — site chrome: the layout renders `<CookieConsent />` once; an editor-placed copy would duplicate the gate
- `wc-contrast-toggle` — site chrome (masthead/footer), not page content: it must be on every page to count as a WCAG G174 alternative, which a per-page editor block cannot guarantee
- `drawer` — site chrome: the layout renders it in the same place on every page, and an editor-placed copy would duplicate it
- `dropdown` — part of another pattern that has a block; place that block instead: `vitops_splitLink`, or the nav block
- `wc-field` — a form control wrapper, composed inside a form (vitops_form) rather than placed as page content
- `wc-format` — inline text formatting, used inside other content rather than placed as a block of its own
- `grouped` — a layout primitive: an editor composes it inside a section body or an HTML block, and a block per primitive would turn the editor into a page builder
- `horizontal-scroll` — a layout primitive: an editor composes it inside a section body or an HTML block, and a block per primitive would turn the editor into a page builder
- `icon` — part of another pattern that has a block; place that block instead: icons are fields of the blocks that show them (`startIcon`, a badge icon)
- `language-switcher` — site chrome (header/footer), not page content; belongs in the nav/layout
- `lightbox` — part of another pattern that has a block; place that block instead: `vitops_gallery` opens it
- `list` — the posts block lists entries already; a filter on it needs a query-side search rather than filtering the newest few it loaded, so it waits on that
- `longform` — a styling hook other blocks and the design system apply (a class or custom properties), not something an editor places
- `masonry` — a layout primitive: an editor composes it inside a section body or an HTML block, and a block per primitive would turn the editor into a page builder
- `masthead` — site chrome: the layout renders it in the same place on every page, and an editor-placed copy would duplicate it
- `media` — a layout primitive: an editor composes it inside a section body or an HTML block, and a block per primitive would turn the editor into a page builder
- `wc-multifield` — repeats rows a visitor adds at submit time (several phone numbers, guests); `vitops_form` has a fixed, editor-defined field list and no such field type
- `nav` — part of another pattern that has a block; place that block instead: the `vitops_nav` block
- `navbar` — part of another pattern that has a block; place that block instead: the `vitops_nav` block (layout `sitenav`)
- `navshell` — site chrome: the layout renders it in the same place on every page, and an editor-placed copy would duplicate it
- `wc-notifications` — site chrome: the layout renders one `<Notifications />` in the same place on every page, like `<CookieConsent />`; an editor-placed copy would duplicate the region
- `wc-oklch-color-picker` — developer tooling, not page content
- `overlay` — a styling hook other blocks and the design system apply (a class or custom properties), not something an editor places
- `popover` — part of another pattern that has a block; place that block instead: dropdown and split-link use it: `vitops_splitLink`, the nav block
- `wc-range` — a form control, composed inside a form (vitops_form) rather than placed as page content
- `reveal` — a styling hook other blocks and the design system apply (a class or custom properties), not something an editor places
- `scroll-based` — a styling hook other blocks and the design system apply (a class or custom properties), not something an editor places
- `scroll-button` — site chrome: the layout renders it in the same place on every page, and an editor-placed copy would duplicate it
- `scroll-edges` — site chrome: the layout renders it in the same place on every page, and an editor-placed copy would duplicate it
- `scroll-target` — site chrome: the layout renders it in the same place on every page, and an editor-placed copy would duplicate it
- `separator` — a layout primitive: an editor composes it inside a section body or an HTML block, and a block per primitive would turn the editor into a page builder
- `wc-split-panel` — app UI (resizable panes), not editorial content; an editor does not drag-resize a published page
- `stack` — a layout primitive: an editor composes it inside a section body or an HTML block, and a block per primitive would turn the editor into a page builder
- `wc-stepper` — onboarding and configuration flow for a site owner, not page content an editor places
- `sticky` — a styling hook other blocks and the design system apply (a class or custom properties), not something an editor places
- `svg` — a styling hook other blocks and the design system apply (a class or custom properties), not something an editor places
- `tag-select` — a form control, chosen per field inside vitops_form (a choice row shown as Tags) rather than placed as page content
- `text-effects` — a styling hook other blocks and the design system apply (a class or custom properties), not something an editor places
- `wc-theme-editor` — tooling, not content; it is mounted in the EmDash admin by `designSystemEditor`, never in a page
- `tone` — a styling hook other blocks and the design system apply (a class or custom properties), not something an editor places
- `tooltip` — an affordance on a control, not content an editor places: a block would need the control it explains

## CSS

`patterns.items` patterns get the full token cascade — `base` declarations,
`states`, role variants and override hooks (`--p-<pattern>`, `--br-<pattern>`, `--b-<pattern>`, `--ds-<pattern>`, `--fs-<pattern>`, `--bg-<pattern>`); see
[component patterns](patterns.md). A structural partial has none of those. The class lists below
are representative, not exhaustive — [the class vocabulary](../css/classes.md) states the naming
rules that generate them all.

| Pattern | Partial | Classes | `patterns.items` |
| --- | --- | --- | --- |
| `badge` | `patterns/tag.css` | `badge`, `badge-indicator` | declared |
| `banner` | `patterns/banner.css` | `banner`, `banner__content`, `banner__action` | declared |
| `breadcrumbs` | `patterns/breadcrumbs.css` | `breadcrumbs` | — |
| `btn` | — | `btn` | declared |
| `callout` | `patterns/callout.css` | `callout`, `callout__body`, `callout__title`, `callout__text`, `callout__actions`, `callout--center` | — |
| `card` | `patterns/card.css` | `card`, `card__title` | declared |
| `carousel` | `patterns/carousel.css` | `carousel`, `carousel__track`, `carousel__slide`, `carousel__media`, `carousel__hint` | declared |
| `centered` | `layout.css` | `centered`, `spotlight`, `breakout`, `fullbleed` | — |
| `cluster` | `patterns/cluster.css` | `cluster`, `cluster-between`, `cluster-start` | — |
| `code` | `patterns/code.css` | — | — |
| `color-scheme-toggle` | `patterns/color-scheme-toggle.css` | — | — |
| `combobox` | `patterns/combobox.css` | `combobox`, `combobox__input`, `combobox__listbox`, `combobox__option`, `combobox__empty` | declared |
| `comment` | `patterns/comment.css` | `comment`, `comment__author`, `comment-thread` | declared |
| `consent` | `patterns/consent.css` | `consent`, `consent__body`, `consent__options`, `consent__actions` | — |
| `contrast-toggle` | `patterns/contrast-toggle.css` | `contrast-toggle` | — |
| `copy` | `patterns/copy.css` | `copy`, `copy__button`, `copy__icon`, `copy__tooltip` | — |
| `counter` | `patterns/counter.css` | `counter`, `counter__value`, `counter__presentation` | — |
| `cta` | — | `cta`, `cta-danger` | declared |
| `details` | `patterns/details.css` | `details`, `details-trigger`, `details-icon` | declared |
| `dialog` | `patterns/dialog.css` | `dialog`, `dialog__header`, `dialog__body`, `dialog__footer` | declared |
| `dismissable` | `patterns/banner.css` | `banner__close`, `notification__close` | — |
| `drawer` | `patterns/drawer.css` | `drawer`, `drawer--start`, `drawer--end` | declared |
| `dropdown` | `patterns/dropdown.css` | `dropdown--show-on-hover` | declared |
| `embed` | `patterns/embed.css` | `embed`, `embed__frame`, `embed__placeholder` | — |
| `entries` | `patterns/entries.css` | `entries__table`, `entries__scroll`, `entries__nav` | — |
| `field` | `patterns/forms.css` | `field`, `field__control`, `field__label`, `field__help`, `field__error`, `field__counter` | — |
| `flow` | `patterns/flow.css` | `flow`, `flow__item`, `flow__node`, `flow__label`, `flow__sub`, `flow__link`, `flow--column` | — |
| `forms` | `patterns/forms.css` | `form-group`, `input-group`, `fieldset`, `custom-check` | declared |
| `gallery` | `patterns/gallery.css` | `gallery`, `gallery__item`, `gallery__trigger`, `gallery__thumb` | declared |
| `grouped` | `patterns/grouped.css` | `group`, `group-inline`, `bordered` | — |
| `horizontal-scroll` | `patterns/horizontal-scroll.css` | `horizontal-scroll` | — |
| `icon` | `patterns/icon.css` | `icon`, `icon-button`, `icon-mask` | — |
| `image-compare` | `patterns/splitter.css` | `image-compare`, `image-compare__before`, `image-compare__handle` | — |
| `lightbox` | `patterns/lightbox.css` | `lightbox-dialog`, `lightbox-dialog__track`, `lightbox-dialog__close` | declared |
| `link` | `patterns/anchor-link.css` | `link`, `skip-link`, `stretched-link`, `raised` | declared |
| `list` | `patterns/list.css` | `facet-list`, `filtered-list` | declared |
| `logo` | `patterns/logo.css` | `logo`, `logo__mark`, `logo__name`, `logo--row`, `logo--overlay`, `logo--name-first`, `logo--fill`, `logo--tooltip` | — |
| `logos` | `patterns/logos.css` | `logos`, `logos__item`, `logos__name`, `logos--grayscale` | — |
| `longform` | `patterns/longform.css` | `longform` | — |
| `marquee` | `patterns/marquee.css` | `marquee`, `marquee__content`, `marquee__item` | — |
| `masonry` | `patterns/masonry.css` | `masonry`, `masonry__item` | — |
| `masthead` | `patterns/masthead.css` | `masthead`, `masthead--sticky`, `masthead--glass`, `masthead--floating` | — |
| `media` | `patterns/media.css` | `media`, `media__figure`, `media--reverse`, `media--stack`, `tile` | — |
| `multi-field` | `patterns/forms.css` | `form-group`, `input-group`, `fieldset` | — |
| `nav` | `patterns/nav.css` | `menu`, `navbar`, `nav-collapse`, `drawer-nav`, `dropdown-trigger`, `dropdown-menu`, `dropdown-icon` | declared |
| `navbar` | `patterns/navbar.css` | `navbar`, `navbar--sticky`, `nav-items` | — |
| `navshell` | `patterns/navshell.css` | `navshell`, `navshell__bar`, `navshell__panel`, `navshell-toggle` | — |
| `notification` | `patterns/notification.css` | `notification`, `notification__title`, `notification__actions` | declared |
| `overlay` | `patterns/overlay.css` | `overlay` | — |
| `popover` | `patterns/popover.css` | `popover`, `popover-trigger`, `popover-anchor` | declared |
| `pull-quote` | `patterns/pull-quote.css` | `pull-quote`, `pull-quote__attribution` | declared |
| `range` | `patterns/range.css` | `range`, `range--dual`, `range__track` | — |
| `reveal` | `patterns/reveal.css` | `reveal`, `reveal-fade`, `reveal-h` | — |
| `review` | `patterns/review.css` | `review`, `review__stars`, `review__body`, `review__reply`, `review__source` | declared |
| `scroll-based` | `patterns/scroll-based.css` | `parallax`, `scroll-progress`, `scroll-spy` | — |
| `scroll-button` | `patterns/scroll-button.css` | `back-to-top`, `scroll-cue`, `scroll-cue__end` | — |
| `scroll-edges` | `patterns/scroll-edges.css` | `scroll-edges`, `scroll-edges__start`, `scroll-edges__end` | — |
| `scroll-target` | `patterns/scroll-target.css` | `scroll-target-group`, `toc-sidebar` | — |
| `section` | `patterns/section.css` | `section`, `section__head`, `section__kicker`, `section__title`, `section__sub`, `section__body`, `section--split`, `section--center`, `section--backdrop`, `section__backdrop`, `block-anchor` | — |
| `separator` | `patterns/separator.css` | `separator`, `separator__text`, `separator__ornament` | — |
| `sitenav` | `patterns/sitenav.css` | `sitenav`, `sitenav__link`, `sitenav--drawer-start`, `sitenav--panel-dropdown`, `sitenav--mega`, `navlist`, `navlist--columns`, `subnav`, `subnav--end` | — |
| `split` | `layout.css` | `split`, `split-1-2`, `split-reverse` | — |
| `split-link` | `patterns/split-link.css` | `split-link`, `split-link__link`, `split-link__toggle`, `split-link__panel` | — |
| `split-panel` | `patterns/splitter.css` | `splitter`, `splitter__panel`, `splitter__handle` | — |
| `stack` | `patterns/stack.css` | `stack`, `stack__card` | — |
| `stats` | `patterns/stats.css` | `stats`, `stats__item`, `stats__figure`, `stats__label`, `stats__group`, `stats__delta`, `stats--tiles` | — |
| `status` | `patterns/tag.css` | `status`, `status-dot`, `status-dot--pulse` | declared |
| `stepper` | `patterns/stepper.css` | `stepper`, `stepper__item`, `stepper__item--complete`, `stepper__item--invalid`, `stepper__actions` | — |
| `steps` | `patterns/steps.css` | `steps`, `steps__item`, `steps__body`, `steps__title`, `steps__text`, `steps--row`, `steps--cards`, `steps--animated`, `steps--timeline`, `steps__date` | declared |
| `sticky` | `patterns/sticky.css` | `sticky`, `sticky-header`, `sticky-nav` | — |
| `subgrid` | `patterns/subgrid.css` | `subgrid`, `subgrid-card`, `pricing-grid` | — |
| `svg` | `patterns/svg.css` | `svg-container`, `svg-shape`, `svg-animated` | — |
| `table` | `patterns/table.css` | `table`, `table-wrapper` | declared |
| `tabs` | `patterns/tabs.css` | `tabs`, `tabs__list`, `tabs__tab`, `tabs__panel`, `tabs--vertical`, `tabs--segmented` | declared |
| `tag` | `patterns/tag.css` | `tag`, `tag__remove`, `tag__icon`, `tag-list` | declared |
| `tag-select` | `patterns/tag-select.css` | `tag-select`, `tag-select__options`, `tag-select__option` | — |
| `text-effects` | `patterns/text-effects.css` | `typing`, `text-highlight`, `text-gradient-animate`, `text-stagger` | — |
| `theme-editor` | `patterns/theme-editor.css` | `ed-panel`, `ed-launch`, `ed-input` | — |
| `tone` | `patterns/tone.css` | `tone`, `tone--solid`, `accent` | — |
| `tooltip` | `patterns/tooltip.css` | `tooltip-trigger`, `tooltip--toggle` | declared |
| `tree` | `patterns/tree.css` | `tree`, `tree__item`, `tree__content`, `tree__summary`, `tree__toggle`, `tree__label` | declared |
| `turnstile` | `patterns/forms.css` | `form-group` | — |
| `widget-area` | `patterns/widget-area.css` | `widget-area`, `widget__title`, `widget__menu` | — |
