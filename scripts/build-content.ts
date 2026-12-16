// Builds the atlas's content pack from data/ and writes what the site loads to public/content/:
//   outline.json   every item without evidence or long text (outlineContentPack), for the map, lists and chronicle
//   search.json    the search index over names, aliases and summaries (buildSearchIndex)
//   manifest.json  the chunks and what each holds (contentPackManifest)
//   chunks/*.json  the full items by district, the factions and the chronicle (splitContentPack)
// and docs/content-audit.json (auditContentPack). Fails on any validateContentPack problem.
//   bun scripts/build-content.ts [--check]   --check builds in memory and writes nothing
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import {
  CONTENT_PACK_FORMAT, auditContentPack, buildSearchIndex, contentPackManifest, decodeRegionTopology, outlineContentPack,
  regionLabelPoint, searchDocumentsOf, splitContentPack, topologyToLayers, validateContentPack, worldPackFields,
  type Claim, type ContentEntity, type ContentEvent, type ContentPack, type ContentRelation, type NameRecord, type Placement,
} from '@dajiaohuang/orbcraft/content'
import { FACTIONS, GROUPS, PLACES, REGIONS, type Named } from '../data/geography'
import { CHRONICLE } from '../data/chronicle'
import { SOURCES, SOURCE_IDS } from '../data/sources'
import { CUSTOMARY_ZH } from '../data/names'
import { planeToGlobe } from '../src/world/frames'
import { cityWorld, yearToAxis } from '../src/world/world'

export interface DraftEntry {
  summary?: { en: string; zh: string }; body?: { en: string; zh: string }; sources?: string[]; uncertain?: string[]; locator?: string
}
const check = process.argv.includes('--check')
const entries: Record<string, DraftEntry> = existsSync('data/entries.json') ? JSON.parse(readFileSync('data/entries.json', 'utf8')) : {}

const claims: Claim[] = [
  { id: 'claim-map-editorial', subject: 'map', nature: 'illustrative', confidence: 'low', links: [{ sourceId: 'cp2077', relation: 'contextualizes' }, { sourceId: 'nc-sourcebook', relation: 'contextualizes' }],
    statement: { en: 'Coastlines, borders and positions are the atlas editors’ own drawing from the relative positions the game and the tabletop books describe; no official map was traced. The plane’s origin (Corpo Plaza), its orientation (north up), its metres and its placement on Earth are editorial assumptions.', zh: '海岸线、边界与位置均由本站编者依据游戏与桌游书籍所述的相对方位自行绘制，未描摹任何官方地图。平面原点（公司广场）、朝向（北向朝上）、米制比例及其在地球上的落位均为编者假定。' } },
  { id: 'claim-badlands-approximate', subject: 'badlands', nature: 'illustrative', confidence: 'low', links: [{ sourceId: 'cp2077', relation: 'contextualizes' }],
    statement: { en: 'The game names these parts of the Badlands but shows no borders between them; their extent and relative positions are the editors’ approximation.', zh: '游戏给出了恶土这些部分的名称，却没有标出彼此的边界；其范围与相对位置为编者的近似。' } },
  { id: 'claim-turf-author-setting', subject: 'turf', nature: 'illustrative', confidence: 'low', links: [{ sourceId: 'cp2077', relation: 'contextualizes' }, { sourceId: 'cp2077-pl', relation: 'contextualizes' }],
    statement: { en: 'Gang turf is an author-setting layer: the setting shows where a group is present, not where its turf ends. The overlay is drawn from the sub-districts the group is shown in, so turfs overlap and their edges are the districts’ edges.', zh: '帮派地盘属于作者设定层：设定只显示某个团体在哪里活动，而不给出地盘边界。叠加层按该团体出现的街区绘制，因此地盘相互重叠，边缘即街区边界。' } },
]
const claimFor = (id: string, sources: string[] | undefined): string[] => {
  const links = (sources ?? []).filter(source => SOURCE_IDS.has(source))
  if (!links.length) return []
  claims.push({
    id: `claim-${id}`, subject: id, nature: 'editorial', confidence: 'medium', links: links.map(sourceId => ({ sourceId, relation: 'supports', locator: entries[id]?.locator })),
    statement: { en: 'Setting lore as described in the cited sources, summarised in the editors’ words.', zh: '设定内容依据所列出处，由编者自行概述。' },
  })
  return [`claim-${id}`]
}

const nameRecords = (item: Named): NameRecord[] => [
  { text: item.en, language: 'en', standing: 'original', claims: [] },
  { text: item.zh, language: 'zh-Hans', standing: item.zhStanding === 'editorial' || !CUSTOMARY_ZH.has(item.id) ? 'editorial' : 'customary', claims: [] },
]
const entity = (item: Named, type: string, extra: Partial<ContentEntity> = {}, extraClaims: string[] = []): ContentEntity => {
  const draft = entries[item.id]
  return {
    id: item.id, ref: item.id, type, name: { en: item.en, zh: item.zh }, names: nameRecords(item),
    ...(draft?.summary ? { summary: draft.summary } : {}), ...(draft?.body ? { body: draft.body } : {}),
    ...extra, claims: [...extraClaims, ...claimFor(item.id, draft?.sources)],
  }
}

// Label points of the regions on Earth, from the built atlas.
const { topology } = decodeRegionTopology(new Uint8Array(readFileSync('src/map/city.bin')))
const [regionLayer, groupLayer] = topologyToLayers(topology)
const labelOf = new Map([...regionLayer.regions, ...groupLayer.regions].map(region => [region.id, regionLabelPoint(region)?.point]))
// Every position and boundary of the atlas is the editors' inference from the relative positions the sources
// describe (orbcraft.model placement); the Badlands' parts are placed more loosely still.
const inferred = (approximate?: boolean): Placement => ({ basis: 'inferred', claims: ['claim-map-editorial', ...(approximate ? ['claim-badlands-approximate'] : [])] })
const at = (id: string, approximate?: boolean) => {
  const point = labelOf.get(id)
  return point ? [{ kind: 'place' as const, position: [Number(point[0].toFixed(6)), Number(point[1].toFixed(6))] as [number, number], frame: 'earth', placement: inferred(approximate) }] : []
}

const relations: ContentRelation[] = []
const relate = (type: string, from: string, to: string, claimIds: string[] = []) => relations.push({ id: `${from}--${type}--${to}`, type, from, to, claims: claimIds })

relations.push({ id: 'kabuki-sutter--near--lizzies-bar', type: 'near', from: 'kabuki-sutter', to: 'lizzies-bar', claims: ['claim-kabuki-sutter'] })
relations.push({ id: 'kabuki-allen-south--near--kabuki-ho-oh', type: 'near', from: 'kabuki-allen-south', to: 'kabuki-ho-oh', claims: ['claim-kabuki-allen-south'] })
relations.push({ id: 'kabuki-roundabout--near--kabuki-market', type: 'near', from: 'kabuki-roundabout', to: 'kabuki-market', claims: ['claim-kabuki-roundabout'] })

const entities: ContentEntity[] = [
  ...GROUPS.filter(group => group.id !== 'waters').map(group => entity(group, 'district', { regions: [group.id], places: at(group.id, group.id === 'badlands'), attributes: { layer: 'districts' } },
    ['claim-map-editorial', ...(group.id === 'badlands' ? ['claim-badlands-approximate'] : [])])),
  ...REGIONS.map(region => {
    if (region.group !== 'waters') relate('part-of', region.id, region.group)
    return entity(region, region.kind === 'water' ? 'water' : 'subdistrict', { regions: [region.id], places: at(region.id, region.approximate), attributes: { group: region.group, layer: 'subdistricts' } },
      ['claim-map-editorial', ...(region.approximate ? ['claim-badlands-approximate'] : [])])
  }),
  ...PLACES.map(place => {
    relate('part-of', place.id, place.region)
    const position = planeToGlobe(place.at)
    return entity(place, place.type, { places: [{ kind: 'place', position, frame: 'earth', placement: inferred() }], regions: [place.region], attributes: { region: place.region } }, ['claim-map-editorial'])
  }),
  ...FACTIONS.map(faction => {
    for (const turf of faction.turf) relate('present-in', faction.id, turf, faction.kind === 'corporation' ? [] : ['claim-turf-author-setting'])
    return entity(faction, faction.kind, { regions: faction.turf, attributes: { turf: faction.turf.join(' ') } }, faction.kind === 'corporation' ? [] : ['claim-turf-author-setting'])
  }),
]

const familyName = { rtg: { en: 'Tabletop (R. Talsorian Games)', zh: '桌游（R. Talsorian Games）' }, cdpr: { en: 'Video game (CD PROJEKT RED)', zh: '电子游戏（CD PROJEKT RED）' } }
const span = (start: number, end?: number) => `${start}${end && end !== start ? `–${end}` : ''}`
const events: ContentEvent[] = CHRONICLE.map(event => {
  const starts = event.datings.map(d => d.start), ends = event.datings.map(d => d.end ?? d.start)
  const start = Math.min(...starts), end = Math.max(...ends)
  const agree = new Set(event.datings.map(d => span(d.start, d.end))).size === 1
  const claim: Claim = {
    id: `claim-event-${event.id}`, subject: `event-${event.id}`, nature: 'editorial', confidence: event.confidence,
    links: [...new Set(event.datings.flatMap(d => d.sources))].map(sourceId => ({ sourceId, relation: 'supports' as const })),
    statement: event.datings.length > 1
      ? agree
        ? { en: `Both families of sources date it ${span(start, end)}.`, zh: `两家来源均作 ${span(start, end)} 年。` }
        : { en: `The families of sources disagree: ${event.datings.map(d => `${familyName[d.family].en} ${span(d.start, d.end)}`).join('; ')}.`, zh: `两家来源年代不一：${event.datings.map(d => `${familyName[d.family].zh} ${span(d.start, d.end)}`).join('；')}。` }
      : { en: `Dated ${span(start, end)}${event.approximate ? ' (approximate)' : ''} by ${familyName[event.datings[0].family].en} only.`, zh: `仅${familyName[event.datings[0].family].zh}给出年代：${span(start, end)}${event.approximate ? '（约数）' : ''}。` },
  }
  claims.push(claim)
  return {
    id: event.id, ref: `event-${event.id}`, kind: event.kind, title: event.title, summary: event.summary,
    time: { older: yearToAxis(start), younger: yearToAxis(end), basis: 'fictional', display: 'AD', ...(event.approximate || !agree ? { uncertaintyLevel: 'unstated' as const } : {}) },
    ...(event.places ? { regions: event.places } : {}), claims: [claim.id],
    datings: event.datings.map(dating => {
      const id = `claim-event-${event.id}-${dating.family}`
      claims.push({ id, subject: `event-${event.id}`, nature: 'editorial', confidence: event.confidence, links: dating.sources.map(sourceId => ({ sourceId, relation: 'supports' as const })),
        statement: { en: `${familyName[dating.family].en}: ${span(dating.start, dating.end)}${dating.note ? ` (${dating.note.en})` : ''}.`, zh: `${familyName[dating.family].zh}：${span(dating.start, dating.end)} 年${dating.note ? `（${dating.note.zh}）` : ''}。` } })
      return { id: dating.family, label: familyName[dating.family], time: { older: yearToAxis(dating.start), younger: yearToAxis(dating.end ?? dating.start), basis: 'fictional' as const, display: 'AD' }, claims: [id] }
    }),
  }
})

const pack: ContentPack = {
  format: CONTENT_PACK_FORMAT, id: 'megacity-atlas', version: '0.1.0', producer: 'megacity-atlas', generatedAt: '2026-12-11T00:00:00.000Z',
  license: 'Unofficial fan work under the CD PROJEKT RED Fan Content Guidelines and the R. Talsorian Games Homebrew Content Policy; not approved or endorsed by either',
  title: { en: 'Megacity Atlas', zh: '巨型都市地图集' }, ...worldPackFields(cityWorld),
  sources: SOURCES.map(({ family: _family, ...source }) => source), claims, entities, relations, events,
}

const problems = validateContentPack(pack, { registry: cityWorld.registry } as never)
if (problems.length) { console.error(problems.slice(0, 30).map(p => p.message)); throw Error(`build-content: ${problems.length} problems`) }
// The editorial claims about the map and the turf overlay are about the atlas itself, not an entity of the pack.
const audit = auditContentPack(pack, { nonEntityRefs: ['map', 'turf'], registry: cityWorld.registry })

const groupOfRegion = new Map(REGIONS.map(region => [region.id, region.group]))
const chunkOf = ({ kind, id }: { kind: string; id: string }): string | null | undefined => {
  if (kind === 'source' || kind === 'claim') return null
  if (kind === 'event') return 'chronicle'
  if (kind === 'frame') return 'world'
  if (kind === 'relation') return null
  if (kind !== 'entity') return undefined
  if (FACTIONS.some(faction => faction.id === id)) return 'factions'
  if (GROUPS.some(group => group.id === id)) return `district-${id}`
  const region = PLACES.find(place => place.id === id)?.region ?? id
  return `district-${groupOfRegion.get(region) ?? 'other'}`
}
const chunks = splitContentPack(pack, { chunkOf: chunkOf as never })
const manifest = await contentPackManifest(chunks, { index: true })
const outline = outlineContentPack(pack, { relations: true })
const search = buildSearchIndex(searchDocumentsOf(pack, { fields: ['name', 'alias', 'summary'] }))

const files: [string, unknown][] = [
  ['outline.json', outline], ['search.json', search], ['manifest.json', manifest],
  ...[...chunks].map(([id, chunk]): [string, unknown] => [`chunks/${id}.json`, chunk]),
]
const withBody = entities.filter(e => e.body).length
console.log(`build-content: ${entities.length} entities (${withBody} with bilingual text), ${events.length} events, ${claims.length} claims, ${chunks.size} chunks; audit ${audit.issues.length} issues`)
if (!check) {
  rmSync('public/content', { recursive: true, force: true })
  mkdirSync('public/content/chunks', { recursive: true })
  for (const [file, value] of files) writeFileSync(`public/content/${file}`, JSON.stringify(value))
  mkdirSync('docs', { recursive: true })
  writeFileSync('docs/content-audit.json', JSON.stringify({ totals: audit.totals, coverage: audit.coverage, issues: audit.issues.slice(0, 80) }, null, 1) + '\n')
}
