/**
 * Reads the app's current state (location, method, madhab, language, theme) outside React and turns it
 * into the inputs of the pure model in ./model.ts. Shared by the widget sync, the live countdown, Siri
 * and the background refresh so they all show exactly what the Prayer screen shows.
 */
import { useAppStore } from '@shared/lib/store'
import { usePrayerPrefs } from '@shared/lib/stores/prayer'
import { getMoonShift } from '@shared/lib/stores/moon'
import { computeSchedule } from '@shared/lib/prayer/times'
import { useAppSettings } from '@/stores/app-settings'
import { cityLabel } from '@/lib/place-name'
import { widgetPalettes, type Lang, type PrayerInput } from './model'

const DAY = 864e5

export function currentLang(): Lang {
  const l = useAppStore.getState().language
  return l === 'bn' || l === 'ar' ? l : 'en'
}

export function currentColors() {
  const s = useAppSettings.getState()
  return widgetPalettes(s.theme, s.systemLight, s.systemDark)
}

/**
 * The schedule from *yesterday* (so the Isha that is still running before Fajr is known) through
 * `ahead` days after today — what the widget timeline, Siri and the countdown alarms run on.
 * null until the user has a location.
 */
export function prayerInput(now = Date.now(), ahead = 3): PrayerInput | null {
  const { location, prayerMethod } = useAppStore.getState()
  if (location.latitude == null || location.longitude == null) return null
  const { madhab, tz } = usePrayerPrefs.getState()
  const days = computeSchedule({ lat: location.latitude, lon: location.longitude, method: prayerMethod, madhab, tz, days: ahead + 2, from: now - DAY })
  const lang = currentLang()
  return { days, tz, shift: getMoonShift(), lang, city: cityLabel(location.city, lang, location), colors: currentColors() }
}

/** a stable fingerprint of everything the native surfaces depend on (skip work when nothing changed) */
export function inputSignature(): string {
  const { location, prayerMethod, language } = useAppStore.getState()
  const { madhab, tz } = usePrayerPrefs.getState()
  const s = useAppSettings.getState()
  return JSON.stringify([location.latitude, location.longitude, location.city, prayerMethod, language, madhab, tz, getMoonShift(), s.theme, s.systemLight, s.systemDark])
}
