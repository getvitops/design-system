/**
 * Which DNS records at a hostname stand in the way of pointing it at a Worker.
 *
 * A Workers custom domain creates its own record for the hostname, and Cloudflare refuses (or the
 * old record keeps winning) while an address record is already there. So the records that matter
 * at a routed hostname are the ones that *route traffic*: `A`, `AAAA` and `CNAME`. Everything else
 * at that name (`MX`, `TXT`, `CAA`, `SRV`) is mail and verification, which a web cutover does not
 * touch, and deleting it silently stops the client's email. Pure; nothing here reads or writes DNS.
 */
import type { HostRecord } from './cloudflare.ts';

const ROUTING = new Set(['A', 'AAAA', 'CNAME']);

export interface HostConflicts {
  host: string;
  /** Records that point the hostname at the old site; remove these at cutover. */
  remove: HostRecord[];
  /** Records the cutover leaves alone. */
  keep: HostRecord[];
}

export function planHostConflicts(host: string, records: readonly HostRecord[]): HostConflicts {
  const at = records.filter((r) => r.name.toLowerCase() === host.toLowerCase());
  return {
    host,
    remove: at.filter((r) => ROUTING.has(r.type.toUpperCase())),
    keep: at.filter((r) => !ROUTING.has(r.type.toUpperCase())),
  };
}

const show = (r: HostRecord) => `${r.type.padEnd(5)} ${r.content}${r.proxied ? ' (proxied)' : ''}`;

export function formatHostConflicts(c: HostConflicts): string {
  if (!c.remove.length && !c.keep.length)
    return `✓ dns ${c.host}  no records yet — the custom domain can create its own`;
  const lines: string[] = [];
  if (c.remove.length) {
    lines.push(
      `! dns ${c.host}  ${c.remove.length} record${c.remove.length === 1 ? '' : 's'} point it elsewhere; delete ${c.remove.length === 1 ? 'it' : 'them'} at cutover (not before: this is the live site):`,
    );
    for (const r of c.remove) lines.push(`    delete  ${show(r)}`);
  } else lines.push(`✓ dns ${c.host}  no A/AAAA/CNAME in the way`);
  for (const r of c.keep) lines.push(`    keep    ${show(r)}`);
  return lines.join('\n');
}
