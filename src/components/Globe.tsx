import { useEffect, useRef, useCallback, useState } from 'react'
import GlobeGL from 'globe.gl'
import type { MemoryPin } from '../types'
import { useTagStore } from '../store/tagStore'
import { formatTimeSpan } from '../utils/dates'

export type GlobeMode = 'satellite' | 'minimal'

interface Props {
  pins: MemoryPin[]
  selectedId: string | null
  onPinClick: (id: string) => void
  onGlobeClick: (lat: number, lng: number) => void
  flyTo: { lat: number; lng: number; alt?: number } | null
  mode: GlobeMode
}

interface GeoFeatureCollection {
  features: object[]
}

// Lazily cached dot texture — generated once, reused on mode switches
let _dotTextureUrl: string | null = null
function getDotTexture(): string {
  if (_dotTextureUrl) return _dotTextureUrl
  const W = 2048, H = 1024
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!

  // Soft blue-white base
  ctx.fillStyle = '#eef3f9'
  ctx.fillRect(0, 0, W, H)

  // Evenly-spaced dots on lat/lng grid
  for (let lat = -85; lat <= 85; lat += 4.5) {
    for (let lng = -180; lng < 180; lng += 4.5) {
      const x = ((lng + 180) / 360) * W
      const y = ((90 - lat) / 180) * H
      // Scale radius by cos(lat) so polar dots stay proportional on sphere
      const r = Math.max(1.5, 4 * Math.cos((lat * Math.PI) / 180))
      ctx.fillStyle = '#8dafc8'
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  _dotTextureUrl = canvas.toDataURL()
  return _dotTextureUrl
}

export default function Globe({ pins, selectedId, onPinClick, onGlobeClick, flyTo, mode }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const globeRef = useRef<InstanceType<typeof GlobeGL> | null>(null)
  const { tags } = useTagStore()
  const [countries, setCountries] = useState<GeoFeatureCollection | null>(null)

  // Fetch country polygons (used by satellite mode polygon overlay if needed)
  useEffect(() => {
    fetch('https://raw.githubusercontent.com/vasturiano/globe.gl/master/example/world-countries/ne_110m_admin_0_countries.geojson')
      .then((r) => r.json())
      .then((data: GeoFeatureCollection) => setCountries(data))
      .catch(() => {})
  }, [])

  // Create globe once on mount
  useEffect(() => {
    if (!containerRef.current) return

    const globe = new GlobeGL(containerRef.current)
    globe
      .width(window.innerWidth)
      .height(window.innerHeight)
      .backgroundColor('#000010')
      .onGlobeClick(({ lat, lng }: { lat: number; lng: number }) => onGlobeClick(lat, lng))

    globe.controls().autoRotate = true
    globe.controls().autoRotateSpeed = 0.4
    globe.controls().enableDamping = true

    globeRef.current = globe

    const handleResize = () => globe.width(window.innerWidth).height(window.innerHeight)
    window.addEventListener('resize', handleResize)
    return () => {
      window.removeEventListener('resize', handleResize)
      globe._destructor?.()
    }
  }, [])

  // Keep globe click handler current without recreating globe
  const onGlobeClickRef = useRef(onGlobeClick)
  onGlobeClickRef.current = onGlobeClick
  useEffect(() => {
    const globe = globeRef.current
    if (!globe) return
    globe.onGlobeClick(({ lat, lng }: { lat: number; lng: number }) =>
      onGlobeClickRef.current(lat, lng)
    )
  }, [])

  // Switch visual style when mode or countries changes
  useEffect(() => {
    const globe = globeRef.current
    if (!globe) return

    if (mode === 'satellite') {
      globe
        .backgroundColor('#000010')
        .globeImageUrl('//unpkg.com/three-globe/example/img/earth-blue-marble.jpg')
        .atmosphereColor('#4a9eff')
        .atmosphereAltitude(0.15)
        .showGraticules(false)
        .polygonsData(countries?.features ?? [])
        .polygonCapColor('transparent')
        .polygonSideColor('transparent')
        .polygonStrokeColor('transparent')
    } else {
      globe
        .backgroundColor('#f0f5fb')
        .globeImageUrl(getDotTexture())
        .atmosphereColor('rgba(180,210,240,0.6)')
        .atmosphereAltitude(0.06)
        .showGraticules(false)
        .polygonsData([])
    }
  }, [mode, countries])

  // Update pins whenever pins, selection, tags, or mode change
  const onPinClickRef = useRef(onPinClick)
  onPinClickRef.current = onPinClick

  useEffect(() => {
    const globe = globeRef.current
    if (!globe) return

    const isMinimal = mode === 'minimal'

    const points = pins.map((pin) => {
      const tag = tags.find((t) => t.id === pin.tagId)
      const tagColor = tag?.color ?? '#4dabf7'
      const timeStr = pin.timeSpan ? formatTimeSpan(pin.timeSpan.start, pin.timeSpan.end) : ''
      const isSelected = pin.id === selectedId
      return {
        id: pin.id,
        lat: pin.lat,
        lng: pin.lng,
        // In minimal mode use a rich blue for untagged, keep tag colors otherwise
        color: isSelected
          ? (isMinimal ? '#1a6fff' : '#ffffff')
          : (isMinimal ? tagColor : tagColor),
        tagColor,
        size: isSelected ? (isMinimal ? 1.4 : 0.8) : (isMinimal ? 0.9 : 0.5),
        label: pin.name.split(',')[0],
        tagName: tag?.name ?? '',
        timeStr,
      }
    })

    globe
      .pointsData(points)
      .pointColor((d: object) => (d as { color: string }).color)
      .pointRadius((d: object) => (d as { size: number }).size)
      .pointAltitude(isMinimal ? 0.015 : 0.01)
      .pointResolution(isMinimal ? 24 : 12)
      .pointLabel((d: object) => {
        const p = d as { label: string; tagName: string; tagColor: string; timeStr: string }
        const bg = isMinimal
          ? 'rgba(240,245,251,0.92)'
          : 'rgba(8,8,20,0.82)'
        const textColor = isMinimal ? '#1a2a3a' : '#ffffff'
        const subtleColor = isMinimal ? 'rgba(40,70,100,0.55)' : 'rgba(255,255,255,0.5)'
        const border = isMinimal ? 'rgba(140,180,220,0.35)' : 'rgba(255,255,255,0.1)'
        const tagRow = `<div style="display:flex;align-items:center;gap:5px;margin-top:4px"><span style="width:7px;height:7px;border-radius:50%;background:${p.tagColor};flex-shrink:0;display:inline-block"></span><span style="font-size:11px;color:${subtleColor}">${p.tagName}</span></div>`
        const timeRow = p.timeStr
          ? `<div style="font-size:11px;color:${subtleColor};opacity:0.75;margin-top:2px;padding-left:12px">${p.timeStr}</div>`
          : ''
        return `<div style="background:${bg};backdrop-filter:blur(12px);border:1px solid ${border};border-radius:10px;padding:8px 12px;color:${textColor};font-family:system-ui,sans-serif;pointer-events:none;max-width:220px"><div style="font-size:13px;font-weight:600;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${p.label}</div>${tagRow}${timeRow}</div>`
      })
      .onPointClick((d: object) => onPinClickRef.current((d as { id: string }).id))
  }, [pins, selectedId, tags, mode])

  // Fly to location
  const flyToRef = useRef(flyTo)
  useEffect(() => {
    const globe = globeRef.current
    if (!globe || !flyTo) return
    if (flyToRef.current === flyTo) return
    flyToRef.current = flyTo
    globe.pointOfView({ lat: flyTo.lat, lng: flyTo.lng, altitude: flyTo.alt ?? 2 }, 1200)
    globe.controls().autoRotate = false
  }, [flyTo])

  const stopAutoRotate = useCallback(() => {
    globeRef.current?.controls().autoRotate && (globeRef.current.controls().autoRotate = false)
  }, [])

  return (
    <div
      ref={containerRef}
      className="fixed inset-0"
      onPointerDown={stopAutoRotate}
    />
  )
}
