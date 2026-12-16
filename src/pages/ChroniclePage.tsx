import { StateMessage } from '@dajiaohuang/orbcraft/react/ui'
// The chronicle: every dated event, oldest first. Each event shows the years each family of sources gives, the
// tabletop game (R. Talsorian Games) and the video game (CD PROJEKT RED), side by side; where they disagree the
// event spans both and the clash is marked. A strip above the list shows 1990–2080 to scale (orbcraft's TimeAxis,
// fixed, with ticks every 15 years and overlapping events stacked; Datings lists each family's year and marks a clash).
import { useEffect, useMemo, useRef, useState } from 'react'
import { calendarTicks, windowOfYears, type Claim, type ContentEvent, type ContentPack } from '@dajiaohuang/orbcraft/content'
import { Datings, TimeAxis } from '@dajiaohuang/orbcraft/react/content'
import { loadChunkOf, loadOutline, type Outline } from '../content'
import { pick, useLang, useT, type Text } from '../i18n'
import { Link } from '@dajiaohuang/orbcraft/react/shell'
import { axisToYear } from '../world/years'

const KIND: Record<string, Text> = {
  founding: { en: 'Founding', zh: '建城' }, war: { en: 'War', zh: '战争' }, attack: { en: 'Attack or bombing', zh: '袭击与爆炸' },
  assassination: { en: 'Assassination', zh: '刺杀' }, collapse: { en: 'Collapse', zh: '崩溃' }, treaty: { en: 'Treaty', zh: '条约' },
  politics: { en: 'Politics', zh: '政局' }, heist: { en: 'Heist or raid', zh: '劫案与突袭' },
}
const CONFIDENCE: Record<string, Text> = { high: { en: 'year firm', zh: '年份可靠' }, medium: { en: 'year commonly given', zh: '通行年份' }, low: { en: 'approximate', zh: '约数' } }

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
  const strip = useRef<HTMLElement>(null)
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const host = strip.current
    if (!host) return
    const observer = new ResizeObserver(() => setWidth(host.clientWidth))
    observer.observe(host)
    return () => observer.disconnect()
  }, [outline])
  if (!outline) return <StateMessage kind="loading">{t('Loading…', '载入中…')}</StateMessage>

  const system = outline.pack.timeAxis
  const span = windowOfYears(system, 1990, 2080)
  const inSpan = events.filter(e => e.time!.older <= span.older && e.time!.younger >= span.younger)
  return (
    <article className="page">
      <h1>{t('Chronicle of the city', '城市编年')}</h1>
      <p className="lede">{t(
        'Years are AD of the setting’s alternate history. Each event lists the year each family of sources gives: the tabletop game (R. Talsorian Games, from 1988) and the video game (CD PROJEKT RED, 2020). Where only one family covers an event, only its year is shown; where they disagree, both are shown and the event spans them.',
        '年份为设定架空历史中的公元纪年。每个事件列出两家来源各自给出的年份：桌游（R. Talsorian Games，1988 年起）与电子游戏（CD PROJEKT RED，2020 年）。只有一家涉及的事件只列其年份；两家不一致时并列两说，事件跨越两者。')}</p>
      <figure className="timeline-strip" ref={strip}>
        {width > 0 && <TimeAxis window={span} width={width} fixed axis={system} language={lang}
          ariaLabel={t('1990 to 2080', '1990—2080 年')} ticks={calendarTicks(system, span, { step: 15, origin: 1990 })} stackMarkers
          markers={inSpan.map(event => ({ id: event.id, older: event.time!.older, younger: event.time!.younger, href: `#${event.id}`,
            muted: !!event.time?.uncertaintyLevel, label: `${yearsOf(event).label} ${pick(event.title as Text, lang)}` }))} />}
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
                {datings?.length ? <div className="dating"><strong>{t('Datings by source family: ', '各家来源年代：')}</strong>
                  <Datings time={event.time!} datings={datings} system={system} showMain={false} language={lang} /></div> : null}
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
