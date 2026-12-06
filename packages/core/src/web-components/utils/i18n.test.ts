import { describe, expect, it } from 'vite-plus/test';
import { countMessage, en, fr, localizeDefaults, message, registerMessages } from './i18n.ts';

const placeholders = (s: string): string[] =>
  [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]!).sort();

describe('i18n catalog', () => {
  it('has a French message for every English key, and no extras', () => {
    expect(Object.keys(fr).sort()).toEqual(Object.keys(en).sort());
  });

  it('keeps every placeholder in the French text', () => {
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      expect(placeholders(fr[key]), key).toEqual(placeholders(en[key]));
    }
  });

  it('has no empty message', () => {
    for (const [key, text] of [...Object.entries(en), ...Object.entries(fr)]) {
      expect(text.trim(), key).not.toBe('');
    }
  });
});

describe('message', () => {
  it('uses the primary subtag', () => {
    expect(message('fr-CA', 'copy.copied')).toBe('Copié');
    expect(message('en-CA', 'copy.copied')).toBe('Copied');
  });

  it('falls back to English for an unknown language', () => {
    expect(message('de', 'copy.copied')).toBe('Copied');
  });

  it('interpolates placeholders', () => {
    expect(message('fr', 'carousel.itemOf', { noun: 'Diapositive', n: 2, total: 5 })).toBe(
      'Diapositive 2 sur 5',
    );
  });

  it('takes a registered catalog and falls back to English for its missing keys', () => {
    registerMessages('es-MX', { 'copy.copied': 'Copiado' });
    expect(message('es', 'copy.copied')).toBe('Copiado');
    expect(message('es', 'copy.label')).toBe('Copy to clipboard');
  });
});

describe('countMessage', () => {
  it('uses each language’s plural rule', () => {
    expect(countMessage('en', 'combobox.countOne', 'combobox.countMany', 0)).toBe('0 results');
    expect(countMessage('fr', 'combobox.countOne', 'combobox.countMany', 0)).toBe('0 résultat');
    expect(countMessage('fr', 'combobox.countOne', 'combobox.countMany', 2)).toBe('2 résultats');
  });
});

describe('localizeDefaults', () => {
  const make = (lang: string, label: string) => {
    const host = { closest: () => ({ getAttribute: () => lang }), label } as unknown as Element & {
      label: string;
    };
    localizeDefaults(host, { label: 'copy.label' });
    return host.label;
  };
  it('replaces an English default on a French page', () => {
    expect(make('fr-CA', 'Copy to clipboard')).toBe('Copier dans le presse-papiers');
  });
  it('never overwrites an author value', () => {
    expect(make('fr-CA', 'Copier le code')).toBe('Copier le code');
  });
  it('leaves an English page alone', () => {
    expect(make('en', 'Copy to clipboard')).toBe('Copy to clipboard');
  });
});
