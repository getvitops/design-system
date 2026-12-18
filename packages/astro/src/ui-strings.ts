/**
 * Default visitor-facing text for the server-rendered components, in English and Canadian French.
 *
 * The browser-side twin is `@getvitops/core`'s `utils/i18n.ts`, for what web components say after
 * upgrade. This one is for what an `.astro` component writes into the HTML: a nav label, a button, the
 * cookie banner. Every string here was a hard-coded English default prop; it still is the default on an
 * English page, and every prop that overrode it still does.
 *
 * **Which language.** `pageLocale(Astro)`: Astro's own `currentLocale` (set when the site uses Astro
 * i18n routing), else the site's `site.defaultLocale`, which the integration publishes for SSR (see
 * `DEFAULT_LOCALE_GLOBAL`), else English. A French-only site therefore gets French defaults with no
 * routing at all; a bilingual site gets the page's locale once Astro i18n routing is on.
 *
 * Worker-safe: no Node builtins, nothing but strings and `Intl`.
 */

export const uiEn = {
  backToTop: 'Back to top',
  breadcrumb: 'Breadcrumb',
  carouselHint: 'Scroll for more',
  carouselRole: 'carousel',
  carouselInstructions:
    'Use the left and right arrow keys, or scroll sideways, to move between slides.',
  carouselLabel: 'Carousel',
  formSend: 'Send',
  formSuccess: 'Thanks. Your message has been sent.',
  formError: 'Sorry, your message could not be sent. Please try again, or contact us another way.',
  formNoJs:
    'The spam check on this form needs JavaScript. If it is turned off, please contact us by email or phone instead.',
  formOptional: '(optional)',
  formChooseOne: 'Choose one',
  formHoneypot: 'Leave this field empty',
  fieldName: 'Name',
  fieldEmail: 'Email',
  fieldPhone: 'Phone',
  fieldMessage: 'Message',
  subscribeLabel: 'Email me news and offers',
  subscribeConsent: 'By subscribing, you agree to receive news and offers by email.',
  // Who asks for consent (SOR/2012-36, s. 4), under every email-list opt-in.
  subscribeRequester: 'Emails from {name}. You can unsubscribe at any time.',
  subscribeRequesterUnnamed: 'You can unsubscribe at any time.',
  subscribeDetails: 'Our contact details',
  highContrast: 'High contrast',
  consentAnalytics: 'Analytics — how the site is used, so we can improve it',
  consentMarketing: 'Marketing — measuring which campaigns bring people here',
  consentPreferences: 'Preferences — remembering choices you make on the site',
  consentPolicy: 'Cookie notice',
  consentHeading: 'Cookies on this site',
  consentAccept: 'Accept',
  consentReject: 'Reject',
  consentSave: 'Save choices',
  consentBody:
    'We use cookies to understand how this site is used. You can decline without losing any functionality.',
  close: 'Close',
  open: 'Open',
  openDrawer: 'Open drawer',
  viewFullSize: 'View full size',
  hours: 'Opening hours',
  days: 'Days',
  openingTimes: 'Hours',
  specialHours: 'Holiday and special hours',
  dates: 'Dates',
  closed: 'Closed',
  photos: 'Photos',
  phone: 'Phone',
  email: 'Email',
  home: 'Home',
  openNamed: 'Open {label}',
  moreNamed: 'More in {label}',
  removeNamed: 'Remove {label}',
  filterLabel: 'Filter',
  filterSubmit: 'Filter',
  filterNone: 'Nothing matches “{query}”.',
  filterClear: 'Clear',
  closeNamed: 'Close {label}',
  notifications: 'Notifications',
  starsOutOf5: '{rating} out of 5 stars',
  viewOnGoogle: 'View on Google',
  reviewBy: ' (review by {author})',
  ownerResponse: 'Response from the owner',
  scrollToContent: 'Scroll to content',
  pricing: 'Pricing',
  siteMap: 'Site map',
  legal: 'Legal',
  contact: 'Contact',
  social: 'Social',
  poweredBy: 'Powered by Vitops',
  primaryNav: 'Primary',
  menu: 'Menu',
  closeMenu: 'Close menu',
  showSubmenu: 'Show {label} submenu',
  progress: 'Progress',
  stepComplete: 'complete',
  stepInvalid: 'needs attention',
  onThisPage: 'On this page',
  filter: 'Filter',
  dismiss: 'Dismiss',
  readMore: 'Read more',
  learnMore: 'Learn more',
  copy: 'Copy',
  embedConsent:
    'This content is provided by {provider}. It loads once you allow {category} cookies.',
  embedSettings: 'Cookie settings',
  embedOpenOn: 'Open on {provider}',
  thirdParty: 'a third party',
  gallery: 'Gallery',
  before: 'Before',
  after: 'After',
  compareShow: 'Show',
  partners: 'Partners',
  links: 'Links',
  thisPage: '{label} (this page)',
  customerReviews: 'Customer reviews',
  language: 'Language',
  included: 'Included',
  notIncluded: 'Not included',
  recommended: 'recommended',
  skipToContent: 'Skip to content',
  homeNamed: '{label} home',
  posts: 'Posts',
  noPosts: 'No posts yet.',
  byline: 'By {names}',
  updated: 'Updated',
  legalChanged:
    'This document has changed since it was last reviewed. Treat it as a draft until it has been reviewed again.',
  legalUnreviewed:
    'This document was generated from this site’s configuration and has not been reviewed by a person. It is a starting point, not legal advice.',
  legalLastReviewed: 'Last reviewed {reviewedOn}.',
  consentCategoryAnalytics: 'analytics',
  consentCategoryMarketing: 'marketing',
  consentCategoryPreferences: 'preferences',
  consentCategoryNecessary: 'necessary',
} as const;

export type UiKey = keyof typeof uiEn;

/**
 * Canadian French, using Quebec usage where it differs from France (« courriel », « pourriel »).
 * Reviewed by the toolkit, not a translator: a client launching in French should have a fluent reader
 * confirm it, as for the legal documents.
 */
export const uiFr: Record<UiKey, string> = {
  backToTop: 'Retour en haut',
  breadcrumb: 'Fil d’Ariane',
  carouselHint: 'Faites défiler pour en voir plus',
  carouselRole: 'carrousel',
  carouselInstructions:
    'Utilisez les flèches gauche et droite, ou faites défiler horizontalement, pour passer d’une diapositive à l’autre.',
  carouselLabel: 'Carrousel',
  formSend: 'Envoyer',
  formSuccess: 'Merci. Votre message a été envoyé.',
  formError:
    'Désolé, votre message n’a pas pu être envoyé. Veuillez réessayer ou nous joindre autrement.',
  formNoJs:
    'La vérification anti-pourriel de ce formulaire nécessite JavaScript. S’il est désactivé, veuillez nous joindre par courriel ou par téléphone.',
  formOptional: '(facultatif)',
  formChooseOne: 'Choisissez une option',
  formHoneypot: 'Laissez ce champ vide',
  fieldName: 'Nom',
  fieldEmail: 'Courriel',
  fieldPhone: 'Téléphone',
  fieldMessage: 'Message',
  subscribeLabel: 'Envoyez-moi des nouvelles et des offres par courriel',
  subscribeConsent:
    'En vous abonnant, vous acceptez de recevoir des nouvelles et des offres par courriel.',
  subscribeRequester: 'Courriels de {name}. Vous pouvez vous désabonner en tout temps.',
  subscribeRequesterUnnamed: 'Vous pouvez vous désabonner en tout temps.',
  subscribeDetails: 'Nos coordonnées',
  highContrast: 'Contraste élevé',
  consentAnalytics: 'Statistiques — comprendre l’utilisation du site pour l’améliorer',
  consentMarketing: 'Marketing — mesurer quelles campagnes amènent les visiteurs',
  consentPreferences: 'Préférences — retenir les choix que vous faites sur le site',
  consentPolicy: 'Avis sur les témoins',
  consentHeading: 'Témoins sur ce site',
  consentAccept: 'Accepter',
  consentReject: 'Refuser',
  consentSave: 'Enregistrer mes choix',
  consentBody:
    'Nous utilisons des témoins pour comprendre comment ce site est utilisé. Vous pouvez les refuser sans perdre aucune fonctionnalité.',
  close: 'Fermer',
  open: 'Ouvrir',
  openDrawer: 'Ouvrir le panneau',
  viewFullSize: 'Voir en taille réelle',
  hours: 'Heures d’ouverture',
  days: 'Jours',
  openingTimes: 'Heures',
  specialHours: 'Congés et horaires spéciaux',
  dates: 'Dates',
  closed: 'Fermé',
  photos: 'Photos',
  phone: 'Téléphone',
  email: 'Courriel',
  home: 'Accueil',
  openNamed: 'Ouvrir {label}',
  moreNamed: 'Plus dans {label}',
  removeNamed: 'Retirer {label}',
  filterLabel: 'Filtrer',
  filterSubmit: 'Filtrer',
  filterNone: 'Aucun résultat pour « {query} ».',
  filterClear: 'Effacer',
  closeNamed: 'Fermer {label}',
  notifications: 'Notifications',
  starsOutOf5: '{rating} étoiles sur 5',
  viewOnGoogle: 'Voir sur Google',
  reviewBy: ' (avis de {author})',
  ownerResponse: 'Réponse du propriétaire',
  scrollToContent: 'Aller au contenu',
  pricing: 'Tarifs',
  siteMap: 'Plan du site',
  legal: 'Mentions légales',
  contact: 'Contact',
  social: 'Réseaux sociaux',
  poweredBy: 'Propulsé par Vitops',
  primaryNav: 'Principal',
  menu: 'Menu',
  closeMenu: 'Fermer le menu',
  showSubmenu: 'Afficher le sous-menu {label}',
  progress: 'Progression',
  stepComplete: 'terminée',
  stepInvalid: 'à vérifier',
  onThisPage: 'Sur cette page',
  filter: 'Filtrer',
  dismiss: 'Fermer',
  readMore: 'En savoir plus',
  learnMore: 'En savoir plus',
  copy: 'Copier',
  embedConsent:
    'Ce contenu est fourni par {provider}. Il se chargera lorsque vous aurez accepté les témoins {category}.',
  embedSettings: 'Paramètres des témoins',
  embedOpenOn: 'Ouvrir sur {provider}',
  thirdParty: 'un tiers',
  gallery: 'Galerie',
  before: 'Avant',
  after: 'Après',
  compareShow: 'Afficher',
  partners: 'Partenaires',
  links: 'Liens',
  thisPage: '{label} (cette page)',
  customerReviews: 'Avis de clients',
  language: 'Langue',
  included: 'Inclus',
  notIncluded: 'Non inclus',
  recommended: 'recommandé',
  skipToContent: 'Passer au contenu',
  homeNamed: '{label}, accueil',
  posts: 'Articles',
  noPosts: 'Aucun article pour l’instant.',
  byline: 'Par {names}',
  updated: 'Mis à jour le',
  legalChanged:
    'Ce document a changé depuis sa dernière révision. Considérez-le comme une ébauche jusqu’à ce qu’il soit révisé de nouveau.',
  legalUnreviewed:
    'Ce document a été généré à partir de la configuration de ce site et n’a pas été révisé par une personne. C’est un point de départ, pas un avis juridique.',
  legalLastReviewed: 'Dernière révision le {reviewedOn}.',
  consentCategoryAnalytics: 'de statistiques',
  consentCategoryMarketing: 'de marketing',
  consentCategoryPreferences: 'de préférences',
  consentCategoryNecessary: 'nécessaires',
};

/**
 * The global the integration sets, through an SSR-injected script, to `site.defaultLocale`. A global
 * rather than a virtual module so a component renders in a container test with nothing to mock (and
 * then reads English, exactly as before this existed).
 */
export const DEFAULT_LOCALE_GLOBAL = '__vitopsDefaultLocale';

/** The page's locale: Astro i18n's `currentLocale`, else `site.defaultLocale`, else `en`. */
export function pageLocale(astro: { currentLocale?: string | undefined }): string {
  const fallback = (globalThis as Record<string, unknown>)[DEFAULT_LOCALE_GLOBAL];
  return astro.currentLocale || (typeof fallback === 'string' && fallback) || 'en';
}

/** A default string in `locale` (`fr-CA` uses French), with `{name}` placeholders filled. */
export function ui(locale: string, key: UiKey, vars?: Record<string, string | number>): string {
  const catalog: Record<UiKey, string> = locale.toLowerCase().startsWith('fr') ? uiFr : uiEn;
  const text = catalog[key];
  return vars
    ? text.replace(/\{(\w+)\}/g, (w, n: string) => (n in vars ? String(vars[n]) : w))
    : text;
}
