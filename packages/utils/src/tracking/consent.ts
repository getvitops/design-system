/**
 * What the visitor chose about `marketing`, as read on the server.
 *
 * The banner's choice lives in the `vitops_consent` cookie, which the browser already sends with
 * every request, so a Worker can read the same fact the page acted on. This mirrors
 * `@getvitops/core`'s consent store (`parse()`), and mirrors rather than imports it because
 * `@getvitops/core/consent` is the DOM runtime bundle (its top-level `scan()` has no place in a
 * Worker) and this package does not depend on core. `core`'s `store.test.ts` pins the cookie name and
 * version to the constants below, so a change on one side fails a test on the other.
 *
 * Same rule as the store: anything unreadable is "unasked", never a permissive guess. The three
 * states are kept apart because they mean different things to a caller:
 *
 *  - `granted`: the visitor said yes.
 *  - `declined`: the visitor said no. This always wins, even over a stale `_ac` cookie.
 *  - `unasked`: no cookie, a tampered one, a future schema version, or a category never put to
 *    the visitor. Not a refusal, and not evidence of consent either.
 */
import { readCookie } from './cookie.ts';

/** Pinned to `COOKIE_NAME` in `@getvitops/core`'s consent store. */
export const CONSENT_COOKIE = 'vitops_consent';
/** Pinned to `COOKIE_VERSION` in `@getvitops/core`'s consent store. */
export const CONSENT_COOKIE_VERSION = 2;

export type MarketingConsent = 'granted' | 'declined' | 'unasked';

export function readMarketingConsent(cookieHeader: string | null | undefined): MarketingConsent {
  const raw = readCookie(cookieHeader, CONSENT_COOKIE);
  if (!raw) return 'unasked';
  let data: unknown;
  try {
    data = JSON.parse(decodeURIComponent(raw));
  } catch {
    return 'unasked';
  }
  if (typeof data !== 'object' || data === null) return 'unasked';
  const record = data as Record<string, unknown>;
  if (record['v'] !== CONSENT_COOKIE_VERSION) return 'unasked';
  const choices = record['c'];
  if (typeof choices !== 'object' || choices === null) return 'unasked';
  const flag = (choices as Record<string, unknown>)['marketing'];
  if (flag === true) return 'granted';
  if (flag === false) return 'declined';
  return 'unasked';
}
