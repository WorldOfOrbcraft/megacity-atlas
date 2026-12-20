import { StateMessage } from '@dajiaohuang/orbcraft/react/ui'
// One entry: the outline item at once, then the full item (reader text and evidence) from its chunk.
import { useEffect, useState } from 'react'
import { type Claim, type ContentEntity, type ContentPack } from '@dajiaohuang/orbcraft/content'
import { NameList } from '@dajiaohuang/orbcraft/react/content'
import { PlacementBadge } from '@dajiaohuang/orbcraft/react/model'
import { loadChunkOf, loadOutline, type Outline } from '../content'
import { pick, useLang, useT, type Text } from '../i18n'
import { Breadcrumbs, Link } from '@dajiaohuang/orbcraft/react/shell'
import { Markdown } from '../markdown'

const TYPE: Record<string, Text> = {
  district: { en: 'District', zh: '城区' }, subdistrict: { en: 'Sub-district', zh: '街区' }, water: { en: 'Water', zh: '水域' },
  landmark: { en: 'Landmark', zh: '地标' }, building: { en: 'Building', zh: '建筑' }, venue: { en: 'Bar or club', zh: '酒吧与夜店' },
  gang: { en: 'Gang', zh: '帮派' }, nomads: { en: 'Nomad clan', zh: '游牧家族' }, corporation: { en: 'Corporation', zh: '公司' },
}

export default function EntryPage({ id }: { id: string }) {
  const lang = useLang(), t = useT()
  const [outline, setOutline] = useState<Outline | null>(null)
  const [chunk, setChunk] = useState<ContentPack | null>(null)
  useEffect(() => {
    setChunk(null)
    loadOutline().then(setOutline, () => undefined)
    loadChunkOf(id).then(setChunk, () => undefined)
  }, [id])
  useEffect(() => {
    const entity = outline?.byId.get(id)
    if (entity) document.title = `${pick(entity.name as Text, lang)} · ${t('Megacity Atlas', '巨型都市地图集')}`
  }, [outline, id, lang])
  if (!outline) return <StateMessage kind="loading">{t('Loading…', '载入中…')}</StateMessage>
  const brief = outline.byId.get(id)
  if (!brief) return <article className="page"><h1>{t('No such entry', '没有这个条目')}</h1><Link to="/entries">{t('All entries', '全部条目')}</Link></article>
  const full: ContentEntity = chunk?.entities?.find(e => e.id === id) ?? brief
  const claims = new Map((chunk?.claims ?? []).map(c => [c.id, c]))
  const sources = new Map((chunk?.sources ?? []).map(s => [s.id, s]))
  const evidence = full.claims.map(c => claims.get(c)).filter((c): c is Claim => !!c)
  const parts = (outline.pack.relations ?? []).filter(r => r.to === id && r.type === 'part-of')
  const presentHere = (outline.pack.relations ?? []).filter(r => r.to === id && r.type === 'present-in').map(r => outline.byId.get(r.from)).filter((e): e is ContentEntity => !!e)
  const presentIn = (outline.pack.relations ?? []).filter(r => r.from === id && r.type === 'present-in').map(r => outline.byId.get(r.to)).filter((e): e is ContentEntity => !!e)
  const children = outline.pack.entities?.filter(e => e.attributes?.region === id || e.attributes?.group === id) ?? []
  const parentId = (full.attributes?.region ?? full.attributes?.group) as string | undefined
  const parent = parentId ? outline.byId.get(parentId) : undefined
  const events = outline.events.filter(e => e.regions?.includes(id))
  return (
    <article className="page entry">
      <Breadcrumbs className="crumbs" label={t('Breadcrumb', '路径')} items={[{ label: t('Entries', '条目'), href: '/entries' }, ...(parent ? [{ label: pick(parent.name as Text, lang), href: `/entries/${parent.id}` }] : [])]} />
      <h1>{pick(full.name as Text, lang)} <span className="sub">{pick(full.name as Text, lang === 'zh' ? 'en' : 'zh')}</span></h1>
      <p className="kind">{pick(TYPE[full.type], lang)}{full.places?.[0] && full.type !== 'district' && <> · <Link to={`/?focus=${full.id}`}>{t('on the map', '在地图上')}</Link>
        {full.places[0].placement && <> · <PlacementBadge placement={full.places[0].placement} language={lang} /></>}</>}</p>
      {full.summary && <p className="lede">{pick(full.summary as Text, lang)}</p>}
      {full.body ? <Markdown text={pick(full.body as Text, lang)} /> : chunk ? <p className="note">{t('The full text of this entry is still to be written.', '本条目正文尚待撰写。')}</p> : null}
      {children.length > 0 && <section><h2>{t('Includes', '包括')}</h2><ul className="tags">{children.map(c => <li key={c.id}><Link to={`/entries/${c.id}`}>{pick(c.name as Text, lang)}</Link></li>)}</ul></section>}
      {parts.length > 0 && children.length === 0 && <section><h2>{t('Related', '相关')}</h2><ul className="tags">{parts.map(r => { const e = outline.byId.get(r.from); return e ? <li key={r.id}><Link to={`/entries/${e.id}`}>{pick(e.name as Text, lang)}</Link></li> : null })}</ul></section>}
      {presentHere.length > 0 && <section><h2>{t('Gangs and powers present (author setting)', '在此活动的帮派与势力（作者设定）')}</h2><ul className="tags">{presentHere.map(e => <li key={e.id}><Link to={`/entries/${e.id}`}>{pick(e.name as Text, lang)}</Link></li>)}</ul></section>}
      {presentIn.length > 0 && <section><h2>{t('Shown in (author setting)', '活动范围（作者设定）')}</h2><ul className="tags">{presentIn.map(e => <li key={e.id}><Link to={`/entries/${e.id}`}>{pick(e.name as Text, lang)}</Link></li>)}</ul>{full.type !== 'corporation' && <p className="sub"><Link to="/?turf=1">{t('Turf on the map →', '在地图上看地盘 →')}</Link></p>}</section>}
      {events.length > 0 && <section><h2>{t('In the chronicle', '编年中的事件')}</h2><ul>{events.map(e => <li key={e.id}><Link to={`/chronicle#${e.id}`}>{pick(e.title as Text, lang)}</Link></li>)}</ul></section>}
      <section className="evidence">
        <h2>{t('Names and sources', '名称与出处')}</h2>
        {full.names?.length ? <NameList names={full.names} language={lang} /> : null}
        {evidence.map(claim => (
          <div key={claim.id} className={`claim ${claim.nature}`}>
            <p>{pick(claim.statement as Text, lang)} <span className="sub">[{claim.nature === 'illustrative' ? t('illustrative', '示意') : t('setting lore', '设定')} · {t('confidence', '把握')} {claim.confidence}]</span></p>
            <ul>{claim.links.map(link => { const s = sources.get(link.sourceId); return s ? <li key={link.sourceId}>{s.url ? <a href={s.url} rel="noopener noreferrer" target="_blank">{s.title}</a> : s.title}{s.publisher ? `, ${s.publisher}` : ''}{s.year ? `, ${s.year}` : ''}</li> : null })}</ul>
          </div>
        ))}
        {!chunk && <p className="sub">{t('Loading sources…', '出处载入中…')}</p>}
      </section>
    </article>
  )
}
