/**
 * Cookie notice — Quebec, in French.
 *
 * French twin of `cookies.qc.ts`: it must change with it. Same sections, same
 * conditionals, same facts; only the prose is translated. The shared "which
 * cookies, from whom" blocks come from `cookies.ca.fr.ts`, as the English ones
 * come from `cookies.ca.ts`; the section 8.1 frame (technologies that can
 * identify, locate or profile) is Quebec's own.
 */
import type { PolicyVars } from '../derive.ts';
import { categoriesSectionFr, providersSectionFr } from './cookies.ca.fr.ts';
import { bullets, QC_REVIEW_NOTICE_FR, REVIEW_NOTICE_FR, updatedLine } from './shared.ts';

export function cookiesQcFr(v: PolicyVars): string {
  return `# Avis sur les témoins
${updatedLine(v.cookiesLastUpdated, 'fr')}
${REVIEW_NOTICE_FR}
${QC_REVIEW_NOTICE_FR}

Le présent avis explique comment les témoins et les technologies similaires sont utilisés par ${v.businessName} sur ${v.url || 'ce site Web'} (le « Site »). Il complète notre Politique de confidentialité, qui énonce les droits que vous confère la Loi sur la protection des renseignements personnels dans le secteur privé.

## Qu’est-ce qu’un témoin?

Un témoin est un petit fichier texte qu’un site Web demande à votre navigateur de conserver. Les témoins permettent à un site de se souvenir de certaines choses d’une page à l’autre et d’une visite à l’autre. Des technologies similaires, comme le stockage local, jouent le même rôle.

## Nos utilisations des témoins

Nous utilisons des témoins pour :

${bullets(v.cookiePurposes)}

Ils peuvent enregistrer :

${bullets(v.cookieTracked)}

${consentSection(v)}${providersSectionFr(v)}${categoriesSectionFr(v)}
## Vos choix

${bullets(v.cookieOptOutOptions)}

La plupart des navigateurs vous permettent de voir les témoins conservés, de les supprimer un à un ou tous à la fois, et de les bloquer. Le blocage de tous les témoins empêchera certaines parties du Site de fonctionner comme prévu.

## Nous joindre

Les questions au sujet des témoins, ou toute demande concernant vos renseignements personnels, peuvent être envoyées à ${v.mailingAddress}. Si notre réponse ne vous satisfait pas, vous pouvez vous adresser à la Commission d’accès à l’information du Québec (www.cai.gouv.qc.ca).
`;
}

/**
 * `consentSection()` in `cookies.qc.ts`, in French: only when something on the
 * Site can actually identify or profile a visitor.
 */
function consentSection(v: PolicyVars): string {
  if (v.trackingTechnologies.length === 0) return '';
  const assurance =
    v.consentModel === 'opt-in'
      ? 'Ces technologies ne sont pas activées tant que vous n’avez pas choisi de les autoriser au moyen des paramètres de consentement du Site. Vous pouvez modifier votre choix en tout temps.'
      : v.consentModel === 'opt-out'
        ? 'Vous pouvez les désactiver en tout temps au moyen des paramètres de consentement du Site.'
        : 'Vous pouvez les bloquer au moyen des paramètres de votre navigateur.';
  return `## Technologies permettant de vous identifier, de vous localiser ou d’effectuer un profilage

Certaines technologies utilisées sur le Site peuvent vous identifier, ou recueillir des renseignements sur votre comportement afin d’établir votre profil :

${bullets(v.trackingTechnologies)}

${assurance}

`;
}
