# Library needs (Orbcraft 0.15.9)

Found while building this atlas; each has a minimal in-site workaround.

1. **Local metric plane frames.** A city-scale frame in metres (origin, orientation, unit) has no helper: the site
   moves the plane onto Earth itself with `sphereDestination` (azimuthal equidistant about an editorial anchor,
   `src/world/frames.ts`) and densifies straight edges before the move (`scripts/build-map.ts`). A
   `planeFrameToSphere(frame)` / `localTangentPlane(anchor, radius)` pair, with an inverse, would remove both.
2. **Fit-to-extent zoom for a small extent.** `fitZoom` in `src/pages/MapPage.tsx` derives the zoom from the
   degrees of arc of the plane's extent by hand. A `zoomToBounds(projection, bounds, viewport, margin)` would do it
   for any projection.
3. **Records winding for drawing.** Records decoded from orbcraft.records/v1 keep GeoJSON winding; drawing them with
   `featurePaths` needs `rewindForD3` first, or a polygon fills the whole sphere. `featurePaths` (or `decodeRecords`
   with an option) could rewind polygons itself, as the region painter does.
4. **Overlapping layer from a partition.** Turf is the union of sub-districts per gang; the site unions the refined
   plane polygons with polygon-clipping. `dissolveRegions` only builds partitions; an `unionRegions(layer, ids)` that
   returns a geometry (not a layer) would cover overlapping overlays.
5. **Audit subjects.** `auditContentPack` reports claims whose `subject` is a site-level notion (`map`, `turf`) as
   dangling references; a way to declare such subjects would silence them honestly.
