/**
 * Writing Worker secrets over the REST API, to every environment worker that exists.
 *
 * `wrangler secret put` writes one worker per call and needs `wrangler login`; this takes the
 * session token the run already holds. A Worker that has never been deployed has no script to hold
 * a secret, so that case is a distinct, expected result (`notDeployed`), not a failure: the caller
 * defers it until after the first deploy.
 */

const API = 'https://api.cloudflare.com/client/v4';

export interface SecretWrite {
  worker: string;
  ok: boolean;
  /** The script does not exist yet: nothing is wrong, the secret just has nowhere to live. */
  notDeployed?: boolean | undefined;
  message?: string | undefined;
}

/** Cloudflare's "script not found" (10007) or a bare 404 on the script path. */
const isNotDeployed = (status: number, errors: { code: number }[] | undefined): boolean =>
  status === 404 || Boolean(errors?.some((e) => e.code === 10007));

export async function putWorkerSecret(
  token: string,
  accountId: string,
  worker: string,
  name: string,
  value: string,
  fetchImpl: typeof fetch = fetch,
): Promise<SecretWrite> {
  try {
    const res = await fetchImpl(
      `${API}/accounts/${encodeURIComponent(accountId)}/workers/scripts/${encodeURIComponent(worker)}/secrets`,
      {
        method: 'PUT',
        headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
        body: JSON.stringify({ name, text: value, type: 'secret_text' }),
      },
    );
    const body = (await res.json().catch(() => ({}))) as {
      success?: boolean;
      errors?: { code: number; message: string }[];
    };
    if (res.ok && body.success) return { worker, ok: true };
    if (isNotDeployed(res.status, body.errors)) return { worker, ok: false, notDeployed: true };
    const first = body.errors?.[0];
    return {
      worker,
      ok: false,
      message: first ? `${first.code} ${first.message}` : `HTTP ${res.status}`,
    };
  } catch (err) {
    return { worker, ok: false, message: (err as Error).message };
  }
}

/**
 * The worker names a site can have: production always, stage when it exists, and the `-dev`
 * worker of a `dev-main` site (the static template, and EmDash sites from before prod-first).
 */
export function workerNames(
  projectName: string,
  opts: { stage?: boolean | undefined; dev?: boolean | undefined } = {},
): string[] {
  return [
    projectName,
    ...(opts.stage ? [`${projectName}-stage`] : []),
    ...(opts.dev ? [`${projectName}-dev`] : []),
  ];
}

/** Put one secret on each worker. A worker that is not deployed yet is reported, not failed. */
export async function putWorkerSecrets(
  token: string,
  accountId: string,
  workers: string[],
  name: string,
  value: string,
  fetchImpl: typeof fetch = fetch,
): Promise<SecretWrite[]> {
  const out: SecretWrite[] = [];
  for (const w of workers)
    out.push(await putWorkerSecret(token, accountId, w, name, value, fetchImpl));
  return out;
}

/** Secret names (never values) on a worker; `undefined` when it cannot be read or is not deployed. */
export async function listWorkerSecretNames(
  token: string,
  accountId: string,
  worker: string,
  fetchImpl: typeof fetch = fetch,
): Promise<string[] | undefined> {
  try {
    const res = await fetchImpl(
      `${API}/accounts/${encodeURIComponent(accountId)}/workers/scripts/${encodeURIComponent(worker)}/secrets`,
      { headers: { authorization: `Bearer ${token}` } },
    );
    const body = (await res.json()) as { success?: boolean; result?: { name: string }[] };
    return res.ok && body.success ? (body.result ?? []).map((r) => r.name) : undefined;
  } catch {
    return undefined;
  }
}
