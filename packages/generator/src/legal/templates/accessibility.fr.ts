/**
 * Accessibility statement, in Canadian French.
 *
 * The French twin of `accessibility.ts`: same sections, same conditionals, same facts, so the French
 * statement asserts exactly what the English one does for the same config. It must change with
 * `accessibility.ts` — a branch added there and not here is a fact one language states and the other
 * does not. Only the prose is translated; free-text config values (limitations, auditor, policy
 * titles, formats, supports, in-person details, tested browsers and assistive technology) pass
 * through as written, so a French site should write them in French.
 *
 * The English enum wording is inline in `accessibility.ts` (no shared label table), so the French
 * labels for testing methods, review cadence, conformance and the AODA live inline here too. The AODA
 * is named by its official French title and abbreviation, the LAPHO.
 */
import { list, type PolicyVars } from '../derive.ts';
import { bullets, link, longDate, REVIEW_NOTICE_FR, updatedLine } from './shared.ts';

/** Same as `accessibility.ts`: strip what the renderer would read as structure, flatten breaks. */
const clean = (s: string): string =>
  s
    .replace(/[*`[\]]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/** A complete sentence: config values are fragments, and a missing full stop reads as a typo. */
const sentence = (s: string): string => {
  const t = clean(s);
  return /[.!?]$/.test(t) ? t : `${t}.`;
};

const cap = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** French takes the singular below 2. */
const days = (n: number): string => (n < 2 ? `${n} jour ouvrable` : `${n} jours ouvrables`);

export function accessibilityStatementFr(v: PolicyVars): string {
  const a = v.accessibility;
  const aoda = a.law === 'aoda';
  const number = a.standardLabel.replace(/^WCAG /, '');

  // "Screen reader" is explained once, where it first appears, in plain words (WCAG 3.1.3).
  let srExplained = false;
  const screenReader = (plural = false): string => {
    const noun = plural ? 'lecteurs d’écran' : 'lecteur d’écran';
    if (srExplained) return noun;
    srExplained = true;
    return plural
      ? `${noun} (logiciels qui lisent à voix haute le contenu de l’écran)`
      : `${noun} (logiciel qui lit à voix haute le contenu de l’écran)`;
  };

  // ── Standard and status ──────────────────────────────────────────────────────
  // Each method carries its own `de`/`d’`, so the list reads "au moyen de A, de B et d’un C".
  const methods = a.testing.map((m) => {
    if (m === 'automated') return 'de tests automatisés';
    if (m === 'keyboard') return 'de tests effectués au clavier seulement';
    if (m === 'screen-reader') return `de tests avec un ${screenReader()}`;
    return a.auditor ? `d’un audit externe réalisé par ${clean(a.auditor)}` : 'd’un audit externe';
  });
  const level = a.level === 'none' ? '' : `, niveau ${a.level}`;
  const status = [
    `Ce site Web vise à respecter les Règles pour l’accessibilité des contenus Web (WCAG) ${number}${level}. Les WCAG sont un ensemble de règles internationales qui rendent le contenu Web plus facile à utiliser pour les personnes handicapées.`,
    a.mandatory
      ? aoda
        ? 'La LAPHO oblige notre organisation à respecter les WCAG 2.0, niveau AA.'
        : 'La loi oblige notre organisation à respecter cette norme.'
      : undefined,
    a.conformance === 'full' ? 'Le site Web respecte entièrement cette norme.' : undefined,
    a.conformance === 'partial'
      ? 'Le site Web respecte partiellement cette norme. Cela signifie qu’une partie du contenu ne la respecte pas encore. Ces problèmes sont décrits sous « Problèmes connus » ci-dessous.'
      : undefined,
    a.testedOn
      ? sentence(
          `Nous avons testé le site Web pour la dernière fois le ${longDate(a.testedOn, 'fr')}${methods.length ? `, au moyen ${list(methods, 'fr')}` : ''}`,
        )
      : undefined,
    a.contrastToggle
      ? 'Ce site Web offre une option « Contraste élevé ». Elle affiche des couleurs plus contrastées, et elle est activée d’office si votre appareil demande plus de contraste. Vous la trouverez sur chaque page.'
      : undefined,
  ]
    .filter((p): p is string => p != null)
    .join('\n\n');

  // ── Browsers and assistive technology ────────────────────────────────────────
  const browsers = a.testedBrowsers.length
    ? `Nous avons testé le site Web dans ${list(a.testedBrowsers.map(clean), 'fr')}.`
    : 'Nous concevons le site Web pour qu’il fonctionne dans les versions actuelles et précédentes de Chrome, Edge, Firefox et Safari, sur ordinateur et sur téléphone.';
  const tech = a.testedAssistiveTech.length
    ? `Nous avons testé le site Web avec les technologies d’aide suivantes :\n\n${bullets(a.testedAssistiveTech.map(clean))}`
    : 'Nous concevons le site Web pour qu’il fonctionne avec les technologies d’aide.';

  // ── Known problems ───────────────────────────────────────────────────────────
  const problems = a.limitations.length
    ? `Nous connaissons les problèmes suivants. Pour chacun, nous indiquons comment obtenir autrement ce dont vous avez besoin, et quand nous prévoyons le corriger.\n\n${bullets(
        a.limitations.map(
          (l) =>
            `**${clean(l.content)}** : ${sentence(l.issue)}${
              l.alternative ? ` Autre solution : ${sentence(l.alternative)}` : ''
            }${l.plannedFix ? ` Correction prévue : ${sentence(l.plannedFix)}` : ''}`,
        ),
      )}`
    : 'Nous ne connaissons actuellement aucun problème d’accessibilité. Si vous en trouvez un, veuillez nous le signaler.';

  // ── Contact ──────────────────────────────────────────────────────────────────
  const contact = [
    a.contact.email
      ? `Courriel : ${link(a.contact.email, `mailto:${a.contact.email}`)}`
      : undefined,
    a.contact.phone
      ? `Téléphone : ${link(a.contact.phone, `tel:${a.contact.phone.replace(/[^+\d]/g, '')}`)}`
      : undefined,
    a.contact.address ? `Par la poste : ${clean(a.contact.address)}` : undefined,
    a.inPerson ? `En personne : ${clean(a.inPerson)}` : undefined,
  ].filter((c): c is string => c != null);
  const contactBlock = contact.length
    ? `Pour faire une demande, communiquez avec nous de l’une des façons suivantes :\n\n${bullets(contact)}`
    : 'Pour faire une demande, communiquez avec nous au moyen des coordonnées indiquées sur ce site Web.';
  const reply = (what: string): string =>
    a.responseDays
      ? `Nous ${what} dans un délai de ${days(a.responseDays)}`
      : `Nous ${what} dès que possible`;

  const formats = [
    'Vous pouvez demander de l’information dans un format qui vous convient, sans frais supplémentaires.',
    a.formats.length
      ? `Par exemple, nous pouvons fournir ${list(a.formats.map(clean), 'fr')}.`
      : undefined,
    a.supports.length
      ? `Nous pouvons aussi organiser des aides à la communication, comme ${list(a.supports.map(clean), 'fr')}.`
      : undefined,
    aoda
      ? 'En vertu de la LAPHO, nous devons vous informer que des formats accessibles et des aides à la communication sont offerts. Cette section constitue cet avis.'
      : undefined,
  ]
    .filter((p): p is string => p != null)
    .join(' ');

  // ── Feedback ─────────────────────────────────────────────────────────────────
  const feedback = [
    `Vos commentaires sur l’accessibilité de ce site Web et de nos services sont les bienvenus. Pour signaler un obstacle ou faire une suggestion, utilisez l’un des moyens indiqués ci-dessus${
      a.feedbackUrl
        ? `, ou utilisez notre ${link('formulaire de commentaires sur l’accessibilité', a.feedbackUrl)}`
        : ''
    }.`,
    'Veuillez nous indiquer l’adresse de la page, ce que vous tentiez de faire, et le navigateur ou la technologie d’aide que vous utilisez, si vous le savez. Vous n’êtes pas obligé de nous donner tous ces renseignements.',
    `${reply('répondrons à vos commentaires')} et vous dirons ce que nous comptons faire.${
      a.feedbackOwner ? ` ${cap(clean(a.feedbackOwner))} lit tous les commentaires.` : ''
    }`,
  ].join('\n\n');

  // ── Policies ─────────────────────────────────────────────────────────────────
  const policies = a.policies.length
    ? `## Politiques et plans d’accessibilité

Nos documents sur l’accessibilité sont énumérés ci-dessous. Ils sont aussi offerts dans un format accessible sur demande.

${bullets(
  a.policies.map((p) => (p.url ? link(p.title, p.url) : `${clean(p.title)} (offert sur demande)`)),
)}

`
    : a.policiesOnRequest
      ? `## Politiques et plans d’accessibilité

Nos politiques d’accessibilité sont offertes sur demande. Communiquez avec nous de l’une des façons indiquées ci-dessus.

`
      : '';

  // ── About this statement ─────────────────────────────────────────────────────
  const cadence =
    a.reviewCadence === 'annually'
      ? 'Nous révisons cette déclaration au moins une fois par année, et chaque fois que le site Web change de façon importante.'
      : a.reviewCadence === 'semi-annually'
        ? 'Nous révisons cette déclaration tous les six mois, et chaque fois que le site Web change de façon importante.'
        : a.reviewCadence === 'quarterly'
          ? 'Nous révisons cette déclaration tous les trois mois, et chaque fois que le site Web change de façon importante.'
          : 'Nous révisons cette déclaration chaque fois que le site Web change de façon importante.';
  const about = [
    a.lastUpdated
      ? `Cette déclaration a été mise à jour pour la dernière fois le ${longDate(a.lastUpdated, 'fr')}.`
      : undefined,
    cadence,
  ]
    .filter((p): p is string => p != null)
    .join(' ');

  return `# Déclaration d’accessibilité
${updatedLine(a.lastUpdated, 'fr')}
${REVIEW_NOTICE_FR}

## Notre engagement

${v.businessName} s’engage à rendre ce site Web facile à utiliser pour tout le monde, y compris pour les personnes handicapées. ${
    aoda
      ? 'Nous respectons la Loi de 2005 sur l’accessibilité pour les personnes handicapées de l’Ontario (LAPHO) et nous travaillons à éliminer les obstacles partout où nous en trouvons.'
      : 'Nous travaillons à éliminer les obstacles partout où nous en trouvons.'
  }

Si quelque chose sur ce site Web est difficile à utiliser, dites-le-nous. Nous travaillerons avec vous pour vous fournir l’information ou le service dont vous avez besoin.

## La norme que nous suivons

${status}

## Navigateurs et technologies d’aide

Les technologies d’aide sont des logiciels ou des équipements qui aident les personnes à utiliser un ordinateur, comme les ${screenReader(true)}, les loupes d’écran et la commande vocale.

${browsers}

${tech}

Le site Web s’adapte aussi aux paramètres de votre appareil pour le contraste élevé, la réduction des animations et l’agrandissement du texte. Nous le concevons pour que vous puissiez agrandir le texte jusqu’à deux fois sa taille sans perdre de contenu ni de fonctionnalités.

Le site Web peut fonctionner dans des navigateurs plus anciens, mais certaines fonctionnalités pourraient s’afficher ou se comporter différemment. Les tâches principales restent accessibles. Si vous ne pouvez pas mettre à jour votre navigateur ou votre appareil et que quelque chose ne fonctionne pas, communiquez avec nous et nous vous aiderons autrement.

## Problèmes connus

${problems}

## Demander un format accessible ou une aide à la communication

${formats}

${contactBlock}

${reply('vous répondrons')} et trouverons avec vous un format qui vous convient. Si nous ne pouvons pas vous fournir le format demandé, nous vous en expliquerons la raison et vous proposerons une autre option.

## Commentaires

${feedback}

${policies}## À propos de cette déclaration

${about}
`;
}
