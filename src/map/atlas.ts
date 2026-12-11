// Loads the built atlas: the partition (sub-districts and districts on shared arcs, with levels of detail) and the
// gang turf overlay. The host sends them Brotli-compressed (orbcraft-site precompress, as the scripts).
import { decodeRecords, decodeRegionTopology, type DetailLevels, type RegionTopology } from '@dajiaohuang/orbcraft/content'
import atlasUrl from './city.bin?url'
import turfUrl from './turf.bin?url'

/** A gang's or clan's turf: author setting, illustrative (drawn from the sub-districts the setting shows it in). */
export interface TurfRecord { id: string; kind: 'gang' | 'nomads'; name: { en: string; zh: string }; nature: 'author-setting'; geometry: GeoJSON.Polygon | GeoJSON.MultiPolygon }
export interface Atlas { topology: RegionTopology; detail?: DetailLevels; turf: TurfRecord[] }

async function bytes(url: string): Promise<Uint8Array> {
  const response = await fetch(url)
  if (!response.ok) throw Error(`${url}: ${response.status}`)
  return new Uint8Array(await response.arrayBuffer())
}

let atlas: Promise<Atlas> | undefined
export function loadAtlas(): Promise<Atlas> {
  return atlas ??= Promise.all([bytes(atlasUrl), bytes(turfUrl)]).then(([regions, turf]) => {
    const { topology, detail } = decodeRegionTopology(regions)
    return { topology, detail, turf: decodeRecords(turf) as unknown as TurfRecord[] }
  })
}
