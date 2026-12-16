import { describe, expect, test } from 'vite-plus/test';
import { validateConfig } from './config.ts';
import { defaultConfig } from './index.ts';

const config = (canonical: string): unknown => ({
  designSystem: { themes: { default: defaultConfig() } },
  organization: { name: 'Acme', email: 'a@acme.example' },
  site: {
    defaultLocale: 'en',
    locales: { en: { name: 'English' } },
    environments: { production: { url: canonical } },
    domains: { canonical },
  },
});

const errorsFor = (canonical: string): string[] => {
  const r = validateConfig(config(canonical));
  return r.ok ? [] : r.errors.map((e) => `${e.path.join('.')}: ${e.message}`);
};

describe('site.domains.canonical', () => {
  test('accepts the apex or the www host as an https origin', () => {
    expect(errorsFor('https://acme.example')).toEqual([]);
    expect(errorsFor('https://www.acme.example/')).toEqual([]);
  });

  test('refuses http, which the canonical redirect would send away from', () => {
    expect(errorsFor('http://acme.example').join('\n')).toMatch(
      /site\.domains\.canonical: must use https/,
    );
  });

  test('refuses a path', () => {
    expect(errorsFor('https://acme.example/en').join('\n')).toMatch(/bare origin/);
  });
});
