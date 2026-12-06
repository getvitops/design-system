/**
 * `<LanguageSwitcher />` render contract: the current language is not a link, every other one
 * carries `hreflang` and `lang`, and one link alone renders nothing.
 */
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { describe, expect, it } from 'vite-plus/test';
import LanguageSwitcher from './LanguageSwitcher.astro';

const render = async (props: Record<string, unknown>) =>
  (await AstroContainer.create()).renderToString(LanguageSwitcher, { props });

const links = [
  { lang: 'en', href: '/about', label: 'English' },
  { lang: 'fr', href: '/fr/a-propos', label: 'Français' },
];

describe('<LanguageSwitcher />', () => {
  it('links the other language and marks the current one', async () => {
    const html = await render({ links, current: 'en' });
    expect(html).toContain('aria-label="Language"');
    expect(html).toMatch(/<span lang="en" aria-current="true">English<\/span>/);
    expect(html).toMatch(/<a href="\/fr\/a-propos" hreflang="fr" lang="fr">Français<\/a>/);
    expect(html).not.toContain('href="/about"');
  });

  it('matches a regional page locale to its language', async () => {
    const html = await render({ links, current: 'fr-CA' });
    expect(html).toContain('aria-label="Langue"');
    expect(html).toMatch(/<span lang="fr" aria-current="true">Français<\/span>/);
    expect(html).toContain('href="/about"');
  });

  it('renders nothing for a single language', async () => {
    expect((await render({ links: links.slice(0, 1) })).trim()).toBe('');
  });
});
