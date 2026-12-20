'use client'
import { create } from 'zustand'
import { SLEEP_MINUTES } from './playback-logic'

export type SleepMinutes = (typeof SLEEP_MINUTES)[number]
export type SleepMode = null | 'end' | SleepMinutes
interface SleepState {
  mode: SleepMode
  /** epoch ms when a timed sleep ends */
  endsAt: number | null
  set: (m: SleepMode) => void
}
export const useSleep = create<SleepState>((set) => ({
  mode: null,
  endsAt: null,
  set: (mode) => set({ mode, endsAt: typeof mode === 'number' ? Date.now() + mode * 60_000 : null }),
}))
