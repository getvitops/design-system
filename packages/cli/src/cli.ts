#!/usr/bin/env node
/**
 * `vitops`: the CLI for the Vitops toolchain.
 *
 * This file is only the argv shell. Every command, its flags (zod/mini schemas), its help and its
 * aliases are declared once in `registry/commands.ts`; `registry/dispatch.ts` turns argv into a
 * call. `vitops --help` lists them by area, and `vitops --help --json` prints the same as data.
 *
 * The CLI runs on developer machines and in CI, never in a Worker: `node:util`'s `parseArgs` and
 * the other Node builtins stay in this shell. An operation a site also needs inside its Worker
 * takes an already-parsed object and lives in a Worker-safe module.
 */
import { msg } from './args.ts';
import { fail } from './commands/shared.ts';
import { registry } from './registry/commands.ts';
import { dispatch } from './registry/dispatch.ts';

dispatch(registry, process.argv.slice(2)).catch((err) => fail(msg(err)));
