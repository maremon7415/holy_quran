'use client'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AdhkarSet } from '@/data/content/adhkar'
import { bump, dayKey, effectiveDay, emptyDay, progressKey, resetSet, unbump, type AdhkarDay } from '@/components/adhkar/progress'

interface AdhkarState extends AdhkarDay {
  tap: (set: AdhkarSet, id: string, target: number) => void
  undo: (set: AdhkarSet, id: string) => void
  reset: (set: AdhkarSet) => void
}

const today = (stored: string) => effectiveDay(stored, dayKey(Date.now()))

/** Device-local (not synced, like mobile): today's adhkar counts; see components/adhkar/progress.ts for the daily reset. */
export const useAdhkar = create<AdhkarState>()(
  persist(
    (set, get) => ({
      ...emptyDay(dayKey(Date.now())),
      tap: (s, id, target) => set(bump(get(), today(get().day), progressKey(s, id), target)),
      undo: (s, id) => set(unbump(get(), today(get().day), progressKey(s, id))),
      reset: (s) => set(resetSet(get(), today(get().day), s)),
    }),
    { name: 'noor-adhkar', version: 1, partialize: (s) => ({ day: s.day, counts: s.counts }) },
  ),
)
