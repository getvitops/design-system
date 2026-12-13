/**
 * Every decision `vitops setup turnstile` makes, as one pure function.
 *
 * Pure in the load-bearing sense: no `fetch`, no `fs`, no clock, no stdin. The
 * executor (`cloudflare.ts`) lists the account's widgets and creates the missing one;
 * this module decides, from that observation, what is left to do. The same split
 * `ads/plan.ts` and `onboarding/plan.ts` make, for the same two payoffs: `--dry` is a
 * *complete* account of a run, and `--check` is an honest drift report.
 *
 * Idempotency lives here. A widget that already covers the site's domains resolves
 * to `skip`, so a re-run is all skips by construction rather than by the executor
 * checking twice. An existing widget is *adopted* (its public site key is written to the
 * config) and, when the site has grown a hostname it does not cover, *extended*: `update`
 * only ever adds domains (the executor merges, never replaces), and there is no delete verb.
 *
 * The secret is the one thing an existing widget cannot give back: Cloudflare shows it only at
 * creation and at rotation, and a Worker secret cannot be read either. So a worker added after the
 * widget (a later stage) can only get one by rotating, which `--rotate-secret` asks for
 * explicitly. Rotation keeps the old secret valid for two hours, so production keeps verifying
 * until the new value lands on it.
 */
import { table } from '../plan-format.ts';
import type { TurnstileSetup, TurnstileState, WidgetSummary } from './types.ts';

export type StepAction = 'create' | 'update' | 'skip' | 'blocked';

export interface StepPlan {
  action: StepAction;
  detail: string;
}

export interface TurnstilePlan {
  /** Create the widget in Cloudflare. */
  widget: StepPlan;
  /** Write the public site key to `site.security.turnstile.siteKey`. */
  config: StepPlan;
  /** Put `VITOPS_TURNSTILE_SECRET` on every site worker (new widget, or `--rotate-secret`). */
  secret: StepPlan;
  /** The widget the config should point at, when one already exists (adopted). */
  adopt?: WidgetSummary | undefined;
  /** Hostnames the widget will cover (for an `update`, the existing ones plus the new). */
  domains: string[];
  /** What only a human can do — most importantly, where the secret goes. */
  reminders: string[];
}

/** Cloudflare caps a widget at 10 domains; more is a plan-time refusal, not an API 400. */
export const MAX_DOMAINS = 10;

const covers = (w: WidgetSummary, domains: string[]): boolean =>
  domains.every((d) => w.domains.some((wd) => d === wd || d.endsWith(`.${wd}`)));

export function plan(setup: TurnstileSetup, state: TurnstileState): TurnstilePlan {
  const reminders = [
    'The secret is shown once, at creation, and never written to vitops.json: this run puts it on every site worker. If that fails, `npx wrangler secret put VITOPS_TURNSTILE_SECRET` on each, or rerun with `--rotate-secret`.',
  ];

  if (setup.domains.length === 0)
    return {
      widget: {
        action: 'blocked',
        detail:
          'no hostnames to protect — set site.domains.canonical or site.environments.<env>.url',
      },
      config: { action: 'blocked', detail: 'needs a widget first' },
      secret: { action: 'blocked', detail: 'needs a widget first' },
      domains: [],
      reminders: [],
    };
  if (setup.domains.length > MAX_DOMAINS)
    return {
      widget: {
        action: 'blocked',
        detail: `${setup.domains.length} hostnames, but Cloudflare allows ${MAX_DOMAINS} per widget`,
      },
      config: { action: 'blocked', detail: 'needs a widget first' },
      secret: { action: 'blocked', detail: 'needs a widget first' },
      domains: setup.domains,
      reminders: [],
    };

  if (state.unreadable)
    return {
      widget: { action: 'blocked', detail: `could not read the account: ${state.unreadable}` },
      config: { action: 'blocked', detail: 'needs a widget first' },
      secret: { action: 'blocked', detail: 'needs a widget first' },
      domains: setup.domains,
      reminders: [],
    };

  if (!state.accountId)
    return {
      widget: {
        action: 'blocked',
        detail:
          'no Cloudflare account id — set CLOUDFLARE_ACCOUNT_ID (or use a token that can list accounts)',
      },
      config: { action: 'blocked', detail: 'needs a widget first' },
      secret: { action: 'blocked', detail: 'needs a widget first' },
      domains: setup.domains,
      reminders: [],
    };

  // The config's own key wins: if it names a widget in this account, that is the one.
  const configured = setup.siteKey
    ? state.widgets.find((w) => w.sitekey === setup.siteKey)
    : undefined;
  if (setup.siteKey && !configured) {
    // A key that no widget in this account owns is drift (typo, another account, a deleted
    // widget). Creating a second widget would hide it, so stop and say so.
    return {
      widget: {
        action: 'blocked',
        detail: `site.security.turnstile.siteKey ${setup.siteKey} matches no widget in this account — remove it to let setup adopt or create one`,
      },
      config: { action: 'blocked', detail: 'config key is unverified' },
      secret: { action: 'blocked', detail: 'config key is unverified' },
      domains: setup.domains,
      reminders: [],
    };
  }

  const existing = configured ?? state.widgets.find((w) => covers(w, setup.domains));
  if (existing) {
    const uncovered = setup.domains.filter((d) => !covers(existing, [d]));
    const merged = [...existing.domains, ...uncovered];
    if (merged.length > MAX_DOMAINS)
      return {
        widget: {
          action: 'blocked',
          detail: `adding ${uncovered.join(', ')} to "${existing.name}" would exceed Cloudflare's ${MAX_DOMAINS} hostnames per widget — remove one in the dashboard`,
        },
        config: { action: 'blocked', detail: 'needs a widget first' },
        secret: { action: 'blocked', detail: 'needs a widget first' },
        domains: setup.domains,
        reminders: [],
      };
    return {
      widget:
        uncovered.length === 0
          ? {
              action: 'skip',
              detail: `widget "${existing.name}" already covers ${setup.domains.join(', ')}`,
            }
          : {
              action: 'update',
              detail: `add ${uncovered.join(', ')} to widget "${existing.name}" (existing hostnames are kept)`,
            },
      config:
        setup.siteKey === existing.sitekey
          ? { action: 'skip', detail: 'site key already in vitops.json' }
          : { action: 'create', detail: `write ${existing.sitekey} to vitops.json` },
      secret: setup.rotate
        ? {
            action: 'update',
            detail:
              'rotate the secret (the old one stays valid for two hours) and write it to every site worker',
          }
        : {
            action: 'skip',
            detail: 'an existing widget keeps its secret; --rotate-secret to rotate it',
          },
      adopt: existing,
      domains: merged,
      reminders: setup.rotate
        ? []
        : [
            'The secret of an existing widget cannot be read back. A worker without VITOPS_TURNSTILE_SECRET (a stage added later, a lost secret) fails its forms closed: rerun with `--rotate-secret` to rotate it and write it to every site worker.',
          ],
    };
  }

  return {
    widget: {
      action: 'create',
      detail: `create "${setup.name}" (managed) for ${setup.domains.join(', ')}`,
    },
    config: { action: 'create', detail: 'write the new site key to vitops.json' },
    secret: { action: 'create', detail: 'write the new secret to every site worker' },
    domains: setup.domains,
    reminders,
  };
}

/** Any step that isn't a skip — the live state or the config has drifted. */
export function hasDrift(p: TurnstilePlan): boolean {
  return p.widget.action !== 'skip' || p.config.action !== 'skip';
}

const GLYPH: Record<StepAction, string> = { create: '+', update: '~', skip: '·', blocked: '!' };

export function formatPlan(p: TurnstilePlan): string {
  const rows = (
    [
      ['widget', p.widget],
      ['config', p.config],
      ['secret', p.secret],
    ] as const
  ).map(([name, step]) => [GLYPH[step.action], name, step.detail]);
  return table(['', 'step', 'detail'], rows, p.reminders);
}

export type StepStatus = 'created' | 'updated' | 'present' | 'blocked' | 'deferred' | 'failed';

export interface TurnstileResult {
  step: string;
  status: StepStatus;
  detail: string;
}

export function formatSummary(results: TurnstileResult[]): string {
  return table(
    ['step', 'status', 'detail'],
    results.map((r) => [r.step, r.status, r.detail]),
    [],
  );
}
