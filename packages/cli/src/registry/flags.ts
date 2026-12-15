/**
 * Command-line flags, declared once as `zod/mini` schemas.
 *
 * A flag is a zod schema carrying its help text (and its short alias) as `z.globalRegistry`
 * metadata. Everything else is derived from that one declaration:
 *
 * - the `node:util` `parseArgs` options (string, boolean, multiple), from `z.toJSONSchema`;
 * - coercion, defaults and closed lists (`oneOf`), from the schema itself;
 * - the help text and `--help --json`, from the same JSON Schema.
 *
 * `parseArgs` still splits argv into tokens, because zod does not tokenize argv. It is imported
 * only here and in the dispatcher: an operation the site also runs inside a Worker takes an
 * already-parsed object and never reaches this module.
 */
import { resolve } from 'node:path';
import { existsSync } from 'node:fs';
import * as z from '@zod/mini';

export interface FlagMeta {
  description: string;
  /** One-letter alias, without the dash. */
  short?: string;
  /** A placeholder for the value in help (`<path>`). Omitted for booleans. */
  value?: string;
  /** Read this environment variable when the flag is absent. */
  env?: string;
  /** Use the first of these files that exists when the flag is absent (else the first). */
  files?: readonly string[];
  /** Left out of help: kept only so an old spelling still parses. */
  hidden?: boolean;
}

// The registry's own metadata keys sit beside zod's (`description`) in the JSON Schema, which is
// what lets `--help --json` hand an agent the short alias and the env fallback too.
function withMeta<T extends z.ZodMiniType>(schema: T, meta: FlagMeta): T {
  z.globalRegistry.add(schema, meta as unknown as Parameters<typeof z.globalRegistry.add>[1]);
  return schema;
}

interface StringOpts {
  short?: string;
  default?: string;
  value?: string;
  env?: string;
  files?: readonly string[];
  hidden?: boolean;
}

/** Flag builders. Every flag is optional on the command line; `default` fills it in. */
export const f = {
  string(description: string, o: StringOpts = {}) {
    const base =
      o.default !== undefined ? z._default(z.string(), o.default) : z.optional(z.string());
    return withMeta(base, { description, value: o.value ?? '<value>', ...pick(o) });
  },
  boolean(description: string, o: { short?: string; hidden?: boolean } = {}) {
    return withMeta(z._default(z.boolean(), false), { description, ...pick(o) });
  },
  /** Repeatable: `--doc privacy --doc terms`. */
  list(description: string, o: { short?: string; value?: string } = {}) {
    return withMeta(z._default(z.array(z.string()), []), {
      description,
      value: o.value ?? '<value>',
      ...pick(o),
    });
  },
  /** A closed list. The values appear in help and in the error for a bad one. */
  oneOf<const T extends readonly [string, ...string[]]>(
    values: T,
    description: string,
    o: { short?: string; default?: T[number]; env?: string } = {},
  ) {
    const e = z.enum(values);
    const base = o.default !== undefined ? z._default(e, o.default) : z.optional(e);
    return withMeta(base, { description, value: `<${values.join('|')}>`, ...pick(o) });
  },
};

function pick(o: Partial<FlagMeta>): Partial<FlagMeta> {
  const out: Partial<FlagMeta> = {};
  for (const k of ['short', 'value', 'env', 'files', 'hidden'] as const)
    if (o[k] !== undefined) (out as Record<string, unknown>)[k] = o[k];
  return out;
}

export type FlagShape = Record<string, z.ZodMiniType>;

/** One property of the derived JSON Schema: what the dispatcher and help read. */
export interface FlagInfo extends FlagMeta {
  name: string;
  kind: 'string' | 'boolean' | 'list';
  default?: unknown;
  enum?: readonly string[];
}

/** The flags of a shape, in declaration order, read back from its JSON Schema. */
export function flagInfo(shape: FlagShape): FlagInfo[] {
  const json = z.toJSONSchema(z.object(shape), { io: 'input' }) as {
    properties?: Record<string, Record<string, unknown>>;
  };
  return Object.entries(json.properties ?? {}).map(([name, p]) => {
    const kind = p['type'] === 'boolean' ? 'boolean' : p['type'] === 'array' ? 'list' : 'string';
    const description = typeof p['description'] === 'string' ? p['description'] : '';
    const info: FlagInfo = { name, kind, description };
    for (const k of ['short', 'value', 'env', 'files', 'hidden'] as const)
      if (p[k] !== undefined) (info as unknown as Record<string, unknown>)[k] = p[k];
    if (p['default'] !== undefined) info.default = p['default'];
    if (Array.isArray(p['enum'])) info.enum = p['enum'] as string[];
    return info;
  });
}

/** The `parseArgs` options for a shape. Defaults are left to zod. */
export function parseArgsOptions(
  flags: FlagInfo[],
): Record<string, { type: 'string' | 'boolean'; short?: string; multiple?: boolean }> {
  const out: Record<string, { type: 'string' | 'boolean'; short?: string; multiple?: boolean }> =
    {};
  for (const fl of flags) {
    out[fl.name] = {
      type: fl.kind === 'boolean' ? 'boolean' : 'string',
      ...(fl.short ? { short: fl.short } : {}),
      ...(fl.kind === 'list' ? { multiple: true } : {}),
    };
  }
  return out;
}

/** Fill a flag that was not given from its environment variable or its file list. */
export function applyFallbacks(
  values: Record<string, unknown>,
  flags: FlagInfo[],
  env: NodeJS.ProcessEnv = process.env,
): void {
  for (const fl of flags) {
    if (values[fl.name] !== undefined) continue;
    if (fl.env && env[fl.env]) values[fl.name] = env[fl.env];
    else if (fl.files?.length)
      values[fl.name] = fl.files.find((file) => existsSync(resolve(file))) ?? fl.files[0];
  }
}

/**
 * The parsed arguments a command receives. The accessors carry the cast `parseArgs` cannot,
 * so a command reads `a.str('input')` rather than `values.input as string`.
 */
export interface Args {
  /** A flag with a default: always a string. */
  str(name: string): string;
  /** A flag with no default: may be absent. */
  opt(name: string): string | undefined;
  /** A boolean flag. */
  flag(name: string): boolean;
  /** A repeatable flag. */
  list(name: string): string[];
  /** A path flag, resolved against the cwd. */
  path(name: string): string;
  /** Every flag, after zod applied defaults. */
  values: Record<string, unknown>;
  positionals: string[];
}

export function argsOf(values: Record<string, unknown>, positionals: string[]): Args {
  // Every non-boolean, non-list flag is a zod string, so a present value is a string.
  const text = (k: string): string | undefined =>
    typeof values[k] === 'string' ? values[k] : undefined;
  return {
    str: (k) => text(k) ?? '',
    opt: (k) => text(k),
    flag: (k) => values[k] === true,
    list: (k) => (Array.isArray(values[k]) ? (values[k] as string[]) : []),
    path: (k) => resolve(text(k) ?? ''),
    values,
    positionals,
  };
}

/** The same arguments with some flags overridden: `vitops repo check` is `repo setup --check`. */
export function withFlags(a: Args, over: Record<string, unknown>): Args {
  return argsOf({ ...a.values, ...over }, a.positionals);
}

/** Build `Args` for an in-process call, filling defaults the way the dispatcher does. */
export function argsFor(
  shape: FlagShape,
  given: Record<string, unknown> = {},
  positionals: string[] = [],
): Args {
  const values = { ...given };
  applyFallbacks(values, flagInfo(shape));
  return argsOf(z.object(shape).parse(values) as Record<string, unknown>, positionals);
}

// ── Shared fragments ────────────────────────────────────────────────────────────────────────────

/** `--input` for a command anchored to a `Config` (vitops.json). */
export const CONFIG_INPUT = {
  input: f.string('Site config: .json, or a .js/.ts module with a default export', {
    short: 'i',
    default: 'vitops.json',
    value: '<path>',
  }),
};

/** `--site-env`, falling back to `VITOPS_SITE_ENV`, then production. */
export const SITE_ENV = {
  'site-env': f.string('Environment whose values apply (site.environments.<env>)', {
    default: 'production',
    value: '<env>',
    env: 'VITOPS_SITE_ENV',
  }),
};

/** The pair every `Config`-anchored command takes. */
export const SITE = { ...CONFIG_INPUT, ...SITE_ENV };

/**
 * `--input` for a command that reads either a design system or the config that embeds one:
 * `vitops.json` when it exists, else `design-system.json`.
 */
export const DS_INPUT = {
  input: f.string('design-system.json, or the site config that embeds one', {
    short: 'i',
    value: '<path>',
    files: ['vitops.json', 'design-system.json'],
  }),
};

export const THEME = {
  theme: f.string('Which designSystem.themes entry, when --input is a site config', {
    value: '<name>',
  }),
};

export const DRY = { dry: f.boolean('Print the plan and exit. Changes nothing') };
export const CHECK = {
  check: f.boolean('Report drift and exit non-zero. Changes nothing'),
};
export const JSON_OUT = { json: f.boolean('Machine-readable output on stdout') };
