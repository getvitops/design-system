import { describe, expect, it } from 'vite-plus/test';
import { safeHref } from './index.ts';

describe('safeHref', () => {
  it.each([
    'https://example.com/a?b=1',
    'http://example.com',
    'mailto:hi@example.com',
    'tel:+16135550100',
    '/contact',
    './x',
    '../x',
    '#top',
    '?q=1',
    '//cdn.example.com/x',
  ])('allows %s', (href) => {
    expect(safeHref(href)).toBe(href);
  });

  it.each([
    'javascript:alert(1)',
    'JaVaScRiPt:alert(1)',
    ' javascript:alert(1)',
    'java\tscript:alert(1)',
    'java\nscript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'vbscript:x',
  ])('rejects %j', (href) => {
    expect(safeHref(href)).toBeUndefined();
  });

  it('treats empty and non-string values as absent', () => {
    expect(safeHref('')).toBeUndefined();
    expect(safeHref('   ')).toBeUndefined();
    expect(safeHref(undefined)).toBeUndefined();
    expect(safeHref(42)).toBeUndefined();
  });
});

describe('environment origin', () => {
  it('serves from the worker hostname until the domain is live', async () => {
    const { environmentOrigin, environmentRobots, isOnDefaultHost } = await import('./index.ts');
    const env = { url: 'https://acme.ca', defaultUrl: 'https://acme.team.workers.dev' };
    expect(environmentOrigin(env)).toBe('https://acme.team.workers.dev');
    expect(isOnDefaultHost(env)).toBe(true);
    expect(environmentRobots({ ...env, robots: 'index,follow' })).toBe('noindex,nofollow');
    expect(environmentOrigin({ ...env, onDomain: true })).toBe('https://acme.ca');
    expect(environmentRobots({ ...env, onDomain: true, robots: 'index,follow' })).toBe(
      'index,follow',
    );
  });

  it('leaves a config without defaultUrl exactly as it was', async () => {
    const { environmentOrigin, environmentRobots } = await import('./index.ts');
    expect(environmentOrigin({ url: 'https://acme.ca' })).toBe('https://acme.ca');
    expect(environmentRobots({ url: 'https://acme.ca' }, 'index,follow')).toBe('index,follow');
    expect(environmentOrigin(undefined)).toBeUndefined();
  });
});
