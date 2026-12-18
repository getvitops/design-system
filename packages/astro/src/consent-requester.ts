/**
 * Who is asking, when a form asks for consent to send commercial email.
 *
 * Canada's anti-spam regulations (SOR/2012-36, s. 4) say a request for consent must give the name
 * the requester does business under, a mailing address plus a phone number, email address or web
 * address, and a statement that consent can be withdrawn. `<ContactForm>` states the name and the
 * withdrawal inline, and links the rest to the privacy policy's CASL section
 * (`#commercial-electronic-messages`), which carries all of it. With no privacy policy to link
 * to, the form prints the address and a contact instead, so a request is never missing them.
 *
 * Whether a link may stand in for details a request must include is not settled (the explicit
 * link allowance, s. 3(2), is for the messages themselves), which is why the name stays inline.
 *
 * Pure: the integration reads the config file and serves the result through
 * `virtual:getvitops/head`.
 */
import {
  CASL_SECTION_ID,
  enabledDocs,
  legalLocales,
  legalPath,
  defaultLegalLocale,
  type Config,
} from '@getvitops/generator';
import { resolveContact, type OrganizationLike } from './components/footer.ts';
import { resolveOrganizationName } from './routes/config-adapters.ts';

export interface ConsentRequester {
  /** The organization's name for each site locale (`organization.name`, else `legalName`). */
  names: Record<string, string>;
  /** The privacy policy's CASL section for each legal language (`en`, `fr`); empty without one. */
  details: Record<string, string>;
  /** The fallback when there is no privacy policy: postal address lines and one contact. */
  address: string[];
  phone: string | null;
  email: string | null;
  /**
   * What a request for consent cannot state, as config paths. Only filled when the site collects
   * sign-ups (`site.campaigns`), so a site without an email list is never warned.
   */
  missing: string[];
}

export function consentRequester(cfg: Config): ConsentRequester {
  const locales = [cfg.site.defaultLocale, ...Object.keys(cfg.site.locales ?? {})];
  const names: Record<string, string> = {};
  for (const locale of new Set(locales)) {
    const name = resolveOrganizationName(cfg, locale);
    if (name) names[locale] = name;
  }

  const details: Record<string, string> = {};
  if (enabledDocs(cfg).includes('privacy')) {
    const fallback = defaultLegalLocale(cfg);
    for (const locale of legalLocales(cfg))
      details[locale] = `${legalPath('privacy', locale, fallback)}#${CASL_SECTION_ID}`;
  }

  const contact = resolveContact(cfg.organization as OrganizationLike | undefined);
  const address = contact?.address ?? [];
  const phone = contact?.phone?.display ?? null;
  const email = contact?.email ?? null;

  const missing: string[] = [];
  const campaigns = cfg.site.campaigns;
  if (campaigns && campaigns.enabled !== false) {
    if (!Object.keys(names).length) missing.push('organization.name');
    if (!Object.keys(details).length) {
      if (!address.length) missing.push('organization.address (or site.legal.privacyPolicy)');
      if (!phone && !email) missing.push('organization.email or organization.phone');
    }
  }
  return { names, details, address, phone, email, missing };
}
