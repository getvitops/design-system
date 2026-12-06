/**
 * REST reads the hosting step needs that `wrangler` does not print.
 *
 * Structured results, never a throw, with `fetch` injected: same shape as
 * `turnstile/cloudflare.ts` and `email/cloudflare.ts`.
 */

const API = 'https://api.cloudflare.com/client/v4';

/**
 * The account's `workers.dev` subdomain (the `team` in `<name>.team.workers.dev`), or
 * `undefined` when none is registered yet or the token cannot read it.
 */
export async function fetchWorkersSubdomain(
  token: string,
  accountId: string,
  fetchImpl: typeof fetch = fetch,
): Promise<string | undefined> {
  try {
    const res = await fetchImpl(`${API}/accounts/${accountId}/workers/subdomain`, {
      headers: { authorization: `Bearer ${token}` },
    });
    const body = (await res.json()) as { success?: boolean; result?: { subdomain?: string } };
    return body.success ? body.result?.subdomain || undefined : undefined;
  } catch {
    return undefined;
  }
}
