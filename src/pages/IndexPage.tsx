import { StateMessage } from '@dajiaohuang/orbcraft/react/ui'
// Every entry by kind and macro-region, and search over names, aliases and summaries in both languages
// (Orbcraft's search index, built with the content).
import { useEffect, useMemo, useState } from 'react'
import { searchContent, type ContentEntity, type SearchIndex } from '@dajiaohuang/orbcraft/content'
import { GROUPS } from '../../data/geography'
import { loadOutline, loadSearch, type Outline } from '../content'
import { pick, useLang, useT, type Text } from '../i18n'
import { Link } from '@dajiaohuang/orbcraft/react/shell'
import { useSearch } from '@dajiaohuang/orbcraft/react/shell'

const SECTIONS: { types: string[]; en: string; zh: string }[] = [
  { types: ['district'], en: 'Districts', zh: '城区' },
  { types: ['subdistrict'], en: 'Sub-districts', zh: '街区' },
  { types: ['building', 'venue', 'landmark'], en: 'Places', zh: '地点' },
  { types: ['gang', 'nomads', 'corporation'], en: 'Gangs, clans and corporations', zh: '帮派、游牧家族与公司' },
  { types: ['water'], en: 'Water', zh: '水域' },
]

export default function IndexPage() {
  const lang = useLang(), t = useT()
  const params = new URLSearchParams(useSearch())
  const query = params.get('q') ?? ''
  const [outline, setOutline] = useState<Outline | null>(null)
  const [index, setIndex] = useState<SearchIndex | null>(null)
  useEffect(() => { loadOutline().then(setOutline, () => undefined) }, [])
  useEffect(() => { if (query) loadSearch().then(setIndex, () => undefined) }, [query])
  const hits = useMemo(() => index && query ? searchContent(index, query, { limit: 40, within: true }) : [], [index, query])
  if (!outline) return <StateMessage kind="loading">{t('Loading…', '载入中…')}</StateMessage>
  const entities = outline.pack.entities ?? []
  const groupName = (id: unknown) => { const g = GROUPS.find(group => group.id === id); return g ? (lang === 'zh' ? g.zh : g.en) : '' }
  const item = (e: ContentEntity) => (
    <li key={e.id}><Link to={`/entries/${e.id}`}>{pick(e.name as Text, lang)}</Link>{e.summary && <span className="sub"> — {pick(e.summary as Text, lang)}</span>}</li>
  )
  return (
    <article className="page">
      {query ? <>
        <h1>{t(`Search: ${query}`, `搜索：${query}`)}</h1>
        {!index ? <StateMessage kind="loading">{t('Loading the index…', '索引载入中…')}</StateMessage> : hits.length === 0 ? <StateMessage kind="empty">{t('Nothing found.', '没有找到。')}</StateMessage> : (
          <ul className="list">{hits.map(hit => {
            const entity = outline.byId.get(hit.ref)
            if (entity) return item(entity)
            const event = outline.events.find(e => e.ref === hit.ref)
            return event ? <li key={hit.ref}><Link to={`/chronicle#${event.id}`}>{pick(event.title as Text, lang)}</Link> <span className="sub">— {pick(event.summary as Text, lang)}</span></li> : null
          })}</ul>
        )}
      </> : <>
        <h1>{t('Entries', '条目')}</h1>
        <p className="lede">{t(`${entities.length} entries in English and Chinese.`, `共 ${entities.length} 个中英双语条目。`)}</p>
        {SECTIONS.map(section => {
          const list = entities.filter(e => section.types.includes(e.type))
          if (!list.length) return null
          if (section.types.includes('subdistrict') || section.types.includes('building')) {
            const byGroup = new Map<string, ContentEntity[]>()
            for (const e of list) {
              const group = String(e.attributes?.group ?? outline.byId.get(String(e.attributes?.region))?.attributes?.group ?? '')
              byGroup.set(group, [...(byGroup.get(group) ?? []), e])
            }
            return <section key={section.en}><h2>{lang === 'zh' ? section.zh : section.en}</h2>
              {[...byGroup].map(([group, items]) => <div key={group}><h3>{groupName(group)}</h3><ul className="list">{items.map(item)}</ul></div>)}
            </section>
          }
          return <section key={section.en}><h2>{lang === 'zh' ? section.zh : section.en}</h2><ul className="list">{list.map(item)}</ul></section>
        })}
      </>}
    </article>
  )
}
