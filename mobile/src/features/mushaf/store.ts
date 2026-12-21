import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface MushafState {
  /** page that was open last, for resuming (0 = never opened) */
  last: number
  /** page the bookmark ribbon lies on (0 = none) */
  ribbon: number
  /** the "pull the edge" hint was seen */
  hinted: boolean
  set: (p: Partial<Omit<MushafState, 'set'>>) => void
}

/** Device-local state of the book, same shape and key as the website's. Reading progress itself goes to useAppStore. */
export const useMushaf = create<MushafState>()(
  persist((set) => ({ last: 0, ribbon: 0, hinted: false, set: (p) => set(p) }), { name: 'noor-mushaf', version: 1 }),
)

/** Transient: the ayah the reader has selected (highlighted on the page, its sheet is open). */
export const useMushafUi = create<{ selected: string | null }>(() => ({ selected: null }))
