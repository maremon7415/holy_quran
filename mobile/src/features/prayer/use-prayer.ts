/**
 * Prayer schedule for the saved location. Location + method live in the web's useAppStore and
 * madhab/timezone in usePrayerPrefs, so a city picked on noorquran.io shows up here after sync.
 */
import { useEffect, useMemo, useState } from 'react'
import { AppState } from 'react-native'
import { useAppStore } from '@shared/lib/store'
import { usePrayerPrefs } from '@shared/lib/stores/prayer'
import { computeSchedule, dayParts, type DayTimes, type PrayerKey, type ReminderKey } from '@shared/lib/prayer/times'
import { startNotificationSync } from '@/features/notifications/scheduler'
import { clock } from '@/lib/format'

export { DAILY, nextPrayer, type NextPrayer } from './next'

/** the five obligatory prayers (sunrise is a time marker, not a prayer) */
export const FARD: PrayerKey[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']

const SLICE = 5 * 60_000
/** 5-minute slice of the clock: lets schedules refresh when the day rolls over without re-rendering every second */
function useClockSlice() {
  const [k, setK] = useState(() => Math.floor(Date.now() / SLICE))
  useEffect(() => {
    const tick = () => setK(Math.floor(Date.now() / SLICE))
    const id = setInterval(tick, 60_000)
    const sub = AppState.addEventListener('change', (st) => st === 'active' && tick())
    return () => {
      clearInterval(id)
      sub.remove()
    }
  }, [])
  return k
}

export function usePrayerSchedule(days = 2): DayTimes[] | null {
  // the first screen that needs prayer times also boots the (idempotent) app-wide reminder sync
  useEffect(() => startNotificationSync(), [])
  const loc = useAppStore((s) => s.location)
  const method = useAppStore((s) => s.prayerMethod)
  const madhab = usePrayerPrefs((s) => s.madhab)
  const tz = usePrayerPrefs((s) => s.tz)
  const slice = useClockSlice() // recompute when the calendar day changes
  return useMemo(() => {
    if (loc.latitude == null || loc.longitude == null) return null
    return computeSchedule({ lat: loc.latitude, lon: loc.longitude, method, madhab, tz, days, from: slice * SLICE })
  }, [loc.latitude, loc.longitude, method, madhab, tz, days, slice])
}

/** "1:05:09" / "37:56" in Latin digits; pass it through `n()` / `digits()` for display */
export function fmtCountdown(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`
}

/** "5:16 AM" / "ভোর ৫:১৬" / "٥:١٦ ص" */
export const fmtTime = (ms: number, tz: string | null, lang: 'en' | 'bn' | 'ar') => clock(ms, tz, lang)

/** yesterday + today + `ahead` days, so the previous Isha is known before Fajr (accurate current-prayer progress) */
export function usePrayerTimeline(ahead = 2): { days: DayTimes[]; today: DayTimes; tz: string | null } | null {
  useEffect(() => startNotificationSync(), [])
  const loc = useAppStore((s) => s.location)
  const method = useAppStore((s) => s.prayerMethod)
  const madhab = usePrayerPrefs((s) => s.madhab)
  const tz = usePrayerPrefs((s) => s.tz)
  const slice = useClockSlice()
  return useMemo(() => {
    if (loc.latitude == null || loc.longitude == null) return null
    const days = computeSchedule({ lat: loc.latitude, lon: loc.longitude, method, madhab, tz, days: ahead + 2, from: slice * SLICE - 864e5 })
    return { days, today: days[1], tz }
  }, [loc.latitude, loc.longitude, method, madhab, tz, ahead, slice])
}

/** `days` calendar days from today, for the Week / Month tables */
export function useScheduleRange(days: number): DayTimes[] | null {
  return usePrayerSchedule(days)
}

/** the instant → {y,m,d} in the saved zone */
export const todayYmd = (now: number, tz: string | null) => dayParts(now, tz)

/** time label for a prayer key on a given day: Friday Dhuhr is shown as Jumu'ah */
export function dayLabelKey(day: DayTimes, key: PrayerKey): ReminderKey {
  return key === 'dhuhr' && day.friday ? 'jumuah' : key
}

export const fmtClock = (ms: number, tz: string | null, lang: 'en' | 'bn' | 'ar', withSuffix = true) => clock(ms, tz, lang, withSuffix)
