/**
 * Writes the hosting step makes into a project's own files, as pure text/object functions.
 *
 * `patchDefaultUrl` follows `patchSiteKey`'s rule: merge into the **raw, on-disk** config, never
 * the resolved one, so `extends` and shorthand shapes are not normalised into a copy nothing
 * builds from. `setDatabaseId` edits `wrangler.jsonc` as text because the file carries comments
 * a JSON round-trip would delete.
 */

/** Set `site.environments[env].defaultUrl`, leaving everything else exactly as it was. */
export function patchDefaultUrl(
  raw: Record<string, unknown>,
  defaultUrl: string,
  env = 'production',
): Record<string, unknown> {
  const site = (raw['site'] ?? {}) as Record<string, unknown>;
  const environments = (site['environments'] ?? {}) as Record<string, Record<string, unknown>>;
  return {
    ...raw,
    site: {
      ...site,
      environments: { ...environments, [env]: { ...environments[env], defaultUrl } },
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
  const trimmed = withoutOld.replace(/,?\s*$/, '');
  const next = `${trimmed},\n${indent}"database_id": "${id}",${block[2]}`;
  return {
    source: source.slice(0, block.index) + next + source.slice(block.index + block[0].length),
    changed: true,
  };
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
