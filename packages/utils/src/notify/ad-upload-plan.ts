/**
 * Whether one conversion is reported to an ad platform server-side, as one pure function.
 *
 * Until now this decision was an inline `if` inside `createConversionRoute`, which skipped without
 * saying why and never looked at the visitor's consent. Mirrors `planCrm` / `planNotifications`:
 * `enabled`, or off with a stated `skip`, so a misconfigured site can be told what is missing.
 *
 * Pure in the load-bearing sense: no `fetch`, no clock, no credential lookup. The caller resolves
 * `credentials` and reads consent from the request and passes the facts in.
 *
 * **The consent rule.** A server-side upload sends personal data to an ad platform, so the
 * visitor's choice has to be honoured here and not only in the browser:
 *
 *  - `declined` always skips, even when a stale `_ac` cookie is still present.
 *  - `granted` and `unasked` both may go on with a click id. The capture script wrote `_ac`
 *    only after passing the site's own consent gate, so a click id is evidence of that gate, and
 *    that is what keeps a site with no consent banner working as it did before.
 *  - Hashed email/phone (Enhanced Conversions for leads) have no such gate behind them, so they are
 *    sent only for an explicit `granted` (`sendIdentifiers`), and an upload with no click id exists
 *    only on that basis. `unasked` never sends them.
 */
import { normalizeConversionActionIds } from '../ads/types.ts';
import type { AdPropertySetup } from '../ads/types.ts';
import type { MarketingConsent } from '../tracking/consent.ts';
import type { ConversionEvent } from '../tracking/types.ts';

export type AdUploadSkipKind =
  | 'not-server-reporting'
  | 'no-account'
  | 'no-conversion-action'
  | 'no-click-id'
  | 'no-credentials'
  | 'consent-declined';

export interface AdUploadPlan {
  enabled: boolean;
  /** Why it is off. Present iff `enabled` is false. */
  skip?: string;
  /** A machine-readable reason, so a caller can choose which skips are worth surfacing. */
  skipKind?: AdUploadSkipKind;
  /** The conversion action to report, when enabled. */
  conversionActionId?: string;
  /** The click id to attribute to, when enabled. */
  clickId?: { param: string; value: string };
  /** Whether hashed email/phone may be sent too: true only for an explicit `granted`. */
  sendIdentifiers?: boolean;
}

export interface AdUploadPlanInput {
  event: Pick<ConversionEvent, 'type' | 'tracking'>;
  config: Pick<AdPropertySetup, 'accountId' | 'conversionActionId' | 'reporting'> | undefined;
  /** Whether credentials for this environment resolved. The secrets themselves never come here. */
  hasCredentials: boolean;
  consent: MarketingConsent;
  /** Click-id parameter names for the platform, in precedence order. */
  clickIdParams: readonly string[];
  /** Whether the submission has an email or phone to hash. Optional: omitted means none. */
  hasIdentity?: boolean;
}

const off = (skipKind: AdUploadSkipKind, skip: string): AdUploadPlan => ({
  enabled: false,
  skip,
  skipKind,
});

export function planAdUpload(input: AdUploadPlanInput): AdUploadPlan {
  const { event, config, hasCredentials, consent, clickIdParams } = input;

  if (config?.reporting !== 'server') {
    return off('not-server-reporting', '`reporting` is not "server" for this platform.');
  }
  if (!config.accountId) return off('no-account', 'No `accountId` configured.');

  const conversionActionId = normalizeConversionActionIds(config.conversionActionId)[event.type];
  if (!conversionActionId) {
    return off('no-conversion-action', `No \`conversionActionId\` for "${event.type}" events.`);
  }

  if (consent === 'declined') {
    return off('consent-declined', 'The visitor declined `marketing` cookies.');
  }

  let clickId: { param: string; value: string } | undefined;
  for (const param of clickIdParams) {
    const value = event.tracking?.[param];
    if (value) {
      clickId = { param, value: String(value) };
      break;
    }
  }
  // Identifiers are personal data with no site-side consent gate behind them, so they need an
  // explicit grant. A click id alone is evidence of the gate (see the docblock).
  const sendIdentifiers = consent === 'granted' && input.hasIdentity === true;
  if (!clickId && !sendIdentifiers) {
    return off(
      'no-click-id',
      input.hasIdentity
        ? 'No click id, and the visitor has not granted `marketing` cookies, so email/phone cannot be sent.'
        : 'No click id on this visit to attribute to.',
    );
  }

  if (!hasCredentials) return off('no-credentials', 'No credentials for this environment.');

  return {
    enabled: true,
    conversionActionId,
    ...(clickId ? { clickId } : {}),
    sendIdentifiers,
  };
}
