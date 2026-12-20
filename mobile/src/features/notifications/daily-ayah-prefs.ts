/** Device-only preference for the daily "Ayah of the day" notification (opt-in, default 8:00). */
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { DEFAULT_TIME } from './daily-ayah'

interface DailyAyahPrefs {
  enabled: boolean
  hour: number
  minute: number
  set: (p: Partial<Omit<DailyAyahPrefs, 'set'>>) => void
}

export const useDailyAyahPrefs = create<DailyAyahPrefs>()(
  persist((set) => ({ enabled: false, hour: DEFAULT_TIME.hour, minute: DEFAULT_TIME.minute, set: (p) => set(p) }), { name: 'noor-daily-ayah', version: 1 }),
)
