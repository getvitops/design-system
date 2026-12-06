/**
 * The runtime strings web components speak or show, in English and Canadian French.
 *
 * Why here and not in each element. An element that needs a word ("Copied", "Slide 2 of 5") used to
 * carry it as an English literal, so a French page announced English to a screen reader. One catalog
 * keyed by message id is the smallest thing that fixes that for every element at once, and the
 * completeness test (`i18n.test.ts`) makes a key added in English without a French twin a failure,
 * not a regression found by a visitor.
 *
 * **Language comes from the page, never the browser.** `langOf()` reads the nearest `lang` attribute,
 * then `<html lang>`, the way `<wc-format>` picks its locale. A visitor's browser language is not the
 * page's language: a French page read by someone whose browser is set to English must still say French
 * things, because the surrounding text is French.
 *
 * **Overrides stay.** An element that already took a label attribute (`copied-label`, …) keeps it, and
 * the attribute wins over the catalog. The catalog is only the default (`localizeDefaults`).
 *
 * Other languages: `registerMessages('es', {...})` adds or overrides a catalog at runtime. A key
 * missing from it falls back to English, so a partial catalog degrades rather than breaks.
 */

export const en = {
  'carousel.roledescription': 'carousel',
  'carousel.previous': 'Previous',
  'carousel.next': 'Next',
  'carousel.slides': 'Slides',
  'carousel.slide': 'Slide',
  'carousel.itemOf': '{noun} {n} of {total}',
  'carousel.pause': 'Pause',
  'carousel.play': 'Play',
  'colorScheme.group': 'Color scheme',
  'colorScheme.system': 'System',
  'colorScheme.light': 'Light',
  'colorScheme.dark': 'Dark',
  'combobox.empty': 'No matches',
  'combobox.countOne': '{count} result',
  'combobox.countMany': '{count} results',
  'combobox.availableOne': '{count} result available',
  'combobox.availableMany': '{count} results available',
  'contrast.label': 'High contrast',
  'copy.label': 'Copy to clipboard',
  'copy.copied': 'Copied',
  'copy.failed': 'Copy failed',
  'entries.columns': 'Column selector',
  'field.error': '{name}: {message}',
  'imageCompare.before': 'Before',
  'imageCompare.after': 'After',
  'imageCompare.handle': 'Image comparison handle',
  'imageCompare.drag': 'Drag to compare',
  'marquee.play': 'Play animation',
  'marquee.pause': 'Pause animation',
  'multiField.item': 'item',
  'multiField.add': 'Add',
  'multiField.clear': 'Clear',
  'multiField.remove': 'Remove',
  'multiField.delete': 'Delete',
  'multiField.new': 'New {noun}',
  'multiField.added': 'Added {noun}',
  'multiField.removed': 'Removed {noun}',
  'multiField.cleared': 'Cleared',
  'notifications.label': 'Notifications',
  'notifications.close': 'Close',
  'notifications.actions': '{text}. Actions available',
  'stepper.back': 'Back',
  'stepper.next': 'Next',
  'stepper.complete': 'complete',
  'stepper.invalid': 'needs attention',
  'tabs.fallback': 'Tab {n}',
  'turnstile.retry': 'Try again',
  'turnstile.couldNotRun': 'The spam check could not run',
  'turnstile.couldNotLoad': 'The spam check could not load',
  'turnstile.notAvailable': 'The spam check is not available',
  'turnstile.sendWithout': '{what}, so the form will be sent without it.',
  'turnstile.cannotSend': '{what}, so this form cannot be sent right now.',
  'turnstile.reachUs': ' You can reach us at ',
  'turnstile.or': ' or ',
  'turnstile.retrying': 'Trying the spam check again…',
  'turnstile.checking': 'Checking that you are human. Your message will send in a moment.',
} as const;

export type MessageKey = keyof typeof en;
export type Catalog = Record<MessageKey, string>;

/**
 * Canadian French. Wording follows the Office québécois de la langue française usage where it differs
 * from France (« pourriel », « courriel »), with the space French puts before a colon. Reviewed by the
 * toolkit, not by a translator: a client launching in French should have a fluent reader confirm it.
 */
export const fr: Catalog = {
  'carousel.roledescription': 'carrousel',
  'carousel.previous': 'Précédent',
  'carousel.next': 'Suivant',
  'carousel.slides': 'Diapositives',
  'carousel.slide': 'Diapositive',
  'carousel.itemOf': '{noun} {n} sur {total}',
  'carousel.pause': 'Pause',
  'carousel.play': 'Lecture',
  'colorScheme.group': 'Thème de couleur',
  'colorScheme.system': 'Système',
  'colorScheme.light': 'Clair',
  'colorScheme.dark': 'Sombre',
  'combobox.empty': 'Aucun résultat',
  'combobox.countOne': '{count} résultat',
  'combobox.countMany': '{count} résultats',
  'combobox.availableOne': '{count} résultat disponible',
  'combobox.availableMany': '{count} résultats disponibles',
  'contrast.label': 'Contraste élevé',
  'copy.label': 'Copier dans le presse-papiers',
  'copy.copied': 'Copié',
  'copy.failed': 'La copie a échoué',
  'entries.columns': 'Sélecteur de colonnes',
  'field.error': '{name} : {message}',
  'imageCompare.before': 'Avant',
  'imageCompare.after': 'Après',
  'imageCompare.handle': 'Poignée de comparaison d’images',
  'imageCompare.drag': 'Faites glisser pour comparer',
  'marquee.play': 'Lancer l’animation',
  'marquee.pause': 'Mettre l’animation en pause',
  'multiField.item': 'élément',
  'multiField.add': 'Ajouter',
  'multiField.clear': 'Effacer',
  'multiField.remove': 'Retirer',
  'multiField.delete': 'Supprimer',
  'multiField.new': 'Nouveau : {noun}',
  'multiField.added': 'Ajouté : {noun}',
  'multiField.removed': 'Retiré : {noun}',
  'multiField.cleared': 'Tout a été effacé',
  'notifications.label': 'Notifications',
  'notifications.close': 'Fermer',
  'notifications.actions': '{text}. Actions disponibles',
  'stepper.back': 'Retour',
  'stepper.next': 'Suivant',
  'stepper.complete': 'terminée',
  'stepper.invalid': 'à vérifier',
  'tabs.fallback': 'Onglet {n}',
  'turnstile.retry': 'Réessayer',
  'turnstile.couldNotRun': 'La vérification anti-pourriel n’a pas pu s’exécuter',
  'turnstile.couldNotLoad': 'La vérification anti-pourriel n’a pas pu se charger',
  'turnstile.notAvailable': 'La vérification anti-pourriel n’est pas disponible',
  'turnstile.sendWithout': '{what}; le formulaire sera donc envoyé sans elle.',
  'turnstile.cannotSend': '{what}; ce formulaire ne peut donc pas être envoyé pour le moment.',
  'turnstile.reachUs': ' Vous pouvez nous joindre : ',
  'turnstile.or': ' ou ',
  'turnstile.retrying': 'Nouvelle tentative de vérification anti-pourriel…',
  'turnstile.checking':
    'Vérification que vous êtes humain. Votre message sera envoyé dans un instant.',
};

const catalogs = new Map<string, Partial<Catalog>>([
  ['en', en],
  ['fr', fr],
]);

/** Add or override messages for a language (primary subtag, e.g. `es`). Missing keys fall back to English. */
export function registerMessages(lang: string, messages: Partial<Catalog>): void {
  const key = lang.toLowerCase().split('-')[0]!;
  catalogs.set(key, { ...catalogs.get(key), ...messages });
}

/** The page language an element sits in: nearest `lang`, then `<html lang>`, then English. */
export function langOf(el: Element | null | undefined): string {
  const lang =
    el?.closest('[lang]')?.getAttribute('lang') ||
    (typeof document !== 'undefined' ? document.documentElement.getAttribute('lang') : null);
  return lang || 'en';
}

/** Replace `{name}` with `vars.name`. An unknown placeholder is left as written, which shows in review. */
function interpolate(text: string, vars?: Record<string, string | number>): string {
  if (!vars) return text;
  return text.replace(/\{(\w+)\}/g, (whole, name: string) =>
    name in vars ? String(vars[name]) : whole,
  );
}

/** A message in a given language (`fr-CA` uses `fr`). */
export function message(
  lang: string,
  key: MessageKey,
  vars?: Record<string, string | number>,
): string {
  const primary = lang.toLowerCase().split('-')[0]!;
  const text = catalogs.get(primary)?.[key] ?? en[key];
  return interpolate(text, vars);
}

/** A message in the language `el` sits in. The everyday call. */
export function msg(
  el: Element | null | undefined,
  key: MessageKey,
  vars?: Record<string, string | number>,
): string {
  return message(langOf(el), key, vars);
}

/** `one` or `many` by the page language's plural rules (French treats 0 and 1 as singular). */
export function countMessage(
  lang: string,
  one: MessageKey,
  many: MessageKey,
  count: number,
): string {
  const rule = new Intl.PluralRules(lang).select(count);
  return message(lang, rule === 'one' ? one : many, { count });
}

/**
 * Replace English default label properties with the page language's, at connect time.
 *
 * Elements set English defaults in their constructor (before they know where they sit). This runs in
 * `connectedCallback` and swaps a property only while it still holds the English default, so an
 * author's attribute or a property set from script is never overwritten.
 */
export function localizeDefaults(el: Element, props: Record<string, MessageKey>): void {
  const lang = langOf(el);
  if (lang.toLowerCase().startsWith('en')) return;
  const target = el as unknown as Record<string, unknown>;
  for (const [prop, key] of Object.entries(props) as [string, MessageKey][]) {
    if (target[prop] === en[key]) target[prop] = message(lang, key);
  }
}
