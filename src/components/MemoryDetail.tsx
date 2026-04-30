import { useState } from 'react'
import type { MemoryPin } from '../types'
import { formatTimeSpan } from '../utils/dates'
import PhotoUpload from './PhotoUpload'
import { useTagStore } from '../store/tagStore'

interface Props {
  pin: MemoryPin
  onEdit: () => void
  onDelete: () => void
  onClose: () => void
  onUpdatePhotos: (photos: string[]) => void
}

export default function MemoryDetail({ pin, onEdit, onDelete, onClose, onUpdatePhotos }: Props) {
  const [photoIdx, setPhotoIdx] = useState(0)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const { tags } = useTagStore()
  const tag = tags.find((t) => t.id === pin.tagId)

  return (
    <div className="flex flex-col gap-4 h-full">
      {/* Photo carousel */}
      {pin.photos.length > 0 && (
        <div className="relative rounded-xl overflow-hidden bg-black/30 flex-shrink-0" style={{ height: 200 }}>
          <img
            src={pin.photos[photoIdx]}
            alt=""
            className="w-full h-full object-cover"
          />
          {pin.photos.length > 1 && (
            <>
              <button
                onClick={() => setPhotoIdx((i) => (i - 1 + pin.photos.length) % pin.photos.length)}
                className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-black/50 backdrop-blur-sm rounded-full text-white flex items-center justify-center hover:bg-black/70 border border-white/10 transition-colors"
              >‹</button>
              <button
                onClick={() => setPhotoIdx((i) => (i + 1) % pin.photos.length)}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 bg-black/50 backdrop-blur-sm rounded-full text-white flex items-center justify-center hover:bg-black/70 border border-white/10 transition-colors"
              >›</button>
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1">
                {pin.photos.map((_, i) => (
                  <div
                    key={i}
                    onClick={() => setPhotoIdx(i)}
                    className={`w-1.5 h-1.5 rounded-full cursor-pointer ${i === photoIdx ? 'bg-white' : 'bg-white/30'}`}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Info */}
      <div className="flex-1 overflow-y-auto space-y-4 min-h-0">
        <div>
          <h2 className="text-white font-semibold text-base leading-snug mb-1">{pin.name}</h2>
          <p className="text-white/30 text-xs">{pin.lat.toFixed(4)}°, {pin.lng.toFixed(4)}°</p>
        </div>

        {tag && (
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: tag.color }} />
            <span className="text-white/55 text-sm">{tag.name}</span>
          </div>
        )}

        {pin.timeSpan && (
          <div className="flex items-center gap-2">
            <svg className="w-3.5 h-3.5 text-white/30 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <span className="text-white/55 text-sm">{formatTimeSpan(pin.timeSpan.start, pin.timeSpan.end)}</span>
          </div>
        )}

        {pin.notes && (
          <p className="text-white/50 text-sm leading-relaxed whitespace-pre-wrap">{pin.notes}</p>
        )}

        {!tag && !pin.timeSpan && !pin.notes && pin.photos.length === 0 && (
          <p className="text-white/25 text-sm italic">No details added yet.</p>
        )}

        {/* Inline photo management */}
        <div className="space-y-1.5 pt-1">
          <label className="text-xs text-white/40 uppercase tracking-wider">Photos</label>
          <PhotoUpload
            photos={pin.photos}
            onChange={(updated) => { setPhotoIdx(0); onUpdatePhotos(updated) }}
          />
        </div>
      </div>

      {/* Actions */}
      <div className="flex gap-2 pt-3 border-t border-white/8 flex-shrink-0">
        {confirmDelete ? (
          <>
            <span className="flex-1 text-sm text-white/50 flex items-center">Delete this memory?</span>
            <button
              onClick={() => setConfirmDelete(false)}
              className="px-4 py-2 rounded-xl border border-white/12 bg-white/6 text-white/60 text-sm hover:bg-white/10 backdrop-blur-sm transition-all"
            >
              No
            </button>
            <button
              onClick={onDelete}
              className="px-4 py-2 rounded-xl bg-red-600/75 hover:bg-red-500/85 text-white text-sm font-medium border border-red-400/15 backdrop-blur-sm transition-all"
            >
              Delete
            </button>
          </>
        ) : (
          <>
            <button
              onClick={() => setConfirmDelete(true)}
              className="px-3 py-2 rounded-xl border border-white/8 bg-white/5 text-red-400/70 text-sm hover:bg-red-500/10 hover:text-red-400 backdrop-blur-sm transition-all"
            >
              Delete
            </button>
            <button
              onClick={onEdit}
              className="flex-1 py-2 rounded-xl border border-white/12 bg-white/6 text-white/70 text-sm hover:bg-white/12 hover:text-white backdrop-blur-sm transition-all"
            >
              Edit
            </button>
            <button
              onClick={onClose}
              className="flex-1 py-2 rounded-xl bg-blue-600/75 hover:bg-blue-500/85 text-white text-sm font-medium border border-blue-400/15 backdrop-blur-sm transition-all"
            >
              Close
            </button>
          </>
        )}
      </div>
    </div>
  )
}
