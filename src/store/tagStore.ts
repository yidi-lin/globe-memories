import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Tag } from '../types'

const DEFAULT_TAGS: Tag[] = [
  { id: 'travel', name: 'Travel', color: '#4dabf7' },
  { id: 'lived-in', name: 'Lived in', color: '#69db7c' },
]

interface TagStore {
  tags: Tag[]
  addTag: (tag: Tag) => void
  updateTag: (id: string, updates: Partial<Omit<Tag, 'id'>>) => void
  deleteTag: (id: string) => void
}

export const useTagStore = create<TagStore>()(
  persist(
    (set) => ({
      tags: DEFAULT_TAGS,
      addTag: (tag) => set((s) => ({ tags: [...s.tags, tag] })),
      updateTag: (id, updates) =>
        set((s) => ({ tags: s.tags.map((t) => (t.id === id ? { ...t, ...updates } : t)) })),
      deleteTag: (id) => set((s) => ({ tags: s.tags.filter((t) => t.id !== id) })),
    }),
    { name: 'globe-memories-tags' }
  )
)
