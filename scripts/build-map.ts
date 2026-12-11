// Builds the city partition from data/geography.ts and writes src/map/city.bin (orbcraft.regions, two layers sharing
// arcs, with levels of detail) and src/map/turf.bin (orbcraft.records/v1: the gang turf overlay, which overlaps and
// leaves gaps, so it is not a partition).
//   bun scripts/build-map.ts            write the files
//   bun scripts/build-map.ts --verify   rebuild in memory and fail if the committed files differ
// Steps: Voronoi cells of each region's seeds (d3-delaunay), cut by the coast with polygon-clipping, snapped and
// checked with Orbcraft (snapRegionLayer, checkRegionTopology), refined with refineRegionLayer in the city plane (metres),
// moved onto Earth (frames.ts), dissolved into the districts, ranked and encoded.
import { readFileSync, writeFileSync } from 'node:fs'
import { Delaunay } from 'd3-delaunay'
import clipping, { type MultiPolygon, type Polygon, type Ring } from 'polygon-clipping'
import {
  buildRegionTopology, checkRegionTopology, dissolveRegions, encodeRecords, encodeRegionTopology, rankRegionTopology,
  refineRegionLayer, regionLayerStats, snapRegionLayer, type Region, type RegionLayer,
} from '@dajiaohuang/orbcraft/content'
import { EXTENT, FACTIONS, GROUPS, OCEAN, REGIONS, type XY } from '../data/geography'
import { planeToGlobe } from '../src/world/frames'
import { DETAIL_TOLERANCES } from '../src/map/detail'

const verify = process.argv.includes('--verify')
const close = (ring: readonly XY[]): Ring => {
  const out = ring.map(([x, y]) => [x, y] as [number, number])
  return [...out, out[0]]
}
const { x0, y0, x1, y1 } = EXTENT
const box: Polygon = [close([[x0, y0], [x1, y0], [x1, y1], [x0, y1]])]

const water = clipping.intersection([close(OCEAN)], box)
const landMask = clipping.difference(box, water)

function ringArea(ring: Ring) {
  let sum = 0
  for (let i = 0; i < ring.length - 1; i++) sum += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1]
  return sum / 2
}
const polygonArea = (polygon: Polygon) => Math.abs(ringArea(polygon[0])) - polygon.slice(1).reduce((n, r) => n + Math.abs(ringArea(r)), 0)

/** The union of the Voronoi cells of every seed of each region, within a mask. */
function cells(kind: 'land' | 'water', mask: MultiPolygon) {
  const regions = REGIONS.filter(region => region.kind === kind)
  const seeds = regions.flatMap(region => region.seeds.map(seed => ({ region, seed })))
  const voronoi = Delaunay.from(seeds.map(s => s.seed as [number, number])).voronoi([x0, y0, x1, y1])
  return regions.map(region => {
    const own: Polygon[] = []
    seeds.forEach((s, i) => { if (s.region === region) own.push([voronoi.cellPolygon(i) as Ring]) })
    const shape = clipping.intersection(clipping.union(own[0], ...own.slice(1)), mask)
      .filter(polygon => polygonArea(polygon) > 1)
    if (!shape.length) throw Error(`build-map: ${region.id} has no ${kind} inside its cells`)
    return { region, shape }
  })
}

const rounded = (shape: MultiPolygon) => shape.map(polygon => polygon.map(ring => ring.map(([x, y]) => [Number(x.toFixed(6)), Number(y.toFixed(6))])))
const pieces = [...cells('land', landMask), ...cells('water', water)]
const planeRegions: Region[] = pieces.map(({ region, shape }) => {
  const coordinates = rounded(shape)
  return {
    id: region.id,
    name: { en: region.en, zh: region.zh },
    attributes: { group: region.group, ...(region.approximate ? { approximate: true } : {}) },
    kind: region.kind,
    geometry: coordinates.length === 1 ? { type: 'Polygon', coordinates: coordinates[0] } : { type: 'MultiPolygon', coordinates },
  }
})

const planeLayer: RegionLayer = snapRegionLayer({
  id: 'subdistricts', title: { en: 'Sub-districts of the city (2077 era)', zh: '城市街区（2077 年代）' }, frame: 'city-plane', regions: planeRegions, claims: ['claim-map-editorial'],
}, 1e-3)
const problems = checkRegionTopology(planeLayer, { tolerance: 1e-4 })
if (problems.length) throw Error(`build-map: the plane partition has problems:\n${problems.slice(0, 20).map(p => `${p.region} ${p.kind} ${p.message}`).join('\n')}`)

// Coasts rougher than the borders between districts, which follow streets; the map's own edge stays straight.
const onExtent = (a: number[], b: number[]) =>
  (a[0] === x0 && b[0] === x0) || (a[0] === x1 && b[0] === x1) || (a[1] === y0 && b[1] === y0) || (a[1] === y1 && b[1] === y1)
const kindOf = new Map(planeRegions.map(region => [region.id, region.kind]))
const refined = refineRegionLayer(planeLayer, {
  seed: 'megacity-atlas/plane/1', maxSegment: 90, maxDeviation: 260,
  lock: edge => onExtent(edge.a, edge.b),
  roughness: edge => {
    const kinds = new Set(edge.regions.map(id => kindOf.get(id)))
    return kinds.size > 1 || edge.regions.length === 1 ? 0.28 : kinds.has('water') ? 0.05 : 0.07
  },
})
// Long straight edges (the map's frame) are densified before the move, so that on the globe they stay close to the
// plane's straight line instead of becoming one long great-circle arc. Points are computed from the lexically
// smaller end, so an edge shared by two regions gets the same points in both.
const DENSIFY = 300
function densify(ring: number[][]): number[][] {
  const out: number[][] = []
  for (let i = 0; i < ring.length - 1; i++) {
    const a = ring[i], b = ring[i + 1]
    out.push(a)
    const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / DENSIFY)
    if (n < 2) continue
    const flip = a[0] > b[0] || (a[0] === b[0] && a[1] > b[1])
    const [p, q] = flip ? [b, a] : [a, b]
    const mid = Array.from({ length: n - 1 }, (_, k) => [p[0] + (q[0] - p[0]) * (k + 1) / n, p[1] + (q[1] - p[1]) * (k + 1) / n])
    out.push(...(flip ? mid.reverse() : mid))
  }
  out.push(ring[ring.length - 1])
  return out
}
const move = (ring: number[][]) => densify(ring).map(p => planeToGlobe(p as unknown as XY))
const toGlobe = (shape: Region['geometry']): Region['geometry'] => shape.type === 'Polygon'
  ? { type: 'Polygon', coordinates: shape.coordinates.map(move) as never }
  : { type: 'MultiPolygon', coordinates: shape.coordinates.map(polygon => polygon.map(move)) as never }

const regionLayer: RegionLayer = {
  ...refined.layer, frame: 'earth',
  regions: refined.layer.regions.map(region => ({ ...region, geometry: toGlobe(region.geometry) })),
}
const globeProblems = checkRegionTopology(regionLayer, { tolerance: 1e-9 })
if (globeProblems.length) throw Error(`build-map: the globe partition has problems:\n${globeProblems.slice(0, 20).map(p => `${p.region} ${p.kind} ${p.message}`).join('\n')}`)

const groupName = new Map(GROUPS.map(group => [group.id, group]))
const groupLayer: RegionLayer = {
  ...dissolveRegions(regionLayer, {
    group: region => region.attributes?.group as string,
    describe: (group, members) => ({ name: { en: groupName.get(group as never)!.en, zh: groupName.get(group as never)!.zh }, kind: members[0].kind }),
  }),
  id: 'districts', title: { en: 'Districts of the city (2077 era)', zh: '城市城区（2077 年代）' }, frame: 'earth', claims: ['claim-map-editorial'],
}

const topology = buildRegionTopology([regionLayer, groupLayer])
const detail = rankRegionTopology(topology, [...DETAIL_TOLERANCES])
const atlas = encodeRegionTopology(topology, { digits: 6, detail })

// Gang turf: the union of the refined sub-districts each group is shown in (author setting, illustrative). The
// shapes overlap where gangs share ground, so they are records, not a partition.
const planeOf = new Map(refined.layer.regions.map(region => [region.id, region.geometry]))
const asMulti = (geometry: Region['geometry']): MultiPolygon => (geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates) as unknown as MultiPolygon
const turfRecords = FACTIONS.filter(faction => faction.kind !== 'corporation').map(faction => {
  const parts = faction.turf.map(id => { const g = planeOf.get(id); if (!g) throw Error(`build-map: ${faction.id} turf ${id} unknown`); return asMulti(g) })
  const shape = rounded(clipping.union(parts[0], ...parts.slice(1)))
  const geometry: Region['geometry'] = shape.length === 1 ? { type: 'Polygon', coordinates: shape[0] } : { type: 'MultiPolygon', coordinates: shape }
  return { id: faction.id, kind: faction.kind, name: { en: faction.en, zh: faction.zh }, nature: 'author-setting', geometry: toGlobe(geometry) }
})
const turf = encodeRecords(turfRecords, { digits: 6 })

const stats = regionLayerStats(regionLayer)
const summary = {
  regions: regionLayer.regions.length, land: regionLayer.regions.filter(r => r.kind === 'land').length,
  water: regionLayer.regions.filter(r => r.kind === 'water').length, groups: groupLayer.regions.length,
  verticesBefore: refined.stats.verticesBefore, verticesAfter: refined.stats.verticesAfter,
  arcs: topology.arcs.length, atlasBytes: atlas.length, turfBytes: turf.length, turfRecords: turfRecords.length, stats,
}

const outputs: [string, Uint8Array][] = [['src/map/city.bin', atlas], ['src/map/turf.bin', turf]]
if (verify) {
  const stale = outputs.filter(([file, bytes]) => {
    try { return !Buffer.from(readFileSync(file)).equals(Buffer.from(bytes)) } catch { return true }
  })
  if (stale.length) { console.error(`build-map --verify: ${stale.map(([f]) => f).join(', ')} differ from data/geography.ts; run bun run map:build`); process.exit(1) }
  console.log(`build-map --verify: ok (${summary.regions} regions, ${summary.arcs} arcs, ${atlas.length} + ${turf.length} B)`)
} else {
  for (const [file, bytes] of outputs) writeFileSync(file, bytes)
  writeFileSync('docs/map-stats.json', JSON.stringify(summary, null, 2) + '\n')
  console.log(summary)
}
