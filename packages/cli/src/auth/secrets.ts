/**
 * Putting a secret on every worker the site has, and patching `vitops.json` in place.
 *
 * The REST write (`putWorkerSecrets`) needs the worker to exist. A worker that has never been
 * deployed is exactly the state a brand-new prod-first site is in during onboarding, so that case
 * falls back to `wrangler secret put`, which creates the worker as a draft the first deploy then
 * fills. The value always travels on stdin, never argv.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { putWorkerSecret, workerNames } from '@getvitops/utils/hosting';
import { detectIndent } from '../prompt.ts';

export interface SecretOutcome {
  worker: string;
  status: 'set' | 'set-via-wrangler' | 'failed';
  message?: string | undefined;
}

/** The static template, and EmDash sites scaffolded before prod-first, still deploy a `dev` branch. */
export function detectFlow(): 'prod-first' | 'dev-main' {
  return existsSync(resolve('.github', 'workflows', 'deploy-dev.yml')) ? 'dev-main' : 'prod-first';
}

/**
 * The workers this site has: production always, stage when the config declares
 * `site.environments.stage`, and the `-dev` worker on a `dev-main` site, whose fail-closed
 * conversion route refuses every form without the secrets production gets.
 *
 * Takes the environments of the config the command was pointed at (its `--input`), never a default
 * file: reading `vitops.json` here sent an alternate config's stage nothing, and a stage declared
 * only in `vitops.json` secrets meant for another config.
 */
export function siteWorkers(
  projectName: string,
  environments: Record<string, unknown> | undefined,
  flow: 'prod-first' | 'dev-main' = detectFlow(),
): string[] {
  return workerNames(projectName, {
    stage: Boolean(environments?.['stage']),
    dev: flow === 'dev-main',
  });
}

/**
 * `site.environments` from a JSON config file, read raw, for a command that runs while the config
 * may not validate yet (a campaigns list still waiting for its id). `undefined` when unreadable.
 */
export function rawEnvironments(path: string): Record<string, unknown> | undefined {
  try {
    const raw = JSON.parse(readFileSync(path, 'utf8')) as {
      site?: { environments?: Record<string, unknown> };
    };
    return raw.site?.environments;
  } catch {
    return undefined;
  }
}

/** Wrangler's own write, for a worker the REST API says does not exist yet. */
function wranglerPut(worker: string, name: string, value: string): SecretOutcome {
  try {
    execFileSync('npx', ['wrangler', 'secret', 'put', name, '--name', worker], {
      input: value,
      stdio: ['pipe', 'ignore', 'pipe'],
    });
    return { worker, status: 'set-via-wrangler' };
  } catch (err) {
    return { worker, status: 'failed', message: (err as Error).message.split('\n')[0] };
  }
}

export async function writeWorkerSecret(
  ctx: { token: string | undefined; accountId: string | undefined },
  workers: string[],
  name: string,
  value: string,
): Promise<SecretOutcome[]> {
  const out: SecretOutcome[] = [];
  for (const worker of workers) {
    if (ctx.token && ctx.accountId) {
      const r = await putWorkerSecret(ctx.token, ctx.accountId, worker, name, value);
      if (r.ok) {
        out.push({ worker, status: 'set' });
        continue;
      }
      if (!r.notDeployed) {
        out.push({ worker, status: 'failed', message: r.message });
        continue;
      }
    }
    out.push(wranglerPut(worker, name, value));
  }
  return out;
}

/** Read a JSON config, apply a pure patch, write it back with the file's own indentation. */
export function patchJsonConfig(
  path: string,
  patch: (raw: Record<string, unknown>) => Record<string, unknown>,
): { written: boolean; reason?: string } {
  if (!path.endsWith('.json'))
    return { written: false, reason: `${path} is a module, not JSON — edit it by hand` };
  if (!existsSync(path)) return { written: false, reason: `${path} does not exist` };
  const source = readFileSync(path, 'utf8');
  const next = patch(JSON.parse(source) as Record<string, unknown>);
  writeFileSync(
    path,
    JSON.stringify(next, null, detectIndent(source)) + (source.endsWith('\n') ? '\n' : ''),
  );
  return { written: true };
}

export const describeOutcomes = (outcomes: SecretOutcome[]): string =>
  outcomes
    .map((o) =>
      o.status === 'failed' ? `${o.worker}: failed (${o.message ?? 'unknown'})` : `${o.worker}`,
    )
    .join(', ');
