import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { checkRegionTopology, decodeRecords, decodeRegionTopology, regionAt, topologyToLayers } from '@dajiaohuang/orbcraft/content'
import { sphereDistance } from '@dajiaohuang/orbcraft/geodesy'
import { FACTIONS, GROUPS, PLACES, REGIONS } from '../data/geography'
import { planeToGlobe, PLANE_ANCHOR, PLANE_ON_GLOBE, WORLD_RADIUS_M } from '../src/world/frames'

const { topology, detail } = decodeRegionTopology(new Uint8Array(readFileSync('src/map/city.bin')))
const [regions, groups] = topologyToLayers(topology)

test('the atlas holds every sub-district and district as a clean partition', () => {
  expect(regions.regions.map(r => r.id).sort()).toEqual(REGIONS.map(r => r.id).sort())
  expect(groups.regions.map(r => r.id).sort()).toEqual(GROUPS.map(g => g.id).sort())
  expect(checkRegionTopology(regions)).toEqual([])
  expect(detail?.tolerances).toEqual([0, 0.00022, 0.0005, 0.001, 0.0025])
})
test('every sub-district is one piece', () => {
  expect(regions.regions.filter(r => r.geometry.type !== 'Polygon').map(r => r.id)).toEqual([])
})
test('every place lies in the sub-district it is filed under', () => {
  const misplaced = PLACES.filter(place => regionAt(regions, planeToGlobe(place.at))?.id !== place.region)
    .map(p => `${p.id} in ${regionAt(regions, planeToGlobe(p.at))?.id}`)
  expect(misplaced).toEqual([])
})
test('the districts keep the relative layout the sources describe', () => {
  const at = (x: number, y: number) => regions.regions.find(r => r.id === regionAt(regions, planeToGlobe([x, y]))?.id)?.attributes?.group
  expect(at(0, 0)).toBe('city-center')        // the origin is Corpo Plaza
  expect(at(-500, 6000)).toBe('watson')       // Watson north of the centre
  expect(at(4000, 3000)).toBe('westbrook')    // Westbrook to the east
  expect(at(-1500, -3000)).toBe('heywood')    // Heywood to the south
  expect(at(3500, -4000)).toBe('santo-domingo') // Santo Domingo south-east
  expect(at(-4000, -8000)).toBe('pacifica')   // Pacifica south-west on the coast
  expect(at(12000, 0)).toBe('badlands')       // the Badlands beyond the city
  expect(at(-9000, 0)).toBe('waters')         // the Pacific to the west
})
test('the plane maps onto Earth in metres, distances kept from the origin', () => {
  expect(planeToGlobe(PLANE_ANCHOR)).toEqual([PLANE_ON_GLOBE[0], PLANE_ON_GLOBE[1]])
  const d = sphereDistance(planeToGlobe([0, 0]), planeToGlobe([3000, 4000]), WORLD_RADIUS_M)
  expect(Math.abs(d - 5000)).toBeLessThan(0.5)
})
test('gang turf decodes as overlapping records, one per gang or clan', () => {
  const turf = decodeRecords(new Uint8Array(readFileSync('src/map/turf.bin'))) as unknown as { id: string; nature: string; geometry: { type: string } }[]
  expect(turf.map(t => t.id).sort()).toEqual(FACTIONS.filter(f => f.kind !== 'corporation').map(f => f.id).sort())
  expect(new Set(turf.map(t => t.nature))).toEqual(new Set(['author-setting']))
  const inside = (id: string, x: number, y: number) => {
    const record = turf.find(t => t.id === id)!
    return regionAt({ ...regions, regions: [{ id, kind: 'land', name: { en: id, zh: id }, geometry: record.geometry as never }] }, planeToGlobe([x, y]))?.id === id
  }
  // Valentinos and 6th Street both hold Vista del Rey: turfs overlap.
  expect(inside('valentinos', 300, -2800) && inside('sixth-street', 300, -2800)).toBe(true)
  expect(inside('maelstrom', 300, -2800)).toBe(false)
})
