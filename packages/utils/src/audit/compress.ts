/**
 * A compressing reverse proxy for the audit.
 *
 * `astro preview` sends every response uncompressed. A deployed site never does: Cloudflare
 * compresses text at the edge (brotli for browsers that ask for it). Lighthouse prices each request
 * by its transfer size, so auditing the preview directly charged a page for about five times the
 * HTML, CSS and JS a visitor downloads, and every LCP budget was judged against a network that
 * production does not have. Putting this in front of the local server makes the transfer sizes
 * match the edge's, which is the point of the audit.
 *
 * It only adds what the edge adds: a response the upstream already encoded, a non-text type, or a
 * client that did not ask for compression passes through untouched. Node built-ins only.
 */
import { createServer, request, type IncomingMessage, type ServerResponse } from 'node:http';
import { constants, createBrotliCompress, createGzip } from 'node:zlib';

/** The types Cloudflare compresses by default, reduced to what a built site serves. */
const COMPRESSIBLE =
  /^(?:text\/|application\/(?:javascript|json|ld\+json|manifest\+json|xml|xhtml\+xml|rss\+xml|atom\+xml)|image\/svg\+xml)/i;

/** Which encoding to apply, given the request's `Accept-Encoding` and the response's headers. */
export function chooseEncoding(
  acceptEncoding: string | undefined,
  headers: {
    'content-type'?: string | undefined;
    'content-encoding'?: string | undefined;
    'cache-control'?: string | undefined;
  },
  method = 'GET',
): 'br' | 'gzip' | undefined {
  if (method === 'HEAD') return undefined;
  if (headers['content-encoding']) return undefined;
  if (/\bno-transform\b/i.test(headers['cache-control'] ?? '')) return undefined;
  if (!COMPRESSIBLE.test(headers['content-type'] ?? '')) return undefined;
  const accepts = (name: string) =>
    (acceptEncoding ?? '')
      .split(',')
      .map((part) => part.trim().split(';'))
      .some(([coding, ...params]) => {
        if (coding?.toLowerCase() !== name) return false;
        const q = params.find((p) => p.trim().startsWith('q='));
        return !q || Number(q.trim().slice(2)) > 0;
      });
  if (accepts('br')) return 'br';
  if (accepts('gzip')) return 'gzip';
  return undefined;
}

export interface CompressingProxy {
  url: string;
  stop: () => Promise<void>;
}

/** Serve `upstream` (an `http://host:port` origin) on a free local port, compressed. */
export function startCompressingProxy(upstream: string): Promise<CompressingProxy> {
  const target = new URL(upstream);
  const server = createServer((req: IncomingMessage, res: ServerResponse) => {
    const forward = request(
      {
        hostname: target.hostname,
        port: target.port,
        method: req.method,
        path: req.url,
        // The upstream must answer uncompressed for this to decide; the Host stays the client's
        // view so absolute URLs the site builds from it point back through the proxy.
        headers: { ...req.headers, 'accept-encoding': 'identity' },
      },
      (upstreamRes) => {
        const headers = { ...upstreamRes.headers };
        const encoding = chooseEncoding(
          req.headers['accept-encoding'],
          headers as Parameters<typeof chooseEncoding>[1],
          req.method,
        );
        if (!encoding) {
          res.writeHead(upstreamRes.statusCode ?? 502, headers);
          upstreamRes.pipe(res);
          return;
        }
        delete headers['content-length'];
        headers['content-encoding'] = encoding;
        const vary = headers.vary ? String(headers.vary) : '';
        if (!/\baccept-encoding\b/i.test(vary))
          headers.vary = vary ? `${vary}, Accept-Encoding` : 'Accept-Encoding';
        res.writeHead(upstreamRes.statusCode ?? 502, headers);
        const zip =
          encoding === 'br'
            ? // Quality 4: Cloudflare's on-the-fly level, not the maximum a build step would use.
              createBrotliCompress({ params: { [constants.BROTLI_PARAM_QUALITY]: 4 } })
            : createGzip({ level: 6 });
        upstreamRes.pipe(zip).pipe(res);
      },
    );
    forward.on('error', () => {
      if (!res.headersSent) res.writeHead(502);
      res.end();
    });
    req.pipe(forward);
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address() as { port: number };
      resolve({
        url: `http://127.0.0.1:${port}`,
        stop: () =>
          new Promise<void>((done) => {
            server.closeAllConnections?.();
            server.close(() => done());
          }),
      });
    });
  });
}
