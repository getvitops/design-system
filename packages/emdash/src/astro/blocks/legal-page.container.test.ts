/**
 * `<LegalPage>` through Astro's container API: what a visitor sees for each review state, and what
 * `vitops audit` / `setup domain --check` read back from `data-legal-review`.
 */
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vite-plus/test';
import LegalPage from '../LegalPage.astro';
import type { LegalDocument } from '../legal-core.ts';

type Component = Parameters<AstroContainer['renderToString']>[0];
async function render(document: LegalDocument) {
  const container = await AstroContainer.create();
  return container.renderToString(LegalPage as unknown as Component, { props: { document } });
}

const base: LegalDocument = {
  doc: 'privacy',
  locale: 'en',
  key: 'privacy',
  path: '/privacy',
  title: 'Privacy Policy',
  description: 'How Acme handles personal information.',
  defaultDescription: 'How Acme handles personal information.',
  status: 'unreviewed',
  hash: 'h',
  translations: [{ locale: 'en', href: '/privacy' }],
  nodes: [
    { tag: 'h1', children: ['Privacy Policy'] },
    { tag: 'p', children: ['We collect <b>nothing</b>.'] },
  ] as LegalDocument['nodes'],
};

describe('<LegalPage>', () => {
  it('shows a review notice and declares pending while nobody has reviewed it', async () => {
    const html = await render(base);
    expect(html).toContain('data-legal-review="pending"');
    expect(html).toContain('role="note"');
    expect(html).toContain('has not been reviewed by a person');
    expect(html).not.toContain('Last reviewed');
  });

  it('says it changed, and keeps the notice, when the text moved since the review', async () => {
    const html = await render({ ...base, status: 'changed', reviewedAt: '2026-11-01T12:00:00Z' });
    expect(html).toContain('data-legal-review="changed"');
    expect(html).toContain('has changed since it was last reviewed');
    expect(html).not.toContain('Last reviewed');
  });

  it('swaps the notice for a quiet "Last reviewed" line once reviewed', async () => {
    const html = await render({ ...base, status: 'reviewed', reviewedAt: '2026-11-01T12:00:00Z' });
    expect(html).toContain('data-legal-review="reviewed"');
    expect(html).not.toContain('role="note"');
    expect(html).toMatch(/Last reviewed November 1, 2026\./);
  });

  it('renders the document itself, escaped, under one wrapper', async () => {
    const html = await render(base);
    expect(html).toContain('class="legal centered rhythm longform"');
    expect(html).toContain('data-legal-doc="privacy"');
    expect(html).toContain('<h1>Privacy Policy</h1>');
    expect(html).toContain('&lt;b&gt;nothing&lt;/b&gt;');
  });
});
