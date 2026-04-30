import { useState, useRef, useEffect } from 'react'
import { searchLocation, type GeoResult } from '../utils/geocoding'

interface Props {
  onSelect: (result: GeoResult) => void
  minimal?: boolean
}

export default function SearchBar({ onSelect, minimal = false }: Props) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<GeoResult[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const wrapRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!query.trim()) { setResults([]); return }
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(async () => {
      setLoading(true)
      const res = await searchLocation(query)
      setResults(res)
      setOpen(true)
      setLoading(false)
    }, 400)
  }, [query])

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const pick = (r: GeoResult) => {
    onSelect(r)
    setQuery('')
    setResults([])
    setOpen(false)
  }

  return (
    <div ref={wrapRef} className="relative w-64">
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => results.length && setOpen(true)}
        placeholder="Search locations…"
        className={`w-full backdrop-blur-2xl border rounded-xl px-4 py-2 text-sm outline-none transition-all ${
          minimal
            ? 'bg-white/70 text-slate-700 placeholder-slate-400 border-black/8 focus:border-blue-400/50'
            : 'bg-white/10 text-white placeholder-white/40 border-white/20 focus:border-blue-400'
        }`}
      />
      {loading && (
        <div className={`absolute right-3 top-2.5 w-4 h-4 border-2 rounded-full animate-spin ${
          minimal ? 'border-slate-300 border-t-slate-500' : 'border-white/30 border-t-white'
        }`} />
      )}
      {open && results.length > 0 && (
        <ul className={`absolute top-full mt-1 w-full backdrop-blur-2xl border rounded-xl overflow-hidden z-50 shadow-xl ${
          minimal
            ? 'bg-white/90 border-black/8'
            : 'bg-gray-900/95 border-white/10'
        }`}>
          {results.map((r, i) => (
            <li
              key={i}
              className={`px-4 py-2.5 text-sm cursor-pointer transition-colors truncate ${
                minimal
                  ? 'text-slate-600 hover:bg-black/5'
                  : 'text-white/80 hover:bg-white/10'
              }`}
              onClick={() => pick(r)}
              title={r.name}
            >
              {r.name}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
