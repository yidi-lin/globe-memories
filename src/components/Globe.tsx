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

function makeSolidTexture(hex: string): string {
  const canvas = document.createElement('canvas')
  canvas.width = 2
  canvas.height = 2
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = hex
  ctx.fillRect(0, 0, 2, 2)
  return canvas.toDataURL()
}

export default function Globe({ pins, selectedId, onPinClick, onGlobeClick, flyTo, mode }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const globeRef = useRef<InstanceType<typeof GlobeGL> | null>(null)
  const { tags } = useTagStore()
  const [countries, setCountries] = useState<GeoFeatureCollection | null>(null)

  // Fetch country polygons once for minimal mode
  useEffect(() => {
    fetch('https://raw.githubusercontent.com/vasturiano/globe.gl/master/example/world-countries/ne_110m_admin_0_countries.geojson')
      .then((r) => r.json())
      .then((data: GeoFeatureCollection) => setCountries(data))
      .catch(() => {})
  }, [])

  // Create globe once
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

  // Keep globe click handler current
  const onGlobeClickRef = useRef(onGlobeClick)
  onGlobeClickRef.current = onGlobeClick
  useEffect(() => {
    const globe = globeRef.current
    if (!globe) return
    globe.onGlobeClick(({ lat, lng }: { lat: number; lng: number }) =>
      onGlobeClickRef.current(lat, lng)
    )
  }, [])

  // Switch visual style when mode or countries data changes
  useEffect(() => {
    const globe = globeRef.current
    if (!globe) return

    if (mode === 'satellite') {
      globe
        .globeImageUrl('//unpkg.com/three-globe/example/img/earth-blue-marble.jpg')
        .atmosphereColor('#4a9eff')
        .atmosphereAltitude(0.15)
        .showGraticules(false)
        .polygonsData([])
    } else {
      globe
        .globeImageUrl(makeSolidTexture('#020d2e'))
        .atmosphereColor('#2255ff')
        .atmosphereAltitude(0.07)
        .showGraticules(true)
        .polygonsData(countries?.features ?? [])
        .polygonCapColor('rgba(6, 18, 60, 0.1)')
        .polygonSideColor('transparent')
        .polygonStrokeColor('rgba(60, 150, 255, 0.3)')
        .polygonAltitude(0.001)
    }
  }, [mode, countries])

  // Update pins whenever pins, selectedId, or tags change
  const onPinClickRef = useRef(onPinClick)
  onPinClickRef.current = onPinClick

  useEffect(() => {
    const globe = globeRef.current
    if (!globe) return

    const points = pins.map((pin) => {
      const tag = tags.find((t) => t.id === pin.tagId)
      const tagColor = tag?.color ?? '#4dabf7'
      const timeStr = pin.timeSpan ? formatTimeSpan(pin.timeSpan.start, pin.timeSpan.end) : ''
      return {
        id: pin.id,
        lat: pin.lat,
        lng: pin.lng,
        color: pin.id === selectedId ? '#ffffff' : tagColor,
        tagColor,
        size: pin.id === selectedId ? 0.8 : 0.5,
        label: pin.name.split(',')[0],
        tagName: tag?.name ?? '',
        timeStr,
      }
    })

    globe
      .pointsData(points)
      .pointColor((d: object) => (d as { color: string }).color)
      .pointRadius((d: object) => (d as { size: number }).size)
      .pointAltitude(0.01)
      .pointLabel((d: object) => {
        const p = d as { label: string; tagName: string; tagColor: string; timeStr: string }
        const tagRow = `<div style="display:flex;align-items:center;gap:5px;margin-top:4px"><span style="width:7px;height:7px;border-radius:50%;background:${p.tagColor};flex-shrink:0;display:inline-block"></span><span style="font-size:11px;color:rgba(255,255,255,0.55)">${p.tagName}</span></div>`
        const timeRow = p.timeStr
          ? `<div style="font-size:11px;color:rgba(255,255,255,0.38);margin-top:2px;padding-left:12px">${p.timeStr}</div>`
          : ''
        return `<div style="background:rgba(8,8,20,0.82);backdrop-filter:blur(12px);border:1px solid rgba(255,255,255,0.1);border-radius:10px;padding:8px 12px;color:#fff;font-family:system-ui,sans-serif;pointer-events:none;max-width:220px"><div style="font-size:13px;font-weight:600;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${p.label}</div>${tagRow}${timeRow}</div>`
      })
      .onPointClick((d: object) => onPinClickRef.current((d as { id: string }).id))
  }, [pins, selectedId, tags])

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
