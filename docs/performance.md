# Performance — first version (2026-12-11)

Measured on the production build served by `scripts/perf/serve.ts` (Brotli 11, the cache headers of vercel.json),
with `scripts/perf/measure.ts`: 390×844 at DPR 3, 4× CPU slowdown, 150 ms RTT, 1.6 Mbps down, cold cache, median of
3 runs, one browser (Edge) at a time.

| Route | FCP | LCP | Map first frame | Transferred | JS |
| --- | --- | --- | --- | --- | --- |
| `/` | 472 ms | 1284 ms | 1557 ms | 142 KB | 100 KB |
| `/entries/afterlife` | 444 ms | 1568 ms | — | 88 KB | 63 KB |
| `/chronicle` | 464 ms | 1576 ms | — | 86 KB | 65 KB |

First screen (`bun run size`): 5 files, 345 385 B raw, **103 697 B Brotli 11** (budget 163 840 B). The shell and the
map route's chunks are guarded by `firstScreenGuard`; extended projections load on demand.

Map data: `src/map/city.bin` 25 322 B (24 sub-districts, 8 districts on 78 shared arcs, 5 levels of detail),
`src/map/turf.bin` 18 913 B (11 turf records, orbcraft.records/v1); both stored gzipped by the build
(15.3 KB + 12.2 KB).
