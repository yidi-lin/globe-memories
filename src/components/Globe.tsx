import { useEffect, useRef, useCallback } from 'react'
import GlobeGL from 'globe.gl'
import type { MemoryPin } from '../types'
import { useTagStore } from '../store/tagStore'
import { formatTimeSpan } from '../utils/dates'

interface Props {
  pins: MemoryPin[]
  selectedId: string | null
  onPinClick: (id: string) => void
  onGlobeClick: (lat: number, lng: number) => void
  flyTo: { lat: number; lng: number; alt?: number } | null
}

export default function Globe({ pins, selectedId, onPinClick, onGlobeClick, flyTo }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const globeRef = useRef<InstanceType<typeof GlobeGL> | null>(null)
  const { tags } = useTagStore()

  useEffect(() => {
    if (!containerRef.current) return

    const globe = new GlobeGL(containerRef.current)
    globe
      .width(window.innerWidth)
      .height(window.innerHeight)
      .backgroundColor('#000010')
      .globeImageUrl('//unpkg.com/three-globe/example/img/earth-blue-marble.jpg')
      .atmosphereColor('#4a9eff')
      .atmosphereAltitude(0.15)
      .onGlobeClick(({ lat, lng }: { lat: number; lng: number }) => onGlobeClick(lat, lng))

    globe.controls().autoRotate = true
    globe.controls().autoRotateSpeed = 0.4
    globe.controls().enableDamping = true

    globeRef.current = globe

    const handleResize = () => {
      globe.width(window.innerWidth).height(window.innerHeight)
    }
    window.addEventListener('resize', handleResize)
    return () => {
      window.removeEventListener('resize', handleResize)
      globe._destructor?.()
    }
  }, [])

  const onPinClickRef = useRef(onPinClick)
  onPinClickRef.current = onPinClick
  const onGlobeClickRef = useRef(onGlobeClick)
  onGlobeClickRef.current = onGlobeClick

  useEffect(() => {
    const globe = globeRef.current
    if (!globe) return
    globe.onGlobeClick(({ lat, lng }: { lat: number; lng: number }) =>
      onGlobeClickRef.current(lat, lng)
    )
  }, [])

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
