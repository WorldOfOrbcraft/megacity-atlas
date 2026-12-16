# Library needs

## Orbcraft 0.17.0 (2026-12-11)

The five needs of 0.15.9 (below) are met by the library and the site now uses its answers. What this round found,
written as general capabilities rather than patches for this site:

1. **A first-screen budget after the build.** The site keeps `scripts/first-screen-size.ts` (24 lines): it reads the
   built `index.html`, the route table of the inline preload script, and the files (in `assets-identity/` once
   `orbcraft-site precompress` has run), and fails above 160 KB Brotli 11. `firstScreenGuard` covers the build
   graph, not bytes. An `orbcraft-site size` (or a `/site` checker) that takes the routes of `site.config.mjs`,
   follows Vite's manifest to each route's static imports and preloads, reads either layout (plain or
   precompressed) and checks a budget per route would serve every site with a budget.
2. **Route preloads as a bundler plugin.** `vite.config.ts` writes an inline script (about 40 lines) that, before the
   shell runs, adds `modulepreload` links for the current route's chunks and `preload` links for its data (the
   atlas `.bin` files and `outline.json`). A `/bundler` plugin `routePreloads({routes: [[prefix, chunkName, exact]],
   data: {'/': [...]}})`, aware of `copySharedChunks` and `splitModules`, would replace it on every site whose pages
   are lazy chunks; the size check of need 1 could then read its table instead of parsing the script.
3. **Bounds of a topology's regions without materialising layers.** The map page needs the bounds of the whole map
   and of each region (camera `fit`, "Zoom to it"); it gets them from `topologyToLayers` + `regionBounds`, which
   builds every ring in the browser once. A `topologyBounds(topology, layer?)` from the arcs (per region and whole)
   would be cheaper and keep `./content`'s layer code out of the page.
4. **Labels across the painter and the layout engine.** District and sub-district names are drawn by the region
   painter (`label`), place names by `layoutLabels`; they do not avoid each other (`labelKeepOut` and
   `placedLabelBoxes` can chain them, in one direction). A painter option that returns its label requests
   (`labelRequests(projection)` with candidates from `regionLabelAnchors`), so one `layoutLabels` call ranks regions
   and places together, would give #110/#113's single ranking to painter users.
5. **Placement in the page.** Positions now carry `placement` (`inferred` everywhere here), but nothing in
   `/react/content` shows it; a small `PlacementBadge` (basis label in the reader's language, the note and the claims
   on demand), like the name-standing chips, would let every site show how a position was arrived at.
6. **Ring starts of generated partitions.** `seedPartition` and `unionRegionGroups` start rings at arbitrary
   vertices; `buildRegionTopology` keeps ring starts as arc ends by default (`ringStarts: true`), so a generated
   partition got 85 arcs instead of 69 until the site passed `ringStarts: false`. Generated layers could start their
   rings at a junction (or the topology default could ignore starts of generated layers), and the docs of
   `seedPartition` could point at the option.

## Orbcraft 0.15.9 (first version) — all met

1. **Local metric plane frames.** Met by 0.16.0's `FrameLink` `local-plane` and `./content/frames`
   (`frameToParent`); `transformRegionLayer` and `densifyGeometry` (`./content/transform`) replace the site's
   densify-and-move.
2. **Fit-to-extent zoom for a small extent.** Met by `fitCamera` (0.16.0) and the camera model's `fit` / the
   controller's `fit` (0.17.0); the map page fits the city and districts with it.
3. **Records winding for drawing.** Met by 0.16.0: `featurePaths` winds polygons for d3 on a sphere (`woundForSphere`).
4. **Overlapping layer from a partition.** Met by 0.16.0's `unionRegionGroups` (`./content/union`); polygon-clipping
   is gone from the site.
5. **Audit subjects.** Met by 0.16.0's `nonEntityRefs`; the claims about `map` and `turf` are no longer dangling.

## Orbcraft 0.20.0 upgrade (2026-12-12)

Open items 3 and 6 are now met:

- 3: MapPage uses `topologyBounds`.
- 6: `ringStarts` defaults to false, so the explicit `ringStarts: false` is gone. The map bytes are unchanged.

Items 1, 2 and 5 exist in the library now (`orbcraft-site size`, `routePreload` and `./react/model` `PlacementBadge`) but were not adopted in this round.

Item 4 is still open: region-painter names and point labels in one layout pass.

## Orbcraft 0.23.0 upgrade (2026-12-15)

Adopted `localized` and `NAME_STANDING_LABELS` of `./content`. Nothing new is missing; item 4 (region-painter names and point labels in one layout pass) is still open.

## Orbcraft 0.24.0 upgrade (2026-12-15)

Adopted (closing items 1, 2, 4 and 5):

- 1: `orbcraft-site size` (`firstScreen: {from: 'html', route: '/', data: [...]}`); `scripts/first-screen-size.ts` deleted (same 122,156 B).
- 2: `routePreload` of `./bundler` with `{public: 'content/outline.json'}` (0.24.0) and `checkData: 'error'`; the 40-line plugin deleted.
- 4: region-painter names and point labels in one layout pass: resolved, painter `labelLayout` + `labelCandidates` (`regionLabelCandidates` with `nudgeOffsets`), place markers as `keepOut`.
- 5: `PlacementBadge` of `./react/model` on entry pages; names through `NameList`.
- `fetchBytes` replaces `bytes()`; `scaleBar` of `./guides` draws a scale bar (marked as the editors' scale).

New:

- **Parallel datings with a clash mark.** The chronicle keeps its own list: `Datings` heads each event with its main time (the span the site already shows as the year) and has no mark for families that disagree, and `TimeAxis` is a zoomable BP-scale axis, not a fixed 1990–2080 strip with lanes. A `Datings` option to leave out the main time and to flag differing datings (`data-clash`) would let the site use it.

Deferred: `orbcraft-phone-perf --site` (measurement only), `placeDescribed` notes (no relative descriptions in the data yet), hex aggregation (not asked for).

## Orbcraft 0.25.0 upgrade (2026-12-15)

Resolved by the library:

- **Parallel datings with a clash mark** (0.24.0 entry): resolved. The chronicle's strip is `TimeAxis` with `fixed`, `ticks` (`calendarTicks(system, windowOfYears(system, 1990, 2080), {step: 15, origin: 1990})`), `stackMarkers` and per-marker `href` / `muted`; each event's datings go through `Datings` with `showMain={false}`, which marks families that disagree (`data-clash`). The SVG strip, `SPAN`, `x()` and the clash markup are deleted. Years are written without digit groups (`grouping: false` on the setting's calendar).
- **One label set**: `createMapLabels` of `./labels` replaces the page's `together` hand-over (`labelLayout`, `labelCandidates`, `nameCandidates`, the markers as `keepOut`): the painters hand their names to `labels.regions(painter, {font, minSize})`, places come in with `labels.point(..., {marker: 4})`, one `labels.layout`, drawn with `drawMapLabel`. Place names may now sit on any of the eight sides of their marker (they had only the east side).
- **Projection menu table**: `./projections/catalog`'s choices replace `PROJECTIONS`' names and loaders; the city plane and the globe keep the site's names.
- **Budget items**: closed. `firstScreen.budget` removed; `orbcraft-site size` reports only.

Still open: `orbcraft-phone-perf --site` (measurement only), `placeDescribed` notes (no relative descriptions in the data), hex aggregation (not asked for).

## orbcraft 0.26.0 (2026-12-15)

Resolved by the library:

- **`orbcraft-phone-perf --site`, `perf.interactions`** (0.24.0/0.25.0 entries): wired. `site.config.mjs` has a `perf` block (the map page, mobile preset, the `map-drawn` mark, a drag and a wheel step on the canvas) and `npm run perf` is `orbcraft-phone-perf --site`. First frame 1.6 s on the throttled phone profile, drag p95 114 ms, wheel p95 115 ms.

Still open:

- `placeDescribed` notes: there are no relative descriptions ("in the district of", "north of") in the data to place from; writing them would be inventing placements, so it stays out.
- Hex aggregation: not asked for; the plan marks it as a density illustration only.

New: `perf.interactions` runs its steps on every page of `pages`, and a page without a canvas fails with "no visible canvas". A per-page `interactions` (or a `pages` entry carrying its own steps) would let one block measure the map page with gestures and the text pages without.

## Orbcraft 0.27.0

- Adopted the shared style sheets and parchment preset with site colour overrides, shell and navigation, map cards, and UI states. Map painting follows live colour-scheme changes.
- At high zoom the same editorial coordinates support smaller area labels and improved place-label priority. Cards surface the existing area relationship. Official-resolution geometry and additional locations require independently checked evidence.
- Resolved the per-page performance interactions request. The map runs drag and wheel steps while the other routes run page-load measurements.
