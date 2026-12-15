/**
 * Privacy policy — Canada (PIPEDA), in Canadian French.
 *
 * The French twin of `privacy.ca.ts` (`privacyCa`) and must change with it: every
 * section, condition and interpolated fact is the same, so a French document
 * asserts exactly what the English one does for the same config. Only the prose is
 * translated. It expects `PolicyVars` derived with locale `'fr'`, whose list fields
 * and provider facts are already French phrases.
 *
 * Like the English, the prose is jurisdiction-specific (it names the Commissariat à
 * la protection de la vie privée du Canada). Do not reuse it for another
 * jurisdiction — add a sibling template instead.
 */
import { list, type PolicyVars } from '../derive.ts';
import { de } from '../phrases.ts';
import { caslSectionFr } from './casl.fr.ts';
import { bullets, REVIEW_NOTICE_FR, updatedLine, urlLink } from './shared.ts';

/**
 * French `de` before a business name: `d’Acme`, `des Entreprises X`, `du Groupe Y`,
 * `de Widgets`. The English has no preposition to agree, so this exists only here.
 */
function deNom(name: string): string {
  if (/^les? /i.test(name)) return de(name);
  return /^[aeiouyàâäéèêëîïôöùûü]/i.test(name) ? `d’${name}` : `de ${name}`;
}

export function privacyCaFr(v: PolicyVars): string {
  return `# Politique de confidentialité
${updatedLine(v.lastUpdated, 'fr')}
${REVIEW_NOTICE_FR}

La présente politique de confidentialité est celle ${deNom(v.businessName)} (l’« Entreprise »). Elle résume les renseignements personnels que nous recueillons ainsi que la façon dont nous les utilisons et les communiquons.

En utilisant notre site Web (le « Site »), vous signifiez votre consentement aux modalités de notre Politique de confidentialité. Si vous n’acceptez pas l’une ou l’autre des modalités de la présente Politique de confidentialité, veuillez ne pas utiliser ce Site ni nous transmettre de renseignements personnels, ou utilisez les outils de préférences que nous mettons à votre disposition pour ajuster vos paramètres. La présente Politique de confidentialité décrit également certains choix dont vous disposez quant à la façon dont nous utilisons vos renseignements personnels.

Nous nous réservons le droit de modifier la présente Politique de confidentialité en tout temps. Toute modification sera reflétée dans la présente Politique de confidentialité sur notre Site. Nous vous suggérons de consulter périodiquement la présente Politique de confidentialité. En continuant d’utiliser le Site après une telle modification, vous acceptez la Politique de confidentialité ainsi révisée.

**Résumé de la Politique de confidentialité.**

${bullets([
  'Renseignements personnels que nous recueillons',
  'Utilisation des renseignements personnels',
  'Communication des renseignements personnels',
  'Vos choix',
])}

## Politique de confidentialité complète

### Renseignements personnels que nous recueillons et façon dont nous les recueillons

Un renseignement personnel est un renseignement concernant une personne identifiable. Nous ne recueillons des renseignements personnels qu’à des fins qu’une personne raisonnable estimerait acceptables dans les circonstances, et seulement à votre connaissance et avec votre consentement, sauf si la loi l’exige ou le permet autrement. L’Entreprise recueille des renseignements personnels lorsque vous les fournissez volontairement au moyen de notre Site ou lorsque vous nous les transmettez par d’autres moyens. Par exemple, nous pouvons recueillir des renseignements personnels lorsque vous :

${bullets(v.collectionReasons)}

Les renseignements personnels que nous pouvons recueillir dépendent du service que vous demandez et peuvent comprendre :

${bullets(v.piiCollected)}

### Collecte de renseignements par des moyens technologiques

Lorsque vous visitez notre Site, nous pouvons recueillir des renseignements que votre navigateur Web nous transmet automatiquement. Ces renseignements peuvent comprendre :

${bullets(v.techInfo)}

Nous utilisons ces renseignements pour :

${bullets(v.techInfoPurposes)}

La quantité de renseignements transmis par votre navigateur Web dépend du navigateur et des paramètres que vous utilisez. Veuillez consulter les instructions de votre navigateur si vous souhaitez en savoir plus sur les renseignements qu’il transmet aux sites Web que vous visitez ou sur la façon de modifier ou de restreindre cette transmission.

L’Entreprise peut utiliser des témoins et d’autres dispositifs semblables sur ce Site pour en améliorer les fonctionnalités. Ces dispositifs peuvent recueillir des renseignements, notamment :

${bullets(v.cookieTracked)}

Nous utilisons ces renseignements pour :

${bullets(v.cookiePurposes)}

Si vous souhaitez désactiver les témoins, consultez le menu d’aide de votre navigateur pour savoir comment procéder.${v.cookieTool ? ` ${v.cookieTool}` : ''}

### Utilisation et communication des renseignements personnels par l’Entreprise

Les renseignements personnels que nous recueillons peuvent être utilisés par l’Entreprise aux fins pour lesquelles ils ont été recueillis, comme le prévoit la présente Politique de confidentialité, ou à d’autres fins qui vous sont communiquées et auxquelles vous consentez.

Par exemple, nous pouvons utiliser vos renseignements personnels pour :

${bullets(v.usePurposes)}

${providersSection(v)}

L’Entreprise se réserve le droit de transférer des renseignements personnels dans l’éventualité d’une fusion avec un tiers ou d’une acquisition par un tiers. Nous pouvons également communiquer vos renseignements personnels à toute autre fin exigée ou permise par la loi, ou à laquelle vous consentez.

### Vos choix

${bullets(v.optOutOptions)}
${caslSectionFr(v)}
### Protection des renseignements personnels

La sécurité de vos renseignements personnels est importante pour nous. Nous protégeons les renseignements personnels dont nous avons la garde au moyen de mesures de sécurité appropriées contre la perte, le vol, ainsi que l’accès, la communication, la copie, l’utilisation ou la modification non autorisés. Ces mesures comprennent des mesures physiques (comme des classeurs verrouillés), des mesures organisationnelles (comme la formation des employés et l’accès restreint) et des mesures technologiques (comme le chiffrement et les mots de passe). Les personnes de notre organisation qui en ont besoin pour réaliser les fins décrites dans la présente Politique de confidentialité, ou d’autres fins permises ou exigées par la loi, peuvent avoir accès aux renseignements personnels. Les renseignements personnels que nous recueillons sont conservés avec la source des renseignements, à ${v.url}.

Nous ne conservons les renseignements personnels que nous recueillons que le temps nécessaire aux fins pour lesquelles ils ont été recueillis ou pour satisfaire aux exigences légales. Nous détruisons les renseignements personnels lorsqu’ils ne sont plus nécessaires à ces fins.${v.retention ? ` En général, nous conservons les renseignements personnels pendant ${v.retention}.` : ''}${v.leadRetention ? ` Les renseignements que vous nous transmettez au moyen d’un formulaire de ce site Web sont conservés dans nos dossiers pendant ${v.leadRetention}, puis supprimés.` : ''}

Il est important de comprendre qu’aucune mesure de sécurité n’est absolue. Nous ne pouvons garantir la sécurité des renseignements que vous nous transmettez.
${transferSection(v)}
### Accès à vos renseignements personnels et rectification

Vous avez le droit d’accéder à vos renseignements personnels et d’en demander la rectification si vous croyez qu’ils sont inexacts. Si vous nous avez transmis des renseignements personnels et souhaitez y avoir accès ou les faire rectifier, veuillez communiquer avec nous au moyen des coordonnées fournies ci-dessous. Nous pourrions vous demander de confirmer votre identité avant de vous donner accès à vos renseignements personnels.

### Pour nous joindre

Pour toute question concernant la présente Politique de confidentialité, pour déposer une plainte, ou pour accéder à vos renseignements ou les faire rectifier, veuillez communiquer avec notre responsable de la protection des renseignements personnels à l’adresse ${v.mailingAddress}. Si vous n’êtes pas satisfait de notre réponse à vos préoccupations en matière de protection de la vie privée, vous pouvez communiquer avec le Commissariat à la protection de la vie privée du Canada à www.priv.gc.ca ou au 1-800-282-1376.
`;
}

/** Twin of `providersSection` in `privacy.ca.ts`; see the reasoning there. */
function providersSection(v: PolicyVars): string {
  if (v.processors.length === 0)
    return 'Nous ne transférons pas de renseignements personnels à des fournisseurs de services tiers.';
  return `Nous pouvons transférer des renseignements personnels à des fournisseurs de services tiers qui nous aident à réaliser ces fins. Lorsque nous transférons des renseignements personnels à des fournisseurs de services, nous exigeons qu’ils protègent ces renseignements d’une manière conforme à nos pratiques en matière de protection de la vie privée et aux lois applicables en la matière. Ces fournisseurs de services sont :

${bullets(
  v.processors.map(
    (p) =>
      `${p.name}, pour ${p.purpose}${p.privacyUrl ? ` (politique de confidentialité : ${urlLink(p.privacyUrl)})` : ''}`,
  ),
)}

Nous demeurons responsables des renseignements personnels qui sont en la possession de nos fournisseurs de services.`;
}

/**
 * Twin of `transferSection` in `privacy.ca.ts`: omitted when nothing leaves the
 * country, storage and legal reach as two clauses, one shared closer.
 */
function transferSection(v: PolicyVars): string {
  const clauses = [storageClause(v), operatorClause(v)].filter(Boolean);
  if (clauses.length === 0) return '';
  return `
### Nous pouvons transférer des renseignements personnels vers d’autres pays

${clauses.join('\n\n')}

Par conséquent, ces renseignements peuvent faire l’objet de demandes d’accès de la part des gouvernements, des tribunaux ou des organismes d’application de la loi de ces territoires, conformément aux lois qui y sont en vigueur.
`;
}

/**
 * Where the information rests. A scoped location gets its own sentence, as in the
 * English. `jurisdictionCountry` is a bare masculine name ("Canada"), so it takes
 * `du` / `au`.
 */
function storageClause(v: PolicyVars): string {
  const jc = v.jurisdictionCountry;
  const scoped = list(
    v.scopedStorage.map((s) => `${s.country}, pour ce qui est ${de(s.scope)}`),
    'fr',
  );
  if (v.storageCountries)
    return `Une partie ou la totalité des renseignements personnels que nous recueillons peuvent être stockés ou traités dans des territoires situés à l’extérieur du ${jc}, notamment ${v.storageCountries}.${
      scoped
        ? ` Certaines catégories de renseignements personnels sont conservées à l’extérieur du ${jc} même lorsque les autres ne le sont pas : ${scoped}.`
        : ''
    }`;
  if (scoped)
    return `Certaines catégories des renseignements personnels que nous recueillons sont stockées ou traitées à l’extérieur du ${jc} : ${scoped}.`;
  return '';
}

/** The Azure-in-Canada case: the information never moves, and foreign law still reaches it. */
function operatorClause(v: PolicyVars): string {
  if (!v.operatorCountries) return '';
  const jc = v.jurisdictionCountry;
  return `Certains des fournisseurs de services auxquels nous faisons appel sont établis dans des territoires situés à l’extérieur du ${jc}, ou contrôlés à partir de tels territoires, notamment ${v.operatorCountries}. Les renseignements personnels que ces fournisseurs traitent pour notre compte peuvent être assujettis aux lois de ces territoires, même lorsqu’ils sont stockés au ${jc}.`;
}
