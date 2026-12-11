// Merges the writers' drafts (content-drafts/batch-*.json) into data/entries.json after checks: known ids, both
// languages, valid source ids, lengths, and no game-mechanics vocabulary. Entries listed in content-drafts/rejected.json
// are left out (the editors found a statement they could not stand behind).
//   bun scripts/import-drafts.ts
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { FACTIONS, GROUPS, PLACES, REGIONS } from '../data/geography'
import { SOURCE_IDS } from '../data/sources'
import type { DraftEntry } from './build-content'

const known = new Set([...GROUPS.filter(g => g.id !== 'waters'), ...REGIONS, ...PLACES, ...FACTIONS].map(item => item.id))
const rejected: Record<string, string> = existsSync('content-drafts/rejected.json') ? JSON.parse(readFileSync('content-drafts/rejected.json', 'utf8')) : {}
const RULES = /\b(experience points|skill tree|quest marker|side quest|main quest|gig marker|hit points|damage per second|crafting recipe|loot|level \d+)\b/i
const out: Record<string, DraftEntry> = {}
/** The atlas's Chinese names where writers used another rendering (the Badlands are 恶土 throughout). */
const zhNames = <T extends { en: string; zh: string } | undefined>(text: T): T => text && ({ ...text, zh: text.zh.replace(/荒原/g, '恶土') }) as T
const problems: string[] = []
const uncertain: Record<string, string[]> = {}
for (const file of readdirSync('content-drafts').filter(f => /^batch-\d+\.json$/.test(f)).sort((a, b) => parseInt(a.slice(6)) - parseInt(b.slice(6)))) {
  const batch: Record<string, DraftEntry> = JSON.parse(readFileSync(`content-drafts/${file}`, 'utf8'))
  for (const [id, entry] of Object.entries(batch)) {
    if (rejected[id]) continue
    if (!known.has(id)) { problems.push(`${file}: unknown id ${id}`); continue }
    const fail = (why: string) => problems.push(`${file} ${id}: ${why}`)
    if (!entry.summary?.en || !entry.summary?.zh) fail('summary missing a language')
    if (!entry.body?.en || !entry.body?.zh) fail('body missing a language')
    const sources = (entry.sources ?? []).filter(s => SOURCE_IDS.has(s))
    if (!sources.length) fail('no valid source')
    if ((entry.sources ?? []).length !== sources.length) fail(`unknown sources ${(entry.sources ?? []).filter(s => !SOURCE_IDS.has(s))}`)
    const words = entry.body?.en.split(/\s+/).length ?? 0
    if (words < 60 || words > 300) fail(`English body has ${words} words`)
    if (RULES.test(`${entry.body?.en} ${entry.summary?.en}`)) fail('game-mechanics vocabulary')
    if (entry.uncertain?.length) uncertain[id] = entry.uncertain
    out[id] = { summary: zhNames(entry.summary), body: zhNames(entry.body), sources }
  }
}
// The editors' own rewrites replace drafts they found wrong (content-drafts/review.md lists why).
const corrections: Record<string, DraftEntry> = existsSync('data/corrections.json') ? JSON.parse(readFileSync('data/corrections.json', 'utf8')) : {}
for (const [id, entry] of Object.entries(corrections)) { if (!known.has(id)) problems.push(`corrections: unknown id ${id}`); out[id] = { ...entry, summary: zhNames(entry.summary), body: zhNames(entry.body) }; delete uncertain[id] }
const missing = [...known].filter(id => !out[id] && !rejected[id])
writeFileSync('data/entries.json', JSON.stringify(Object.fromEntries(Object.keys(out).sort().map(id => [id, out[id]])), null, 1) + '\n')
writeFileSync('content-drafts/uncertain.json', JSON.stringify(uncertain, null, 1) + '\n')
console.log(`import-drafts: ${Object.keys(out).length} entries, ${missing.length} missing (${missing.join(', ')}), ${Object.keys(rejected).length} rejected`)
if (problems.length) console.log(problems.join('\n'))
