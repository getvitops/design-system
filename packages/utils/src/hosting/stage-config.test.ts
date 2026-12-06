import { describe, expect, test } from 'vite-plus/test';
import { stageWranglerConfig } from './stage-config.ts';

const prod = {
  name: 'acme',
  routes: [{ pattern: 'acme.ca', custom_domain: true }],
  d1_databases: [{ binding: 'DB', database_name: 'acme', database_id: 'prod-id' }],
  r2_buckets: [{ binding: 'MEDIA', bucket_name: 'acme-media' }],
  triggers: { crons: ['* * * * *'] },
  env: { x: 1 },
  images: { binding: 'IMAGES' },
};

describe('stageWranglerConfig', () => {
  test('rewrites identity and data targets, keeps the rest', () => {
    const out = stageWranglerConfig(prod, 'stage-id');
    expect(out.name).toBe('acme-stage');
    expect(out.routes).toEqual([{ pattern: 'stage.acme.ca', custom_domain: true }]);
    expect(out.d1_databases).toEqual([
      { binding: 'DB', database_name: 'acme-stage', database_id: 'stage-id' },
    ]);
    expect(out.r2_buckets).toEqual([{ binding: 'MEDIA', bucket_name: 'acme-media-stage' }]);
    expect(out.images).toEqual({ binding: 'IMAGES' });
    expect(out.triggers).toBeUndefined();
    expect(out.env).toBeUndefined();
  });

  test('never mutates the input', () => {
    stageWranglerConfig(prod, 'stage-id');
    expect(prod.d1_databases[0]!.database_id).toBe('prod-id');
    expect(prod.name).toBe('acme');
  });

  test('refuses without a stage database id', () => {
    expect(() => stageWranglerConfig(prod, '')).toThrow(/production database/);
  });

  test('no custom domain keeps routes absent (workers.dev only)', () => {
    const { routes: _routes, ...noRoutes } = prod;
    expect(stageWranglerConfig(noRoutes, 'x').routes).toBeUndefined();
  });
});
