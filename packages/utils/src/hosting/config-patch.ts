/**
 * Writes the hosting step makes into a project's own files, as pure text/object functions.
 *
 * `patchDefaultUrl` follows `patchSiteKey`'s rule: merge into the **raw, on-disk** config, never
 * the resolved one, so `extends` and shorthand shapes are not normalised into a copy nothing
 * builds from. `setDatabaseId` edits `wrangler.jsonc` as text because the file carries comments
 * a JSON round-trip would delete.
 */

/**
 * Set `site.environments[env].defaultUrl`, leaving everything else exactly as it was.
 *
 * An environment with no `url` yet gets `defaultUrl` as its `url` too, because the schema requires
 * one: without it a config with `environments: {}` came out of `setup hosting` invalid. `url` is
 * the target domain, and until there is one the site is served where it already is (the same
 * fallback `patchStageEnvironment` uses).
 */
export function patchDefaultUrl(
  raw: Record<string, unknown>,
  defaultUrl: string,
  env = 'production',
): Record<string, unknown> {
  const site = (raw['site'] ?? {}) as Record<string, unknown>;
  const environments = (site['environments'] ?? {}) as Record<string, Record<string, unknown>>;
  const { url, ...rest } = environments[env] ?? {};
  return {
    ...raw,
    site: {
      ...site,
      environments: { ...environments, [env]: { url: url || defaultUrl, ...rest, defaultUrl } },
    },
  };
}

/**
 * Pin `database_id` on the D1 binding named `binding` in a `wrangler.jsonc` source.
 * Returns the source unchanged when the binding already carries that id, or when it cannot be
 * found (the caller reports that instead of guessing).
 */
export function setDatabaseId(
  source: string,
  id: string,
  binding = 'DB',
): { source: string; changed: boolean } {
  const block = new RegExp(`(\\{[^{}]*?"binding"\\s*:\\s*"${binding}"[^{}]*?)(\\s*\\})`, 's').exec(
    source,
  );
  if (!block) return { source, changed: false };
  const body = block[1]!;
  if (new RegExp(`"database_id"\\s*:\\s*"${id}"`).test(body)) return { source, changed: false };
  const withoutOld = body.replace(/\s*"database_id"\s*:\s*"[^"]*",?/, '');
  const indent = /\n([ \t]+)"binding"/.exec(withoutOld)?.[1] ?? '    ';
  const next = `${withSeparator(withoutOld)}\n${indent}"database_id": "${id}",${block[2]}`;
  return {
    source: source.slice(0, block.index) + next + source.slice(block.index + block[0].length),
    changed: true,
  };
}

/**
 * Split one JSONC line into its code and a trailing line or block comment. Walks the line so a
 * `//` inside a string (a URL) is not taken for a comment.
 */
function splitComment(line: string): [code: string, comment: string] {
  let inString = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (inString) {
      if (c === '\\') i++;
      else if (c === '"') inString = false;
    } else if (c === '"') inString = true;
    else if (c === '/' && (line[i + 1] === '/' || line[i + 1] === '*'))
      return [line.slice(0, i), line.slice(i)];
  }
  return [line, ''];
}

/**
 * The members of a JSONC object body with a comma after the last one, ready for one more member.
 * The comma goes after the last VALUE, before any comment on its line: appended to the end, it
 * would land inside `"database_name": "acme" // production` and the next member would follow with
 * no separator, which no JSONC parser accepts. Comment-only lines after the last member stay put.
 */
function withSeparator(body: string): string {
  const lines = body.replace(/\s+$/, '').split('\n');
  for (let i = lines.length - 1; i >= 0; i--) {
    const [code, comment] = splitComment(lines[i]!);
    const value = code.replace(/\s+$/, '');
    if (!value || /^\s*\*/.test(value)) continue; // blank, or inside a block comment
    const gap = code.slice(value.length);
    lines[i] = `${value.endsWith(',') ? value : `${value},`}${gap}${comment}`;
    return lines.join('\n');
  }
  return lines.join('\n');
}

/** Set `site.notifications.email.from`, upgrading the bare-address shorthand to an object. */
export function patchEmailFrom(
  raw: Record<string, unknown>,
  from: string,
): Record<string, unknown> {
  const site = (raw['site'] ?? {}) as Record<string, unknown>;
  const notifications = (site['notifications'] ?? {}) as Record<string, unknown>;
  const email = notifications['email'];
  const channel =
    typeof email === 'string'
      ? { provider: 'cloudflare', to: email }
      : ((email ?? { provider: 'cloudflare' }) as Record<string, unknown>);
  return {
    ...raw,
    site: { ...site, notifications: { ...notifications, email: { ...channel, from } } },
  };
}

/** Set `site.crm` to the given block, merging over what is there (provider-specific keys survive). */
export function patchCrm(
  raw: Record<string, unknown>,
  crm: Record<string, unknown>,
): Record<string, unknown> {
  const site = (raw['site'] ?? {}) as Record<string, unknown>;
  const current = (site['crm'] ?? {}) as Record<string, unknown>;
  return { ...raw, site: { ...site, crm: { ...current, ...crm } } };
}

/**
 * Merge into `site.campaigns`: top-level keys shallowly, `lists` per list and per id slot, so
 * recording a new `googleContacts.group` on one list never drops another list or the slot beside it.
 */
export function patchCampaigns(
  raw: Record<string, unknown>,
  campaigns: Record<string, unknown>,
): Record<string, unknown> {
  const site = (raw['site'] ?? {}) as Record<string, unknown>;
  const current = (site['campaigns'] ?? {}) as Record<string, unknown>;
  const { lists: incoming, ...rest } = campaigns as {
    lists?: Record<string, Record<string, unknown>>;
  } & Record<string, unknown>;
  const existing = (current['lists'] ?? {}) as Record<string, Record<string, unknown>>;
  const lists: Record<string, Record<string, unknown>> = { ...existing };
  for (const [key, slots] of Object.entries(incoming ?? {}))
    lists[key] = { ...existing[key], ...slots };
  return { ...raw, site: { ...site, campaigns: { ...current, ...rest, lists } } };
}
