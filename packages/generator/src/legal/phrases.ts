/**
 * The noun phrases `derivePolicyVars()` assembles into a policy's lists, in each language a legal
 * document can be rendered in.
 *
 * These are not sentences a template owns: they are the fragments `derive.ts` selects from config
 * facts ("a form asks for an e-mail" → "your e-mail address"). Keeping both languages in one table
 * keyed by the same names means a fact added in English without its French twin is a type error
 * (`Record<keyof typeof en, …>`), not a French policy that silently lists an English bullet.
 *
 * French: Canadian usage (« courriel », « témoin »), written to read inside the French templates'
 * frames ("Nous recueillons : …"). Not reviewed by counsel or a translator; the French documents
 * carry a banner saying so.
 */

export type LegalLocale = 'en' | 'fr';

/** Every language the legal templates are written in. */
export const LEGAL_LOCALES: readonly LegalLocale[] = ['en', 'fr'];

/** `fr-CA` → `fr`; anything that is not French renders in English. */
export function legalLocale(locale: string | undefined): LegalLocale {
  return locale?.toLowerCase().startsWith('fr') ? 'fr' : 'en';
}

const en = {
  we: 'we',
  byMailAt: ', or by mail at ',
  and: 'and',
  year: (n: number) => `${n} year${n === 1 ? '' : 's'}`,
  day: (n: number) => `${n} day${n === 1 ? '' : 's'}`,

  field: {
    email: 'your e-mail address',
    tel: 'your telephone number',
    url: 'any website address you provide',
    date: 'any dates you provide',
    file: 'any files or documents you upload',
    textarea: 'the content of the messages you send us',
    number: 'any numeric details you provide',
    password: 'account credentials',
    choice: 'your answers to the questions we ask',
    name: 'your name',
    company: 'your company or organization name',
    address: 'your mailing address',
    other: 'the other details you enter in our forms',
  },

  collect: {
    correspond: 'contact us through e-mail, telephone, mail or other correspondence',
    forms: 'submit one of the forms on our Site',
    service: 'register for a service we provide',
    newsletter: 'register to receive our newsletter',
  },
  pii: {
    fullName: 'your full name',
    contact: 'contact information, such as your address, telephone number, or e-mail address',
    other: 'any other personal information that you choose to submit to us',
  },
  tech: {
    domain: 'your domain name',
    ip: 'your numerical IP address',
    pages: 'the pages you view and the files you request',
    browser: 'the type of browser and operating system you use',
    referrer: 'the address of the site that referred you',
    replay:
      'a recording of how you interacted with a page, including mouse movement, scrolling and clicks',
  },
  techPurpose: {
    performance: 'measure the performance of our Site',
    difficulty: 'see where visitors encounter difficulty using our Site',
    abuse: 'protect our Site and its forms from automated abuse',
    understand: 'better understand how visitors use our Site',
    improve: 'improve our Site to better meet your needs',
  },
  cookieTracked: {
    ip: 'your IP address',
    browser: 'the type of web browser and operating system used',
    pages: 'the pages of the Site visited',
    display: 'display settings you have chosen, such as light or dark appearance',
    campaign: 'which advertisement or campaign brought you to our Site',
    variant: 'which version of a page you were shown',
    replay: 'how you moved through and interacted with a page',
  },
  cookiePurpose: {
    function: 'keep the Site functioning as you move between pages',
    analytics: 'understand how our Site is used, in aggregate',
    display: 'remember display settings you choose, between visits',
    attribution:
      'attribute an enquiry to the advertisement that brought you here, for up to 90 days',
    session: 'recognise a returning visit as part of the same session',
    variant: 'keep you on a consistent version of the Site between visits',
    bots: 'distinguish visitors from automated traffic',
  },
  cookieToolOptIn:
    'You may also choose which categories of cookies to allow using the consent banner, which appears when something on the Site first needs your permission, and you may change that choice at any time.',
  cookieToolOptOut:
    'You may also withdraw your consent to non-essential cookies at any time using the consent controls on our Site.',
  use: {
    inquiries: 'respond to your inquiries',
    supply: 'supply you with requested products or services',
    route: 'route your message to the appropriate person in our organization',
    marketing: 'measure the effectiveness of our marketing',
    promo: 'send you informational or promotional communication',
    consented: 'carry out other purposes that are disclosed to you and to which you consent',
    law: 'carry out any other purpose permitted or required by law',
  },
  refuseCookies:
    'You may configure your browser to refuse cookies, though parts of our Site may not function as intended.',
  optOutAt: (name: string, url: string) => `You may opt out of ${name} directly at ${url}.`,
  unsubscribe:
    'You may unsubscribe from any commercial e-mail we send using the "unsubscribe" link in that e-mail.',
  tracking: {
    replay: 'session recording of how you interact with a page',
    attribution: 'advertising attribution (the `_ac` cookie described in our Cookie Notice)',
    ads: (platform: string) => `${platform} advertising measurement`,
  },
  acCookie: {
    purpose:
      'records the advertisement or campaign you arrived from, so an enquiry can be attributed to it',
    retention: '90 days',
  },
  defaultCountry: 'Canada',
  jurisdiction: { ca: 'Canada', qc: 'Quebec' },
  provinces: {
    AB: 'Alberta',
    BC: 'British Columbia',
    MB: 'Manitoba',
    NB: 'New Brunswick',
    NL: 'Newfoundland and Labrador',
    NS: 'Nova Scotia',
    NT: 'Northwest Territories',
    NU: 'Nunavut',
    ON: 'Ontario',
    PE: 'Prince Edward Island',
    QC: 'Quebec',
    SK: 'Saskatchewan',
    YT: 'Yukon',
  } as Record<string, string>,
};

export type PolicyPhrases = typeof en;

const fr: PolicyPhrases = {
  we: 'nous',
  byMailAt: ', ou par la poste à l’adresse suivante : ',
  and: 'et',
  year: (n: number) => `${n} an${n === 1 ? '' : 's'}`,
  day: (n: number) => `${n} jour${n === 1 ? '' : 's'}`,

  field: {
    email: 'votre adresse courriel',
    tel: 'votre numéro de téléphone',
    url: 'toute adresse de site Web que vous fournissez',
    date: 'toute date que vous fournissez',
    file: 'tout fichier ou document que vous téléversez',
    textarea: 'le contenu des messages que vous nous envoyez',
    number: 'tout renseignement numérique que vous fournissez',
    password: 'vos identifiants de compte',
    choice: 'vos réponses aux questions que nous posons',
    name: 'votre nom',
    company: 'le nom de votre entreprise ou organisation',
    address: 'votre adresse postale',
    other: 'les autres renseignements que vous saisissez dans nos formulaires',
  },

  collect: {
    correspond:
      'communiquez avec nous par courriel, par téléphone, par la poste ou par toute autre correspondance',
    forms: 'remplissez l’un des formulaires de notre Site',
    service: 'vous inscrivez à un service que nous offrons',
    newsletter: 'vous inscrivez pour recevoir notre infolettre',
  },
  pii: {
    fullName: 'votre nom complet',
    contact:
      'vos coordonnées, comme votre adresse, votre numéro de téléphone ou votre adresse courriel',
    other: 'tout autre renseignement personnel que vous choisissez de nous transmettre',
  },
  tech: {
    domain: 'votre nom de domaine',
    ip: 'votre adresse IP',
    pages: 'les pages que vous consultez et les fichiers que vous demandez',
    browser: 'le type de navigateur et de système d’exploitation que vous utilisez',
    referrer: 'l’adresse du site qui vous a dirigé vers nous',
    replay:
      'un enregistrement de votre interaction avec une page, y compris les mouvements de la souris, le défilement et les clics',
  },
  techPurpose: {
    performance: 'mesurer la performance de notre Site',
    difficulty: 'repérer les endroits où les visiteurs éprouvent des difficultés sur notre Site',
    abuse: 'protéger notre Site et ses formulaires contre les abus automatisés',
    understand: 'mieux comprendre comment les visiteurs utilisent notre Site',
    improve: 'améliorer notre Site pour mieux répondre à vos besoins',
  },
  cookieTracked: {
    ip: 'votre adresse IP',
    browser: 'le type de navigateur et de système d’exploitation utilisé',
    pages: 'les pages du Site consultées',
    display: 'les paramètres d’affichage que vous avez choisis, comme l’apparence claire ou sombre',
    campaign: 'la publicité ou la campagne qui vous a amené sur notre Site',
    variant: 'la version d’une page qui vous a été présentée',
    replay: 'la façon dont vous avez parcouru une page et interagi avec elle',
  },
  cookiePurpose: {
    function: 'assurer le fonctionnement du Site lorsque vous passez d’une page à l’autre',
    analytics: 'comprendre de façon globale comment notre Site est utilisé',
    display: 'retenir d’une visite à l’autre les paramètres d’affichage que vous choisissez',
    attribution:
      'attribuer une demande à la publicité qui vous a amené ici, pendant au plus 90 jours',
    session: 'reconnaître une visite de retour comme faisant partie de la même session',
    variant: 'vous présenter la même version du Site d’une visite à l’autre',
    bots: 'distinguer les visiteurs du trafic automatisé',
  },
  cookieToolOptIn:
    'Vous pouvez aussi choisir les catégories de témoins à autoriser au moyen de la bannière de consentement, qui s’affiche lorsqu’un élément du Site a besoin de votre permission pour la première fois, et modifier ce choix en tout temps.',
  cookieToolOptOut:
    'Vous pouvez aussi retirer en tout temps votre consentement aux témoins non essentiels au moyen des paramètres de consentement de notre Site.',
  use: {
    inquiries: 'répondre à vos demandes',
    supply: 'vous fournir les produits ou services demandés',
    route: 'acheminer votre message à la bonne personne au sein de notre organisation',
    marketing: 'mesurer l’efficacité de notre marketing',
    promo: 'vous envoyer des communications informatives ou promotionnelles',
    consented: 'réaliser d’autres fins qui vous sont communiquées et auxquelles vous consentez',
    law: 'réaliser toute autre fin permise ou exigée par la loi',
  },
  refuseCookies:
    'Vous pouvez configurer votre navigateur pour refuser les témoins, mais certaines parties de notre Site pourraient alors ne pas fonctionner comme prévu.',
  optOutAt: (name: string, url: string) =>
    `Vous pouvez refuser ${name} directement à l’adresse ${url}.`,
  unsubscribe:
    'Vous pouvez vous désabonner de tout message électronique commercial que nous envoyons au moyen du lien « Se désabonner » qu’il contient.',
  tracking: {
    replay: 'l’enregistrement de session de votre interaction avec une page',
    attribution:
      'l’attribution publicitaire (le témoin `_ac` décrit dans notre Avis sur les témoins)',
    ads: (platform: string) => `la mesure publicitaire de ${platform}`,
  },
  acCookie: {
    purpose:
      'enregistre la publicité ou la campagne d’où vous provenez, afin qu’une demande puisse lui être attribuée',
    retention: '90 jours',
  },
  defaultCountry: 'le Canada',
  jurisdiction: { ca: 'Canada', qc: 'Québec' },
  provinces: {
    AB: 'l’Alberta',
    BC: 'la Colombie-Britannique',
    MB: 'le Manitoba',
    NB: 'le Nouveau-Brunswick',
    NL: 'Terre-Neuve-et-Labrador',
    NS: 'la Nouvelle-Écosse',
    NT: 'les Territoires du Nord-Ouest',
    NU: 'le Nunavut',
    ON: 'l’Ontario',
    PE: 'l’Île-du-Prince-Édouard',
    QC: 'le Québec',
    SK: 'la Saskatchewan',
    YT: 'le Yukon',
  },
};

export const POLICY_PHRASES: Record<LegalLocale, PolicyPhrases> = { en, fr };

/**
 * The provider facts `providers.ts` and `AD_PLATFORMS` state in English (purposes, countries,
 * scopes), in French. A consumer-declared processor's own text is not in this table and passes
 * through as written: a French site that declares processors should write them in French.
 */
const FR_TERMS: Record<string, string> = {
  // Countries, with the article French needs inside a list ("les États-Unis et l’Union européenne").
  'the United States': 'les États-Unis',
  'United States': 'les États-Unis',
  'the European Union': 'l’Union européenne',
  'European Union': 'l’Union européenne',
  Canada: 'le Canada',
  Quebec: 'le Québec',
  Québec: 'le Québec',
  India: 'l’Inde',
  Australia: 'l’Australie',
  Japan: 'le Japon',
  'Saudi Arabia': 'l’Arabie saoudite',
  China: 'la Chine',
  'the Netherlands': 'les Pays-Bas',
  'the United Kingdom': 'le Royaume-Uni',
  Ireland: 'l’Irlande',
  Germany: 'l’Allemagne',
  France: 'la France',
  Singapore: 'Singapour',
  // Purposes, read after "pour" / "à des fins de".
  'website analytics': 'l’analyse d’audience du site Web',
  'tag management': 'la gestion des balises',
  'session replay and heatmaps': 'l’enregistrement de sessions et les cartes de chaleur',
  'bot protection on forms': 'la protection des formulaires contre les robots',
  'website hosting and content delivery': 'l’hébergement du site Web et la diffusion de contenu',
  'website hosting': 'l’hébergement du site Web',
  'CRM and marketing automation': 'la gestion de la relation client et l’automatisation marketing',
  CRM: 'la gestion de la relation client',
  'email newsletters and campaigns': 'les infolettres et campagnes par courriel',
  'storing the email addresses of people who sign up to mailing lists':
    'la conservation des adresses courriel des personnes inscrites à nos listes d’envoi',
  'CRM and field-service management':
    'la gestion de la relation client et des services sur le terrain',
  'advertising measurement and retargeting': 'la mesure publicitaire et le reciblage',
};

/** A provider fact in `locale`; unknown text passes through. */
export function term(text: string, locale: LegalLocale): string {
  return locale === 'fr' ? (FR_TERMS[text] ?? text) : text;
}

/** French `de` + a noun phrase, contracted: `du Canada`, `des États-Unis`, `de l’Ontario`. */
export function de(np: string): string {
  if (/^le /i.test(np)) return `du ${np.slice(3)}`;
  if (/^les /i.test(np)) return `des ${np.slice(4)}`;
  return `de ${np}`;
}

/** French `à` + a noun phrase, contracted: `au Canada`, `aux États-Unis`, `à l’Ontario`. */
export function a(np: string): string {
  if (/^le /i.test(np)) return `au ${np.slice(3)}`;
  if (/^les /i.test(np)) return `aux ${np.slice(4)}`;
  return `à ${np}`;
}
