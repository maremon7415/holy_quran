/** Guide state kept on this device: ticks (same shape and key as the website) and where the reader left off. */
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { clearTicks, normalizeTicks, toggleTick, type GuideTicks } from '@shared/lib/guide/progress'

interface TickState {
  ticks: GuideTicks
  toggle: (slug: string, id: string) => void
  clear: (slug: string) => void
}

export const useGuideTicks = create<TickState>()(
  persist(
    (set) => ({
      ticks: {},
      toggle: (slug, id) => set((s) => ({ ticks: toggleTick(s.ticks, slug, id, Date.now()) })),
      clear: (slug) => set((s) => ({ ticks: clearTicks(s.ticks, slug) })),
    }),
    { name: 'noor-guide', version: 1, partialize: (s) => ({ ticks: s.ticks }), merge: (saved, now) => ({ ...now, ticks: normalizeTicks((saved as Partial<TickState> | undefined)?.ticks) }) },
  ),
)

export interface Place {
  kind: 'guide' | 'prophet'
  slug: string
  /** section being read; missing when only the top was seen */
  section?: string
  at: number
}
interface PlaceState {
  places: Place[]
  visit: (p: Omit<Place, 'at'>) => void
}
const KEEP = 6

/** The last few guides opened, newest first. */
export const useGuidePlaces = create<PlaceState>()(
  persist(
    (set) => ({
      places: [],
      visit: (p) => set((s) => ({ places: [{ ...p, at: Date.now() }, ...s.places.filter((x) => x.kind !== p.kind || x.slug !== p.slug)].slice(0, KEEP) })),
    }),
    { name: 'noor-guide-place', version: 1, partialize: (s) => ({ places: s.places }) },
  ),
)
