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
import { layoutLabels, nudgeOffsets, regionLabelAnchors, regionLabelCandidates, REGIONS_FIRST, type LabelBox, type LabelRequest } from '@dajiaohuang/orbcraft/labels'
import { createRegionPainter, featurePaths, pickFirst, pointInView, pointPicker, regionPicker, type Picker, type RegionPainter } from '@dajiaohuang/orbcraft/overlays'
import { register as registerAzimuthalEquidistant } from '@dajiaohuang/orbcraft/projections/azimuthal-equidistant'
import { prepareMapCanvas } from '@dajiaohuang/orbcraft/view'
import { mapCameras, mountCameraView } from '@dajiaohuang/orbcraft/view/interact'
import { loadOutline, type Outline } from '../content'
import { pick, useLang, useT, type Lang } from '../i18n'
import { Link } from '../link'
import { loadAtlas, type Atlas } from '../map/atlas'
import { PLANE_ON_GLOBE, WORLD_RADIUS_M } from '../world/frames'

registerAzimuthalEquidistant()

/** Projections offered; the extended ones are registered when chosen. */
const PROJECTIONS: { id: ProjectionId; en: string; zh: string; load?: () => Promise<{ register(): void }> }[] = [
  { id: 'azimuthal-equidistant', en: 'City plane (azimuthal equidistant, metres)', zh: '城市平面（方位等距，米）' },
  { id: 'mercator', en: 'Mercator', zh: '墨卡托' },
  { id: 'equirectangular', en: 'Plate carrée', zh: '等距圆柱' },
  { id: 'orthographic', en: 'Globe', zh: '球面' },
  { id: 'stereographic', en: 'Stereographic', zh: '球极平面', load: () => import('@dajiaohuang/orbcraft/projections/stereographic') },
  { id: 'azimuthal-equal-area', en: 'Azimuthal equal-area', zh: '方位等积', load: () => import('@dajiaohuang/orbcraft/projections/azimuthal-equal-area') },
  { id: 'conic-equidistant', en: 'Conic equidistant', zh: '等距圆锥', load: () => import('@dajiaohuang/orbcraft/projections/conic-equidistant') },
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
const shade = (hex: string, id: string) => {
  let h = 0
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) | 0
  const k = ((h >>> 0) % 7 - 3) * 5
  const n = parseInt(hex.slice(1), 16)
  const ch = (v: number) => Math.max(0, Math.min(255, v + k)).toString(16).padStart(2, '0')
  return `#${ch(n >> 16)}${ch((n >> 8) & 255)}${ch(n & 255)}`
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
      : at ? { longitude: at[0], latitude: at[1], zoom: homeZoom(state.current.projection, rect.width, rect.height) + 1.2 }
      : model.fit!(bounds!.home, viewport, HOME_MARGIN)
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
        const dark = matchMedia('(prefers-color-scheme: dark)').matches
        ctx.fillStyle = dark ? '#0b0d12' : '#e9ecef'
        ctx.fillRect(0, 0, width, height)
        const paths = featurePaths(p)
        ctx.fillStyle = dark ? '#12202c' : '#a9c4d8'
        ctx.fill(paths({ type: 'Sphere' }))
        const zoom = frame.camera.zoom
        const detailed = zoom > homeZoom(s.projection, width, height) + 0.5
        // Places, most important first; a label is left out where it would cover one placed before (./labels, one
        // place east of the marker, no gap). Their requests go into the same layout as the district and sub-district
        // names (the painter's labelLayout, Orbcraft 0.24.0), which also get more places than their label point
        // (labelCandidates: the painter's anchors, nudged a line or a third of the name aside).
        const visible = pointInView(p)
        const font = (rank: number) => `${rank === 0 ? '600 ' : ''}11px system-ui, sans-serif`
        const shown = places.flatMap(place => {
          if ((!detailed && place.rank > 0) || !visible(place.position)) return []
          const at = p(place.position)
          return at ? [{ place, x: at[0], y: at[1], text: pick(place.entity.name as { en: string; zh: string }, s.lang) }] : []
        })
        const requests: LabelRequest[] = shown.map(({ place, x, y, text }) => {
          ctx.font = font(place.rank)
          const w = ctx.measureText(text).width
          return { kind: 'point', priority: -place.rank, width: w + 2, height: 14, candidates: [x + 7 + w / 2, y, 0] }
        })
        const layout: { points?: Set<number> } = {}
        const pointIndex = new Map<LabelRequest, number>(requests.map((request, i) => [request, i]))
        const together = (regions: LabelRequest[], options: { keepOut: readonly LabelBox[]; width?: number; height?: number }) => {
          // The place markers are obstacles too: a district's name does not cover a marker.
          const markers: LabelBox[] = shown.map(({ x, y }) => [x - 4, y - 4, x + 4, y + 4])
          const all = layoutLabels([...regions, ...requests], { ...options, keepOut: [...options.keepOut, ...markers], gap: 0, order: REGIONS_FIRST })
          layout.points = new Set(all.flatMap(label => pointIndex.has(label.request) ? [pointIndex.get(label.request)!] : []))
          return all
        }
        const nameCandidates = (painter: RegionPainter, minSize: number) => (region: RegionInfo, box: { width: number; height: number }, project: (point: readonly [number, number]) => [number, number] | null) =>
          regionLabelCandidates(painter.labelAnchors(region.id, regionLabelAnchors), project, box.width, box.height, { minSize, offsets: nudgeOffsets(box.width, box.height) })
        painters.regions.draw(ctx, p, {
          fill: region => shade((GROUP_FILL[String(region.attributes?.group ?? 'waters')] ?? ['#ccc', '#333'])[dark ? 1 : 0], region.id),
          stroke: dark ? '#f2e94e33' : '#3a2f4a44', strokeWidth: 0.7,
          selected: s.selected?.kind === 'region' ? s.selected.id : null, hovered: s.hovered, selectedStroke: '#ff2d6f',
          label: detailed ? region => nameOf(region, s.lang) : () => null,
          labelMinSize: 46, font: `${s.lang === 'zh' ? 12 : 11}px system-ui, sans-serif`, labelColor: dark ? '#e8e3d6' : '#2b2118',
          ...(detailed ? { labelLayout: together, labelCandidates: nameCandidates(painters.regions, 46) } : {}),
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
        if (!detailed) painters.groups.draw(ctx, p, {
          fill: () => null, strokeWidth: 0, label: region => region.kind === 'water' ? null : nameOf(region, s.lang),
          labelMinSize: 60, font: `600 ${s.lang === 'zh' ? 13 : 12}px system-ui, sans-serif`, labelColor: dark ? '#f6f1e4' : '#2b2118',
          labelLayout: together, labelCandidates: nameCandidates(painters.groups, 60),
        })
        // Graticule on Earth (the city's placement on it is editorial).
        ctx.strokeStyle = dark ? '#ffffff1c' : '#0000001c'
        ctx.lineWidth = 0.6
        for (const line of graticuleLines) ctx.stroke(paths(line))
        ctx.fillStyle = dark ? '#9aa4b0' : '#3d4650'
        ctx.font = '10px system-ui, sans-serif'
        for (const label of graticuleLabels(graticuleLines, { projection: p, minSpacingPx: 60, meridianLatitude: PLANE_ON_GLOBE[1] + 0.09, parallelLongitude: PLANE_ON_GLOBE[0] - 0.12 })) {
          const at = p(label.position as [number, number])
          if (at) ctx.fillText(label.text, at[0] + 2, at[1] - 2)
        }
        // Points left to themselves when no painter handed its names to the shared layout this frame.
        const placed = layout.points ?? new Set(layoutLabels(requests, { gap: 0 }).map(label => label.index))
        screenPlaces = shown.map(({ place, x, y }) => ({ id: place.entity.id, x, y }))
        ctx.textBaseline = 'middle'
        shown.forEach(({ place, x, y, text }, i) => {
          const sel = s.selected?.id === place.entity.id
          ctx.beginPath()
          if (place.entity.type === 'building') ctx.rect(x - 3.5, y - 3.5, 7, 7)
          else ctx.arc(x, y, 3.3, 0, Math.PI * 2)
          ctx.fillStyle = sel ? '#ff2d6f' : place.entity.type === 'venue' ? '#00b3c7' : dark ? '#f2e94e' : '#1f1a16'
          ctx.fill()
          ctx.strokeStyle = dark ? '#000' : '#fff'
          ctx.lineWidth = 1
          ctx.stroke()
          if (!placed.has(i)) return
          ctx.font = font(place.rank)
          ctx.lineWidth = 3
          ctx.strokeStyle = dark ? '#000000cc' : '#ffffffcc'
          ctx.strokeText(text, x + 7, y)
          ctx.fillStyle = dark ? '#f1ece4' : '#1f1a16'
          ctx.fillText(text, x + 7, y)
        })
        // Scale bar at the middle of the view (Orbcraft's scaleBar on Earth's radius, ./guides): the plane's metres and
        // its placement on Earth are editorial assumptions, so the bar says so.
        const bar = scaleBar(p, [frame.camera.longitude, frame.camera.latitude], WORLD_RADIUS_M, { maxPixels: 110 })
        if (bar) {
          const x0 = 12, y0 = height - 14
          const distance = bar.metres >= 1000 ? `${bar.metres / 1000} km` : `${bar.metres} m`
          const text = `${distance} ${s.lang === 'zh' ? '（编者假定比例）' : '(editorial scale)'}`
          ctx.lineWidth = 4
          ctx.strokeStyle = dark ? '#000000aa' : '#ffffffcc'
          ctx.beginPath(); ctx.moveTo(x0, y0 - 4); ctx.lineTo(x0, y0); ctx.lineTo(x0 + bar.pixels, y0); ctx.lineTo(x0 + bar.pixels, y0 - 4); ctx.stroke()
          ctx.lineWidth = 1.5
          ctx.strokeStyle = dark ? '#f1ece4' : '#1f1a16'
          ctx.stroke()
          ctx.font = '11px system-ui, sans-serif'
          ctx.textBaseline = 'bottom'
          ctx.lineWidth = 3
          ctx.strokeStyle = dark ? '#000000cc' : '#ffffffcc'
          ctx.strokeText(text, x0, y0 - 6)
          ctx.fillStyle = dark ? '#f1ece4' : '#1f1a16'
          ctx.fillText(text, x0, y0 - 6)
        }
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
    return () => { mounted.dispose(); view.current = null; (painters as { regions: RegionPainter }).regions.clear() }
  }, [painters, bounds, places, atlas, outline, turfShapes])

  useEffect(() => { view.current?.invalidate() }, [lang, selected, showTurf])
  useEffect(() => {
    const focus = new URLSearchParams(location.search).get('focus')
    if (focus && outline?.byId.has(focus)) setSelected({ id: focus, kind: ['subdistrict', 'water', 'district'].includes(outline.byId.get(focus)!.type) ? 'region' : 'place' })
  }, [outline])

  async function chooseProjection(id: ProjectionId) {
    const option = PROJECTIONS.find(p => p.id === id)!
    if (option.load) (await option.load()).register()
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
  const gangsHere = selected?.kind === 'region' ? (outline?.pack.relations ?? []).filter(r => r.type === 'present-in' && r.to === selected.id).map(r => outline!.byId.get(r.from)).filter(Boolean) as ContentEntity[] : []
  return (
    <div className="map-page">
      <div className="map-host" ref={host}>
        <canvas ref={canvas} tabIndex={0} aria-label={t('Map of the city. Drag to pan, scroll or pinch to zoom, click a district or place.', '城市地图。拖动平移，滚轮或双指缩放，点击城区或地点。')} />
        {(!atlas || !outline) && !error && <p className="map-wait">{t('Loading the atlas…', '地图载入中…')}</p>}
        {error && <p className="map-wait">{error}</p>}
      </div>
      <div className="map-tools">
        <label>{t('Projection', '投影')}{' '}
          <select value={projection} onChange={event => void chooseProjection(event.target.value as ProjectionId)}>
            {PROJECTIONS.map(p => <option key={p.id} value={p.id}>{lang === 'zh' ? p.zh : p.en}</option>)}
          </select>
        </label>
        <label className="toggle"><input type="checkbox" checked={showTurf} onChange={event => setShowTurf(event.target.checked)} /> {t('Gang turf (author setting, illustrative)', '帮派地盘（作者设定，示意）')}</label>
        {showTurf && atlas && <ul className="legend">{atlas.turf.map(turf => <li key={turf.id}><span style={{ background: TURF_COLOR[turf.id] }} /><Link to={`/entries/${turf.id}`}>{pick(turf.name, lang)}</Link></li>)}</ul>}
        <p className="map-note">{t('Districts and places are the editors’ drawing, not traced from official maps; the Badlands are approximate. The plane’s origin (Corpo Plaza), north-up orientation, metres and placement on Earth are editorial assumptions. Layout of the 2077 era.', '城区与地点为编者自绘，非描摹官方地图；恶土部分为近似。平面原点（公司广场）、北向朝上、米制比例及在地球上的落位均为编者假定。布局为 2077 年代。')}</p>
      </div>
      {entity && (
        <aside className="map-card">
          <button className="close" onClick={() => setSelected(null)} aria-label={t('Close', '关闭')}>×</button>
          <h2>{pick(entity.name as { en: string; zh: string }, lang)}</h2>
          <p className="sub">{pick(entity.name as { en: string; zh: string }, lang === 'zh' ? 'en' : 'zh')}</p>
          {entity.summary && <p>{pick(entity.summary as { en: string; zh: string }, lang)}</p>}
          {gangsHere.length > 0 && <p className="sub">{t('Present here: ', '活动势力：')}{gangsHere.map((g, i) => <span key={g.id}>{i > 0 && ' · '}<Link to={`/entries/${g.id}`}>{pick(g.name as { en: string; zh: string }, lang)}</Link></span>)}</p>}
          {selected?.kind === 'region' && bounds?.of.has(selected.id) && <button className="zoom-to" onClick={() => void view.current?.controller.fit(bounds.of.get(selected.id)!, { margin: FOCUS_MARGIN, durationMs: 500 })}>{t('Zoom to it', '缩放到此处')}</button>}
          <Link to={`/entries/${entity.id}`}>{t('Read the entry →', '阅读条目 →')}</Link>
        </aside>
      )}
    </div>
  )
}
