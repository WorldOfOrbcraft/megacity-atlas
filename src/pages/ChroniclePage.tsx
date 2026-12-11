// The chronicle: every dated event, oldest first. Each event shows the years each family of sources gives, the
// tabletop game (R. Talsorian Games) and the video game (CD PROJEKT RED), side by side; where they disagree the
// event spans both and the clash is marked. A strip above the list shows 1990–2080 to scale.
import { useEffect, useMemo, useState } from 'react'
import type { Claim, ContentEvent, ContentPack } from '@dajiaohuang/orbcraft/content'
import { loadChunkOf, loadOutline, type Outline } from '../content'
import { pick, useLang, useT, type Text } from '../i18n'
import { Link } from '../link'
import { axisToYear } from '../world/world'

const KIND: Record<string, Text> = {
  founding: { en: 'Founding', zh: '建城' }, war: { en: 'War', zh: '战争' }, attack: { en: 'Attack or bombing', zh: '袭击与爆炸' },
  assassination: { en: 'Assassination', zh: '刺杀' }, collapse: { en: 'Collapse', zh: '崩溃' }, treaty: { en: 'Treaty', zh: '条约' },
  politics: { en: 'Politics', zh: '政局' }, heist: { en: 'Heist or raid', zh: '劫案与突袭' },
}
const CONFIDENCE: Record<string, Text> = { high: { en: 'year firm', zh: '年份可靠' }, medium: { en: 'year commonly given', zh: '通行年份' }, low: { en: 'approximate', zh: '约数' } }
const SPAN = [1990, 2080] as const

const yearsOf = (event: ContentEvent) => {
  const start = axisToYear(event.time!.older), end = axisToYear(event.time!.younger)
  return { start, end, label: start === end ? String(start) : `${start}–${end}` }
}

export default function ChroniclePage() {
  const lang = useLang(), t = useT()
  const [outline, setOutline] = useState<Outline | null>(null)
  const [chunk, setChunk] = useState<ContentPack | null>(null)
  useEffect(() => {
    document.title = t('Chronicle · Megacity Atlas', '编年 · 巨型都市地图集')
    loadOutline().then(setOutline, () => undefined)
    loadChunkOf('event-tower-bombing').then(setChunk, () => undefined)
  }, [lang])
  useEffect(() => {
    if (!outline || !location.hash) return
    document.getElementById(location.hash.slice(1))?.scrollIntoView({ block: 'center' })
  }, [outline])
  const events = useMemo(() => [...(outline?.events ?? [])].sort((a, b) => b.time!.older - a.time!.older), [outline])
  const claims = new Map((chunk?.claims ?? []).map(c => [c.id, c]))
  const sources = new Map((chunk?.sources ?? []).map(s => [s.id, s]))
  // The outline leaves out the parallel datings (they are evidence); the chronicle chunk has them.
  const datingsOf = new Map((chunk?.events ?? []).map(e => [e.id, e.datings]))
  if (!outline) return <p className="loading">{t('Loading…', '载入中…')}</p>

  const inSpan = events.filter(e => yearsOf(e).start >= SPAN[0] && yearsOf(e).end <= SPAN[1])
  const x = (year: number) => 4 + (year - SPAN[0]) / (SPAN[1] - SPAN[0]) * 92
  return (
    <article className="page">
      <h1>{t('Chronicle of the city', '城市编年')}</h1>
      <p className="lede">{t(
        'Years are AD of the setting’s alternate history. Each event lists the year each family of sources gives: the tabletop game (R. Talsorian Games, from 1988) and the video game (CD PROJEKT RED, 2020). Where only one family covers an event, only its year is shown; where they disagree, both are shown and the event spans them.',
        '年份为设定架空历史中的公元纪年。每个事件列出两家来源各自给出的年份：桌游（R. Talsorian Games，1988 年起）与电子游戏（CD PROJEKT RED，2020 年）。只有一家涉及的事件只列其年份；两家不一致时并列两说，事件跨越两者。')}</p>
      <figure className="timeline-strip" aria-label={t('1990 to 2080', '1990—2080 年')}>
        <svg viewBox="0 0 100 18" preserveAspectRatio="none" role="img">
          <line x1="4" x2="96" y1="12" y2="12" className="axis" />
          {[1990, 2005, 2020, 2035, 2050, 2065, 2080].map(year => <g key={year}><line x1={x(year)} x2={x(year)} y1="11" y2="13" className="axis" /><text x={x(year)} y="17.5" className="tick">{year}</text></g>)}
          {inSpan.map((event, i) => {
            const { start, end } = yearsOf(event)
            return <a key={event.id} href={`#${event.id}`}><rect x={x(start) - 0.4} width={Math.max(0.8, x(end) - x(start) + 0.8)} y={2 + (i % 4) * 2.2} height="1.6" rx="0.4" className={`mark ${event.time?.uncertaintyLevel ? 'disputed' : ''}`}><title>{`${yearsOf(event).label} ${pick(event.title as Text, lang)}`}</title></rect></a>
          })}
        </svg>
        <figcaption className="sub">{t('Pale bars: approximate or disputed years. Click a bar to jump to the event.', '浅色条：约数或有争议的年份。点击色条跳到对应事件。')}</figcaption>
      </figure>
      <ol className="chronicle">
        {events.map(event => {
          const { label } = yearsOf(event)
          const claim: Claim | undefined = claims.get(`claim-event-${event.id}`)
          const datings = datingsOf.get(event.id)
          const confidence = claim?.confidence
          return (
            <li key={event.id} id={event.id}>
              <span className="year">{label}{event.time?.uncertaintyLevel ? <span className="sub"> ?</span> : null}</span>
              <div>
                <strong>{pick(event.title as Text, lang)}</strong> <span className="sub">· {pick(KIND[event.kind ?? ''], lang)}{confidence && <> · {pick(CONFIDENCE[confidence], lang)}</>}</span>
                <p>{pick(event.summary as Text, lang)}</p>
                {datings?.length ? <p className="dating"><strong>{t('Datings by source family: ', '各家来源年代：')}</strong>{datings.map((d, i) => { const a = axisToYear(d.time.older), b = axisToYear(d.time.younger); return <span key={d.id} className="family">{i > 0 && ' · '}{pick(d.label as Text, lang)} <strong className={new Set(datings.map(x => x.time.older + ':' + x.time.younger)).size > 1 ? 'clash' : undefined}>{a === b ? a : `${a}–${b}`}</strong></span> })}</p> : null}
                {claim && <p className="dating sub">{pick(claim.statement as Text, lang)}</p>}
                {event.regions?.length ? <p className="sub">{event.regions.map((id, i) => { const e = outline.byId.get(id); return e ? <span key={id}>{i > 0 && ' · '}<Link to={`/entries/${id}`}>{pick(e.name as Text, lang)}</Link></span> : null })}</p> : null}
                {claim && <p className="sub">{t('Sources: ', '出处：')}{claim.links.map(l => sources.get(l.sourceId)?.title ?? l.sourceId).join('; ')}</p>}
              </div>
            </li>
          )
        })}
      </ol>
      <p className="note">{t('Events the editors could not date with a source are not listed yet (docs/remaining.md in the repository). Corrections with a source are welcome.', '编者尚未能凭出处确定年代的事件暂未列入（见仓库 docs/remaining.md）。欢迎附出处指正。')}</p>
    </article>
  )
}
