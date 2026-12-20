/**
 * App-only preferences (things the website has no equivalent for).
 * Shared preferences — language, reader, prayer, hifz — live in the web stores under
 * ../lib (useAppStore, useReader, usePrayerPrefs…) so they sync with noorquran.io.
 */
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { ThemePref } from '@/theme/palettes'

interface AppSettings {
  theme: ThemePref
  /** light/dark pair used when theme = 'system' */
  systemLight: 'light' | 'sand' | 'paper'
  systemDark: 'dusk' | 'dark' | 'black'
  haptics: boolean
  keepAwakeInReader: boolean
  onboarded: boolean
  set: (p: Partial<Omit<AppSettings, 'set'>>) => void
}

export const useAppSettings = create<AppSettings>()(
  persist(
    (set) => ({
      theme: 'system',
      systemLight: 'light',
      systemDark: 'dark',
      haptics: true,
      keepAwakeInReader: true,
      onboarded: false,
      set: (p) => set(p),
    }),
    { name: 'noor-app-settings', version: 1 },
  ),
)
