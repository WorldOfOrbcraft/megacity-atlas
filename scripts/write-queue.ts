// Lists the entries the writers draft, in batches, with the editors' notes:
//   bun scripts/write-queue.ts [batches] > content-drafts/queue.json
import { FACTIONS, GROUPS, PLACES, REGIONS } from '../data/geography'
import { NOTES } from '../content-drafts/notes'
const items = [
  ...GROUPS.filter(g => g.id !== 'waters').map(g => ({ id: g.id, en: g.en, zh: g.zh, type: 'district' })),
  ...REGIONS.map(r => ({ id: r.id, en: r.en, zh: r.zh, type: r.kind === 'water' ? 'water' : 'subdistrict', district: r.group })),
  ...PLACES.map(p => ({ id: p.id, en: p.en, zh: p.zh, type: p.type, subdistrict: p.region })),
  ...FACTIONS.map(f => ({ id: f.id, en: f.en, zh: f.zh, type: f.kind, shownIn: f.turf })),
].map(item => ({ ...item, notes: NOTES[item.id] ?? '' }))
const batches = Number(process.argv[2] ?? 4)
const size = Math.ceil(items.length / batches)
console.log(JSON.stringify(Array.from({ length: batches }, (_, i) => items.slice(i * size, (i + 1) * size)), null, 1))
