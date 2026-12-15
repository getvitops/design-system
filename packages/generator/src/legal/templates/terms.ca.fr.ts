/**
 * Terms of service — Canada, in French.
 *
 * French twin of `terms.ca.ts`: it must change with it. Same sections, same
 * conditionals, same facts; only the prose is translated, so the French document
 * asserts exactly what the English one does for the same config. See the English
 * file for why these are generic website terms and what they deliberately omit.
 */
import type { PolicyVars } from '../derive.ts';
import { de } from '../phrases.ts';
import { bullets, REVIEW_NOTICE_FR, updatedLine } from './shared.ts';

export function termsCaFr(v: PolicyVars): string {
  return `# Conditions d’utilisation
${updatedLine(v.termsLastUpdated, 'fr')}
${REVIEW_NOTICE_FR}

Les présentes conditions régissent votre utilisation de ${v.url} (le « Site »), exploité par ${v.businessName} (« nous »). En accédant au Site ou en l’utilisant, vous acceptez les présentes conditions. Si vous ne les acceptez pas, veuillez ne pas utiliser le Site.

Nous pouvons modifier les présentes conditions à l’occasion. La version publiée sur le Site est celle qui s’applique, et le fait de continuer à utiliser le Site après une modification signifie que vous acceptez les conditions révisées.

## Utilisation du Site

Vous pouvez utiliser le Site à des fins licites seulement. Vous vous engagez à ne pas :

${bullets([
  'utiliser le Site d’une manière qui contrevient à une loi ou à un règlement applicable',
  'tenter d’obtenir un accès non autorisé au Site, à ses serveurs ou à tout système qui y est connecté',
  'entraver ou perturber le fonctionnement du Site, notamment en y introduisant du code malveillant',
  'recueillir ou moissonner des renseignements sur les autres utilisateurs du Site',
  'reproduire, copier ou revendre toute partie du Site, sauf dans la mesure permise par les présentes conditions',
])}

Nous pouvons suspendre ou retirer l’accès au Site, en tout ou en partie, en tout temps et sans préavis.

## Propriété intellectuelle

Sauf indication contraire, le contenu du Site — notamment les textes, les éléments graphiques, les logos et la mise en page — nous appartient ou fait l’objet d’une licence en notre faveur, et est protégé par le droit d’auteur et les autres lois sur la propriété intellectuelle. Vous pouvez consulter, télécharger et imprimer le contenu du Site pour votre usage personnel et non commercial. Toute autre utilisation exige notre autorisation écrite préalable.

## Exactitude de l’information

Nous prenons des précautions raisonnables pour que le Site soit exact et à jour, mais nous ne déclarons ni ne garantissons que son contenu est complet, exact ou à jour. Le contenu du Site est fourni à titre informatif seulement et ne doit pas être considéré comme un conseil adapté à votre situation particulière.

## Liens et services de tiers

Le Site peut contenir des liens vers des sites Web et des services exploités par des tiers, ou en dépendre. Nous n’exerçons aucun contrôle sur ces sites et services et ne sommes pas responsables de leur contenu, de leur disponibilité ni de leurs pratiques. Un lien ne constitue pas une approbation.

## Exclusion de garanties

**Le Site est fourni « tel quel » et « selon sa disponibilité », sans garantie d’aucune sorte, expresse ou implicite.** Dans toute la mesure permise par la loi, nous déclinons toute garantie, y compris les garanties implicites de qualité marchande, d’adaptation à un usage particulier et d’absence de contrefaçon. Nous ne garantissons pas que le Site sera ininterrompu, sécuritaire ou exempt d’erreurs.

## Limitation de responsabilité

**Dans toute la mesure permise par la loi, nous ne serons pas responsables des dommages indirects, accessoires, spéciaux, consécutifs ou punitifs, ni de toute perte de profits, de revenus, de données ou d’achalandage, découlant de votre utilisation du Site ou s’y rapportant** — que la réclamation soit fondée sur un contrat, sur la responsabilité délictuelle ou sur tout autre fondement juridique, et que nous ayons été informés ou non de la possibilité de tels dommages.

Aucune disposition des présentes conditions n’exclut ni ne limite une responsabilité qui ne peut être exclue ou limitée en vertu de la loi applicable.

## Confidentialité

Notre traitement des renseignements personnels est décrit dans notre Politique de confidentialité, qui fait partie des présentes conditions.

## Droit applicable

Les présentes conditions sont régies par les lois ${governingLaw(v)}. Vous acceptez la compétence exclusive des tribunaux de ce ressort pour tout litige découlant des présentes conditions ou du Site, ou s’y rapportant.

## Nous joindre

Pour toute question au sujet des présentes conditions, veuillez communiquer avec nous à ${v.mailingAddress}.
`;
}

/**
 * `governingLaw()` in `terms.ca.ts`, in French. Returns the phrase that reads
 * after "les lois", with `de` contracted onto it ("de l’Ontario et les lois
 * fédérales du Canada…"), because French cannot leave the preposition to the
 * template when the noun carries its own article.
 */
function governingLaw(v: PolicyVars): string {
  if (v.governingLaw) return de(v.governingLaw);
  return v.governingProvince
    ? `${de(v.governingProvince)} et les lois fédérales ${de(v.governingCountry)} qui s’y appliquent`
    : de(v.governingCountry);
}
