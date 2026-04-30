import { useState } from 'react'
import type { MemoryPin } from '../types'
import SearchBar from './SearchBar'
import type { GeoResult } from '../utils/geocoding'
import { useTagStore } from '../store/tagStore'

const TAG_COLORS = [
  '#ff6b6b', '#ffa94d', '#ffd43b', '#69db7c',
  '#4dabf7', '#748ffc', '#da77f2', '#f783ac',
  '#a9e34b', '#38d9a9', '#d0d0d0',
]

interface Props {
  initial?: Partial<MemoryPin>
  prefillLocation?: { name: string; lat: number; lng: number }
  onSave: (pin: Omit<MemoryPin, 'id' | 'createdAt'>) => void
  onCancel: () => void
  onLocationSelect: (result: GeoResult) => void
}

export default function AddMemoryForm({ initial, prefillLocation, onSave, onCancel, onLocationSelect }: Props) {
  const { tags, addTag, updateTag, deleteTag } = useTagStore()

  const defaultTagId = initial?.tagId ?? tags[0]?.id ?? ''
  const [name, setName] = useState(initial?.name ?? prefillLocation?.name ?? '')
  const [lat, setLat] = useState(initial?.lat ?? prefillLocation?.lat ?? 0)
  const [lng, setLng] = useState(initial?.lng ?? prefillLocation?.lng ?? 0)
  const [locationSet, setLocationSet] = useState(!!(initial?.lat || prefillLocation))
  const [selectedTagId, setSelectedTagId] = useState(defaultTagId)
  const [editingTagId, setEditingTagId] = useState<string | null>(null)
  const [tagEditName, setTagEditName] = useState('')
  const [spanStart, setSpanStart] = useState(initial?.timeSpan?.start ?? '')
  const [spanEnd, setSpanEnd] = useState(initial?.timeSpan?.end ?? '')
  const [notes, setNotes] = useState(initial?.notes ?? '')

  const handleLocationSelect = (r: GeoResult) => {
    setName(r.name.split(',').slice(0, 2).join(',').trim())
    setLat(r.lat)
    setLng(r.lng)
    setLocationSet(true)
    onLocationSelect(r)
  }

  const openTagEditor = (tagId: string) => {
    const tag = tags.find((t) => t.id === tagId)
    setTagEditName(tag?.name ?? '')
    setEditingTagId(tagId)
  }

  const closeTagEditor = () => {
    if (editingTagId && tagEditName.trim()) {
      updateTag(editingTagId, { name: tagEditName.trim() })
    }
    setEditingTagId(null)
  }

  const handleTagChipClick = (tagId: string) => {
    if (selectedTagId === tagId) {
      if (editingTagId === tagId) closeTagEditor()
      else openTagEditor(tagId)
    } else {
      setSelectedTagId(tagId)
      setEditingTagId(null)
    }
  }

  const handleAddTag = () => {
    const id = crypto.randomUUID()
    const color = TAG_COLORS[tags.length % TAG_COLORS.length]
    addTag({ id, name: 'New tag', color })
    setSelectedTagId(id)
    setTagEditName('New tag')
    setEditingTagId(id)
  }

  const handleDeleteTag = (tagId: string) => {
    deleteTag(tagId)
    if (selectedTagId === tagId) {
      const remaining = tags.find((t) => t.id !== tagId)
      setSelectedTagId(remaining?.id ?? '')
    }
    setEditingTagId(null)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!locationSet || !selectedTagId) return
    closeTagEditor()
    onSave({
      name,
      lat,
      lng,
      tagId: selectedTagId,
      timeSpan: spanStart ? { start: spanStart, end: spanEnd || undefined } : undefined,
      photos: initial?.photos ?? [],
      notes: notes || undefined,
    })
  }

  const editingTag = tags.find((t) => t.id === editingTagId)

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4 h-full">
      <div className="flex-1 overflow-y-auto space-y-5 pr-1">

        {/* Location */}
        <div className="space-y-2">
          <label className="text-xs text-white/40 uppercase tracking-wider">Location <span className="text-white/25 normal-case font-normal">required</span></label>
          <SearchBar onSelect={handleLocationSelect} />
          {locationSet ? (
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-400/80" />
              <span className="text-sm text-white/60 truncate">{name}</span>
            </div>
          ) : (
            <p className="text-xs text-white/25">Search or click the globe to set location</p>
          )}
        </div>

        {/* Tag */}
        <div className="space-y-2">
          <label className="text-xs text-white/40 uppercase tracking-wider">Tag <span className="text-white/25 normal-case font-normal">required</span></label>
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => {
              const isSelected = selectedTagId === tag.id
              const isEditing = editingTagId === tag.id
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => handleTagChipClick(tag.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm border transition-all ${
                    isSelected
                      ? 'border-white/20 bg-white/12 text-white'
                      : 'border-white/8 bg-white/5 text-white/50 hover:bg-white/10 hover:text-white/70'
                  }`}
                >
                  <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: tag.color }} />
                  {tag.name}
                  {isSelected && (
                    <span className={`text-xs ml-0.5 transition-colors ${isEditing ? 'text-blue-400/80' : 'text-white/30'}`}>✎</span>
                  )}
                </button>
              )
            })}
            <button
              type="button"
              onClick={handleAddTag}
              className="px-3 py-1.5 rounded-xl text-sm border border-dashed border-white/15 text-white/35 hover:text-white/55 hover:border-white/25 transition-all"
            >
              + New
            </button>
          </div>

          {/* Inline tag editor */}
          {editingTag && (
            <div className="p-3 rounded-xl bg-white/5 border border-white/10 space-y-3">
              <input
                value={tagEditName}
                onChange={(e) => setTagEditName(e.target.value)}
                onBlur={closeTagEditor}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), closeTagEditor())}
                placeholder="Tag name"
                autoFocus
                className="w-full bg-white/8 text-white placeholder-white/25 border border-white/12 rounded-lg px-3 py-1.5 text-sm outline-none focus:border-blue-400/60 transition-colors"
              />
              <div className="flex flex-wrap gap-2">
                {TAG_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => updateTag(editingTag.id, { color: c })}
                    className="w-5 h-5 rounded-full border-2 transition-transform hover:scale-110 flex-shrink-0"
                    style={{
                      background: c,
                      borderColor: editingTag.color === c ? 'rgba(255,255,255,0.8)' : 'transparent',
                      transform: editingTag.color === c ? 'scale(1.2)' : undefined,
                    }}
                  />
                ))}
              </div>
              {tags.length > 1 && (
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => handleDeleteTag(editingTag.id)}
                  className="text-red-400/60 text-xs hover:text-red-400/90 transition-colors"
                >
                  Delete tag
                </button>
              )}
            </div>
          )}
        </div>

        {/* Time span */}
        <div className="space-y-2">
          <label className="text-xs text-white/40 uppercase tracking-wider">Time span</label>
          <div className="flex gap-2 items-center">
            <input
              type="month"
              value={spanStart}
              onChange={(e) => setSpanStart(e.target.value)}
              className="flex-1 bg-white/8 text-white border border-white/12 rounded-xl px-3 py-1.5 text-sm outline-none focus:border-blue-400/60 transition-colors [color-scheme:dark]"
            />
            <span className="text-white/25 text-sm flex-shrink-0">–</span>
            <input
              type="month"
              value={spanEnd}
              onChange={(e) => setSpanEnd(e.target.value)}
              min={spanStart}
              className="flex-1 bg-white/8 text-white border border-white/12 rounded-xl px-3 py-1.5 text-sm outline-none focus:border-blue-400/60 transition-colors [color-scheme:dark]"
            />
          </div>
        </div>

        {/* Notes */}
        <div className="space-y-2">
          <label className="text-xs text-white/40 uppercase tracking-wider">Notes</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={3}
            placeholder="Write something about this place…"
            className="w-full bg-white/8 text-white placeholder-white/25 border border-white/12 rounded-xl px-3 py-2 text-sm outline-none focus:border-blue-400/60 transition-colors resize-none"
          />
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2 pt-3 border-t border-white/8 flex-shrink-0">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 py-2.5 rounded-xl border border-white/12 bg-white/6 text-white/60 text-sm hover:bg-white/10 hover:text-white/80 backdrop-blur-sm transition-all"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={!locationSet || !selectedTagId}
          className="flex-1 py-2.5 rounded-xl bg-blue-600/75 hover:bg-blue-500/85 text-white text-sm font-medium border border-blue-400/15 backdrop-blur-sm disabled:opacity-35 disabled:cursor-not-allowed transition-all"
        >
          Save Memory
        </button>
      </div>
    </form>
  )
}
