import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AdhkarSet } from '@shared/data/content/adhkar'
import { bump, complete, dayKey, emptyDay, progressKey, resetSet, unbump, type AdhkarDay } from './progress'

interface AdhkarState extends AdhkarDay {
  /** +1; returns what happened so the UI can pick the haptic */
  tap: (set: AdhkarSet, id: string, target: number) => 'tick' | 'complete' | 'full'
  undo: (set: AdhkarSet, id: string) => void
  finish: (set: AdhkarSet, id: string, target: number) => void
  reset: (set: AdhkarSet) => void
}

/** Device-only: today's adhkar counts (see progress.ts for the daily reset). */
export const useAdhkar = create<AdhkarState>()(
  persist(
    (set, get) => ({
      ...emptyDay(dayKey(Date.now())),
      tap: (s, id, target) => {
        const key = progressKey(s, id)
        const today = dayKey(Date.now())
        const before = get().day === today ? (get().counts[key] ?? 0) : 0
        if (before >= target) return 'full'
        set(bump(get(), today, key, target))
        return before + 1 >= target ? 'complete' : 'tick'
      },
      undo: (s, id) => set(unbump(get(), dayKey(Date.now()), progressKey(s, id))),
      finish: (s, id, target) => set(complete(get(), dayKey(Date.now()), progressKey(s, id), target)),
      reset: (s) => set(resetSet(get(), dayKey(Date.now()), s)),
    }),
    { name: 'noor-adhkar', version: 1, partialize: (s) => ({ day: s.day, counts: s.counts }) },
  ),
)
