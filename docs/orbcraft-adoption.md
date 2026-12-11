# Orbcraft adoption

## 0.17.0 (from 0.15.9, 2026-12-11)

Every capability added in 0.16.0 and 0.17.0, and what the atlas does with it. Steps were committed one by one; after
each, check, build and tests passed and 26 fixed map views (home, turf, two focus views, four projections, a click on
a district and on a place, a wheel zoom and a drag; desktop 1280 × 860 and phone 390 × 844 @2; light and dark; en
and zh) were compared pixel by pixel with the build before it, rendered in Edge with software canvas so that two
runs of one build are identical.

### Adopted

| Capability | Where | Replaces | Pixels |
| --- | --- | --- | --- |
| `orbcraft-site` and `site.config.mjs` (`/site`, 0.17) | vercel.json, precompression, checks, server, smoke test | `scripts/vercel-json.ts`, `precompress.ts`, `smoke.ts`, `perf/serve.ts`, `perf/measure.ts` (171 lines) | identical |
| `/bundler` precompression of data extensions (0.17) | the atlas `.bin` files are Brotli 11 copies like the scripts | the Vite plugin that gzipped `.bin` and the page's `DecompressionStream` (19 lines) | identical |
| `orbcraft-phone-perf` (`/perf`, 0.16) | `bun run perf` | `scripts/perf/measure.ts` | — |
| `mountCameraView` + `mapCameras` (`/view/interact`, 0.17) | map page: drag, pinch, wheel, keys, inertia; the projection switch is `controller.setModel` | `mountMapView` and a projection rebuilt for every pick | identical |
| `pickFirst`, `pointPicker`, `regionPicker` (`/overlays/pick`, 0.17) | click on a place (9 px) or a sub-district | the hand-written nearest-place search | identical |
| `layoutLabels` (`/labels`, 0.17) | place labels (one candidate east of the marker, no gap) | the hand-written box test | identical |
| `featurePaths` winding (0.16, behaviour change) | turf overlay | `rewindForD3` by hand; no `asWound` needed (no complement is drawn) | identical |
| camera `fit` / `fitCamera` (0.16–0.17) | home view per projection and size; `?focus=` on a district; "Zoom to it" (`controller.fit`, 500 ms) | the hand-derived `fitZoom` and centre offset | every view moves (intended): the city is centred and fitted |
| `FrameLink` `local-plane` + `frameToParent` (`/content/frames`, 0.16) | the city plane declares its link to Earth; `planeToGlobe` goes through it | `sphereDestination` by hand | city.bin, turf.bin byte-identical |
| `transformRegionLayer`, `densifyGeometry` (`/content/transform`, 0.16) | plane → Earth with 300 m steps | the site's densify-and-move (25 lines) | byte-identical |
| `unionRegionGroups` (`/content/union`, 0.16) | gang turf from sub-districts | polygon-clipping unions | same vertices and areas for all 11 records; ring starts differ, so the dash pattern of turf outlines shifts |
| `seedPartition` with masks (`/content/seeds`, 0.16–0.17) | the sub-district cells in the water and the land | d3-delaunay + polygon-clipping (about 40 lines; three dependencies removed) | same vertices, plus the authored coast vertex (-4350, -1600) polygon-clipping dropped as collinear: the refined coast of Wellsprings changes there, Heywood's label point moves; single anti-aliasing pixels at some junctions |
| `buildRegionTopology(..., {ringStarts: false})` | arcs as long as possible | — | 85 → 69 arcs, city.bin 25,434 → 25,208 B (25,322 before the round); ≤ 20 pixels per view differ, by ≤ 8/255 (anti-aliasing where arcs used to end) |
| `modelProfile` + `Placement` (`/content/model`, 0.17) | 46 positions with `placement: {basis: 'inferred'}` and the map's claims | — | — |
| `nonEntityRefs` (audit, 0.16) | claims about `map` and `turf` | two false `dangling-ref` warnings | — |

### Not used, and why

| Capability | Why not |
| --- | --- |
| `ringWinding` at the poles, `caps: 'd3'`, `splitLayerAtAntimeridian`, `/content/antimeridian` | the city is at 120.8° W, 35.4° N: no pole, no antimeridian |
| `windForSphere`, `sphereSurface` | no area is shown; the partition is refined in the metric plane, then moved |
| `roundingGuard` / encoder `verify` | the globe partition is checked at 1e-9° before encoding and the tests decode and check it; to adopt when the digits are lowered |
| `/content/levels` | one 25 kB file holds all five levels and is needed at once |
| `/content/repair` | the partition is clean (no repair needed) |
| `/content/nearest`, `/geodesy/locate` | positions are drawn by the editors from relative descriptions, not estimated from stated distances |
| `/content/days`, ordinal eras, relative ages | the chronicle counts years of the setting only |
| `ClaimLink.locator` | the claims cite works without page, quest or chapter pointers yet; to add when entries are rechecked |
| `textPolicy`, `forbiddenFields`, `contentGuard` | the atlas has prose (not a names-only site) |
| `NameRecord.verification`, `nameRecordsFrom` | the names are checked (customary or editorial standing already recorded) |
| schematic frames, `realm`, `PlaceRef.level`, nesting layouts | one metric frame and one era; earlier eras (docs/remaining.md) may use `level` |
| `graticuleLabelRequests` | `graticuleLabels` is kept: the map never shows the hidden hemisphere (zoom ≥ 8), and the site wrote no filter of its own |
| `borderClasses` | every border is drawn with one pen now; coast against district borders is a design choice still open |
| `/raster` Worker, `afterFirstPaint` | 24 regions draw in one frame on a 4× slowed phone; nothing is deferred |
| plane cameras, `planeScaleBar` | the default view is the azimuthal equidistant projection on Earth (which shows the plane undistorted), so the sphere camera serves every projection |
| `outlineContentPack({datings: true})` | the chronicle loads its chunk anyway for the claims and sources |
| `/data/shapefile`, `/data/contours`, `/raster` | no external data |

### Site code deleted

`scripts/vercel-json.ts` 32, `scripts/precompress.ts` 11, `scripts/smoke.ts` 52, `scripts/perf/serve.ts` 32,
`scripts/perf/measure.ts` 44 (171 lines); in `scripts/build-map.ts` the Voronoi/clipping cells, the densify-and-move
and the turf unions (159 → 125 lines), in `vite.config.ts` the gzip plugin (12 lines), in `src/map/atlas.ts` the
gzip inflation (5 lines), in `src/pages/MapPage.tsx` `fitZoom`, the nearest-place search, the projection for picks
and the label box test. Dependencies removed: d3-delaunay, polygon-clipping, @types/d3-delaunay. The checks report
0 issues (`orbcraft-site check`: vercel-json, vercelignore, licensing); `.vercelignore`'s `perf/` became `/perf/`
so it no longer hides `scripts/perf`.
