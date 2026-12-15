# Performance

2026-12-15, orbcraft 0.25.0: no size budget any more. `firstScreen.budget` (160 KiB) is gone from `site.config.mjs`;
`orbcraft-site size` still measures and prints the first screen. The budgets named below are history.

## Orbcraft 0.17.0 (2026-12-11)

Both builds served by Orbcraft's `serveVercel` with their own vercel.json (Brotli 11 copies, cache headers);
`orbcraft-phone-perf` (412 × 823 @1.75, 4× CPU, 150 ms RTT, 1.6 Mbit/s, cold cache), median of 5 runs, two rounds
alternating before / after (another site's agent was measuring on the machine at the same time). Before = 0.15.9
build of the first version; after = this round's build before the last arc change.

| Route | FCP | LCP | Map first frame | TBT | Transferred | JS | Requests |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `/` before | 492 / 492 ms | 1384 / 1384 ms | 1666 / 1663 ms | 458 / 463 ms | 143.9 KB | 100.7 KB | 9 |
| `/` after | 488 / 476 ms | 1376 / 1324 ms | 1665 / 1612 ms | 484 / 371 ms | 142.8 KB | 103.8 KB | 8 |
| `/entries/afterlife` before | 472 / 468 ms | 1604 / 1616 ms | — | 77 / 83 ms | 89.2 KB | 63.2 KB | 8 |
| `/entries/afterlife` after | 476 / 448 ms | 1640 / 1516 ms | — | 89 / 0 ms | 89.3 KB | 63.1 KB | 8 |
| `/chronicle` before | 484 / 484 ms | 1604 / 1592 ms | — | 151 / 152 ms | 87.3 KB | 65.5 KB | 9 |
| `/chronicle` after | 472 / 456 ms | 1592 / 1536 ms | — | 167 / 100 ms | 85.1 KB | 63.3 KB | 8 |

Page loads are level within the noise; the map route has one request less (the `.bin` preloads are no longer
fetched twice in two encodings — Brotli copies instead of gzip files) and the chronicle loads 2 KB less (no world
definition). Interactions (`/`, 390 × 844 @2, 4× CPU, median of 3, two rounds alternating): click → card 142 / 130 ms
before, 107 / 101 ms after (picking on the projection last drawn instead of building one); frame interval during a
drag and a wheel zoom 16.7 ms (p95 83 ms) in both.

First screen (`bun run size`): 4 files, **107,267 B Brotli 11** (budget 163,840 B; 103,697 B before): the map
chunk carries the camera controller, gestures, pickers and the label engine (+3.7 KB). Chronicle chunk 10.2 → 4.9
kB raw. Atlas data: `city.bin` 25,208 B (Brotli 11 copy about 12.6 kB), `turf.bin` 18,917 B (about 10.2 kB);
before, gzip -9 files of 15.3 + 12.2 kB. Build output: 29 files, 745,644 B (30 files, 719,354 B before);
after `orbcraft-site precompress` 57 files, 971,235 B (57 files, 919,977 B before).

## First version (2026-12-11)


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
