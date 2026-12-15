/**
 * The **Legal pages** admin page and its dashboard widget (see `../legal-route.ts`).
 *
 * Plain elements with a few inline styles, not the framework CSS: like the design-system page this
 * runs inside EmDash's admin, which the site's stylesheet must not reach, and the admin's own
 * component library is not a dependency of this package.
 *
 * The page is the place a person reads the generated text and signs it off. **Mark reviewed** sends
 * back the hash of the text it displayed, so approving a document that changed underneath the
 * reviewer fails (409) instead of recording approval of words nobody read.
 *
 * Each card also holds the page's **meta description**. Left empty, the page uses
 * `site.legal.<doc>.description`, else the generated default (shown as the placeholder). It is
 * metadata, not document text, so saving it never changes the review state.
 */
import * as React from 'react';
import { apiFetch } from 'emdash/plugin-utils';

const ROUTE = '/_emdash/api/plugins/vitops/legal';

type Status = 'unreviewed' | 'changed' | 'reviewed';

interface Doc {
  doc: string;
  /** `en` or `fr`; one card per language a document is published in. */
  locale: string;
  key: string;
  path: string;
  title: string;
  /** The description the page uses now. */
  description: string;
  /** What it would be without an override here: the config's, else the generated default. */
  defaultDescription: string;
  status: Status;
  hash: string;
  reviewedAt?: string;
  reviewedBy?: string;
  html: string;
}

interface Listing {
  documents: Doc[];
  needsReview: number;
}

const LABEL: Record<Status, string> = {
  unreviewed: 'Not reviewed',
  changed: 'Changed since review',
  reviewed: 'Reviewed',
};
const COLOUR: Record<Status, string> = {
  unreviewed: '#b45309',
  changed: '#b91c1c',
  reviewed: '#15803d',
};

const h = React.createElement;

/** Longer than this, a search result cuts the description off (`LEGAL_DESCRIPTION_MAX`). */
const DESCRIPTION_MAX = 160;

function useListing(): {
  listing: Listing | undefined;
  error: string | undefined;
  reload: () => void;
} {
  const [listing, setListing] = React.useState<Listing>();
  const [error, setError] = React.useState<string>();
  const reload = React.useCallback(() => {
    apiFetch(ROUTE)
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        setListing((await res.json()) as Listing);
        setError(undefined);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : String(err)));
  }, []);
  React.useEffect(reload, [reload]);
  return { listing, error, reload };
}

const when = (iso: string | undefined): string =>
  iso ? new Date(iso).toLocaleDateString('en-CA', { dateStyle: 'long' }) : '';

function badge(status: Status): React.ReactElement {
  return h(
    'strong',
    { style: { color: COLOUR[status] } },
    status === 'reviewed' ? '✓ ' : '⚠ ',
    LABEL[status],
  );
}

function DocumentCard({ d, reload }: { d: Doc; reload: () => void }): React.ReactElement {
  const [busy, setBusy] = React.useState(false);
  const [message, setMessage] = React.useState<string>();
  const send = async (body: Record<string, unknown>): Promise<void> => {
    setBusy(true);
    setMessage(undefined);
    try {
      const res = await apiFetch(ROUTE, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ doc: d.doc, locale: d.locale, ...body }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        setMessage(err.error ?? `HTTP ${res.status}`);
      }
      reload();
    } finally {
      setBusy(false);
    }
  };
  return h(
    'section',
    {
      style: { border: '1px solid #d4d4d8', borderRadius: 8, padding: '1rem', marginBlock: '1rem' },
    },
    h(
      'header',
      { style: { display: 'flex', gap: '1rem', alignItems: 'baseline', flexWrap: 'wrap' } },
      h('h2', { style: { margin: 0 }, lang: d.locale }, d.title),
      badge(d.status),
      h('a', { href: d.path, target: '_blank', rel: 'noreferrer' }, `View ${d.path}`),
    ),
    d.status === 'reviewed'
      ? h(
          'p',
          null,
          `Reviewed ${when(d.reviewedAt)}${d.reviewedBy ? ` by ${d.reviewedBy}` : ''}. `,
          'The public page shows this date instead of the review notice.',
        )
      : h(
          'p',
          null,
          d.status === 'changed'
            ? 'This document reads differently than when it was reviewed, so the public page shows the review notice again. '
            : 'The public page shows a review notice until this is marked reviewed. ',
          'Read it through, check it against what the site actually does, then mark it reviewed.',
        ),
    h(
      'details',
      { open: d.status !== 'reviewed' },
      h('summary', null, 'Preview'),
      h('div', {
        style: { maxHeight: '24rem', overflow: 'auto', padding: '0 1rem', background: '#fafafa' },
        dangerouslySetInnerHTML: { __html: d.html },
      }),
    ),
    h(
      'p',
      { style: { display: 'flex', gap: '.75rem', alignItems: 'center' } },
      d.status !== 'reviewed'
        ? h(
            'button',
            { type: 'button', disabled: busy, onClick: () => void send({ hash: d.hash }) },
            'Mark reviewed',
          )
        : h(
            'button',
            { type: 'button', disabled: busy, onClick: () => void send({ revoke: true }) },
            'Remove review',
          ),
      message ? h('span', { role: 'alert', style: { color: COLOUR.changed } }, message) : null,
    ),
    h(DescriptionField, { d, busy, send }),
  );
}

/**
 * The meta description editor. Empty means "no override": the placeholder shows what the page
 * falls back to, and **Use default** clears a saved override.
 */
function DescriptionField({
  d,
  busy,
  send,
}: {
  d: Doc;
  busy: boolean;
  send: (body: Record<string, unknown>) => Promise<void>;
}): React.ReactElement {
  const saved = d.description === d.defaultDescription ? '' : d.description;
  const [value, setValue] = React.useState(saved);
  React.useEffect(() => setValue(saved), [saved]);
  const id = `legal-description-${d.key}`;
  const length = (value.trim() || d.defaultDescription).length;
  return h(
    'div',
    { style: { display: 'grid', gap: '.5rem' } },
    h('label', { htmlFor: id, style: { fontWeight: 600 } }, 'Meta description'),
    h(
      'p',
      { id: `${id}-hint`, style: { margin: 0, color: '#52525b' } },
      'What search results show under this page’s title. Leave empty to use the default shown.',
    ),
    h('textarea', {
      id,
      lang: d.locale,
      rows: 3,
      value,
      placeholder: d.defaultDescription,
      'aria-describedby': `${id}-hint ${id}-count`,
      onChange: (e: React.ChangeEvent<HTMLTextAreaElement>) => setValue(e.target.value),
      style: { width: '100%', font: 'inherit' },
    }),
    h(
      'p',
      { style: { display: 'flex', gap: '.75rem', alignItems: 'center', margin: 0 } },
      h(
        'button',
        {
          type: 'button',
          disabled: busy || value.trim() === saved,
          onClick: () => void send({ description: value }),
        },
        'Save description',
      ),
      saved
        ? h(
            'button',
            { type: 'button', disabled: busy, onClick: () => void send({ description: '' }) },
            'Use default',
          )
        : null,
      h(
        'span',
        {
          id: `${id}-count`,
          style: { color: length > DESCRIPTION_MAX ? COLOUR.changed : '#52525b' },
        },
        `${length} / ${DESCRIPTION_MAX} characters`,
      ),
    ),
  );
}

export function LegalPagesPage(): React.ReactElement {
  const { listing, error, reload } = useListing();
  return h(
    'div',
    { style: { padding: '1.5rem', maxWidth: '60rem' } },
    h('h1', null, 'Legal pages'),
    h(
      'p',
      null,
      'Generated from this site’s configuration. They are a starting point, not legal advice: ',
      'have a person responsible for the business read each one before marking it reviewed.',
    ),
    error ? h('p', { role: 'alert' }, `Could not load the documents: ${error}`) : null,
    !listing && !error ? h('p', null, 'Loading…') : null,
    listing && listing.documents.length === 0
      ? h(
          'p',
          null,
          'No legal documents are enabled. Turn them on under ',
          h('code', null, 'site.legal'),
          ' in vitops.json.',
        )
      : null,
    ...(listing?.documents ?? []).map((d) => h(DocumentCard, { key: d.key, d, reload })),
  );
}

/** Dashboard widget: the documents that still need a person, or a quiet all-clear. */
export function LegalWidget(): React.ReactElement {
  const { listing, error } = useListing();
  if (error || !listing || listing.documents.length === 0) return h('div');
  const pending = listing.documents.filter((d) => d.status !== 'reviewed');
  if (pending.length === 0) return h('p', null, '✓ All legal pages have been reviewed.');
  return h(
    'div',
    null,
    h(
      'p',
      { style: { color: COLOUR.unreviewed } },
      h(
        'strong',
        null,
        `${pending.length} legal page${pending.length === 1 ? '' : 's'} need review.`,
      ),
      ' Visitors see a notice on them until you do.',
    ),
    h(
      'ul',
      null,
      ...pending.map((d) =>
        h('li', { key: d.key }, `${d.title} (${d.locale.toUpperCase()}): `, badge(d.status)),
      ),
    ),
    h('a', { href: '/_emdash/admin/plugins/vitops/legal' }, 'Review them'),
  );
}
