// Worker entry: EmDashWorker serves Astro's fetch handler and runs EmDash's scheduled() handler,
// which the Cron Trigger in wrangler.jsonc drives. It must be the default export: scheduled
// Workers Cache purges (pages published on a schedule) go through the default entrypoint, and
// the legacy object export cannot run them. PluginBridge is the sandbox Durable Object,
// re-exported here so its binding resolves. Co-editing (EmDashRoom, EmDashRoomSite) is off, so
// those classes are not exported.
export { EmDashWorker as default, PluginBridge } from '@emdash-cms/cloudflare/worker';
