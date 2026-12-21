import type { DayTimes, PrayerKey } from '@shared/lib/prayer/times'

export const DAILY: PrayerKey[] = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha']

export interface NextPrayer {
  key: PrayerKey
  at: number
  /** the prayer whose time is running now (null before Fajr's day starts) */
  current: { key: PrayerKey; at: number } | null
  /** 0..1 progress from the current prayer to the next */
  progress: number
}

/** Pass a schedule that starts *yesterday* (usePrayerTimeline): before Fajr the running prayer is yesterday's Isha. */
export function nextPrayer(schedule: DayTimes[], now: number): NextPrayer | null {
  const slots = schedule.flatMap((d) => DAILY.map((k) => ({ key: k, at: d.times[k] })))
  const i = slots.findIndex((s) => s.at > now)
  if (i < 0) return null
  const cur = i > 0 ? slots[i - 1] : null
  const span = cur ? slots[i].at - cur.at : 1
  return { key: slots[i].key, at: slots[i].at, current: cur, progress: cur ? Math.min(1, Math.max(0, (now - cur.at) / span)) : 0 }
}
