/**
 * Location onboarding: device GPS (expo-location, foreground only) or a picked city.
 * Writes useAppStore.location (synced with the web) and usePrayerPrefs.tz.
 */
import { useCallback, useRef, useState } from 'react'
import * as Location from 'expo-location'
import { useAppStore } from '@shared/lib/store'
import { usePrayerPrefs } from '@shared/lib/stores/prayer'
import { cities, distanceKm, type City } from '@shared/lib/places/cities'
import { haptic } from '@/lib/haptics'

export type LocateState = 'idle' | 'locating' | 'denied' | 'blocked' | 'unavailable' | 'error'

const deviceTz = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone ?? null
  } catch {
    return null
  }
}

export function nearestCity(lat: number, lon: number, withinKm = 60): City | null {
  let best: City | null = null
  let bd = withinKm
  for (const c of cities) {
    const d = distanceKm({ lat, lng: lon }, c)
    if (d < bd) {
      bd = d
      best = c
    }
  }
  return best
}

export function applyCity(city: City, lang: 'en' | 'bn' | 'ar') {
  usePrayerPrefs.getState().setTz(city.tz)
  usePrayerPrefs.getState().setMadhab(city.madhab)
  useAppStore.getState().setPrayerMethod(city.method)
  useAppStore.getState().setLocation({ latitude: city.lat, longitude: city.lng, city: lang === 'bn' ? city.name.bn : city.name.en })
}

export function applyPlace(p: { lat: number; lon: number; name: string; tz?: string | null }) {
  usePrayerPrefs.getState().setTz(p.tz ?? null)
  useAppStore.getState().setLocation({ latitude: p.lat, longitude: p.lon, city: p.name })
}

export function useLocate(lang: 'en' | 'bn' | 'ar', fallbackName: string) {
  const [state, setState] = useState<LocateState>('idle')
  const busy = useRef(false)

  const locate = useCallback(async (): Promise<boolean> => {
    if (busy.current) return false
    busy.current = true
    setState('locating')
    try {
      if (!(await Location.hasServicesEnabledAsync().catch(() => true))) {
        setState('unavailable')
        return false
      }
      const perm = await Location.requestForegroundPermissionsAsync()
      if (perm.status !== 'granted') {
        setState(perm.canAskAgain ? 'denied' : 'blocked')
        haptic.warn()
        return false
      }
      const pos = (await Location.getLastKnownPositionAsync({ maxAge: 120_000 }).catch(() => null)) ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }))
      const { latitude, longitude } = pos.coords
      let name: string | null = null
      try {
        const [a] = await Location.reverseGeocodeAsync({ latitude, longitude })
        name = a?.city ?? a?.subregion ?? a?.district ?? a?.region ?? null
      } catch {
        /* reverse geocoding is unavailable on web / offline */
      }
      const near = nearestCity(latitude, longitude)
      name ??= near ? (lang === 'bn' ? near.name.bn : near.name.en) : fallbackName
      applyPlace({ lat: latitude, lon: longitude, name, tz: deviceTz() })
      haptic.success()
      setState('idle')
      return true
    } catch {
      setState('error')
      haptic.warn()
      return false
    } finally {
      busy.current = false
    }
  }, [lang, fallbackName])

  return { state, locate, reset: () => setState('idle') }
}
