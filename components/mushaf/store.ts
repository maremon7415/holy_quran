'use client'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface MushafState {
  /** page that was open last, for resuming at /mushaf (0 = never opened) */
  last: number
  /** page the bookmark ribbon lies on (0 = none) */
  ribbon: number
  sound: boolean
  /** the "swipe / tap" hint was seen */
  hinted: boolean
  set: (p: Partial<Omit<MushafState, 'set'>>) => void
}

/** Device-local state of the book view. Reading progress itself goes to useAppStore, like the ayah-by-ayah reader. */
export const useMushaf = create<MushafState>()(
  persist((set) => ({ last: 0, ribbon: 0, sound: false, hinted: false, set: (p) => set(p) }), { name: 'noor-mushaf', version: 1 })
)
