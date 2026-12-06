/**
 * Terms of use — Quebec, in French.
 *
 * French twin of `terms.qc.ts`: it must change with it. Same sections, same
 * conditionals, same facts; only the prose is translated. See the English file
 * for why the Quebec terms name the civil-law carve-outs (Civil Code of Québec,
 * art. 1474; Consumer Protection Act) instead of a bare "fullest extent" clause.
 */
import type { PolicyVars } from '../derive.ts';
import { de } from '../phrases.ts';
import { bullets, QC_REVIEW_NOTICE_FR, REVIEW_NOTICE_FR, updatedLine } from './shared.ts';

export function termsQcFr(v: PolicyVars): string {
  return `# Conditions d’utilisation
${updatedLine(v.termsLastUpdated, 'fr')}
${REVIEW_NOTICE_FR}
${QC_REVIEW_NOTICE_FR}

Les présentes conditions régissent votre utilisation de ${v.url || 'ce site Web'} (le « Site »), exploité par ${v.businessName} (« nous »). En utilisant le Site, vous les acceptez. Si vous ne les acceptez pas, veuillez ne pas utiliser le Site.

Nous pouvons réviser les présentes conditions. La version publiée sur le Site est celle qui s’applique, et le fait d’utiliser le Site après une révision signifie que vous l’acceptez.

## Utilisation du Site

Vous pouvez utiliser le Site uniquement à des fins licites. Vous vous engagez à ne pas :

${bullets([
  'utiliser le Site d’une manière qui contrevient à une loi ou à un règlement qui s’applique à vous ou à nous',
  'tenter d’obtenir un accès non autorisé au Site, à ses serveurs ou à tout système qui y est connecté',
  'nuire au Site ou en perturber le fonctionnement, notamment en y introduisant du code malveillant',
  'recueillir ou moissonner des renseignements personnels sur les autres visiteurs',
  'copier, redistribuer ou revendre toute partie du Site, sauf dans la mesure permise par les présentes conditions',
])}

Nous pouvons suspendre ou restreindre l’accès au Site, en tout ou en partie, en tout temps.

## Propriété intellectuelle

Sauf indication contraire, le contenu du Site — ses textes, éléments graphiques, logos et sa mise en page — nous appartient ou est utilisé sous licence, et est protégé par le droit d’auteur et d’autres lois. Vous pouvez consulter, télécharger et imprimer le contenu pour votre usage personnel et non commercial. Toute autre utilisation exige notre autorisation écrite préalable.

## Information présentée sur le Site

Nous prenons des précautions raisonnables pour que le Site soit exact et à jour, mais nous ne garantissons pas que son contenu est complet ou à jour. Il est fourni à titre d’information générale et ne constitue pas un conseil adapté à votre situation particulière.

## Autres sites Web et services

Le Site peut contenir des liens vers des sites Web et des services exploités par des tiers, ou en dépendre. Nous n’exerçons aucun contrôle sur eux et ne sommes pas responsables de leur contenu, de leur disponibilité ni de leurs pratiques. Un lien ne constitue pas une approbation.

## Garantie et responsabilité

Le Site est fourni « tel quel » et « selon sa disponibilité ». Sous réserve du paragraphe suivant, nous ne garantissons pas qu’il sera ininterrompu, sécuritaire ou exempt d’erreurs, et nous ne sommes pas responsables des dommages indirects ou consécutifs découlant de votre utilisation du Site.

**Aucune disposition des présentes conditions n’exclut ni ne limite notre responsabilité pour notre faute intentionnelle ou lourde, pour un préjudice corporel ou moral, ni pour toute autre chose que le droit du Québec ne nous permet pas d’exclure ou de limiter.** Si vous êtes un consommateur, aucune disposition des présentes conditions ne vous prive des droits et recours que vous confère la Loi sur la protection du consommateur.

## Renseignements personnels

La façon dont nous traitons les renseignements personnels est décrite dans notre Politique de confidentialité, qui fait partie des présentes conditions.

## Droit applicable

Les présentes conditions sont régies par les lois ${governingLaw(v)}. Tout litige découlant de celles-ci ou de votre utilisation du Site relève de la compétence des tribunaux de ce ressort, sous réserve de toute règle impérative qui vous donne le droit d’intenter une procédure ailleurs.

## Nous joindre

Les questions au sujet des présentes conditions peuvent être envoyées à ${v.mailingAddress}.
`;
}

/**
 * `governingLaw()` in `terms.qc.ts`, in French: the phrase after "les lois", with
 * `de` contracted onto it. Falls back to Quebec, as the English does.
 */
function governingLaw(v: PolicyVars): string {
  if (v.governingLaw) return de(v.governingLaw);
  const province = v.governingProvince ?? 'le Québec';
  return `${de(province)} et les lois fédérales du Canada qui s’y appliquent`;
}
