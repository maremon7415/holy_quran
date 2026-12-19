/** Device-only preferences for the native extras (nothing here syncs with the website). */
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface ActiveCountdown {
  /** Live Activity id on iOS, '' on Android */
  id: string
  /** the prayer time it counts down to */
  at: number
  key: string
  /** started by the 30-minute auto-start rather than by the user */
  auto: boolean
}

interface NativePrefs {
  /** start the live countdown (Live Activity / ongoing notification) automatically ~30 min before each prayer */
  autoCountdown: boolean
  /** the countdown currently on the lock screen, if any (cleared once it has ended) */
  active: ActiveCountdown | null
  /** the prayer time (`at`, ms) of a countdown the user stopped / swiped away — never auto-started again for that prayer */
  dismissedAt: number | null
  set: (p: Partial<Omit<NativePrefs, 'set'>>) => void
}

export const useNativePrefs = create<NativePrefs>()(
  persist(
    (set) => ({
      autoCountdown: false,
      active: null,
      dismissedAt: null,
      set: (p) => set(p),
    }),
    { name: 'noor-native-prefs', version: 1 },
  ),
)
