// The city as this site draws it. Every coordinate was written by the site's editors from the relative positions
// the game and the tabletop books describe (which district lies north of which, which ones face the sea, which
// lie beyond the city limits). Nothing is traced or digitised from an official map image, and no official map is
// read here for a scale: the plane's metres and every distance that follows from them are editorial assumptions.
//
// Frame `city-plane`: metres, x east, y north (map north is assumed to be true north). The origin is an editorial
// choice: the middle of Corpo Plaza in City Center. scripts/build-map.ts moves the plane onto Earth (frame `earth`)
// with the azimuthal equidistant placement in src/world/frames.ts.
//
// Regions are not drawn as outlines: each sub-district names seed points, and the partition is the union of the
// Voronoi cells of its seeds, cut by the coast (land) or by the water. Shared borders are shared exactly, and the
// build refines them with Orbcraft's deterministic edge refinement. Districts are dissolved from their
// sub-districts. The layout is that of the 2077 era (the video game); the tabletop books' earlier districts are
// listed in docs/remaining.md.

export type XY = readonly [number, number]
export interface Named { id: string; en: string; zh: string; zhStanding?: 'customary' | 'editorial' }

/** The map's extent in the plane, metres. */
export const EXTENT = { x0: -14000, y0: -12000, x1: 14000, y1: 12000 } as const

/** The water west and north-west of the city: the Pacific and the bay north of Watson. */
export const OCEAN: XY[] = [
  [-14000, 12000], [3500, 12000],
  // North shore: the Badlands' coast, then Northside and the Arasaka Waterfront
  [3350, 11000], [3000, 10100], [2500, 9300], [1700, 8900], [900, 8750], [100, 8950], [-700, 8800], [-1500, 8450],
  [-2200, 8050], [-2900, 7550], [-3450, 6900], [-3850, 6150], [-4050, 5400], [-3950, 4800], [-3650, 4300],
  // West shore: City Center's waterfront, Heywood (Wellsprings), Pacifica (Coastview)
  [-3350, 3600], [-3200, 2800], [-3100, 1900], [-3300, 1000], [-3650, 200], [-3950, -700], [-4350, -1600],
  [-4750, -2500], [-5050, -3400], [-5300, -4300], [-5750, -5100], [-6300, -5800], [-6800, -6600], [-7100, -7500],
  [-7250, -8400], [-7050, -9300], [-6750, -10200], [-6600, -11100], [-6700, -12000],
  [-14000, -12000],
]

export interface Group extends Named { id: GroupId }
export type GroupId = 'watson' | 'westbrook' | 'city-center' | 'heywood' | 'santo-domingo' | 'pacifica' | 'badlands' | 'waters'
/** Districts (layer `districts`), dissolved from their sub-districts. */
export const GROUPS: Group[] = [
  { id: 'watson', en: 'Watson', zh: '沃森' },
  { id: 'westbrook', en: 'Westbrook', zh: '威斯布鲁克' },
  { id: 'city-center', en: 'City Center', zh: '市中心' },
  { id: 'heywood', en: 'Heywood', zh: '海伍德' },
  { id: 'santo-domingo', en: 'Santo Domingo', zh: '圣多明戈' },
  { id: 'pacifica', en: 'Pacifica', zh: '太平洲' },
  { id: 'badlands', en: 'The Badlands', zh: '恶土' },
  { id: 'waters', en: 'Waters', zh: '水域', zhStanding: 'editorial' },
]

export interface RegionDef extends Named { group: GroupId; kind: 'land' | 'water'; seeds: XY[]; approximate?: boolean }
/** Sub-districts (layer `subdistricts`). `approximate`: the sources place it only loosely (the Badlands). */
export const REGIONS: RegionDef[] = [
  // Watson, north of the centre on the bay
  { id: 'northside', en: 'Northside', zh: '北区', group: 'watson', kind: 'land', seeds: [[-1500, 7700], [400, 7900], [1900, 8200], [2500, 7300], [1200, 7100]] },
  { id: 'arasaka-waterfront', en: 'Arasaka Waterfront', zh: '荒坂港', group: 'watson', kind: 'land', seeds: [[-3200, 6200], [-3300, 5100], [-2500, 6900], [-2600, 5800]] },
  { id: 'little-china', en: 'Little China', zh: '小中国', group: 'watson', kind: 'land', seeds: [[-1700, 5200], [-800, 4300], [-2300, 4300], [-1000, 5700]] },
  { id: 'kabuki', en: 'Kabuki', zh: '歌舞伎町', group: 'watson', kind: 'land', seeds: [[400, 5800], [900, 4700], [1500, 6200], [200, 4700]] },
  // Westbrook, east and north-east of the centre
  { id: 'japantown', en: 'Japantown', zh: '日本町', group: 'westbrook', kind: 'land', seeds: [[2800, 3500], [3400, 2000], [2700, 700], [3700, 3300]] },
  { id: 'charter-hill', en: 'Charter Hill', zh: '宪章山', group: 'westbrook', kind: 'land', seeds: [[3000, 5400], [3700, 6800], [4200, 4900], [2900, 6400]] },
  { id: 'north-oak', en: 'North Oak', zh: '北橡区', group: 'westbrook', kind: 'land', seeds: [[5900, 6300], [5700, 4000], [6200, 2400], [5100, 7900], [6800, 5000]] },
  // City Center
  { id: 'corpo-plaza', en: 'Corpo Plaza', zh: '公司广场', group: 'city-center', kind: 'land', seeds: [[-1300, 1900], [0, 1500], [-700, 2800], [-200, 600]] },
  { id: 'downtown', en: 'Downtown', zh: '闹市区', group: 'city-center', kind: 'land', seeds: [[1300, 2500], [1100, 700], [600, -300], [-1000, -300], [-2300, 800], [-2400, 2300], [1400, 3600]] },
  // Heywood, south of the centre
  { id: 'wellsprings', en: 'Wellsprings', zh: '韦尔斯普林斯', group: 'heywood', kind: 'land', seeds: [[-3500, -2300], [-2900, -1200], [-4200, -3600], [-3200, -3400]] },
  { id: 'the-glen', en: 'The Glen', zh: '峡谷', group: 'heywood', kind: 'land', seeds: [[-1700, -2500], [-1000, -1500], [-2100, -3900], [-1200, -3400]] },
  { id: 'vista-del-rey', en: 'Vista del Rey', zh: '维斯塔德雷', group: 'heywood', kind: 'land', seeds: [[200, -2700], [800, -1700], [-300, -4000], [600, -3700]] },
  // Santo Domingo, south-east
  { id: 'arroyo', en: 'Arroyo', zh: '阿罗约', group: 'santo-domingo', kind: 'land', seeds: [[2300, -3400], [3000, -5500], [1700, -6100], [2600, -1700], [3600, -4000]] },
  { id: 'rancho-coronado', en: 'Rancho Coronado', zh: '科罗纳多牧场', group: 'santo-domingo', kind: 'land', seeds: [[5200, -2500], [5900, -4600], [4800, -6700], [6400, -1000], [5000, -500]] },
  // Pacifica, south-west on the coast; Dogtown is walled off in its north
  { id: 'dogtown', en: 'Dogtown', zh: '狗镇', group: 'pacifica', kind: 'land', seeds: [[-3400, -5900], [-2300, -5700], [-2900, -6600]] },
  { id: 'coastview', en: 'Coastview', zh: '海景', group: 'pacifica', kind: 'land', seeds: [[-5600, -7000], [-5500, -8800], [-4600, -6000], [-5000, -10000]] },
  { id: 'west-wind-estate', en: 'West Wind Estate', zh: '西风庄园', group: 'pacifica', kind: 'land', seeds: [[-2500, -8100], [-3700, -9200], [-1200, -7300], [-2700, -10000]] },
  // The Badlands beyond the city limits: their division and positions are approximate
  { id: 'laguna-bend', en: 'Laguna Bend', zh: '拉古纳湾', group: 'badlands', kind: 'land', approximate: true, seeds: [[5200, 11000], [8200, 10600], [4000, 9800], [6500, 9400]] },
  { id: 'rocky-ridge', en: 'Rocky Ridge', zh: '岩脊', group: 'badlands', kind: 'land', approximate: true, seeds: [[9800, 7300], [10200, 4200], [8800, 9000], [9000, 1800]] },
  { id: 'red-peaks', en: 'Red Peaks', zh: '红峰', group: 'badlands', kind: 'land', approximate: true, seeds: [[12900, 6000], [13000, 1500], [12600, 10800], [13100, -2000]] },
  { id: 'jackson-plains', en: 'Jackson Plains', zh: '杰克逊平原', group: 'badlands', kind: 'land', approximate: true, seeds: [[9600, -1600], [10000, -5000], [12600, -5600], [8600, -7200]] },
  { id: 'biotechnica-flats', en: 'Biotechnica Flats', zh: '生物技术平原', group: 'badlands', kind: 'land', approximate: true, seeds: [[3800, -10600], [200, -11100], [7600, -10000], [-3500, -11600], [11300, -10400], [-5800, -11700]] },
  // Water
  { id: 'pacific-ocean', en: 'Pacific Ocean', zh: '太平洋', group: 'waters', kind: 'water', seeds: [[-10000, 0], [-10000, -9000], [-11000, 7000], [-6000, -4000]] },
  { id: 'north-bay', en: 'The bay north of Watson', zh: '沃森以北海湾', zhStanding: 'editorial', group: 'waters', kind: 'water', seeds: [[-1000, 11000], [-4000, 9500], [1500, 10500], [-6500, 9000]] },
]

export interface PlaceDef extends Named { type: 'landmark' | 'venue' | 'building'; region: string; at: XY; confidence: 'high' | 'medium' | 'low' }
/** Landmarks of the 2077 era, filed under the sub-district the game puts them in. Positions inside it are editorial. */
export const PLACES: PlaceDef[] = [
  {"id": "kabuki-sutter", "en": "Sutter Street", "zh": "萨特街", "region": "kabuki", "type": "landmark", "at": [510, 5220], "confidence": "medium", "zhStanding": "editorial"},
  {"id": "kabuki-creek-loop", "en": "Creek Loop", "zh": "溪环路", "region": "kabuki", "type": "landmark", "at": [1420, 5590], "confidence": "medium", "zhStanding": "editorial"},
  {"id": "kabuki-bellevue", "en": "Bellevue Overwalk", "zh": "贝尔维尤高架步道", "region": "kabuki", "type": "landmark", "at": [1540, 5930], "confidence": "medium", "zhStanding": "editorial"},
  {"id": "kabuki-central", "en": "Kabuki: Central", "zh": "歌舞伎町中央", "region": "kabuki", "type": "landmark", "at": [890, 5540], "confidence": "medium", "zhStanding": "editorial"},
  {"id": "kabuki-allen-south", "en": "Allen Street South", "zh": "艾伦街南", "region": "kabuki", "type": "landmark", "at": [940, 4760], "confidence": "medium", "zhStanding": "editorial"},
  {"id": "kabuki-pinewood-south", "en": "Pinewood Street South", "zh": "松林街南", "region": "kabuki", "type": "landmark", "at": [1540, 4980], "confidence": "medium", "zhStanding": "editorial"},
  {"id": "kabuki-kennedy-north", "en": "Kennedy North", "zh": "肯尼迪北", "region": "kabuki", "type": "landmark", "at": [930, 6300], "confidence": "medium", "zhStanding": "editorial"},
  {"id": "kabuki-charter", "en": "Charter Street", "zh": "宪章街", "region": "kabuki", "type": "landmark", "at": [300, 5700], "confidence": "medium", "zhStanding": "editorial"},
  {"id": "kabuki-ho-oh", "en": "Ho-Oh Club", "zh": "凤凰俱乐部", "region": "kabuki", "type": "venue", "at": [1110, 4860], "confidence": "medium", "zhStanding": "editorial"},
  {"id": "kabuki-roundabout", "en": "Kabuki Roundabout", "zh": "歌舞伎町环岛", "region": "kabuki", "type": "landmark", "at": [1180, 5780], "confidence": "medium", "zhStanding": "editorial"},
  { id: 'arasaka-tower', en: 'Arasaka Tower', zh: '荒坂塔', type: 'building', region: 'corpo-plaza', at: [-600, 1900], confidence: 'high' },
  { id: 'konpeki-plaza', en: 'Konpeki Plaza', zh: '紺碧广场', zhStanding: 'editorial', type: 'building', region: 'corpo-plaza', at: [-1300, 1100], confidence: 'low' },
  { id: 'afterlife', en: 'The Afterlife', zh: '来生', type: 'venue', region: 'little-china', at: [-1900, 4800], confidence: 'high' },
  { id: 'megabuilding-h10', en: 'Megabuilding H10', zh: 'H10 巨构大楼', zhStanding: 'editorial', type: 'building', region: 'little-china', at: [-1100, 4800], confidence: 'high' },
  { id: 'lizzies-bar', en: 'Lizzie’s Bar', zh: '丽兹酒吧', type: 'venue', region: 'kabuki', at: [700, 5300], confidence: 'high' },
  { id: 'kabuki-market', en: 'Kabuki market', zh: '歌舞伎町市场', zhStanding: 'editorial', type: 'landmark', region: 'kabuki', at: [1100, 5900], confidence: 'medium' },
  { id: 'all-foods-plant', en: 'All Foods plant', zh: '全食工厂', zhStanding: 'editorial', type: 'building', region: 'northside', at: [-600, 7800], confidence: 'high' },
  { id: 'totentanz', en: 'Totentanz', zh: '死亡之舞', zhStanding: 'editorial', type: 'venue', region: 'northside', at: [1300, 7700], confidence: 'medium' },
  { id: 'jig-jig-street', en: 'Jig-Jig Street', zh: '唧唧街', zhStanding: 'editorial', type: 'landmark', region: 'japantown', at: [3000, 2700], confidence: 'high' },
  { id: 'clouds', en: 'Clouds', zh: '云顶', type: 'venue', region: 'japantown', at: [3300, 1700], confidence: 'high' },
  { id: 'arasaka-estate', en: 'Arasaka estate', zh: '荒坂庄园', zhStanding: 'editorial', type: 'building', region: 'north-oak', at: [6200, 5800], confidence: 'high' },
  { id: 'columbarium', en: 'North Oak Columbarium', zh: '北橡骨灰堂', zhStanding: 'editorial', type: 'building', region: 'north-oak', at: [5600, 3300], confidence: 'medium' },
  { id: 'city-hall', en: 'City Hall', zh: '市政厅', zhStanding: 'editorial', type: 'building', region: 'the-glen', at: [-1500, -2200], confidence: 'medium' },
  { id: 'black-sapphire', en: 'Black Sapphire', zh: '黑蓝宝石', zhStanding: 'editorial', type: 'venue', region: 'dogtown', at: [-2800, -6000], confidence: 'medium' },
  { id: 'sunset-motel', en: 'Sunset Motel', zh: '日落汽车旅馆', zhStanding: 'editorial', type: 'building', region: 'rocky-ridge', at: [9400, 6000], confidence: 'low' },
]

export interface FactionDef extends Named {
  kind: 'gang' | 'nomads' | 'corporation'
  /** Sub-districts where the setting shows the group's presence; the turf overlay is drawn from these. */
  turf: string[]
  confidence: 'high' | 'medium' | 'low'
}
/**
 * Gangs and other powers of 2077 Night City and the sub-districts the game shows them in. The turf drawn from this
 * list is an author-setting layer and illustrative: the game shows presence, not borders, and gangs overlap.
 */
export const FACTIONS: FactionDef[] = [
  { id: 'maelstrom', en: 'Maelstrom', zh: '漩涡帮', kind: 'gang', turf: ['northside'], confidence: 'high' },
  { id: 'tyger-claws', en: 'Tyger Claws', zh: '虎爪帮', kind: 'gang', turf: ['japantown', 'kabuki', 'charter-hill'], confidence: 'high' },
  { id: 'valentinos', en: 'Valentinos', zh: '瓦伦蒂诺帮', kind: 'gang', turf: ['wellsprings', 'the-glen', 'vista-del-rey'], confidence: 'high' },
  { id: 'sixth-street', en: '6th Street', zh: '六街帮', kind: 'gang', turf: ['arroyo', 'rancho-coronado', 'vista-del-rey'], confidence: 'high' },
  { id: 'animals', en: 'Animals', zh: '动物帮', kind: 'gang', turf: ['coastview', 'west-wind-estate'], confidence: 'medium' },
  { id: 'voodoo-boys', en: 'Voodoo Boys', zh: '巫毒帮', kind: 'gang', turf: ['coastview', 'west-wind-estate'], confidence: 'high' },
  { id: 'mox', en: 'The Mox', zh: '莫克斯帮', kind: 'gang', turf: ['kabuki'], confidence: 'high' },
  { id: 'scavengers', en: 'Scavengers', zh: '清道夫', kind: 'gang', turf: ['little-china', 'arasaka-waterfront'], confidence: 'medium' },
  { id: 'wraiths', en: 'Wraiths', zh: '幽灵帮', zhStanding: 'editorial', kind: 'gang', turf: ['jackson-plains', 'rocky-ridge'], confidence: 'medium' },
  { id: 'barghest', en: 'Barghest', zh: '巴盖斯特', zhStanding: 'editorial', kind: 'gang', turf: ['dogtown'], confidence: 'high' },
  { id: 'aldecaldos', en: 'Aldecaldos', zh: '阿德卡多', kind: 'nomads', turf: ['rocky-ridge', 'red-peaks'], confidence: 'medium' },
  { id: 'arasaka', en: 'Arasaka', zh: '荒坂', kind: 'corporation', turf: ['corpo-plaza', 'arasaka-waterfront', 'north-oak'], confidence: 'medium' },
  { id: 'militech', en: 'Militech', zh: '军用科技', kind: 'corporation', turf: ['corpo-plaza'], confidence: 'medium' },
]
