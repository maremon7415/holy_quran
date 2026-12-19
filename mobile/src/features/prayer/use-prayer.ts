/**
 * Prayer schedule for the saved location. Location + method live in the web's useAppStore and
 * madhab/timezone in usePrayerPrefs, so a city picked on noorquran.io shows up here after sync.
 */
import { useMemo } from 'react'
import { useAppStore } from '@shared/lib/store'
import { usePrayerPrefs } from '@shared/lib/stores/prayer'
import { computeSchedule, type DayTimes, type PrayerKey } from '@shared/lib/prayer/times'

export const DAILY: PrayerKey[] = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha']
/** the five obligatory prayers (sunrise is a time marker, not a prayer) */
export const FARD: PrayerKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']

export function usePrayerSchedule(days = 2): DayTimes[] | null {
  const loc = useAppStore((s) => s.location)
  const method = useAppStore((s) => s.prayerMethod)
  const madhab = usePrayerPrefs((s) => s.madhab)
  const tz = usePrayerPrefs((s) => s.tz)
  // recompute when the calendar day changes (hour granularity is enough to catch midnight)
  const hourKey = Math.floor(Date.now() / 36e5)
  return useMemo(() => {
    if (loc.latitude == null || loc.longitude == null) return null
    return computeSchedule({ lat: loc.latitude, lon: loc.longitude, method, madhab, tz, days })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loc.latitude, loc.longitude, method, madhab, tz, days, hourKey])
}

export interface NextPrayer {
  key: PrayerKey
  at: number
  /** the prayer whose time is running now (null before Fajr's day starts) */
  current: { key: PrayerKey; at: number } | null
  /** 0..1 progress from the current prayer to the next */
  progress: number
}

export function nextPrayer(schedule: DayTimes[], now: number): NextPrayer | null {
  const slots = schedule.flatMap((d) => DAILY.map((k) => ({ key: k, at: d.times[k] })))
  const i = slots.findIndex((s) => s.at > now)
  if (i < 0) return null
  const cur = i > 0 ? slots[i - 1] : null
  const span = cur ? slots[i].at - cur.at : 1
  return { key: slots[i].key, at: slots[i].at, current: cur, progress: cur ? Math.min(1, Math.max(0, (now - cur.at) / span)) : 0 }
}

export function fmtCountdown(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`
}

export function fmtTime(ms: number, tz: string | null, lang: 'en' | 'bn' | 'ar') {
  const s = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: tz ?? undefined }).format(ms)
  return lang === 'bn' ? s.replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[+d]).replace('AM', 'এএম').replace('PM', 'পিএম') : s
}
