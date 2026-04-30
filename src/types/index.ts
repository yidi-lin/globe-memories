export interface Tag {
  id: string
  name: string
  color: string
}

export interface MemoryPin {
  id: string
  name: string
  lat: number
  lng: number
  tagId: string
  timeSpan?: {
    start: string
    end?: string
  }
  photos: string[]
  notes?: string
  createdAt: string
}
