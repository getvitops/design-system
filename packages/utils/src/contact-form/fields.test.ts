import { describe, expect, it } from 'vite-plus/test';
import {
  DEFAULT_CONTACT_ROWS,
  fieldName,
  formReturn,
  resolveFields,
  safeAction,
  safeFormId,
  safeNext,
  slugName,
} from './fields.ts';

describe('field names', () => {
  it('derives a safe name from the label', () => {
    expect(slugName('Your full name!')).toBe('your_full_name');
    expect(slugName('Café ☕')).toBe('cafe');
  });
  it('keeps clear of every name the conversion route treats specially', () => {
    const taken = new Set<string>();
    expect(fieldName('phone', 'Phone', 'tel', taken)).toBe('tel');
    expect(fieldName('event', 'Event', 'text', taken)).toBe('event_field');
    expect(fieldName('website', 'Website', 'text', taken)).toBe('website_field');
    expect(fieldName('cf-turnstile-response', 'x', 'text', taken)).toBe('cf_turnstile_response');
  });
  it('de-duplicates and never starts with a digit', () => {
    const taken = new Set<string>();
    expect(fieldName('', 'Name', 'text', taken)).toBe('name');
    expect(fieldName('', 'Name', 'text', taken)).toBe('name_2');
    expect(fieldName('', '3 guests', 'text', new Set())).toBe('f_3_guests');
  });
});

describe('resolveFields', () => {
  it('drops unlabeled rows, coerces unknown kinds, and turns an empty select into text', () => {
    const f = resolveFields([
      { label: '' },
      { label: 'A', type: 'bogus' },
      { label: 'B', type: 'select', options: '' },
      { label: 'C', type: 'select', options: 'x\n y \n' },
    ]);
    expect(f.map((x) => [x.name, x.type])).toEqual([
      ['a', 'text'],
      ['b', 'text'],
      ['c', 'select'],
    ]);
    expect(f[2]!.options).toEqual(['x', 'y']);
  });
  it('draws a radio or checkboxes group as tags only when asked, and nothing else', () => {
    const f = resolveFields([
      { label: 'Topics', type: 'checkboxes', options: 'Web\nSEO', look: 'tags' },
      { label: 'Budget', type: 'radio', options: 'Small\nLarge', look: 'tags' },
      { label: 'Plan', type: 'select', options: 'A\nB', look: 'tags' },
      { label: 'Notes', type: 'radio', look: 'tags' },
      { label: 'When', type: 'radio', options: 'Now', look: 'boxes' },
    ]);
    expect(f.map((x) => x.look)).toEqual(['tags', 'tags', undefined, undefined, undefined]);
  });

  it('keeps a radio group with options, and turns one with none into text', () => {
    const f = resolveFields([
      { label: 'Plan', type: 'radio', options: 'Basic\n Pro ', placeholder: 'ignored' },
      { label: 'Empty', type: 'radio', options: '' },
    ]);
    expect(f.map((x) => [x.name, x.type])).toEqual([
      ['plan', 'radio'],
      ['empty', 'text'],
    ]);
    expect(f[0]!.options).toEqual(['Basic', 'Pro']);
    expect(f[0]!.placeholder).toBe('');
  });
  it('caps the number of fields', () => {
    const many = Array.from({ length: 40 }, (_, i) => ({ label: `F${i}` }));
    expect(resolveFields(many)).toHaveLength(20);
  });
});

describe('same-site paths only', () => {
  it.each(['//evil.example', 'https://evil.example', '/a\\b', '/a?x=1', '/a#f', 'contact', ''])(
    'refuses %j',
    (v) => expect(safeNext(v)).toBeNull(),
  );
  it('accepts a plain path and defaults the action', () => {
    expect(safeNext('/contact')).toBe('/contact');
    expect(safeAction(undefined)).toBe('/api/track');
    expect(safeAction('/api/enquiry')).toBe('/api/enquiry');
  });
});

describe('the default contact fields', () => {
  const fields = resolveFields(DEFAULT_CONTACT_ROWS);

  it('are name, email, phone and message, in that order', () => {
    expect(fields.map((f) => f.label)).toEqual(['Name', 'Email', 'Phone', 'Message']);
  });
  it('submit under names the route reads: the phone as `tel`, never the reserved `phone`', () => {
    expect(fields.map((f) => f.name)).toEqual(['name', 'email', 'tel', 'message']);
    expect(fields.map((f) => f.name)).not.toContain('phone');
  });
  it('require the three a lead cannot do without, and let the phone be optional', () => {
    expect(fields.map((f) => f.required)).toEqual([true, true, false, true]);
  });
});

describe('form ids', () => {
  it('prefixes every field id, keeping `form` as the default', () => {
    expect(resolveFields(DEFAULT_CONTACT_ROWS).map((f) => f.id)).toEqual([
      'form-1-name',
      'form-2-email',
      'form-3-tel',
      'form-4-message',
    ]);
    expect(resolveFields([{ label: 'Email', type: 'email' }], [], 'newsletter')[0]!.id).toBe(
      'newsletter-1-email',
    );
  });
  it('renames an author field that would shadow the form id field', () => {
    expect(fieldName('_form', 'Form', 'text', new Set())).not.toBe('_form');
  });
  it('accepts only an anchor-shaped prefix', () => {
    expect(safeFormId('form-abc123')).toBe('form-abc123');
    for (const bad of ['', 'Form', '1form', '"><b>', 'a#b', 'a b', 'x'.repeat(65), 7, null]) {
      expect(safeFormId(bad)).toBeUndefined();
    }
  });
  it('sends a visitor back to the notice of the form that was sent', () => {
    expect(formReturn({ _next: '/contact', _form: 'newsletter' })).toEqual({
      sent: '/contact?sent=1#newsletter-sent',
      failed: '/contact?error=1#newsletter-error',
    });
    const data = new FormData();
    data.set('_next', '/about');
    data.set('_form', 'form-k1');
    expect(formReturn(data).sent).toBe('/about?sent=1#form-k1-sent');
  });
  it('falls back to the root and the default form for anything unsafe', () => {
    expect(formReturn({ _next: '//evil.example', _form: '"><x' })).toEqual({
      sent: '/?sent=1#form-sent',
      failed: '/?error=1#form-error',
    });
    expect(formReturn(null).sent).toBe('/?sent=1#form-sent');
  });
});
