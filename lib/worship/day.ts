/**
 * Which day a mark belongs to, and which prayers may be marked. Pure.
 *
 * A day of worship runs from its Fajr to the next Fajr: at 00:40 the open day is still yesterday, because yesterday's
 * Isha can still be prayed. The calendar day only turns over once Fajr begins.
 */
import { addDays, parseYmd, weekdayOf, ymdKey, type Ymd } from '../places/dates'
import { dayParts, type DayTimes } from '../prayer/times'
import { PRAYERS, type Prayer } from './codec'

export const shiftDay = (date: string, n: number) => ymdKey(addDays(parseYmd(date)!, n))
export const dayDiff = (a: string, b: string) => Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 864e5)
export const weekday = (date: string) => weekdayOf(parseYmd(date)!)

export interface PrayerWindow {
  at: number
  /** when its time ends (Fajr at sunrise, Isha at the next Fajr) */
  end: number
}
export interface WorshipDay {
  date: string
  friday: boolean
  windows: Record<Prayer, PrayerWindow>
}

/** Clock times that stand in where no time can be calculated: no location yet, or a polar day. */
const TYPICAL: Record<Prayer | 'sunrise', [number, number]> = { fajr: [4, 30], sunrise: [6, 0], dhuhr: [12, 0], asr: [15, 30], maghrib: [18, 0], isha: [19, 30] }

/** epoch ms of a wall-clock time on a date in a zone (device zone when null) */
export function wallClock(v: Ymd, h: number, min: number, tz: string | null): number {
  if (!tz) return new Date(v.y, v.m - 1, v.d, h, min).getTime()
  const want = Date.UTC(v.y, v.m - 1, v.d, h, min)
  const read = (ms: number) => {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(ms).map((x) => [x.type, x.value]))
    return Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute)
  }
  let t = want
  for (let i = 0; i < 2; i++) t += want - read(t)
  return t
}

/** Windows for one day. `next` = the following day's times (for the end of Isha); null times fall back to typical ones. */
export function worshipDay(date: string, times: DayTimes | null, next: DayTimes | null, tz: string | null): WorshipDay {
  const v = parseYmd(date)!
  const v2 = addDays(v, 1)
  const pick = (d: DayTimes | null, k: Prayer | 'sunrise', on: Ymd) => {
    const t = d?.times[k]
    return t !== undefined && Number.isFinite(t) ? t : wallClock(on, ...TYPICAL[k], tz)
  }
  const s = Object.fromEntries((['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'] as const).map((k) => [k, pick(times, k, v)])) as Record<Prayer | 'sunrise', number>
  return {
    date,
    friday: weekday(date) === 5,
    windows: {
      fajr: { at: s.fajr, end: s.sunrise },
      dhuhr: { at: s.dhuhr, end: s.asr },
      asr: { at: s.asr, end: s.maghrib },
      maghrib: { at: s.maghrib, end: s.isha },
      isha: { at: s.isha, end: pick(next, 'fajr', v2) },
    },
  }
}

/** calendar date of an instant in the zone */
export const calendarDate = (now: number, tz: string | null) => ymdKey(dayParts(now, tz))

/**
 * The day that is open now: today once Fajr has begun, yesterday before that.
 * `schedule` should hold today's times (extra days are ignored); without them typical times decide.
 */
export function openDay(now: number, schedule: DayTimes[] | null, tz: string | null): WorshipDay {
  const today = calendarDate(now, tz)
  const find = (d: string) => schedule?.find((x) => x.date === d) ?? null
  const cur = worshipDay(today, find(today), find(shiftDay(today, 1)), tz)
  if (now >= cur.windows.fajr.at) return cur
  const y = shiftDay(today, -1)
  return worshipDay(y, find(y), find(today), tz)
}

export type PrayerPhase = 'past' | 'now' | 'coming'
export function phaseOf(w: PrayerWindow, now: number): PrayerPhase {
  return now < w.at ? 'coming' : now < w.end ? 'now' : 'past'
}

/** Past days can always be edited; on the open day only prayers whose time has begun; never a day still to come. */
export function canMark(date: string, prayer: Prayer, open: WorshipDay, now: number): boolean {
  if (date !== open.date) return date < open.date
  return now >= open.windows[prayer].at
}

/** the prayer whose time it is, else the one that comes next on the open day */
export function currentPrayer(open: WorshipDay, now: number): { prayer: Prayer; phase: 'now' | 'coming' } | null {
  const cur = PRAYERS.find((p) => phaseOf(open.windows[p], now) === 'now')
  if (cur) return { prayer: cur, phase: 'now' }
  const next = PRAYERS.find((p) => now < open.windows[p].at)
  return next ? { prayer: next, phase: 'coming' } : null
}
