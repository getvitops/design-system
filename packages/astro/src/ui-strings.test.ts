import { afterEach, describe, expect, it } from 'vite-plus/test';
import { DEFAULT_LOCALE_GLOBAL, pageLocale, ui, uiEn, uiFr } from './ui-strings.ts';

const placeholders = (text: string) =>
  [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1] ?? '').sort((a, b) => a.localeCompare(b));

describe('the UI string catalog', () => {
  it('has a French string for exactly the English keys', () => {
    expect(Object.keys(uiFr).sort()).toEqual(Object.keys(uiEn).sort());
  });

  it('uses the same placeholders in both languages', () => {
    for (const key of Object.keys(uiEn) as (keyof typeof uiEn)[])
      expect(placeholders(uiFr[key]), key).toEqual(placeholders(uiEn[key]));
  });

  it('fills placeholders and picks French for any fr locale', () => {
    expect(ui('en', 'openNamed', { label: 'menu' })).toBe('Open menu');
    expect(ui('fr-CA', 'openNamed', { label: 'menu' })).toBe('Ouvrir menu');
    expect(ui('FR', 'backToTop')).toBe('Retour en haut');
    expect(ui('es', 'backToTop')).toBe('Back to top');
  });
});

describe('pageLocale', () => {
  const globals = globalThis as Record<string, unknown>;
  afterEach(() => {
    delete globals[DEFAULT_LOCALE_GLOBAL];
  });

  it('falls back to English when nothing is set', () => {
    expect(pageLocale({})).toBe('en');
  });

  it("uses the site's default locale when Astro has no current locale", () => {
    globals[DEFAULT_LOCALE_GLOBAL] = 'fr-CA';
    expect(pageLocale({})).toBe('fr-CA');
    expect(pageLocale({ currentLocale: undefined })).toBe('fr-CA');
  });

  it("prefers Astro's current locale over the site default", () => {
    globals[DEFAULT_LOCALE_GLOBAL] = 'fr-CA';
    expect(pageLocale({ currentLocale: 'en' })).toBe('en');
  });
});
