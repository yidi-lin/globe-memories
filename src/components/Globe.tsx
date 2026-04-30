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

interface GeoFeature {
  geometry: { type: string; coordinates: unknown }
}
interface GeoFeatureCollection {
  features: GeoFeature[]
}

// Draw country polygon rings onto a canvas context (equirectangular projection)
function drawRings(ctx: CanvasRenderingContext2D, rings: number[][][], W: number, H: number) {
  for (const ring of rings) {
    ctx.beginPath()
    for (let i = 0; i < ring.length; i++) {
      const [lng, lat] = ring[i]
      const x = ((lng + 180) / 360) * W
      const y = ((90 - lat) / 180) * H
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.closePath()
    ctx.fill()
  }
}

// Build a land-dot texture: dots only where country polygons exist
function generateLandDotTexture(countries: GeoFeatureCollection): string {
  // --- Step 1: rasterise country polygons into a binary land mask ---
  const MW = 1800, MH = 900
  const maskCanvas = document.createElement('canvas')
  maskCanvas.width = MW
  maskCanvas.height = MH
  const mCtx = maskCanvas.getContext('2d')!

  mCtx.fillStyle = '#000'
  mCtx.fillRect(0, 0, MW, MH)
  mCtx.fillStyle = '#fff'

  for (const feature of countries.features) {
    const geom = feature.geometry
    if (geom.type === 'Polygon') {
      drawRings(mCtx, geom.coordinates as number[][][], MW, MH)
    } else if (geom.type === 'MultiPolygon') {
      for (const poly of geom.coordinates as number[][][][]) {
        drawRings(mCtx, poly, MW, MH)
      }
    }
  }

  const mask = mCtx.getImageData(0, 0, MW, MH).data
  const isLand = (lat: number, lng: number): boolean => {
    const x = Math.min(MW - 1, Math.max(0, Math.floor(((lng + 180) / 360) * MW)))
    const y = Math.min(MH - 1, Math.max(0, Math.floor(((90 - lat) / 180) * MH)))
    return mask[(y * MW + x) * 4] > 128
  }

  // --- Step 2: paint dots at land positions only ---
  const W = 2048, H = 1024
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d')!

  ctx.fillStyle = '#eef3f9'
  ctx.fillRect(0, 0, W, H)

  const step = 1.8 // degrees between dot centres
  ctx.fillStyle = '#8dafc8'

  for (let lat = -84; lat <= 84; lat += step) {
    for (let lng = -180; lng < 180; lng += step) {
      if (!isLand(lat, lng)) continue
      const x = ((lng + 180) / 360) * W
      const y = ((90 - lat) / 180) * H
      // Dots shrink toward the poles so they look uniform on the sphere
      const r = Math.max(1.2, 3.2 * Math.cos((lat * Math.PI) / 180))
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  return canvas.toDataURL()
}

// Tiny solid-colour texture used as a loading placeholder for minimal mode
function makeSolidTexture(hex: string): string {
  const c = document.createElement('canvas')
  c.width = 2; c.height = 2
  const ctx = c.getContext('2d')!
  ctx.fillStyle = hex
  ctx.fillRect(0, 0, 2, 2)
  return c.toDataURL()
}

export default function Globe({ pins, selectedId, onPinClick, onGlobeClick, flyTo, mode }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const globeRef = useRef<InstanceType<typeof GlobeGL> | null>(null)
  const { tags } = useTagStore()
  const [countries, setCountries] = useState<GeoFeatureCollection | null>(null)
  const [dotTextureUrl, setDotTextureUrl] = useState<string | null>(null)

  // Fetch country polygons
  useEffect(() => {
    fetch('https://raw.githubusercontent.com/vasturiano/globe.gl/master/example/world-countries/ne_110m_admin_0_countries.geojson')
      .then((r) => r.json())
      .then((data: GeoFeatureCollection) => setCountries(data))
      .catch(() => {})
  }, [])

  // Generate land-dot texture once countries are available
  useEffect(() => {
    if (!countries) return
    const url = generateLandDotTexture(countries)
    setDotTextureUrl(url)
  }, [countries])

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

    const onResize = () => globe.width(window.innerWidth).height(window.innerHeight)
    window.addEventListener('resize', onResize)
    return () => {
      window.removeEventListener('resize', onResize)
      globe._destructor?.()
    }
  }, [])

  // Keep globe-click handler current
  const onGlobeClickRef = useRef(onGlobeClick)
  onGlobeClickRef.current = onGlobeClick
  useEffect(() => {
    const globe = globeRef.current
    if (!globe) return
    globe.onGlobeClick(({ lat, lng }: { lat: number; lng: number }) =>
      onGlobeClickRef.current(lat, lng)
    )
  }, [])

  // Switch visual style when mode or dot texture changes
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
        .polygonsData([])
    } else {
      // Use dot texture when ready, plain light surface as placeholder
      const texture = dotTextureUrl ?? makeSolidTexture('#eef3f9')
      globe
        .backgroundColor('#f0f5fb')
        .globeImageUrl(texture)
        .atmosphereColor('rgba(180,210,240,0.5)')
        .atmosphereAltitude(0.06)
        .showGraticules(false)
        .polygonsData([])
    }
  }, [mode, dotTextureUrl])

  // Update pins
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
        color: isSelected ? (isMinimal ? '#1a6fff' : '#ffffff') : tagColor,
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
        const bg = isMinimal ? 'rgba(240,245,251,0.92)' : 'rgba(8,8,20,0.82)'
        const textColor = isMinimal ? '#1a2a3a' : '#ffffff'
        const subtle = isMinimal ? 'rgba(40,70,100,0.55)' : 'rgba(255,255,255,0.5)'
        const border = isMinimal ? 'rgba(140,180,220,0.35)' : 'rgba(255,255,255,0.1)'
        const tagRow = `<div style="display:flex;align-items:center;gap:5px;margin-top:4px"><span style="width:7px;height:7px;border-radius:50%;background:${p.tagColor};flex-shrink:0;display:inline-block"></span><span style="font-size:11px;color:${subtle}">${p.tagName}</span></div>`
        const timeRow = p.timeStr
          ? `<div style="font-size:11px;color:${subtle};opacity:0.75;margin-top:2px;padding-left:12px">${p.timeStr}</div>`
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
