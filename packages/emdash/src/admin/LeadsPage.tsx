/**
 * The **Leads** admin page (see `../leads-route.ts`): the durable record of form submissions kept
 * under `site.notifications.persist`.
 *
 * Plain elements with a few inline styles, like the Legal and design-system pages: this runs inside
 * EmDash's admin, which the site's stylesheet must not reach, and the admin's own component library
 * is not a dependency of this package.
 *
 * Three things it exists to do that an inbox cannot:
 *  - **Find one person** (search by email) and **export** what is held about them, which is the
 *    answer to an access request.
 *  - **Erase** everything held for an address, which is the answer to an erasure request.
 *  - **Show a lead the CRM never received** (a failed delivery is flagged on the row).
 *
 * Erasure is irreversible, so it asks first, says what it will delete, and says what it will not.
 */
import * as React from 'react';
import { apiFetch } from 'emdash/plugin-utils';

const ROUTE = '/_emdash/api/plugins/vitops/leads';

interface Lead {
  id: string;
  at: number;
  retainUntil: number;
  name?: string;
  email?: string;
  phone?: string;
  pageUri?: string;
  marketing: 'granted' | 'declined' | 'unasked';
  optIn?: { lists: string[]; at: number; ip?: string; pageUri?: string };
  failedDeliveries: string[];
  fields: Record<string, string>;
}

interface Listing {
  leads: Lead[];
  cursor?: string;
  hasMore: boolean;
  pruned: number;
}

const h = React.createElement;

const CONSENT: Record<Lead['marketing'], string> = {
  granted: 'Marketing cookies: accepted',
  declined: 'Marketing cookies: declined',
  unasked: 'Marketing cookies: not asked',
};

const when = (ms: number): string => new Date(ms).toLocaleString('en-CA');
const day = (ms: number): string => new Date(ms).toLocaleDateString('en-CA', { dateStyle: 'long' });
const looksLikeEmail = (v: string): boolean => /^[^\s@]+@[^\s@]+$/.test(v.trim());

const RED = '#b91c1c';
const AMBER = '#b45309';
const box = {
  border: '1px solid #d4d4d8',
  borderRadius: 8,
  padding: '.75rem 1rem',
  marginBlock: '.5rem',
};

async function errorOf(res: Response): Promise<string> {
  const body = (await res.json().catch(() => ({}))) as { error?: string };
  return body.error ?? `HTTP ${res.status}`;
}

function LeadRow({
  lead,
  onDelete,
}: {
  lead: Lead;
  onDelete: (id: string) => void;
}): React.ReactElement {
  const who = lead.name ?? lead.email ?? lead.phone ?? 'Unknown';
  return h(
    'details',
    { style: box },
    h(
      'summary',
      {
        style: {
          cursor: 'pointer',
          display: 'flex',
          gap: '.75rem',
          flexWrap: 'wrap',
          alignItems: 'baseline',
        },
      },
      h('strong', null, who),
      lead.email && lead.name ? h('span', null, lead.email) : null,
      h('span', { style: { color: '#52525b' } }, when(lead.at)),
      lead.failedDeliveries.length
        ? h(
            'span',
            { style: { color: RED }, title: 'Delivery failed; the notification email states why.' },
            `⚠ not delivered to ${lead.failedDeliveries.join(', ')}`,
          )
        : null,
    ),
    h(
      'dl',
      { style: { display: 'grid', gridTemplateColumns: 'max-content 1fr', gap: '.25rem 1rem' } },
      ...Object.entries(lead.fields).flatMap(([k, v]) => [
        h('dt', { key: `${k}-k`, style: { color: '#52525b' } }, k),
        h('dd', { key: `${k}-v`, style: { margin: 0, whiteSpace: 'pre-wrap' } }, v),
      ]),
      lead.pageUri
        ? [
            h('dt', { key: 'page-k', style: { color: '#52525b' } }, 'Sent from'),
            h('dd', { key: 'page-v', style: { margin: 0 } }, lead.pageUri),
          ]
        : null,
    ),
    h('p', { style: { marginBlock: '.5rem 0' } }, CONSENT[lead.marketing]),
    lead.optIn
      ? h(
          'p',
          { style: { margin: '.25rem 0 0' } },
          `Opted in to ${lead.optIn.lists.join(', ')} on ${when(lead.optIn.at)}`,
          lead.optIn.ip ? ` from ${lead.optIn.ip}` : '',
          '.',
        )
      : null,
    h(
      'p',
      { style: { display: 'flex', gap: '1rem', alignItems: 'center', marginBlock: '.75rem 0' } },
      h('span', { style: { color: '#52525b' } }, `Kept until ${day(lead.retainUntil)}`),
      h(
        'button',
        {
          type: 'button',
          onClick: () => {
            if (window.confirm(`Delete this submission from ${who}? This cannot be undone.`))
              onDelete(lead.id);
          },
        },
        'Delete',
      ),
    ),
  );
}

export function LeadsPage(): React.ReactElement {
  const [query, setQuery] = React.useState('');
  const [applied, setApplied] = React.useState('');
  const [leads, setLeads] = React.useState<Lead[]>([]);
  const [cursor, setCursor] = React.useState<string>();
  const [loaded, setLoaded] = React.useState(false);
  const [pruned, setPruned] = React.useState(0);
  const [error, setError] = React.useState<string>();
  const [notice, setNotice] = React.useState<string>();
  const [busy, setBusy] = React.useState(false);

  const load = React.useCallback(async (email: string, from?: string): Promise<void> => {
    setBusy(true);
    try {
      const params = new URLSearchParams();
      if (email) params.set('email', email);
      if (from) params.set('cursor', from);
      const res = await apiFetch(`${ROUTE}${params.size ? `?${params}` : ''}`);
      if (!res.ok) throw new Error(await errorOf(res));
      const data = (await res.json()) as Listing;
      setLeads((prev) => (from ? [...prev, ...data.leads] : data.leads));
      setCursor(data.hasMore ? data.cursor : undefined);
      if (!from) setPruned(data.pruned);
      setApplied(email);
      setError(undefined);
      setLoaded(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }, []);

  React.useEffect(() => void load(''), [load]);

  const post = async (
    body: Record<string, unknown>,
  ): Promise<Record<string, unknown> | undefined> => {
    setBusy(true);
    setNotice(undefined);
    try {
      const res = await apiFetch(ROUTE, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        setError(await errorOf(res));
        return undefined;
      }
      setError(undefined);
      return (await res.json()) as Record<string, unknown>;
    } finally {
      setBusy(false);
    }
  };

  const exportCsv = async (): Promise<void> => {
    setBusy(true);
    try {
      const res = await apiFetch(
        `${ROUTE}?format=csv${applied ? `&email=${encodeURIComponent(applied)}` : ''}`,
      );
      if (!res.ok) throw new Error(await errorOf(res));
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement('a');
      a.href = url;
      a.download =
        /filename="([^"]+)"/.exec(res.headers.get('content-disposition') ?? '')?.[1] ?? 'leads.csv';
      a.click();
      URL.revokeObjectURL(url);
      setNotice(
        res.headers.get('x-vitops-truncated')
          ? 'The export was capped at 5,000 records and is not complete. Narrow it by email address.'
          : undefined,
      );
      setError(undefined);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const erase = async (): Promise<void> => {
    if (
      !window.confirm(
        `Permanently delete every submission stored for ${applied}? This cannot be undone.\n\n` +
          'It does not remove their details from your CRM, an email-list tool, or notification emails already sent.',
      )
    )
      return;
    const result = await post({ action: 'erase', email: applied });
    if (!result) return;
    setNotice(
      result['complete']
        ? `Deleted ${String(result['deleted'])} submission(s) for ${applied}. Remember the CRM, any email list and past notification emails.`
        : `Deleted ${String(result['deleted'])} submission(s), but there are more. Run it again to finish.`,
    );
    await load(applied);
  };

  const remove = async (id: string): Promise<void> => {
    if (await post({ action: 'delete', id })) await load(applied);
  };

  const canErase = applied !== '' && looksLikeEmail(applied) && leads.length > 0;

  return h(
    'div',
    { style: { padding: '1.5rem', maxWidth: '60rem' } },
    h('h1', null, 'Leads'),
    h(
      'p',
      null,
      'Every form submission is kept here, with what the visitor agreed to and where it was delivered. ',
      'Records are deleted automatically after the retention period set in ',
      h('code', null, 'site.notifications.persist'),
      '. This is personal information: only administrators can see this page.',
    ),
    h(
      'form',
      {
        style: { display: 'flex', gap: '.5rem', flexWrap: 'wrap', marginBlock: '1rem' },
        onSubmit: (e: React.FormEvent) => {
          e.preventDefault();
          setNotice(undefined);
          void load(query.trim());
        },
      },
      h('input', {
        type: 'search',
        value: query,
        placeholder: 'Find a person by email address',
        'aria-label': 'Email address',
        style: { minWidth: '18rem' },
        onChange: (e: React.ChangeEvent<HTMLInputElement>) => setQuery(e.target.value),
      }),
      h('button', { type: 'submit', disabled: busy }, 'Search'),
      applied
        ? h(
            'button',
            {
              type: 'button',
              disabled: busy,
              onClick: () => {
                setQuery('');
                setNotice(undefined);
                void load('');
              },
            },
            'Show everyone',
          )
        : null,
    ),
    h(
      'p',
      { style: { display: 'flex', gap: '.75rem', flexWrap: 'wrap', alignItems: 'center' } },
      h(
        'button',
        { type: 'button', disabled: busy || leads.length === 0, onClick: () => void exportCsv() },
        applied ? `Download everything held for ${applied} (CSV)` : 'Download all (CSV)',
      ),
      canErase
        ? h(
            'button',
            { type: 'button', disabled: busy, style: { color: RED }, onClick: () => void erase() },
            `Erase everything for ${applied}`,
          )
        : null,
    ),
    error
      ? h('p', { role: 'alert', style: { color: RED } }, `Something went wrong: ${error}`)
      : null,
    notice ? h('p', { role: 'status', style: { color: AMBER } }, notice) : null,
    pruned > 0
      ? h(
          'p',
          { style: { color: '#52525b' } },
          `${pruned} expired submission(s) were deleted when this page opened.`,
        )
      : null,
    !loaded && !error ? h('p', null, 'Loading…') : null,
    loaded && leads.length === 0
      ? h(
          'p',
          null,
          applied
            ? `Nothing is stored for ${applied}.`
            : 'No submissions are stored yet. If forms are being submitted, check that ' +
                'site.notifications.persist is set in vitops.json and the site has been redeployed.',
        )
      : null,
    ...leads.map((lead) =>
      h(LeadRow, { key: lead.id, lead, onDelete: (id: string) => void remove(id) }),
    ),
    cursor
      ? h(
          'p',
          null,
          h(
            'button',
            { type: 'button', disabled: busy, onClick: () => void load(applied, cursor) },
            'Load more',
          ),
        )
      : null,
  );
}
