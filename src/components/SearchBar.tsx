import { useState, useRef, useEffect } from 'react'
import { searchLocation, type GeoResult } from '../utils/geocoding'

interface Props {
  onSelect: (result: GeoResult) => void
}

export default function SearchBar({ onSelect }: Props) {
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
        className="w-full bg-white/10 backdrop-blur-md text-white placeholder-white/40 border border-white/20 rounded-xl px-4 py-2 text-sm outline-none focus:border-blue-400 transition-colors"
      />
      {loading && (
        <div className="absolute right-3 top-2.5 w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
      )}
      {open && results.length > 0 && (
        <ul className="absolute top-full mt-1 w-full bg-gray-900/95 backdrop-blur-md border border-white/10 rounded-xl overflow-hidden z-50 shadow-xl">
          {results.map((r, i) => (
            <li
              key={i}
              className="px-4 py-2.5 text-sm text-white/80 hover:bg-white/10 cursor-pointer transition-colors truncate"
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
