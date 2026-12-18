/**
 * Pure decisions for the `vitops_form` block: which of an editor's field rows become real
 * controls, and under what submitted names.
 *
 * Names matter more than they look. `createConversionRoute` (`@getvitops/astro/routes`) is
 * what receives the post, and it reserves a few: `phone` and `event` are the tel:/mailto:
 * click-beacon payload and are dropped from a form submission, `cf-turnstile-response` is
 * the Turnstile token, and `website`/`honeypot`/`_honeypot` are the honeypots (a filled one
 * makes the route answer success and deliver nothing). A visitor-facing field called
 * "Phone" must therefore not submit as `phone`, or the number silently vanishes from the
 * notification and the CRM record. `identifySubmitter` reads `tel` for a phone number, so
 * that is where it goes.
 */

export const FIELD_TYPES = [
  'text',
  'email',
  'tel',
  'textarea',
  'select',
  'radio',
  'checkbox',
  'checkboxes',
] as const;
export type FieldType = (typeof FIELD_TYPES)[number];

/** Names the route treats specially. A field must never submit under one of these. */
export const RESERVED_NAMES = new Set([
  'event',
  'phone',
  'cf-turnstile-response',
  'website',
  'honeypot',
  '_honeypot',
  '_next',
  '_form',
]);

/**
 * The hidden field that names which form on a page was sent. Every id a form renders starts with
 * this value, so the route can send a no-JS visitor back to that form's own notice
 * ({@link formReturn}) rather than to whichever form comes first in the page.
 */
export const FORM_ID_FIELD = '_form';

/** The prefix a form uses when it is given none: today's ids, so a page with one form is unchanged. */
export const DEFAULT_FORM_ID = 'form';

/** The honeypot's name: the first of the route's own defaults, so no option needs passing. */
export const HONEYPOT_NAME = 'website';

export const MAX_FIELDS = 20;

/**
 * The fields a contact form has when its author names none: enough for a lead the route can
 * notify and the CRM can file (`identifySubmitter` reads name, email and `tel`). "Phone" resolves
 * to the name `tel`, never the route's reserved `phone`.
 */
export const DEFAULT_CONTACT_ROWS: Record<string, unknown>[] = [
  { label: 'Name', type: 'text', required: true },
  { label: 'Email', type: 'email', required: true },
  { label: 'Phone', type: 'tel' },
  { label: 'Message', type: 'textarea', required: true },
];

export interface FormField {
  /** Submitted name. */
  name: string;
  /** DOM id: `<idPrefix>-<n>-<name>`, unique on the page when the form's prefix is. */
  id: string;
  label: string;
  type: FieldType;
  required: boolean;
  placeholder: string;
  help: string;
  options: string[];
  autocomplete: string | undefined;
  /** `tags`: a radio or checkbox group drawn as tags (`.tag-select`) instead of boxes. */
  look?: 'tags';
}

const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : '');

/** `Your full name` -> `your_full_name`. Empty when the text holds nothing usable. */
export function slugName(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
}

/** A submitted name for a row: the editor's `name` if usable, else one derived from the label. */
export function fieldName(
  raw: unknown,
  label: string,
  type: FieldType,
  taken: Set<string>,
): string {
  let base = slugName(str(raw)) || slugName(label) || type;
  if (!/^[a-z]/.test(base)) base = `f_${base}`;
  if (base === 'phone') base = 'tel';
  if (RESERVED_NAMES.has(base)) base = `${base}_field`;
  let name = base;
  for (let n = 2; taken.has(name); n++) name = `${base}_${n}`;
  taken.add(name);
  return name;
}

/** The HTML `autocomplete` token for a field, or undefined when there is no honest one. */
export function autocompleteFor(name: string, type: FieldType): string | undefined {
  if (type === 'email') return 'email';
  if (type === 'tel') return 'tel';
  if (type !== 'text') return undefined;
  const map: Record<string, string> = {
    name: 'name',
    full_name: 'name',
    your_name: 'name',
    first_name: 'given-name',
    given_name: 'given-name',
    last_name: 'family-name',
    family_name: 'family-name',
    company: 'organization',
    organization: 'organization',
    organisation: 'organization',
    postal_code: 'postal-code',
    postcode: 'postal-code',
    zip: 'postal-code',
    city: 'address-level2',
    address: 'street-address',
  };
  return map[name];
}

/** Editor rows to renderable fields. Rows with no label are dropped; at most {@link MAX_FIELDS}. */
export function resolveFields(
  rows: Record<string, unknown>[],
  /** Names an opt-in control submits under; an author's field of the same name is renamed, not shadowed. */
  reserved: Iterable<string> = [],
  /** The form's id prefix ({@link safeFormId}); two forms on one page need different ones. */
  idPrefix: string = DEFAULT_FORM_ID,
): FormField[] {
  const taken = new Set<string>(reserved);
  const out: FormField[] = [];
  for (const row of rows) {
    const label = str(row['label']);
    if (!label) continue;
    if (out.length >= MAX_FIELDS) break;
    const rawType = str(row['type']);
    const type = (FIELD_TYPES as readonly string[]).includes(rawType)
      ? (rawType as FieldType)
      : 'text';
    const name = fieldName(row['name'], label, type, taken);
    const options =
      type === 'select' || type === 'checkboxes' || type === 'radio'
        ? str(row['options'])
            .split('\n')
            .map((o) => o.trim())
            .filter(Boolean)
        : [];
    // A select or radio group with nothing to choose is unusable; render it as free text instead.
    const effective: FieldType =
      (type === 'select' || type === 'checkboxes' || type === 'radio') && options.length === 0
        ? 'text'
        : type;
    out.push({
      name,
      id: `${idPrefix}-${out.length + 1}-${name}`,
      label,
      type: effective,
      required: row['required'] === true,
      placeholder:
        effective === 'checkbox' ||
        effective === 'select' ||
        effective === 'checkboxes' ||
        effective === 'radio'
          ? ''
          : str(row['placeholder']),
      help: str(row['help']),
      options,
      autocomplete: autocompleteFor(name, effective),
      ...(row['look'] === 'tags' && (effective === 'radio' || effective === 'checkboxes')
        ? { look: 'tags' as const }
        : {}),
    });
  }
  return out;
}

/**
 * Where the endpoint may send a visitor back to: a same-site path, nothing else. The form
 * posts its own page path as `_next`; the route that reads it must apply this too, or the
 * field becomes an open redirect.
 */
export function safeNext(input: unknown): string | null {
  const v = typeof input === 'string' ? input : '';
  if (!v.startsWith('/') || v.startsWith('//') || v.includes('\\') || v.length > 200) return null;
  // Control characters (and a query/fragment) are exactly what a redirect target must not carry.
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f#?]/.test(v)) return null;
  return v;
}

const FORM_ID = /^[a-z][a-z0-9-]{0,63}$/;

/**
 * A form id prefix, or `undefined` when `input` is not one. The value travels in a request and
 * ends up in a redirect's fragment, so only a lowercase letter followed by letters, digits and
 * hyphens is accepted, the same grammar as a block's `anchor`.
 */
export function safeFormId(input: unknown): string | undefined {
  return typeof input === 'string' && FORM_ID.test(input) ? input : undefined;
}

/** Where a no-JS visitor lands after a form post: the page, plus the fragment of one notice. */
export interface FormReturn {
  sent: string;
  failed: string;
}

/**
 * The two redirect targets for a form post, read from the post itself: `_next` (the page, a
 * same-site path, else `/`) and `_form` (the form's id prefix, else {@link DEFAULT_FORM_ID}).
 * `<ContactForm>` renders `<prefix>-sent` and `<prefix>-error`, so the fragment reveals the
 * notice under the form that was sent even when the page has several.
 */
export function formReturn(
  data: FormData | Record<string, unknown> | null | undefined,
): FormReturn {
  const get = (key: string): unknown =>
    data == null ? undefined : data instanceof FormData ? data.get(key) : data[key];
  const page = safeNext(get('_next')) ?? '/';
  const id = safeFormId(get(FORM_ID_FIELD)) ?? DEFAULT_FORM_ID;
  return { sent: `${page}?sent=1#${id}-sent`, failed: `${page}?error=1#${id}-error` };
}

/** The endpoint a form posts to: a same-site path, defaulting to the conversion route. */
export function safeAction(input: unknown): string {
  return safeNext(input) ?? '/api/track';
}
