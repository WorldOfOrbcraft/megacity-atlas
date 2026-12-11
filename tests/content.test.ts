import { expect, test } from 'bun:test'
import { existsSync, readFileSync } from 'node:fs'
import { searchContent, type ContentPack, type SearchIndex } from '@dajiaohuang/orbcraft/content'
import { CHRONICLE } from '../data/chronicle'

const outline: ContentPack = JSON.parse(readFileSync('public/content/outline.json', 'utf8'))
const chronicle: ContentPack = JSON.parse(readFileSync('public/content/chunks/chronicle.json', 'utf8'))
const search: SearchIndex = JSON.parse(readFileSync('public/content/search.json', 'utf8'))

test('content has been built', () => { expect(existsSync('public/content/manifest.json')).toBe(true) })
test('every entity is bilingual, with a summary in both languages', () => {
  const missing = (outline.entities ?? []).filter(e => !(e.name as { en: string; zh: string }).zh || !(e.summary as { en?: string; zh?: string } | undefined)?.zh || !(e.summary as { en?: string })?.en)
  expect(missing.map(e => e.id)).toEqual([])
})
test('search finds places in both languages', () => {
  expect(searchContent(search, '来生', { limit: 5, within: true }).map(h => h.ref)).toContain('afterlife')
  expect(searchContent(search, 'maelstrom', { limit: 5 }).map(h => h.ref)).toContain('maelstrom')
  expect(searchContent(search, '沃森', { limit: 5, within: true }).map(h => h.ref)).toContain('watson')
})
test('every event carries one dating per source family that covers it', () => {
  for (const event of CHRONICLE) {
    const built = chronicle.events?.find(e => e.id === event.id)!
    expect(built.datings?.map(d => d.id)).toEqual(event.datings.map(d => d.family))
  }
})
test('both rights holders are named in the notice, with their required wording', () => {
  const notice = readFileSync('src/world/notice.ts', 'utf8')
  expect(notice).toContain('This is an unofficial fan work and is not approved/endorsed by CD PROJEKT RED.')
  expect(notice).toContain('is unofficial content provided under the Homebrew Content Policy of R. Talsorian Games and is not approved or endorsed by RTG. This content references materials that are the property of R. Talsorian Games and its licensees.')
})
test('the site name carries no trade mark of either rights holder', () => {
  const html = readFileSync('index.html', 'utf8')
  const title = html.match(/<title>(.*)<\/title>/)![1]
  expect(title).not.toMatch(/cyberpunk|night city|2077|red|夜之城|赛博朋克/i)
})
