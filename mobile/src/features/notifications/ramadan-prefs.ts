/**
 * Device-only Ramadan preferences: suhoor / iftar alarms (opt-in). Which day Ramadan starts is the reader's Hijri-date
 * setting (lib/stores/moon.ts); this store used to keep its own `shift` (0 by default, 1 = a day later).
 */
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { useWorship } from '@shared/lib/stores/worship'
import { DEFAULT_RAMADAN_ALARMS, type RamadanAlarm } from './ramadan-alarms'

interface RamadanPrefs {
  suhoor: RamadanAlarm
  iftar: RamadanAlarm
  setAlarm: (which: 'suhoor' | 'iftar', p: Partial<RamadanAlarm>) => void
}

/** the old switch, if this device still has one stored */
let oldShift: unknown

export const useRamadanPrefs = create<RamadanPrefs>()(
  persist(
    (set) => ({
      ...DEFAULT_RAMADAN_ALARMS,
      setAlarm: (which, p) => set((s) => ({ [which]: { ...s[which], ...p } }) as Partial<RamadanPrefs>),
    }),
    {
      name: 'noor-ramadan',
      version: 1,
      partialize: (s) => ({ suhoor: s.suhoor, iftar: s.iftar }),
      merge: (persisted, current) => {
        const { shift, ...rest } = (persisted ?? {}) as Partial<RamadanPrefs> & { shift?: unknown }
        oldShift = shift
        return { ...current, ...rest }
      },
    },
  ),
)

/** Hands the old choice to the shared setting, then rewrites this store without it so it never runs twice. */
function moveOldShift() {
  if (oldShift === undefined) return
  if (oldShift === 1) useWorship.getState().adoptRamadanShift()
  oldShift = undefined
  useRamadanPrefs.setState({})
}
moveOldShift()
