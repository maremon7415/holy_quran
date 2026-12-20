'use client'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { sanitizeGap, sanitizeLoopCount } from './playback-logic'

/** Player-only preferences (reciter / speed / repeat live in useReader). */
interface PlayerPrefs {
  /** keep going into the next surah when a whole-surah queue ends */
  autoNext: boolean
  /** passes over the A–B range while loop is on; 0 = forever */
  loopCount: number
  /** silent pause between repeats (ayah repeats and range loops), seconds 0..5 */
  gapSec: number
  set: (p: Partial<Omit<PlayerPrefs, 'set'>>) => void
}
export const usePlayerPrefs = create<PlayerPrefs>()(
  persist(
    (set) => ({
      autoNext: true,
      loopCount: 0,
      gapSec: 0,
      set: (p) =>
        set({
          ...p,
          ...(p.loopCount != null ? { loopCount: sanitizeLoopCount(p.loopCount) } : null),
          ...(p.gapSec != null ? { gapSec: sanitizeGap(p.gapSec) } : null),
        }),
    }),
    { name: 'noor-player', version: 1 }
  )
)

/** Which pass of the range loop is playing (1-based). Not persisted. */
export const useLoopRun = create<{ pass: number; set: (pass: number) => void }>((set) => ({ pass: 1, set: (pass) => set({ pass }) }))
