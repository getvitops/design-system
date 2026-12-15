import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vite-plus/test';
import { registry } from './registry/commands.ts';
import { SOP, SOP_IDS } from './sop.ts';

const html = readFileSync(new URL('../../create/assets/sop/SETUP.html', import.meta.url), 'utf8');

describe('the SOP', () => {
  it('lists exactly the steps SETUP.html has, in its order', () => {
    expect([...html.matchAll(/data-sop="([^"]+)"/g)].map((m) => m[1])).toEqual(SOP_IDS);
    expect([...html.matchAll(/data-sop-stage="([^"]+)"/g)].map((m) => m[1])).toEqual(
      SOP.map((s) => s.id),
    );
  });

  it('names only commands that exist, in their current spelling', () => {
    const paths = new Set(registry.commands.map((c) => c.path.join(' ')));
    for (const step of SOP.flatMap((s) => s.steps))
      for (const command of step.commands ?? [])
        expect(paths.has(command), `${step.id}: \`vitops ${command}\``).toBe(true);
  });

  it('has a step for everything `vitops setup` runs, and nothing it does not', () => {
    const orchestrated = registry.commands
      .filter((c) => c.setupStep)
      .map((c) => c.setupStep!.name)
      .sort((a, b) => a!.localeCompare(b!));
    const covered = SOP.flatMap((s) => s.steps)
      .map((st) => st.orchestrated)
      .filter(Boolean)
      .sort((a, b) => a!.localeCompare(b!));
    expect(covered).toEqual(orchestrated);
  });

  it('shows the command SETUP.html tells a person to run for each automated step', () => {
    for (const step of SOP.flatMap((s) => s.steps).filter((st) => st.orchestrated)) {
      const start = html.indexOf(`data-sop="${step.id}"`);
      const body = html.slice(start, html.indexOf('</label>', start));
      expect(body, step.id).toContain(`vitops ${step.commands![0]}`);
    }
  });
});
