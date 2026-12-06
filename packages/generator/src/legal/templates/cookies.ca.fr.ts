/**
 * Cookie notice — Canada, in French.
 *
 * French twin of `cookies.ca.ts`: it must change with it, and so must the shared
 * sections exported here (`providersSectionFr`, `categoriesSectionFr`), which
 * `cookies.qc.fr.ts` reuses the way `cookies.qc.ts` reuses the English ones.
 * Same sections, same conditionals, same facts; only the prose is translated.
 */
import { list, type PolicyVars } from '../derive.ts';
import { bullets, REVIEW_NOTICE_FR, updatedLine, urlLink } from './shared.ts';

export function cookiesCaFr(v: PolicyVars): string {
  return `# Avis sur les témoins
${updatedLine(v.cookiesLastUpdated, 'fr')}
${REVIEW_NOTICE_FR}

Le présent avis explique comment les témoins et les technologies similaires sont utilisés par ${v.businessName} sur ${v.url} (le « Site »). Il complète notre Politique de confidentialité.

## Qu’est-ce qu’un témoin?

Un témoin est un petit fichier texte qu’un site Web demande à votre navigateur de conserver. Les témoins permettent à un site de se souvenir de certaines choses d’une page à l’autre et d’une visite à l’autre — par exemple, que vous avez déjà fermé un message. Des technologies similaires, comme le stockage local, jouent sensiblement le même rôle.

## Nos utilisations des témoins

Nous utilisons des témoins pour :

${bullets(v.cookiePurposes)}

Les témoins utilisés sur le Site peuvent enregistrer :

${bullets(v.cookieTracked)}

${providersSectionFr(v)}${categoriesSectionFr(v)}
## Vos choix

${bullets(v.cookieOptOutOptions)}

La plupart des navigateurs vous permettent de voir les témoins conservés, de les supprimer un à un ou tous à la fois, et de les bloquer entièrement. Le blocage de tous les témoins empêchera certaines parties du Site de fonctionner comme prévu.

## Nous joindre

Pour toute question au sujet de notre utilisation des témoins, veuillez communiquer avec nous à ${v.mailingAddress}.
`;
}

/**
 * `providersSection()` in `cookies.ca.ts`, in French: the same three outcomes
 * (no third-party cookies, with or without first-party ones; or a list of the
 * providers that set them), with French number agreement for the cookieless
 * providers in place of the English `does`/`do` and `its`/`their`.
 */
export function providersSectionFr(v: PolicyVars): string {
  const setting = v.processors.filter((p) => p.cookies?.length);
  const cookieless = v.processors.filter((p) => p.cookies?.length === 0);
  const own = v.firstPartyCookies;

  const ownSection = own.length
    ? `\n### Témoins que nous déposons nous-mêmes\n\n${bullets(
        own.map((c) => `\`${c.name}\` — ${c.purpose}. Conservé pendant ${c.retention}.`),
      )}\n`
    : '';

  if (setting.length === 0) {
    const one = cookieless.length === 1;
    const named = cookieless.length
      ? ` ${one ? 'Le service tiers' : 'Les services tiers'} que nous utilisons sur le Site — ${list(
          cookieless.map((p) => p.name),
          'fr',
        )} — ${one ? 'ne dépose' : 'ne déposent'} pas de témoins qui ${one ? 'lui' : 'leur'} sont propres.`
      : '';
    const none = own.length
      ? `Hormis les témoins strictement nécessaires pour servir et sécuriser le Site, aucun tiers ne dépose de témoins par l’intermédiaire du Site.${named}`
      : `Hormis les témoins strictement nécessaires pour servir et sécuriser le Site, nous ne déposons pas de témoins.${named}`;
    return `## Témoins déposés sur le Site

${none}
${ownSection}`;
  }

  return `## Témoins déposés sur le Site

${bullets(
  setting.map(
    (p) =>
      // Cookie names in code spans, as in the English: bare `_ga, _gid` would read as emphasis.
      `**${p.name}** (${p.purpose}) — ${(p.cookies ?? []).map((c) => `\`${c}\``).join(', ')}${
        p.privacyUrl ? `. Politique de confidentialité : ${urlLink(p.privacyUrl)}` : ''
      }`,
  ),
)}
${
  cookieless.length
    ? `\nNous utilisons aussi ${list(
        cookieless.map((p) => p.name),
        'fr',
      )}, qui ${cookieless.length === 1 ? 'ne dépose' : 'ne déposent'} pas de témoins qui ${
        cookieless.length === 1 ? 'lui' : 'leur'
      } sont propres.\n`
    : ''
}${ownSection}`;
}

/** `categoriesSection()` in `cookies.ca.ts`, in French. Only when a consent tool offers categories. */
export function categoriesSectionFr(v: PolicyVars): string {
  if (v.consentModel === 'none' || v.cookieCategories.length === 0) return '';
  return `
## Catégories de témoins

Nos paramètres de consentement regroupent les témoins dans les catégories suivantes, que vous pouvez accepter ou refuser${
    v.consentModel === 'opt-in'
      ? ' avant que tout témoin non essentiel soit déposé'
      : ' en tout temps après votre première visite'
  } :

${bullets(v.cookieCategories)}
`;
}
