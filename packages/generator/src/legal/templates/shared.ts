/**
 * Pieces every legal template shares.
 *
 * Kept deliberately tiny: anything that grows here is prose leaking out of the
 * jurisdiction-specific templates into a shared file, which is how a document
 * ends up asserting something that isn't true of the body of law it claims to
 * follow. Formatting helpers belong here; sentences almost never do.
 */
import type { LegalLocale } from '../phrases.ts';
/**
 * The banner every generated document opens with.
 *
 * Not optional and not configurable. These documents are rendered from a
 * template by a build tool, not drafted for a specific business by someone who
 * can be asked follow-up questions — and the one failure mode with real
 * consequences is a consumer publishing one as-is. It is a blockquote so it
 * renders as a callout in HTML and as a warning banner in EmDash.
 */
export const REVIEW_NOTICE =
  "> Generated from this site's configuration. It is a starting point, not legal advice — have it reviewed before you publish it, and make sure it matches what your site actually does.";

/**
 * The second banner the `qc` documents carry, after `REVIEW_NOTICE`.
 *
 * Quebec adds obligations a generic review prompt does not name, and each is a
 * thing this generator cannot check: that a person in charge of privacy has been
 * designated and is published, that a privacy impact assessment precedes any
 * communication outside Quebec, that consent mechanics match the Act, and — easy
 * to miss — that content directed at Quebec consumers is available in French. It
 * is a second blockquote (a second `vitops_banner` in Portable Text) so it cannot
 * be skimmed past as part of the first.
 */
export const QC_REVIEW_NOTICE =
  '> Quebec (Law 25): this document is written for the Quebec privacy regime and has NOT been reviewed by counsel. Before publishing, have a lawyer confirm that a person in charge of the protection of personal information is designated, that any transfer of information outside Quebec is preceded by a privacy impact assessment, that your consent and cookie mechanisms match the Act, and whether a French version is required for your audience. It is not legal advice.';

/**
 * `REVIEW_NOTICE` in French. Says one more thing than the English: the French wording itself was
 * written by the toolkit, not by a translator or a lawyer, so a fluent reviewer has to read it too.
 */
export const REVIEW_NOTICE_FR =
  '> Document généré à partir de la configuration de ce site. C’est un point de départ, et non un avis juridique : faites-le réviser avant de le publier, et assurez-vous qu’il correspond à ce que fait réellement votre site. Cette version française n’a été révisée ni par un traducteur ni par un juriste.';

/** `QC_REVIEW_NOTICE` in French. */
export const QC_REVIEW_NOTICE_FR =
  '> Québec (Loi 25) : ce document est rédigé pour le régime québécois de protection des renseignements personnels et n’a PAS été révisé par un avocat. Avant de le publier, faites confirmer par un juriste qu’une personne responsable de la protection des renseignements personnels est désignée, que toute communication de renseignements à l’extérieur du Québec est précédée d’une évaluation des facteurs relatifs à la vie privée, et que vos mécanismes de consentement et de témoins sont conformes à la Loi. Ce n’est pas un avis juridique.';

/** Every review banner, in every language: what `renderBody()` strips before hashing. */
export const REVIEW_NOTICES: readonly string[] = [
  REVIEW_NOTICE,
  QC_REVIEW_NOTICE,
  REVIEW_NOTICE_FR,
  QC_REVIEW_NOTICE_FR,
];

/** A markdown bullet list. Empty in, empty out — never a stray `-`. */
export function bullets(items: string[]): string {
  return items.map((item) => `- ${item}`).join('\n');
}

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const MOIS = [
  'janvier',
  'février',
  'mars',
  'avril',
  'mai',
  'juin',
  'juillet',
  'août',
  'septembre',
  'octobre',
  'novembre',
  'décembre',
];

/**
 * `2026-11-12` → `November 12, 2026` (`12 novembre 2026`, `1er mai 2026` in French). A reader should
 * not have to parse ISO 8601. A table rather than `Intl`, so the output never depends on the ICU
 * data of the runtime that renders it.
 */
export function longDate(iso: string, locale: LegalLocale = 'en'): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!(y && m && d)) return iso;
  return locale === 'fr'
    ? `${d === 1 ? '1er' : d} ${MOIS[m - 1]} ${y}`
    : `${MONTHS[m - 1]} ${d}, ${y}`;
}

/**
 * The "Last updated" line every document carries, in one format. Taken from config rather than the
 * clock, so a rebuild of an unchanged config produces a byte-identical document. Each document
 * passes its OWN date: the privacy policy's date on a terms page would say the terms changed when
 * they had not.
 */
export function updatedLine(iso: string | null | undefined, locale: LegalLocale = 'en'): string {
  if (!iso) return '';
  return locale === 'fr'
    ? `\nDernière mise à jour : ${longDate(iso, 'fr')}\n`
    : `\nLast updated: ${longDate(iso)}\n`;
}

/**
 * A markdown link whose label and URL cannot break the markup.
 *
 * Both come from config, and the renderer's link syntax has no escaping: a `]` in the label or a
 * space or `)` in the URL would end the link early and publish the fragment as literal text (the
 * parser throws on that, which is right for a template bug and wrong for a config value). So the
 * label loses brackets and the URL is percent-encoded where the syntax would read it as structure.
 */
export function link(label: string, url: string): string {
  const text = label.replace(/[[\]]/g, '').trim();
  const href = url.trim().replace(/\s/g, '%20').replace(/\(/g, '%28').replace(/\)/g, '%29');
  return `[${text}](${href})`;
}

/** A bare URL as a link, labelled without its scheme (`example.com/privacy`). */
export function urlLink(url: string): string {
  return link(url.replace(/^https?:\/\//i, '').replace(/\/$/, ''), url);
}
