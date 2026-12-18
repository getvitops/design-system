/**
 * One realistic, valid value per `@getvitops/emdash` Portable Text block, keyed by block
 * `type` — the content of the end-to-end page (`scripts/e2e-audit.mjs`).
 *
 * TEST-ONLY. This lives under `packages/create/e2e/`, outside `templates/` and outside the
 * package's published `files`, on purpose: a freshly scaffolded site must not carry a dump of
 * every block (`templates.test.ts` fails if any of this reaches either). The e2e script merges
 * it over the scaffold's seed in a temp copy only.
 *
 * `fixtures.test.ts` is the drift guard: every entry of `BLOCKS` needs a fixture here or an
 * entry in `EXEMPT` saying why not, so adding a block fails a test until the page covers it.
 *
 * Images are the placeholder wireframes the overlay copies to `/e2e/` in the scaffold's
 * `public/`, so every `src` below is same-origin and the report-only CSP stays quiet.
 */

// @ts-ignore — a cross-package source import; `allowImportingTsExtensions` is off here.
import { SAMPLE_FORM_BLOCK } from '../../emdash/src/astro/blocks/form.sample.ts';

const IMG = {
  wide: '/e2e/wireframe-600x400.png',
  tall: '/e2e/wireframe-400x600.png',
  square: '/e2e/wireframe-400x400.png',
};

/** The block's own fields; `_type`/`_key` are added when the page is assembled. */
export type BlockFixture = Record<string, unknown>;

export const FIXTURES: Record<string, BlockFixture> = {
  vitops_actionLink: {
    label: 'Book a consultation',
    href: '/contact',
    variant: 'cta',
    endIcon: 'arrow-right',
    role: '',
    newTab: false,
  },
  vitops_imageCompare: {
    ratio: '3:2',
    before: IMG.wide,
    beforeAlt: 'Wireframe of the lawn before treatment',
    beforeLabel: 'Before',
    after: IMG.wide,
    afterAlt: 'Wireframe of the lawn after treatment',
    afterLabel: 'After',
    // It renders in /blocks' first screen, so it is loaded as a client's hero comparison would be.
    priority: 'high',
  },
  vitops_copyButton: {
    text: 'npm install @getvitops/astro',
    label: 'Copy command',
    display: 'code-block',
  },
  vitops_banner: {
    message: 'Spring booking is open. Reserve a visit before the end of the month.',
    tone: 'info',
    dismissible: true,
  },
  vitops_details: {
    summary: 'What is included in a visit?',
    body: 'An assessment of the site, a written quote and a follow-up call. There is no charge for the first visit.',
    open: false,
  },
  vitops_carousel: {
    slides: [
      { src: IMG.wide, alt: 'Wireframe slide one, a wide landscape' },
      { src: IMG.wide, alt: 'Wireframe slide two, a wide landscape' },
      { src: IMG.wide, alt: 'Wireframe slide three, a wide landscape' },
    ],
    label: 'Recent projects',
    autoplay: 0,
    loop: true,
    aspect: '3/2',
  },
  vitops_gallery: {
    label: 'Project gallery',
    images: [
      { src: IMG.wide, alt: 'Wide wireframe, front garden', caption: 'Front garden' },
      { src: IMG.tall, alt: 'Tall wireframe, side path', caption: 'Side path' },
      { src: IMG.square, alt: 'Square wireframe, patio', caption: 'Patio' },
    ],
    aspect: '3/2',
    loop: false,
  },
  vitops_cards: {
    // `panel` is the variant with tags, a ticked checklist and a button; the default variant is
    // covered by the render tests in `packages/emdash`.
    variant: 'panel',
    level: '3',
    tone: 'brand-primary',
    columns: '3',
    reveal: 'fade-slide',
    cards: [
      {
        title: 'Design',
        body: 'A plan drawn to the site and the budget.',
        tags: 'Planting\nLighting',
        checklist: 'Site visit\nDrawn plan\nItemised quote',
        ctaLabel: 'Ask about design',
        ctaHref: '/contact',
      },
      {
        title: 'Build',
        body: 'Installed by our own crew, on schedule.',
        tags: 'Hardscape',
        checklist: 'Fixed start date\nOne crew',
        ctaLabel: 'Ask about building',
        ctaHref: '/contact',
      },
      { title: 'Care', body: 'Seasonal visits to keep it looking right.', tags: 'Seasonal' },
    ],
  },
  vitops_tree: {
    label: 'Project files',
    openDepth: 1,
    outline:
      '- src\n  - index.ts | entry\n  - components\n    - Button.astro\n- package.json | config',
  },
  vitops_tabs: {
    level: '3',
    orientation: 'horizontal',
    tabs: [
      { label: 'Overview', body: 'We design and build roofs that last.' },
      { label: 'Warranty', body: 'Twenty-five years on materials, ten on labour.' },
      { label: 'Process', body: 'Quote, schedule, build, walk-through.' },
    ],
  },
  // The tab markers sit together, so on the /blocks page they form one set: the start, then a tab
  // whose panel holds what follows it (the heading the page puts before the next fixture), then the
  // end. Grouped server-side by <VitopsContent> (see emdash's `tab-run.ts`).
  vitops_tabsStart: {
    label: 'Roofing options',
    level: '3',
    orientation: 'horizontal',
    variant: 'segmented',
  },
  vitops_tab: { label: 'Shingles' },
  vitops_tabsEnd: {},
  vitops_accordion: {
    exclusive: true,
    items: [
      {
        summary: 'How long does a project take?',
        body: 'Most take two to four weeks from the signed quote.',
        open: true,
      },
      {
        summary: 'Do you work in winter?',
        body: 'Planning and design, yes. Building resumes in spring.',
      },
      { summary: 'Is the quote binding?', body: 'It is fixed unless the scope changes.' },
    ],
  },
  vitops_band: {
    kicker: 'Our work',
    heading: 'Built to last',
    level: '2',
    sub: 'A band opens a section; the blocks after it sit inside.',
    layout: 'stack',
    width: 'measure',
    backdrop: IMG.wide,
    tone: 'surface',
  },
  vitops_testimonial: {
    quote: 'They finished a week early and left the yard cleaner than they found it.',
    author: 'Dana R.',
    role: 'Homeowner, Kanata',
    rating: '5',
    tone: '',
  },
  vitops_location: {
    location: '',
    level: '2',
    schema: true,
    tone: '',
  },
  vitops_hero: {
    eyebrow: 'Ottawa and area',
    heading: 'Landscapes that last',
    level: '2',
    body: 'Design, build and seasonal care from one local team.',
    primaryLabel: 'Get a quote',
    primaryHref: '/contact',
    secondaryLabel: 'See our work',
    secondaryHref: '#gallery',
    image: IMG.wide,
    imageAlt: 'Wireframe of a finished landscape',
    layout: 'split',
    tone: '',
    scrollCue: true,
  },
  vitops_marquee: {
    items: [
      { text: 'Licensed and insured' },
      { text: 'Locally owned' },
      { image: IMG.square, alt: 'Wireframe badge' },
      { text: 'Free estimates' },
    ],
    pauseOnHover: true,
    reverse: false,
  },
  vitops_logos: {
    label: 'Trusted by',
    logos: [
      { image: IMG.square, alt: 'Example Client One', href: 'https://example.com' },
      { image: IMG.square, alt: 'Example Client Two' },
      { image: IMG.square, alt: 'Example Client Three' },
      { alt: 'Text Only Partner' },
      { image: IMG.square, alt: 'Beside Name', nameDisplay: 'visible' },
      {
        image: IMG.square,
        alt: 'Tooltip Name',
        nameDisplay: 'tooltip',
        href: 'https://example.com',
      },
    ],
    layout: 'stack',
    rowFrom: 'md',
    grayscale: true,
    size: 'md',
  },
  vitops_logo: {
    name: 'Example Brand',
    image: IMG.square,
    href: 'https://example.com',
    nameDisplay: 'visible',
    layout: 'stack',
    rowFrom: 'md',
    nameFirst: false,
    fill: false,
    size: 'md',
  },
  vitops_comparison: {
    columns: 'Feature\nBasic\nPro',
    rows: [
      { label: 'Pages', values: '5 | Unlimited' },
      { label: 'Contact form', values: 'yes | yes' },
      { label: 'Bilingual', values: 'no | yes' },
    ],
    caption: 'Plans compared',
    highlight: 2,
    look: 'plain',
  },
  vitops_posts: {
    collection: 'posts',
    limit: 3,
    columns: '3',
    showCategory: true,
    level: '3',
  },
  vitops_flow: {
    nodes: [{ label: 'Website form', sub: 'Example Co.' }, { label: 'CRM' }, { label: 'Invoice' }],
    links: 'Built by Vitops\n',
    direction: 'auto',
  },
  vitops_steps: {
    level: '3',
    layout: 'row',
    tone: '',
    steps: [
      { title: 'Visit', text: 'We walk the site and listen to what you want.' },
      { title: 'Quote', text: 'A written, itemised quote within three days.' },
      { title: 'Build', text: 'The crew arrives on the agreed date.' },
    ],
  },
  vitops_stats: {
    variant: 'tiles',
    animate: false,
    tone: '',
    stats: [
      { value: '15', label: 'Years in business', group: 'Company' },
      { value: '400+', label: 'Projects delivered', group: 'Company' },
      { value: '4.9', label: 'Average review', delta: '+0.2', state: 'up' },
    ],
  },
  vitops_callout: {
    heading: 'Ready when you are',
    level: '2',
    body: 'Tell us about the space and we will reply within one business day.',
    primaryLabel: 'Contact us',
    primaryHref: '/contact',
    secondaryLabel: 'Read the privacy policy',
    secondaryHref: '/privacy',
    align: 'center',
    solid: false,
    tone: '',
  },
  vitops_entries: {
    level: '3',
    entries: [
      { heading: 'Lawn renewal', pairs: 'Duration | 2 days\nCrew | 3\nFrom | $1,800' },
      { heading: 'Patio build', pairs: 'Duration | 1 week\nCrew | 4\nFrom | $6,500' },
    ],
  },
  vitops_pricing: {
    level: '3',
    plans: [
      {
        name: 'Essential',
        price: '$99',
        period: 'per visit',
        features: 'Mowing\nEdging\nClean-up',
        ctaLabel: 'Choose Essential',
        ctaHref: '/contact',
        featured: false,
      },
      {
        name: 'Complete',
        price: '$179',
        period: 'per visit',
        features: 'Everything in Essential\nFertilising\nSeasonal planting',
        ctaLabel: 'Choose Complete',
        ctaHref: '/contact',
        featured: true,
      },
    ],
  },
  vitops_embed: {
    provider: 'map',
    url: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2800!2d-75.69!3d45.42!2m3!1f0!2f0!3f0',
    title: 'Map of our Ottawa office',
    category: 'marketing',
    ratio: '16/9',
  },
  // Reads the sample `.vitops/reviews.json` the overlay writes (REVIEWS_CACHE in overlay.ts).
  vitops_reviews: {
    label: 'What clients say',
    location: 'ottawa',
    layout: 'grid',
    columns: '3',
    limit: 3,
    minRating: '4',
    sort: 'recent',
    avatars: false,
  },
  // `/blocks` also has the dialog's form (`vitops_dialog.form`); the two take different id
  // prefixes, so the page has no duplicate id. The vitops.json has no Turnstile key, so no widget
  // or third-party request is part of the audited page.
  vitops_form: (({ _type: _t, _key: _k, ...fields }) => fields)(SAMPLE_FORM_BLOCK),
  vitops_badges: {
    items: [
      { label: 'Ottawa', icon: 'location', tone: 'info' },
      { label: 'Ontario-wide', color: 'amber' },
      { label: 'Canada-wide' },
    ],
    variant: 'badge',
    anchor: 'e2e-badges',
  },
  vitops_splitLink: {
    label: 'Services',
    href: '/services',
    items: [
      { label: 'Lawn care', href: '/services/lawn-care' },
      { label: 'Snow removal', href: '/services/snow-removal' },
    ],
    anchor: 'e2e-split-link',
  },
  vitops_dialog: {
    triggerLabel: 'Request a quote',
    triggerVariant: 'cta',
    title: 'Request a quote',
    level: '2',
    body: 'Tell us about the job and we will reply within a day.',
    form: true,
    // Its own text, a link and an icon, shown beside the button after a no-JS submit.
    submitLabel: 'Request quote',
    successMessage: 'Got it. **We reply within a day.**',
    errorMessage: 'It did not send. Email [hello@example.com](mailto:hello@example.com) instead.',
    errorIcon: 'warning',
    anchor: 'e2e-dialog',
  },
  // The template seed's `pre-footer` area: one content widget, so the page exercises the
  // framework renderer without needing a second database fixture.
  vitops_widgetArea: { area: 'pre-footer', level: '3' },
  vitops_nav: {
    menu: 'footer-sitemap',
    label: 'Page links',
    heading: 'Explore',
    level: '2',
    variant: 'columns',
    depth: '1',
  },
};

/**
 * Blocks deliberately without a fixture, with the reason. Empty today: every block is
 * exercised. Add one only when a block cannot render in a static build with no secrets.
 */
export const EXEMPT: Record<string, string> = {};
