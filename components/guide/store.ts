'use client'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { clearTicks, normalizeTicks, toggleTick, type GuideTicks } from '@/lib/guide/progress'

interface GuideState {
  ticks: GuideTicks
  toggle: (slug: string, id: string) => void
  clear: (slug: string) => void
}

/** Ticked steps and packing lists of the guides, kept on this device only. */
export const useGuideTicks = create<GuideState>()(
  persist(
    (set) => ({
      ticks: {},
      toggle: (slug, id) => set((s) => ({ ticks: toggleTick(s.ticks, slug, id, Date.now()) })),
      clear: (slug) => set((s) => ({ ticks: clearTicks(s.ticks, slug) })),
    }),
    { name: 'noor-guide', version: 1, partialize: (s) => ({ ticks: s.ticks }), merge: (saved, now) => ({ ...now, ticks: normalizeTicks((saved as Partial<GuideState> | undefined)?.ticks) }) },
  ),
)
