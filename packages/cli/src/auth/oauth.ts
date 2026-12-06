/**
 * Authorization-code OAuth with a localhost loopback redirect, for `vitops crm connect`.
 *
 * The agency owns one OAuth app per provider (Zoho Bigin, Jobber); the client's account is
 * authorised by whoever runs the command signing in once in a browser. The redirect lands on a
 * short-lived server bound to 127.0.0.1 only, so the code never crosses a network.
 *
 * Providers match redirect URIs exactly, so the port is fixed (default 8976, `--port` to change)
 * and the redirect URI must be registered on the app as `http://127.0.0.1:<port>/callback`.
 *
 * The pure parts (`buildAuthorizeUrl`, `parseCallback`, `pkcePair`) are exported and unit-tested;
 * `oauthLoopback` composes them with a real server and `fetch`.
 */
import { execFile } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';

export const DEFAULT_LOOPBACK_PORT = 8976;

export interface OAuthRequest {
  authorizeUrl: string;
  tokenUrl: string;
  clientId: string;
  clientSecret: string;
  scopes: string[];
  /** Provider-specific query params (Zoho wants `access_type=offline` and `prompt=consent`). */
  extraParams?: Record<string, string> | undefined;
  /** Scope separator: Zoho joins with `,`, most providers with a space. */
  scopeSeparator?: string | undefined;
  port?: number | undefined;
  timeoutMs?: number | undefined;
  /** S256 PKCE, for providers that support it. */
  pkce?: boolean | undefined;
}

export interface OAuthTokens {
  accessToken: string;
  refreshToken?: string | undefined;
  expiresIn?: number | undefined;
  /** The provider's whole token response, for fields this module does not model (`api_domain`). */
  raw: Record<string, unknown>;
}

export const redirectUri = (port: number): string => `http://127.0.0.1:${port}/callback`;

export function pkcePair(random: Buffer = randomBytes(32)): {
  verifier: string;
  challenge: string;
} {
  const verifier = random.toString('base64url');
  return { verifier, challenge: createHash('sha256').update(verifier).digest('base64url') };
}

export function buildAuthorizeUrl(
  req: OAuthRequest,
  state: string,
  port: number,
  challenge?: string,
): string {
  const url = new URL(req.authorizeUrl);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('client_id', req.clientId);
  url.searchParams.set('redirect_uri', redirectUri(port));
  // Jobber takes its scopes from the app's own configuration, so none is sent.
  if (req.scopes.length) url.searchParams.set('scope', req.scopes.join(req.scopeSeparator ?? ' '));
  url.searchParams.set('state', state);
  for (const [k, v] of Object.entries(req.extraParams ?? {})) url.searchParams.set(k, v);
  if (challenge) {
    url.searchParams.set('code_challenge', challenge);
    url.searchParams.set('code_challenge_method', 'S256');
  }
  return url.toString();
}

export type CallbackResult =
  | { ok: true; code: string }
  | { ok: false; message: string; ignore?: boolean };

/** Judge one request to the loopback server. A stray request (favicon) is ignored, not fatal. */
export function parseCallback(rawUrl: string, expectedState: string): CallbackResult {
  const url = new URL(rawUrl, 'http://127.0.0.1');
  if (url.pathname !== '/callback') return { ok: false, message: 'not the callback', ignore: true };
  const error = url.searchParams.get('error');
  if (error)
    return {
      ok: false,
      message: `${error}: ${url.searchParams.get('error_description') ?? ''}`.trim(),
    };
  if (url.searchParams.get('state') !== expectedState)
    return { ok: false, message: 'state mismatch — this response was not for this run' };
  const code = url.searchParams.get('code');
  return code ? { ok: true, code } : { ok: false, message: 'no authorization code returned' };
}

const describeError = (json: Record<string, unknown>): string => {
  const e = json['error_description'] ?? json['error'];
  return typeof e === 'string' ? e : 'no access_token';
};

export async function exchangeCode(
  req: OAuthRequest,
  code: string,
  port: number,
  verifier: string | undefined,
  fetchImpl: typeof fetch = fetch,
): Promise<OAuthTokens> {
  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    client_id: req.clientId,
    client_secret: req.clientSecret,
    redirect_uri: redirectUri(port),
    ...(verifier ? { code_verifier: verifier } : {}),
  });
  const res = await fetchImpl(req.tokenUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });
  const json = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok || typeof json['access_token'] !== 'string')
    throw new Error(`token exchange failed (${res.status}): ${describeError(json)}`);
  return {
    accessToken: json['access_token'],
    refreshToken: typeof json['refresh_token'] === 'string' ? json['refresh_token'] : undefined,
    expiresIn: typeof json['expires_in'] === 'number' ? json['expires_in'] : undefined,
    raw: json,
  };
}

/** Best-effort browser launch. The URL is always printed too: a headless box has no browser. */
function openBrowser(url: string): void {
  const [cmd, args] =
    process.platform === 'darwin'
      ? ['open', [url]]
      : process.platform === 'win32'
        ? ['cmd', ['/c', 'start', '', url]]
        : ['xdg-open', [url]];
  execFile(cmd!, args as string[], () => {});
}

/** Run the whole flow: print/open the authorize URL, wait for the redirect, exchange the code. */
export async function oauthLoopback(
  req: OAuthRequest,
  opts: {
    open?: (url: string) => void;
    log?: (line: string) => void;
    fetchImpl?: typeof fetch;
  } = {},
): Promise<OAuthTokens> {
  const port = req.port ?? DEFAULT_LOOPBACK_PORT;
  const state = randomBytes(16).toString('hex');
  const pkce = req.pkce ? pkcePair() : undefined;
  const url = buildAuthorizeUrl(req, state, port, pkce?.challenge);
  const log = opts.log ?? ((l: string) => console.log(l));

  const code = await new Promise<string>((resolve, reject) => {
    const server = createServer((request, response) => {
      const r = parseCallback(request.url ?? '/', state);
      if (!r.ok && r.ignore) {
        response.writeHead(404).end();
        return;
      }
      response.writeHead(r.ok ? 200 : 400, { 'content-type': 'text/plain; charset=utf-8' });
      response.end(
        r.ok ? 'Connected. You can close this tab and return to the terminal.' : r.message,
      );
      clearTimeout(timer);
      server.close();
      if (r.ok) resolve(r.code);
      else reject(new Error(r.message));
    });
    const timer = setTimeout(
      () => {
        server.close();
        reject(new Error('timed out waiting for the browser redirect'));
      },
      req.timeoutMs ?? 5 * 60_000,
    );
    server.on('error', (err: NodeJS.ErrnoException) => {
      clearTimeout(timer);
      reject(
        new Error(
          err.code === 'EADDRINUSE'
            ? `port ${port} is in use — pass --port <n> (and register http://127.0.0.1:<n>/callback on the app)`
            : err.message,
        ),
      );
    });
    server.listen(port, '127.0.0.1', () => {
      log(`Open this URL to authorise (redirects to ${redirectUri(port)}):\n  ${url}`);
      (opts.open ?? openBrowser)(url);
    });
  });

  return exchangeCode(req, code, port, pkce?.verifier, opts.fetchImpl);
}
