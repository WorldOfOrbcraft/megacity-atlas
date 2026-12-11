// Builds the city partition from data/geography.ts and writes src/map/city.bin (orbcraft.regions, two layers sharing
// arcs, with levels of detail) and src/map/turf.bin (orbcraft.records/v1: the gang turf overlay, which overlaps and
// leaves gaps, so it is not a partition).
//   bun scripts/build-map.ts            write the files
//   bun scripts/build-map.ts --verify   rebuild in memory and fail if the committed files differ
// Steps, all Orbcraft: the Voronoi cells of each region's seeds inside the water or the land (seedPartition), snapped
// and checked (snapRegionLayer, checkRegionTopology), refined in the city plane (metres, refineRegionLayer), moved onto
// Earth by the frame's link (transformRegionLayer), dissolved into the districts, ranked and encoded; the turf is the
// union of sub-districts (unionRegionGroups).
import { readFileSync, writeFileSync } from 'node:fs'
import {
  buildRegionTopology, checkRegionTopology, dissolveRegions, encodeRecords, encodeRegionTopology, rankRegionTopology,
  refineRegionLayer, regionLayerStats, snapRegionLayer, type Region, type RegionLayer,
} from '@dajiaohuang/orbcraft/content'
import { seedPartition } from '@dajiaohuang/orbcraft/content/seeds'
import { densifyGeometry, transformRegionLayer } from '@dajiaohuang/orbcraft/content/transform'
import { unionRegionGroups } from '@dajiaohuang/orbcraft/content/union'
import { EXTENT, FACTIONS, GROUPS, OCEAN, REGIONS, type XY } from '../data/geography'
import { planeToGlobe } from '../src/world/frames'
import { DETAIL_TOLERANCES } from '../src/map/detail'

const verify = process.argv.includes('--verify')
const close = (ring: readonly XY[]) => [...ring, ring[0]].map(([x, y]) => [x, y])
const { x0, y0, x1, y1 } = EXTENT

// Every region's seeds grow in their own mask: the water first (it owns where the masks overlap), then the land,
// which is the map's rectangle; the cells of a region's seeds merge.
const { layer: seeded, empty } = seedPartition({
  surface: 'plane',
  masks: [
    { id: 'water', kind: 'water', geometry: { type: 'Polygon', coordinates: [close(OCEAN)] } },
    { id: 'land', kind: 'land', geometry: { type: 'Polygon', coordinates: [close([[x0, y0], [x1, y0], [x1, y1], [x0, y1]])] } },
  ],
  seeds: REGIONS.flatMap(region => region.seeds.map((point, i) => ({ id: `${region.id}/${i}`, point: [...point], region: region.id, mask: region.kind }))),
  layer: { id: 'subdistricts', title: { en: 'Sub-districts of the city (2077 era)', zh: '城市街区（2077 年代）' }, frame: 'city-plane', claims: ['claim-map-editorial'] },
})
if (empty.length) throw Error(`build-map: ${empty.join(', ')} have no ground inside their cells`)
const seededById = new Map(seeded.regions.map(region => [region.id, region]))
// Plane coordinates to the micrometre, so the build is the same on every engine.
const round = (ring: number[][]) => ring.map(([x, y]) => [Number(x.toFixed(6)), Number(y.toFixed(6))])
const rounded = (geometry: Region['geometry']): Region['geometry'] => geometry.type === 'Polygon'
  ? { type: 'Polygon', coordinates: geometry.coordinates.map(round) as never }
  : { type: 'MultiPolygon', coordinates: geometry.coordinates.map(polygon => polygon.map(round)) as never }
const byKind = (kind: string) => REGIONS.filter(region => region.kind === kind)
const planeRegions: Region[] = [...byKind('land'), ...byKind('water')].map(region => ({
  id: region.id,
  name: { en: region.en, zh: region.zh },
  attributes: { group: region.group, ...(region.approximate ? { approximate: true } : {}) },
  kind: region.kind,
  geometry: rounded(seededById.get(region.id)!.geometry),
}))

const planeLayer: RegionLayer = snapRegionLayer({ ...seeded, regions: planeRegions }, 1e-3)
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
// Onto Earth by the frame's link; long straight edges (the map's frame) are cut into 300 m steps first, so that on
// the globe they stay close to the plane's straight line, the same points for both regions of an edge.
const DENSIFY = 300
const regionLayer = transformRegionLayer(refined.layer, point => planeToGlobe(point as unknown as XY), { maxSegment: DENSIFY, layer: { frame: 'earth' } })
const toGlobe = (shape: Region['geometry']): Region['geometry'] => {
  const dense = densifyGeometry(shape, DENSIFY)
  const move = (ring: number[][]) => ring.map(p => planeToGlobe(p as unknown as XY))
  return dense.type === 'Polygon'
    ? { type: 'Polygon', coordinates: dense.coordinates.map(move) as never }
    : { type: 'MultiPolygon', coordinates: dense.coordinates.map(polygon => polygon.map(move)) as never }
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

const topology = buildRegionTopology([regionLayer, groupLayer], { ringStarts: false })
const detail = rankRegionTopology(topology, [...DETAIL_TOLERANCES])
const atlas = encodeRegionTopology(topology, { digits: 6, detail })

// Gang turf: the union of the refined sub-districts each group is shown in (author setting, illustrative), made from
// the partition's shared arcs. The shapes overlap where gangs share ground, so they are records, not a partition.
const gangs = FACTIONS.filter(faction => faction.kind !== 'corporation')
const known = new Set(refined.layer.regions.map(region => region.id))
for (const faction of gangs) for (const id of faction.turf) if (!known.has(id)) throw Error(`build-map: ${faction.id} turf ${id} unknown`)
const turfShapes = unionRegionGroups(refined.layer, Object.fromEntries(gangs.map(faction => [faction.id, faction.turf])))
const turfRecords = gangs.map(faction => ({
  id: faction.id, kind: faction.kind, name: { en: faction.en, zh: faction.zh }, nature: 'author-setting', geometry: toGlobe(turfShapes.get(faction.id)!),
}))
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
