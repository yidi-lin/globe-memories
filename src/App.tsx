import { useState, useCallback, useRef, useEffect } from 'react'
import Globe from './components/Globe'
import type { GlobeMode } from './components/Globe'
import Sidebar from './components/Sidebar'
import AddMemoryForm from './components/AddMemoryForm'
import MemoryDetail from './components/MemoryDetail'
import SearchBar from './components/SearchBar'
import { useMemoryStore } from './store/memoryStore'
import type { MemoryPin } from './types'
import { type GeoResult, reverseGeocode } from './utils/geocoding'

type Mode = 'idle' | 'add' | 'view' | 'edit'

const GLOBE_MODES: { value: GlobeMode; label: string; icon: string }[] = [
  { value: 'satellite', label: 'Satellite', icon: '🌍' },
  { value: 'minimal', label: 'Minimal', icon: '◎' },
]

export default function App() {
  const { pins, selectedId, addPin, updatePin, deletePin, setSelected } = useMemoryStore()
  const [mode, setMode] = useState<Mode>('idle')
  const [globeMode, setGlobeMode] = useState<GlobeMode>('satellite')
  const [modeDropdownOpen, setModeDropdownOpen] = useState(false)
  const modeDropdownRef = useRef<HTMLDivElement>(null)
  const [flyTo, setFlyTo] = useState<{ lat: number; lng: number; alt?: number } | null>(null)
  const [prefillLocation, setPrefillLocation] = useState<{ name: string; lat: number; lng: number } | undefined>()
  const [editingPin, setEditingPin] = useState<MemoryPin | undefined>()

  const selectedPin = pins.find((p) => p.id === selectedId)
  const activeGlobeMode = GLOBE_MODES.find((m) => m.value === globeMode)!

  // Close mode dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (modeDropdownRef.current && !modeDropdownRef.current.contains(e.target as Node)) {
        setModeDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const openAdd = useCallback(() => {
    setSelected(null)
    setPrefillLocation(undefined)
    setMode('add')
  }, [setSelected])

  const handleGlobeClick = useCallback(async (lat: number, lng: number) => {
    if (mode === 'add' || mode === 'edit') return
    const name = await reverseGeocode(lat, lng)
    setPrefillLocation({ name, lat, lng })
    setSelected(null)
    setMode('add')
    setFlyTo({ lat, lng, alt: 2 })
  }, [mode, setSelected])

  const handlePinClick = useCallback((id: string) => {
    setSelected(id)
    setMode('view')
    const pin = pins.find((p) => p.id === id)
    if (pin) setFlyTo({ lat: pin.lat, lng: pin.lng, alt: 2 })
  }, [pins, setSelected])

  const handleSearchSelect = useCallback((result: GeoResult) => {
    setFlyTo({ lat: result.lat, lng: result.lng, alt: 2 })
  }, [])

  const handleFormLocationSelect = useCallback((result: GeoResult) => {
    setFlyTo({ lat: result.lat, lng: result.lng, alt: 2 })
  }, [])

  const handleSave = (data: Omit<MemoryPin, 'id' | 'createdAt'>) => {
    if (mode === 'edit' && editingPin) {
      updatePin(editingPin.id, data)
      setSelected(editingPin.id)
      setMode('view')
    } else {
      const pin: MemoryPin = {
        ...data,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
      }
      addPin(pin)
      setSelected(pin.id)
      setFlyTo({ lat: pin.lat, lng: pin.lng, alt: 2 })
      setMode('view')
    }
    setPrefillLocation(undefined)
    setEditingPin(undefined)
  }

  const handleEdit = () => {
    if (selectedPin) {
      setEditingPin(selectedPin)
      setMode('edit')
    }
  }

  const handleDelete = () => {
    if (selectedId) {
      deletePin(selectedId)
      setMode('idle')
    }
  }

  const handleClose = () => {
    setSelected(null)
    setMode('idle')
    setPrefillLocation(undefined)
    setEditingPin(undefined)
  }

  const sidebarOpen = mode !== 'idle'
  const sidebarTitle =
    mode === 'add' ? 'New Memory' :
    mode === 'edit' ? 'Edit Memory' :
    selectedPin?.name.split(',')[0] ?? 'Memory'

  return (
    <div className="w-screen h-screen overflow-hidden bg-black relative">
      <Globe
        pins={pins}
        selectedId={selectedId}
        onPinClick={handlePinClick}
        onGlobeClick={handleGlobeClick}
        flyTo={flyTo}
        mode={globeMode}
      />

      {/* Top bar */}
      <div className="fixed top-0 left-0 right-0 z-20 flex items-center justify-between px-5 py-4 pointer-events-none">
        {/* Left: title + search */}
        <div className="flex items-center gap-3 pointer-events-auto">
          <div className="bg-slate-950/55 backdrop-blur-2xl border border-white/8 rounded-xl px-4 py-2">
            <span className="text-white/90 font-semibold text-sm tracking-wide">🌍 Globe Memories</span>
          </div>
          <SearchBar onSelect={handleSearchSelect} />
        </div>

        {/* Right: pin count + mode selector + add button */}
        <div className="flex items-center gap-3 pointer-events-auto">
          {pins.length > 0 && (
            <span className="text-white/35 text-sm">{pins.length} {pins.length === 1 ? 'memory' : 'memories'}</span>
          )}

          {/* Mode selector dropdown */}
          <div className="relative" ref={modeDropdownRef}>
            <button
              onClick={() => setModeDropdownOpen((o) => !o)}
              className="flex items-center gap-2 bg-slate-950/55 backdrop-blur-2xl border border-white/8 rounded-xl px-3 py-2 text-white/65 text-sm hover:text-white/85 hover:border-white/15 transition-all"
            >
              <span className="text-base leading-none">{activeGlobeMode.icon}</span>
              <span>{activeGlobeMode.label}</span>
              <svg
                className={`w-3 h-3 text-white/30 transition-transform ${modeDropdownOpen ? 'rotate-180' : ''}`}
                fill="none" stroke="currentColor" viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {modeDropdownOpen && (
              <div className="absolute top-full mt-1.5 right-0 bg-slate-950/88 backdrop-blur-2xl border border-white/10 rounded-xl overflow-hidden shadow-2xl z-50 min-w-[148px]">
                {GLOBE_MODES.map(({ value, label, icon }) => (
                  <button
                    key={value}
                    onClick={() => { setGlobeMode(value); setModeDropdownOpen(false) }}
                    className={`w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-left transition-colors ${
                      globeMode === value
                        ? 'bg-white/10 text-white'
                        : 'text-white/50 hover:bg-white/6 hover:text-white/75'
                    }`}
                  >
                    <span className="text-base leading-none">{icon}</span>
                    <span>{label}</span>
                    {globeMode === value && <span className="ml-auto text-white/35 text-xs">✓</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={openAdd}
            className="bg-blue-600/75 hover:bg-blue-500/85 text-white text-sm font-medium px-4 py-2 rounded-xl border border-blue-400/15 backdrop-blur-sm transition-all shadow-lg shadow-blue-900/30"
          >
            + Add Memory
          </button>
        </div>
      </div>

      {/* Sidebar */}
      <Sidebar open={sidebarOpen} title={sidebarTitle} onClose={handleClose}>
        {(mode === 'add' || mode === 'edit') && (
          <AddMemoryForm
            key={editingPin?.id ?? 'new'}
            initial={editingPin}
            prefillLocation={mode === 'add' ? prefillLocation : undefined}
            onSave={handleSave}
            onCancel={handleClose}
            onLocationSelect={handleFormLocationSelect}
          />
        )}
        {mode === 'view' && selectedPin && (
          <MemoryDetail
            pin={selectedPin}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onClose={handleClose}
            onUpdatePhotos={(photos) => updatePin(selectedPin.id, { photos })}
          />
        )}
      </Sidebar>
    </div>
  )
}
