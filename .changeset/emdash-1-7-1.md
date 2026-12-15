---
'@getvitops/create': patch
---

**`@getvitops/create`: the emdash template moves to EmDash 1.7.1** (`emdash` and `@emdash-cms/cloudflare` `^1.7.1`, from `^1.5.0`), and `src/worker.ts` now re-exports `EmDashWorker` as the default export instead of the legacy object handler. EmDash 1.7 runs scheduled Workers Cache purges (pages published on a schedule) only through `EmDashWorker`, so with the old export a scheduled publish left the cached page stale.

Existing sites: bump both packages, then replace `src/worker.ts`'s export with

```ts
export { EmDashWorker as default, PluginBridge } from '@emdash-cms/cloudflare/worker';
```

EmDash 1.6 and 1.7 add database migrations; the template's `deploy` and `deploy:stage` scripts already run `emdash migrate` before `wrangler deploy`, so nothing else changes there. EmDash 1.6 asks existing sites to run `npx emdash media repair-usage --all --url <site>` once so **Used in** counts media linked by full URL. No pattern CSS changes (no format affected).
