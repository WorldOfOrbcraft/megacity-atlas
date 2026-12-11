// The two frames of the atlas. Only the relative layout of the city comes from the setting; the plane's origin and
// orientation, its metres and its placement on Earth are editorial choices, stated in docs/licensing.md and on the
// About page.
import type { WorldFrame } from '@dajiaohuang/orbcraft/content'
import { sphereDestination } from '@dajiaohuang/orbcraft/geodesy'

/** The setting is on Earth: Earth's mean radius (IUGG), in metres. */
export const WORLD_RADIUS_M = 6_371_008.8
/** Plane units of the city frame: metres. */
export const PLANE_UNIT_M = 1
/** The plane's origin (editorial: the middle of Corpo Plaza), placed at PLANE_ON_GLOBE. */
export const PLANE_ANCHOR: readonly [number, number] = [0, 0]
/**
 * Where the origin sits on Earth (longitude east, latitude north): an editorial placement on the central
 * California coast, where the setting puts the city between San Francisco and Los Angeles. Nothing about the real
 * place there is shown or implied; the graticule only lets the plane be projected and measured.
 */
export const PLANE_ON_GLOBE: readonly [number, number] = [-120.8, 35.4]
/** Half the plane's extent, metres (EXTENT in data/geography.ts). */
export const PLANE_EXTENT: readonly [number, number, number, number] = [-14000, -12000, 14000, 12000]

export const frames: WorldFrame[] = [
  {
    id: 'earth', label: { en: 'Earth (body-fixed, degrees; the city’s placement is editorial)', zh: '地球（固连坐标，度；城市的落位为编者假定）' },
    shape: 'sphere', radiusM: WORLD_RADIUS_M, nature: 'editorial',
  },
  {
    id: 'city-plane', label: { en: 'City plane (metres; origin at Corpo Plaza, north up; editorial)', zh: '城市平面（米；原点在公司广场，北向朝上；编者假定）' }, shape: 'plane', unit: 'm',
    nature: 'editorial', extent: [...PLANE_EXTENT], parent: { frame: 'earth', position: [...PLANE_ON_GLOBE] },
  },
]

/** A point of the plane on Earth: azimuthal equidistant about PLANE_ANCHOR (distance and bearing kept from it). */
export function planeToGlobe([x, y]: readonly [number, number]): [number, number] {
  const dx = x - PLANE_ANCHOR[0], dy = y - PLANE_ANCHOR[1]
  const distance = Math.hypot(dx, dy) * PLANE_UNIT_M
  if (distance === 0) return [PLANE_ON_GLOBE[0], PLANE_ON_GLOBE[1]]
  const bearing = Math.atan2(dx, dy) * 180 / Math.PI
  const [lon, lat] = sphereDestination([PLANE_ON_GLOBE[0], PLANE_ON_GLOBE[1]], bearing, distance, WORLD_RADIUS_M)
  return [Number(lon.toFixed(7)), Number(lat.toFixed(7))]
}
