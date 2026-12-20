/** Device-only preference for the morning / evening adhkar reminders (opt-in, user-set times). */
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { DEFAULT_ADHKAR_PREFS, type AdhkarSlot } from './adhkar-reminders'

interface AdhkarPrefs {
  morning: AdhkarSlot
  evening: AdhkarSlot
  setSlot: (which: 'morning' | 'evening', p: Partial<AdhkarSlot>) => void
}

export const useAdhkarPrefs = create<AdhkarPrefs>()(
  persist(
    (set) => ({
      ...DEFAULT_ADHKAR_PREFS,
      setSlot: (which, p) => set((s) => ({ [which]: { ...s[which], ...p } }) as Partial<AdhkarPrefs>),
    }),
    { name: 'noor-adhkar-reminders', version: 1, partialize: (s) => ({ morning: s.morning, evening: s.evening }) },
  ),
)
