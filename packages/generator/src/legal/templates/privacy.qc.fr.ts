/**
 * Privacy policy — Quebec (Act respecting the protection of personal information
 * in the private sector, as amended by Law 25), in Canadian French.
 *
 * The French twin of `privacy.qc.ts` (`privacyQc`) and must change with it: every
 * section, condition and interpolated fact is the same, so a French document
 * asserts exactly what the English one does for the same config. Only the prose is
 * translated. It expects `PolicyVars` derived with locale `'fr'`, whose list fields
 * and provider facts are already French phrases.
 *
 * The rules of the English file hold here unchanged: the assessment assurance
 * renders only when `impactAssessments` is attested, the profiling assurance only
 * under an opt-in consent model, and the person in charge is named only when the
 * config names one.
 */
import { list, type PolicyVars } from '../derive.ts';
import { de } from '../phrases.ts';
import { caslSectionFr } from './casl.fr.ts';
import { bullets, QC_REVIEW_NOTICE_FR, REVIEW_NOTICE_FR, updatedLine, urlLink } from './shared.ts';

/**
 * French `de` before a business name: `d’Acme`, `des Entreprises X`, `du Groupe Y`,
 * `de Widgets`. The English has no preposition to agree, so this exists only here.
 */
function deNom(name: string): string {
  if (/^les? /i.test(name)) return de(name);
  return /^[aeiouyàâäéèêëîïôöùûü]/i.test(name) ? `d’${name}` : `de ${name}`;
}

export function privacyQcFr(v: PolicyVars): string {
  return `# Politique de confidentialité
${updatedLine(v.lastUpdated, 'fr')}
${REVIEW_NOTICE_FR}
${QC_REVIEW_NOTICE_FR}

La présente politique de confidentialité est celle ${deNom(v.businessName)} (« nous »). Elle explique quels renseignements personnels nous recueillons par l’intermédiaire de ${v.url || 'notre site Web'} (le « Site »), pourquoi nous les recueillons, comment ils sont utilisés et communiqués, combien de temps ils sont conservés, et quels droits vous avez à leur égard en vertu de la Loi sur la protection des renseignements personnels dans le secteur privé du Québec (la « Loi »).

Nous pouvons mettre à jour la présente politique. La version publiée sur le Site est celle qui s’applique, et nous y indiquerons en tête la date de la dernière révision.

**Sommaire.**

${bullets([
  'La personne responsable de la protection des renseignements personnels',
  'Ce que nous recueillons, et pourquoi',
  'Les technologies qui permettent de vous identifier, de vous localiser ou d’effectuer votre profilage',
  'Les destinataires de vos renseignements, et les communications à l’extérieur du Québec',
  'La durée de conservation',
  'Vos droits, et comment les exercer',
])}

## La personne responsable de la protection des renseignements personnels

${responsible(v)}

## Ce que nous recueillons, et pourquoi

Un renseignement personnel est tout renseignement qui concerne une personne physique et permet de l’identifier. Nous ne recueillons que les renseignements personnels nécessaires à une fin précise que nous avons déterminée, et nous vous informons de cette fin au moment de la collecte ou avant celle-ci. Nous vous demandons votre consentement pour les utiliser ou les communiquer à cette fin; lorsque la Loi l’exige, votre consentement est demandé distinctement de toute autre information, en termes simples et clairs. Nous recueillons des renseignements personnels lorsque vous :

${bullets(v.collectionReasons)}

Selon ce que vous nous demandez, il peut s’agir de :

${bullets(v.piiCollected)}

Lorsque vous visitez le Site, votre navigateur nous transmet aussi automatiquement certains renseignements techniques :

${bullets(v.techInfo)}

Nous les utilisons pour :

${bullets(v.techInfoPurposes)}

Les témoins et technologies semblables utilisés sur le Site peuvent enregistrer :

${bullets(v.cookieTracked)}

Nous les utilisons pour :

${bullets(v.cookiePurposes)}

Notre Avis sur les témoins les décrit en détail.${v.cookieTool ? ` ${v.cookieTool}` : ''}

${trackingSection(v)}## Comment nous utilisons et communiquons les renseignements personnels

Nous utilisons les renseignements personnels aux fins pour lesquelles ils ont été recueillis, telles qu’elles sont décrites dans la présente politique, ou à toute autre fin à laquelle vous consentez. Par exemple, nous pouvons les utiliser pour :

${bullets(v.usePurposes)}

${providersSection(v)}

Nous pouvons également communiquer des renseignements personnels sans votre consentement lorsque la Loi le permet ou l’exige, par exemple en réponse à une ordonnance légale.
${transferSection(v)}
## Durée de conservation des renseignements personnels

Nous ne conservons les renseignements personnels que le temps nécessaire aux fins pour lesquelles ils ont été recueillis, ou selon ce qu’exige la loi. Lorsqu’ils ne sont plus nécessaires, nous les détruisons ou les anonymisons pour les utiliser à des fins sérieuses et légitimes, comme le prévoit la Loi.${v.retention ? ` En général, nous conservons les renseignements personnels pendant ${v.retention}.` : ''}${v.leadRetention ? ` Les renseignements que vous nous transmettez au moyen d’un formulaire de ce site Web sont conservés dans nos dossiers pendant ${v.leadRetention}, puis supprimés.` : ''}

## Protection des renseignements personnels

Nous protégeons les renseignements personnels au moyen de mesures de sécurité adaptées à leur sensibilité, à la finalité de leur utilisation, à leur quantité, à leur répartition et à leur support. L’accès est limité aux personnes qui en ont besoin pour réaliser ces fins. Aucune mesure n’est absolue, et nous ne pouvons garantir la sécurité des renseignements que vous nous transmettez.

Si un incident de confidentialité impliquant vos renseignements personnels présente un risque qu’un préjudice sérieux soit causé, la Loi nous oblige à aviser la Commission d’accès à l’information du Québec et les personnes concernées, et à prendre des mesures pour diminuer les risques qu’un préjudice soit causé.

## Vos droits

Sous réserve des limites prévues par la Loi, vous avez le droit :

${bullets([
  'd’être informé des renseignements personnels que nous détenons à votre sujet et d’en obtenir une copie (accès)',
  'de faire rectifier des renseignements inexacts, incomplets ou équivoques, ou de faire supprimer des renseignements recueillis ou conservés illégalement (rectification)',
  'de recevoir vos renseignements personnels informatisés dans un format technologique structuré et couramment utilisé, ou de les faire transmettre à une autre organisation que vous désignez (portabilité)',
  'de retirer en tout temps votre consentement à l’utilisation ou à la communication de vos renseignements personnels, sous réserve des restrictions légales et contractuelles',
  'de nous demander de cesser de diffuser vos renseignements personnels ou de désindexer tout hyperlien rattaché à votre nom qui permet d’accéder à ces renseignements, lorsque leur diffusion contrevient à la loi ou à une ordonnance judiciaire',
  'd’être informé lorsqu’une décision vous concernant est fondée exclusivement sur un traitement automatisé de vos renseignements personnels, de connaître les renseignements et les principaux facteurs ayant servi à la prendre, et de la faire réviser par une personne',
])}

Pour exercer l’un ou l’autre de ces droits, écrivez à la personne responsable à l’adresse indiquée ci-dessous. Nous pourrions d’abord vous demander de confirmer votre identité. La Loi nous oblige à répondre à une demande dans les 30 jours suivant sa réception et, si nous la refusons, à vous en indiquer les motifs et les recours dont vous disposez.
${caslSectionFr(v)}
## Plaintes

Si vous n’êtes pas satisfait de notre réponse, vous pouvez déposer une plainte auprès de la Commission d’accès à l’information du Québec (www.cai.gouv.qc.ca).

## Pour nous joindre

Les questions, demandes et plaintes concernant la présente politique ou vos renseignements personnels peuvent être transmises à l’adresse ${v.mailingAddress}.
`;
}

/**
 * Twin of `responsible` in `privacy.qc.ts`: name and title only if the config
 * states them, and nothing asserting that anyone was "designated".
 */
function responsible(v: PolicyVars): string {
  const who = [v.privacyOfficerName, v.privacyOfficerTitle && `(${v.privacyOfficerTitle})`]
    .filter(Boolean)
    .join(' ');
  const role = `La personne responsable de la protection des renseignements personnels au sein ${deNom(v.businessName)}`;
  return who
    ? `${role} est ${who}; elle peut être jointe à l’adresse ${v.mailingAddress}.`
    : `${role} peut être jointe à l’adresse ${v.mailingAddress}.`;
}

/** Twin of `trackingSection` in `privacy.qc.ts` (section 8.1); same three assurances. */
function trackingSection(v: PolicyVars): string {
  if (v.trackingTechnologies.length === 0) return '';
  const assurance =
    v.consentModel === 'opt-in'
      ? 'Aucune de ces technologies n’est activée avant que vous choisissiez de l’autoriser au moyen des paramètres de consentement du Site, et vous pouvez modifier votre choix en tout temps.'
      : v.consentModel === 'opt-out'
        ? 'Vous pouvez les désactiver en tout temps au moyen des paramètres de consentement du Site.'
        : 'Vous pouvez les bloquer au moyen des paramètres de votre navigateur.';
  return `### Technologies permettant de vous identifier, de vous localiser ou d’effectuer votre profilage

Le Site utilise des technologies qui peuvent vous identifier, ou recueillir des renseignements sur votre comportement afin d’effectuer votre profilage :

${bullets(v.trackingTechnologies)}

${assurance}

`;
}

function providersSection(v: PolicyVars): string {
  if (v.processors.length === 0)
    return 'Nous ne communiquons pas de renseignements personnels à des fournisseurs de services tiers.';
  return `Nous pouvons confier des renseignements personnels à des fournisseurs de services qui exécutent un mandat ou un contrat de service pour notre compte. Nous ne leur fournissons que les renseignements dont ils ont besoin, nous exigeons qu’ils ne les utilisent que pour l’exécution de ce mandat et qu’ils ne les conservent pas par la suite, et nous en demeurons responsables. Ces fournisseurs sont :

${bullets(
  v.processors.map(
    (p) =>
      `${p.name}, pour ${p.purpose}${p.privacyUrl ? ` (politique de confidentialité : ${urlLink(p.privacyUrl)})` : ''}`,
  ),
)}`;
}

/**
 * Twin of `transferSection` in `privacy.qc.ts` (Law 25 s. 17).
 *
 * "le Canada" is rewritten to "le reste du Canada" for the same reason the English
 * rewrites "Canada" to "elsewhere in Canada": outside Quebec includes the rest of
 * Canada. The English "including in …" becomes a colon list ("notamment dans les
 * endroits suivants : …") because the joined country phrase carries its own
 * articles, and French would otherwise need a different preposition per country.
 */
function transferSection(v: PolicyVars): string {
  const where = (s: string) => s.replace(/(?:\ble )?\bCanada\b/g, 'le reste du Canada');
  const clauses: string[] = [];
  const scoped = list(
    v.scopedStorage.map((s) => `${where(s.country)}, pour ce qui est ${de(s.scope)}`),
    'fr',
  );
  if (v.storageCountries)
    clauses.push(
      `Une partie ou la totalité des renseignements personnels que nous recueillons peuvent être stockés ou traités à l’extérieur du Québec, notamment dans les endroits suivants : ${where(v.storageCountries)}.${
        scoped
          ? ` Certaines catégories sont aussi conservées à l’extérieur du Québec même lorsque les autres ne le sont pas : ${scoped}.`
          : ''
      }`,
    );
  else if (scoped)
    clauses.push(
      `Certaines catégories des renseignements personnels que nous recueillons sont stockées ou traitées à l’extérieur du Québec : ${scoped}.`,
    );
  if (v.operatorCountries)
    clauses.push(
      `Certains de nos fournisseurs de services sont établis dans les endroits suivants, ou contrôlés à partir de ceux-ci : ${where(v.operatorCountries)}. Les renseignements qu’ils traitent pour notre compte peuvent donc être assujettis aux lois de ces endroits même lorsqu’ils sont stockés au Québec.`,
    );
  if (clauses.length === 0) return '';
  return `
### Communications à l’extérieur du Québec

${clauses.join('\n\n')}
${
  v.transferAssessment
    ? '\nAvant de communiquer des renseignements personnels à l’extérieur du Québec, nous procédons à une évaluation des facteurs relatifs à la vie privée qui tient compte notamment de la sensibilité des renseignements, des fins auxquelles ils sont utilisés, des mesures de protection qui s’appliquent et du cadre juridique de l’endroit où ils seront conservés.\n'
    : ''
}`;
}
