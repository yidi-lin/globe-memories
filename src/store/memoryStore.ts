import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { MemoryPin } from '../types'

interface MemoryStore {
  pins: MemoryPin[]
  selectedId: string | null
  addPin: (pin: MemoryPin) => void
  updatePin: (id: string, updates: Partial<MemoryPin>) => void
  deletePin: (id: string) => void
  setSelected: (id: string | null) => void
}

export const useMemoryStore = create<MemoryStore>()(
  persist(
    (set) => ({
      pins: [],
      selectedId: null,
      addPin: (pin) => set((s) => ({ pins: [...s.pins, pin] })),
      updatePin: (id, updates) =>
        set((s) => ({ pins: s.pins.map((p) => (p.id === id ? { ...p, ...updates } : p)) })),
      deletePin: (id) =>
        set((s) => ({
          pins: s.pins.filter((p) => p.id !== id),
          selectedId: s.selectedId === id ? null : s.selectedId,
        })),
      setSelected: (id) => set({ selectedId: id }),
    }),
    { name: 'globe-memories' }
  )
)
