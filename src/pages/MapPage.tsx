import { currentColorScheme, mergeTheme, shade, themeFor, watchColorScheme } from '@dajiaohuang/orbcraft/themes'
import { StateMessage } from '@dajiaohuang/orbcraft/react/ui'
import { MapCard, ProjectionSelect, Legend, ScaleBar, type ScaleBarValue } from '@dajiaohuang/orbcraft/react/map-ui'
import { createDrawMarker } from '@dajiaohuang/orbcraft/view'
// The map of the city. The default view is the city plane: the azimuthal equidistant projection about the plane's
// origin, so the editors' metric plane is shown undistorted. Other projections show the same data on Earth at the
// editorial placement; switching keeps the scale at the centre (matchZoom). Gang turf is an overlay of the author
// setting, off by default, drawn from records that overlap (orbcraft.records/v1).
import { useEffect, useMemo, useRef, useState } from 'react'
import type { GeoProjection } from 'd3-geo'
import { matchZoom, type Camera, type ProjectionId } from '@dajiaohuang/orbcraft'
import { topologyBounds, type ContentEntity, type Region, type RegionInfo } from '@dajiaohuang/orbcraft/content'
import { graticule, graticuleLabels, scaleBar } from '@dajiaohuang/orbcraft/guides'
import { createMapLabels, drawMapLabel, REGIONS_FIRST } from '@dajiaohuang/orbcraft/labels'
import { createRegionPainter, featurePaths, pickFirst, pointInView, pointPicker, regionPicker, type Picker, type RegionPainter } from '@dajiaohuang/orbcraft/overlays'
import { register as registerAzimuthalEquidistant } from '@dajiaohuang/orbcraft/projections/azimuthal-equidistant'
import {
  azimuthalEqualAreaChoice, azimuthalEquidistantChoice, conicEquidistantChoice, equirectangularChoice, mercatorChoice,
  orthographicChoice, stereographicChoice, type ProjectionChoice,
} from '@dajiaohuang/orbcraft/projections/catalog'
import { prepareMapCanvas } from '@dajiaohuang/orbcraft/view'
import { mapCameras, mountCameraView } from '@dajiaohuang/orbcraft/view/interact'
import { loadOutline, type Outline } from '../content'
import { pick, useLang, useT, type Lang } from '../i18n'
import { Link } from '@dajiaohuang/orbcraft/react/shell'
import { loadAtlas, type Atlas } from '../map/atlas'
import { PLANE_ON_GLOBE, WORLD_RADIUS_M } from '../world/frames'

registerAzimuthalEquidistant()

/** Projections offered, from orbcraft's projection table (0.25.0, ./projections/catalog): names in both languages and
 *  loaders that register a catalogue map when chosen. The city plane and the globe keep the site's own names. */
const PROJECTIONS: { choice: ProjectionChoice; name?: { en: string; zh: string } }[] = [
  { choice: azimuthalEquidistantChoice, name: { en: 'City plane (azimuthal equidistant, metres)', zh: '城市平面（方位等距，米）' } },
  { choice: mercatorChoice }, { choice: equirectangularChoice }, { choice: orthographicChoice, name: { en: 'Globe', zh: '球面' } },
  { choice: stereographicChoice }, { choice: azimuthalEqualAreaChoice }, { choice: conicEquidistantChoice },
]

// Fills by district: dark, neon-tinted, distinct; the Badlands in dust tones, water deep blue.
const GROUP_FILL: Record<string, [light: string, dark: string]> = {
  watson: ['#d9c7a3', '#3b3326'], westbrook: ['#d7b7cf', '#3d2a3a'], 'city-center': ['#c5d0dc', '#273241'],
  heywood: ['#cfd6a8', '#333826'], 'santo-domingo': ['#d5b49b', '#40302a'], pacifica: ['#a8d1c8', '#22393a'],
  badlands: ['#e3d6bd', '#2e2a22'], waters: ['#8fb3cc', '#12202c'],
}
const TURF_COLOR: Record<string, string> = {
  maelstrom: '#e0303a', 'tyger-claws': '#2ec4b6', valentinos: '#f2b134', 'sixth-street': '#4c7bd9', animals: '#8a5a2b',
  'voodoo-boys': '#7b3fe4', mox: '#ff4fa3', scavengers: '#6b6b6b', wraiths: '#a3a3a3', barghest: '#5f7f2f', aldecaldos: '#d9822b',
}

const PLACE_RANK: Record<string, number> = { building: 0, venue: 1, landmark: 1 }
/** Pixels kept clear round the city when the map fits it, and round a district zoomed to. */
const HOME_MARGIN = 8, FOCUS_MARGIN = 32
type Bounds = [number, number, number, number]

interface Selection { id: string; kind: 'region' | 'place' }

export default function MapPage() {
  const lang = useLang()
  const t = useT()
  const host = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [atlas, setAtlas] = useState<Atlas | null>(null)
  const [outline, setOutline] = useState<Outline | null>(null)
  const [projection, setProjection] = useState<ProjectionId>('azimuthal-equidistant')
  const [scale, setScale] = useState<ScaleBarValue | null>(null)
  const [selected, setSelected] = useState<Selection | null>(null)
  const [showTurf, setShowTurf] = useState(() => new URLSearchParams(location.search).has('turf'))
  const [error, setError] = useState<string | null>(null)
  const state = useRef({ lang, projection, selected, showTurf, hovered: null as string | null, camera: null as Camera | null, drawn: null as GeoProjection | null })
  const view = useRef<ReturnType<typeof mountCameraView> | null>(null)
  state.current.lang = lang
  state.current.selected = selected
  state.current.showTurf = showTurf

  useEffect(() => {
    loadAtlas().then(setAtlas, e => setError(String(e)))
    loadOutline().then(setOutline, e => setError(String(e)))
  }, [])

  // Bounds on Earth of the whole map and of each sub-district and district, for fitting the camera.
  const bounds = useMemo(() => {
    if (!atlas) return null
    const { layers } = topologyBounds(atlas.topology)
    const home = topologyBounds(atlas.topology, 0).bounds as Bounds
    return { home, of: new Map(atlas.topology.layers.flatMap((layer, i) => layer.regions.map((region, j) => [region.id, layers[i][j] as Bounds]))) }
  }, [atlas])

  const painters = useMemo(() => atlas && {
    regions: createRegionPainter(atlas.topology, { layer: 0, detail: atlas.detail }),
    groups: createRegionPainter(atlas.topology, { layer: 1, detail: atlas.detail }),
  }, [atlas])

  // The records keep GeoJSON winding; featurePaths winds polygons for d3 on a sphere itself (Orbcraft 0.16).
  const turfShapes = atlas?.turf ?? []

  const places = useMemo(() => (outline?.pack.entities ?? [])
    .filter(e => e.type in PLACE_RANK && e.places?.[0])
    .map(e => ({ entity: e, position: e.places![0].position as [number, number], rank: PLACE_RANK[e.type] }))
    .sort((a, b) => a.rank - b.rank), [outline])

  useEffect(() => {
    if (!painters || !bounds || !outline || !host.current || !canvas.current) return
    const groupIds = atlas!.topology.layers[1].regions.map(r => r.id)
    const nameOf = (region: RegionInfo, l: Lang) => pick(region.name as { en: string; zh: string }, l)
    const extent: [[number, number], [number, number]] = [[PLANE_ON_GLOBE[0] - 0.3, PLANE_ON_GLOBE[1] - 0.2], [PLANE_ON_GLOBE[0] + 0.3, PLANE_ON_GLOBE[1] + 0.2]]
    const graticuleLines = graticule({ step: [0.05, 0.05], precision: 0.01, extent })
    type ScreenPlace = { id: string; x: number; y: number }
    let screenPlaces: ScreenPlace[] = []
    const markDrawn = createDrawMarker()
    const rect = host.current.getBoundingClientRect()
    const viewport = { width: rect.width, height: rect.height }
    // The zoom at which the whole city fits, per projection and size: labels of sub-districts and minor places show
    // half a level closer than that.
    let fitted = { key: '', zoom: 0 }
    const homeZoom = (projection: ProjectionId, width: number, height: number) => {
      const key = `${projection} ${width} ${height}`
      if (fitted.key !== key) fitted = { key, zoom: mapCameras(projection).fit!(bounds!.home, { width, height }, HOME_MARGIN).zoom }
      return fitted.zoom
    }
    // ?focus=: a district or sub-district fills the view; a place is shown a little closer than the whole city.
    const focus = new URLSearchParams(location.search).get('focus')
    const model = mapCameras(state.current.projection)
    const focusBounds = focus ? bounds!.of.get(focus) : undefined
    const at = focus ? outline.byId.get(focus)?.places?.[0]?.position : undefined
    state.current.camera ??= focusBounds ? model.fit!(focusBounds, viewport, FOCUS_MARGIN)
      : at ? { longitude: at[0], latitude: at[1], zoom: homeZoom(state.current.projection, rect.width, rect.height) + (focus?.startsWith('kabuki-') ? 2.2 : 1.2) }
      : model.fit!(bounds!.home, viewport, HOME_MARGIN)
    const themeOf = (scheme: 'light' | 'dark') => mergeTheme(themeFor('parchment', scheme), scheme === 'dark' ? { background: '#0b0d12', ocean: '#12202c' } : {})
    let theme = themeOf(currentColorScheme())
    const mounted = view.current = mountCameraView(host.current, {
      input: canvas.current,
      model,
      camera: state.current.camera,
      limits: { min: 8, max: 19 },
      onCameraChange: camera => { state.current.camera = camera },
      render(frame) {
        const s = state.current, p = frame.projection, { width, height } = frame.viewport
        s.drawn = p
        markDrawn()
        const ctx = prepareMapCanvas(canvas.current!, frame)
        const dark = theme.scheme === 'dark'
        ctx.fillStyle = theme.background
        ctx.fillRect(0, 0, width, height)
        const paths = featurePaths(p)
        ctx.fillStyle = theme.ocean
        ctx.fill(paths({ type: 'Sphere' }))
        const zoom = frame.camera.zoom
        const localZoom = zoom - homeZoom(s.projection, width, height)
        const detailed = localZoom > 0.5
        // District, sub-district and place names in one layout (orbcraft 0.25's createMapLabels): the painters hand their
        // names over (anchors nudged a line or a third of the name aside), the places come with their markers, which no
        // label covers, and the page draws what the layout keeps.
        const visible = pointInView(p)
        const font = (rank: number) => `${rank === 0 ? '600 ' : ''}11px system-ui, sans-serif`
        const shown = places.flatMap(place => {
          if ((!detailed && place.rank > 0) || !visible(place.position)) return []
          const at = p(place.position)
          return at ? [{ place, x: at[0], y: at[1], text: pick(place.entity.name as { en: string; zh: string }, s.lang) }] : []
        })
        const labels = createMapLabels()
        for (const { place, x, y, text } of shown) {
          if (frame.interacting) break
          ctx.font = font(place.rank)
          labels.point(x, y, ctx.measureText(text).width + 2, 14, text, { priority: -place.rank, marker: 4, offset: 7, font: font(place.rank), id: place.entity.id })
        }
        const regionFont = `${s.lang === 'zh' ? 12 : 11}px system-ui, sans-serif`, groupFont = `600 ${s.lang === 'zh' ? 13 : 12}px system-ui, sans-serif`
        painters.regions.draw(ctx, p, {
          fill: region => shade((GROUP_FILL[String(region.attributes?.group ?? 'waters')] ?? ['#ccc', '#333'])[dark ? 1 : 0], region.id),
          stroke: dark ? '#f2e94e33' : '#3a2f4a44', strokeWidth: 0.7,
          selected: s.selected?.kind === 'region' ? s.selected.id : null, hovered: s.hovered, selectedStroke: '#ff2d6f',
          label: detailed && !frame.interacting ? region => nameOf(region, s.lang) : () => null,
          labelMinSize: localZoom >= 2.5 ? 26 : 46, font: regionFont,
          ...(detailed && !frame.interacting ? labels.regions(painters.regions, { font: regionFont, minSize: localZoom >= 2.5 ? 26 : 46 }) : {}),
        })
        // Gang turf (author setting): translucent fills, outlined, under the district outlines.
        if (s.showTurf) {
          for (const turf of turfShapes) {
            const color = TURF_COLOR[turf.id] ?? '#999'
            const path = paths(turf.geometry)
            ctx.globalAlpha = 0.22
            ctx.fillStyle = color
            ctx.fill(path, 'evenodd')
            ctx.globalAlpha = 0.9
            ctx.strokeStyle = color
            ctx.lineWidth = 1.6
            ctx.setLineDash([5, 3])
            ctx.stroke(path)
          }
          ctx.globalAlpha = 1
          ctx.setLineDash([])
        }
        painters.groups.outline(ctx, p, groupIds, { stroke: dark ? '#f2e94e99' : '#2a2040', strokeWidth: 1.6 })
        if (!detailed && !frame.interacting) painters.groups.draw(ctx, p, {
          fill: () => null, strokeWidth: 0, label: region => region.kind === 'water' ? null : nameOf(region, s.lang),
          labelMinSize: 60, font: groupFont, ...labels.regions(painters.groups, { font: groupFont, minSize: 60 }),
        })
        // Graticule on Earth (the city's placement on it is editorial).
        ctx.strokeStyle = theme.graticule.stroke
        ctx.lineWidth = 0.6
        for (const line of graticuleLines) ctx.stroke(paths(line))
        ctx.fillStyle = dark ? '#9aa4b0' : '#3d4650'
        ctx.font = '10px system-ui, sans-serif'
        if (!frame.interacting) for (const label of graticuleLabels(graticuleLines, { projection: p, minSpacingPx: 60, meridianLatitude: PLANE_ON_GLOBE[1] + 0.09, parallelLongitude: PLANE_ON_GLOBE[0] - 0.12 })) {
          const at = p(label.position as [number, number])
          if (at) ctx.fillText(label.text, at[0] + 2, at[1] - 2)
        }
        screenPlaces = shown.map(({ place, x, y }) => ({ id: place.entity.id, x, y }))
        ctx.textBaseline = 'middle'
        shown.forEach(({ place, x, y }) => {
          const sel = s.selected?.id === place.entity.id
          ctx.beginPath()
          if (place.entity.type === 'building') ctx.rect(x - 3.5, y - 3.5, 7, 7)
          else ctx.arc(x, y, 3.3, 0, Math.PI * 2)
          ctx.fillStyle = sel ? '#ff2d6f' : place.entity.type === 'venue' ? '#00b3c7' : dark ? '#f2e94e' : '#1f1a16'
          ctx.fill()
          ctx.strokeStyle = dark ? '#000' : '#fff'
          ctx.lineWidth = 1
          ctx.stroke()
        })
        if (frame.interacting) return
        for (const label of labels.layout({ width, height, gap: localZoom >= 2.5 ? 2 : 0, order: localZoom >= 2.5 ? ['point', 'region'] : REGIONS_FIRST })) {
          const point = label.request.kind === 'point'
          drawMapLabel(ctx, label, point
            ? { fill: dark ? '#f1ece4' : '#1f1a16', halo: dark ? '#000000cc' : '#ffffffcc', align: 'left' }
            : { fill: label.request.data!.font === groupFont ? (dark ? '#f6f1e4' : '#2b2118') : (dark ? '#e8e3d6' : '#2b2118') })
        }
        // Scale bar at the middle of the view (Orbcraft's scaleBar on Earth's radius, ./guides): the plane's metres and
        // its placement on Earth are editorial assumptions, so the bar says so.
        const bar = scaleBar(p, [frame.camera.longitude, frame.camera.latitude], WORLD_RADIUS_M, { maxPixels: 110 })
        setScale(previous => previous?.metres === bar?.metres && previous?.pixels === bar?.pixels ? previous : bar ?? null)
      },
      // Places first (within 9 px), then the sub-district under the pointer, both on the projection last drawn.
      onPick: pixel => {
        const projection = state.current.drawn
        if (!projection) return
        const pickers: Picker<ScreenPlace | Region>[] = [pointPicker(screenPlaces), regionPicker(painters.regions, projection)]
        const hit = pickFirst(pickers, pixel, 9)
        setSelected(hit ? { id: hit.item.id, kind: hit.kind === 'point' ? 'place' : 'region' } : null)
      },
      onHover: pixel => {
        const projection = state.current.drawn
        const id = pixel && projection ? painters.regions.pick(projection, pixel)?.id ?? null : null
        if (id !== state.current.hovered) { state.current.hovered = id; mounted.invalidate() }
      },
    })
    const stopScheme = watchColorScheme(scheme => { theme = themeOf(scheme); mounted.invalidate() })
    return () => { stopScheme(); mounted.dispose(); view.current = null; (painters as { regions: RegionPainter }).regions.clear() }
  }, [painters, bounds, places, atlas, outline, turfShapes])

  useEffect(() => { view.current?.invalidate() }, [lang, selected, showTurf])
  useEffect(() => {
    const focus = new URLSearchParams(location.search).get('focus')
    if (focus && outline?.byId.has(focus)) setSelected({ id: focus, kind: ['subdistrict', 'water', 'district'].includes(outline.byId.get(focus)!.type) ? 'region' : 'place' })
  }, [outline])

  async function chooseProjection(id: ProjectionId) {
    await PROJECTIONS.find(p => p.choice.id === id)!.choice.load()
    const s = state.current
    if (s.camera) {
      const zoom = matchZoom(s.projection, id, s.camera)
      s.camera = { ...s.camera, zoom }
    }
    s.projection = id
    view.current?.controller.setModel(mapCameras(id), s.camera ?? undefined)
    setProjection(id)
    view.current?.invalidate()
  }

  const entity: ContentEntity | undefined = selected ? outline?.byId.get(selected.id) : undefined
  const parentId = entity?.regions?.find(id => id !== entity.id)
  const parent = parentId ? outline?.byId.get(parentId) : undefined
  const gangsHere = selected?.kind === 'region' ? (outline?.pack.relations ?? []).filter(r => r.type === 'present-in' && r.to === selected.id).map(r => outline!.byId.get(r.from)).filter(Boolean) as ContentEntity[] : []
  const nearby = outline?.pack.relations?.flatMap(relation => {
    if (relation.type !== 'near' || !entity) return []
    const id = relation.from === entity.id ? relation.to : relation.to === entity.id ? relation.from : null
    const neighbor = id ? outline?.byId.get(id) : undefined
    return neighbor ? [neighbor] : []
  }) ?? []
  return (
    <div className="map-page">
      <div className="map-host" ref={host}>
        <canvas ref={canvas} tabIndex={0} aria-label={t('Map of the city. Drag to pan, scroll or pinch to zoom, click a district or place.', '城市地图。拖动平移，滚轮或双指缩放，点击城区或地点。')} />
        {(!atlas || !outline) && !error && <StateMessage className="map-wait" kind="loading">{t('Loading the atlas…', '地图载入中…')}</StateMessage>}
        {error && <StateMessage className="map-wait" kind="error">{error}</StateMessage>}
      </div>
      {entity && (
        <MapCard className="map-card" position="top-right" headingLevel={2} onClose={() => setSelected(null)} closeLabel={t('Close', '关闭')} title={pick(entity.name as { en: string; zh: string }, lang)}>
          {parent && <p className="sub">{t('Area: ', '所属区域：')}{pick(parent.name as { en: string; zh: string }, lang)}</p>}
          <p className="sub">{pick(entity.name as { en: string; zh: string }, lang === 'zh' ? 'en' : 'zh')}</p>
          {entity.summary && <p>{pick(entity.summary as { en: string; zh: string }, lang)}</p>}
          {gangsHere.length > 0 && <p className="sub">{t('Present here: ', '活动势力：')}{gangsHere.map((g, i) => <span key={g.id}>{i > 0 && ' · '}<Link to={`/entries/${g.id}`}>{pick(g.name as { en: string; zh: string }, lang)}</Link></span>)}</p>}
          {selected?.kind === 'region' && bounds?.of.has(selected.id) && <button className="zoom-to" onClick={() => void view.current?.controller.fit(bounds.of.get(selected.id)!, { margin: FOCUS_MARGIN, durationMs: 500 })}>{t('Zoom to it', '缩放到此处')}</button>}
          {nearby.length > 0 && <p className="sub">{t('Nearby: ', '附近：')}{nearby.map((item, i) => <span key={item.id}>{i > 0 && ' · '}<Link to={`/entries/${item.id}`}>{pick(item.name as { en: string; zh: string }, lang)}</Link></span>)}</p>}
          <Link to={`/entries/${entity.id}`}>{t('Read the entry →', '阅读条目 →')}</Link>
        </MapCard>
      )}
      <div className="map-tools">
        <ScaleBar bar={scale} language={lang} label={t('Editorial scale', '编者假定比例')} />
        <ProjectionSelect choices={PROJECTIONS.map(({ choice, name }) => ({ ...choice, name: name ?? choice.name }))} value={projection} language={lang} grouped={false} load={false} onChange={choice => void chooseProjection(choice.id)} labels={{ projection: t('Projection', '投影') }} />
        <label className="toggle"><input type="checkbox" checked={showTurf} onChange={event => setShowTurf(event.target.checked)} /> {t('Gang turf (author setting, illustrative)', '帮派地盘（作者设定，示意）')}</label>
        {showTurf && atlas && <Legend className="legend" orientation="horizontal" items={atlas.turf.map(turf => ({kind: 'fill', color: TURF_COLOR[turf.id], label: <Link to={`/entries/${turf.id}`}>{pick(turf.name, lang)}</Link>}))} />}
        <p className="map-note">{t('Districts and places are the editors’ drawing, not traced from official maps; the Badlands are approximate. The plane’s origin (Corpo Plaza), north-up orientation, metres and placement on Earth are editorial assumptions. Layout of the 2077 era.', '城区与地点为编者自绘，非描摹官方地图；恶土部分为近似。平面原点（公司广场）、北向朝上、米制比例及在地球上的落位均为编者假定。布局为 2077 年代。')}</p>
      </div>
    </div>
  )
}
