/** Device-only Ramadan preferences: suhoor / iftar alarms (opt-in) and the moon-sighting start day. */
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { MoonShift } from '../prayer/ramadan'
import { DEFAULT_RAMADAN_ALARMS, type RamadanAlarm } from './ramadan-alarms'

interface RamadanPrefs {
  suhoor: RamadanAlarm
  iftar: RamadanAlarm
  /** 0 = Saudi (Umm al-Qura) dates, 1 = a day later (local moon sighting: Bangladesh, India, Pakistan…) */
  shift: MoonShift
  setAlarm: (which: 'suhoor' | 'iftar', p: Partial<RamadanAlarm>) => void
  setShift: (shift: MoonShift) => void
}

export const useRamadanPrefs = create<RamadanPrefs>()(
  persist(
    (set) => ({
      ...DEFAULT_RAMADAN_ALARMS,
      shift: 0,
      setAlarm: (which, p) => set((s) => ({ [which]: { ...s[which], ...p } }) as Partial<RamadanPrefs>),
      setShift: (shift) => set({ shift }),
    }),
    { name: 'noor-ramadan', version: 1, partialize: (s) => ({ suhoor: s.suhoor, iftar: s.iftar, shift: s.shift }) },
  ),
)
