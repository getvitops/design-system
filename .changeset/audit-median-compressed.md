---
'@getvitops/utils': minor
'@getvitops/cli': minor
---

**`vitops audit` measures what a visitor gets, and stops passing or failing by chance.**

- **Compressed like the edge.** `astro preview` sends every response uncompressed, but a deployed site is compressed by Cloudflare, and Lighthouse prices each request by its transfer size. So the audit charged every page for about five times its HTML, CSS and JS. The preview the audit starts now sits behind a small compressing proxy (brotli, or gzip for a client that only takes gzip; text types only; an already encoded response passes through). On the toolkit's own scaffold this took LCP from about 3.2 s to about 1.5 s on every page. To get the same for a local server you started yourself and pass as `--url`, add `--compress`. A deployed `--url` is already compressed and is left alone.
- **Three runs, median kept.** Lighthouse's simulated throttling varies between runs: one page measured 2.2 s on one run and 3.8 s on the next, so a single sample decided pass or fail. Each page now gets three Lighthouse runs and the report keeps the median of each metric. Use `--runs <n>` to change the number (`--runs 1` for the old speed). An audit takes about three times as long in Lighthouse.
- `@getvitops/utils/audit` exports `medianMetrics`, `startCompressingProxy` and `chooseEncoding`, and `RunOptions` takes `runs`.

Expect different numbers from the same site after upgrading: lower LCP, and fewer pages failing on a single bad run. Budgets are unchanged. Not CSS; no format affected. Other fixed-group packages: no consumer-facing change.
