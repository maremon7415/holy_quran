/**
 * Ramadan logic (pure — unit-tested from the repo root, tests/unit/mobile-ramadan.test.ts).
 * Dates follow the Umm al-Qura calendar (same as the website's /ramadan pages); `shift` = 1 models the countries that
 * start a day later by local moon sighting (Bangladesh, India, Pakistan…). Sehri/suhoor ends at Fajr, iftar is Maghrib.
 */
import { hijriOf, ramadanOf } from '@shared/lib/places/hijri'
import { addDays, type Ymd } from '@shared/lib/places/dates'
import { computeDay } from '@shared/lib/prayer/times'

/** Ramadan is the 9th Hijri month (Umm al-Qura). Sehri ends at Fajr, iftar is Maghrib. */
export const isRamadan = (v: Ymd) => hijriOf(v).m === 9

/** days a moon-sighting country starts later than Saudi Arabia */
export type MoonShift = 0 | 1

export interface RamadanSpan {
  hijriYear: number
  /** 1 Ramadan (already shifted) */
  start: Ymd
  /** last day of Ramadan */
  end: Ymd
  /** 1 Shawwal */
  eid: Ymd
  days: number
}

export function ramadanSpan(hijriYear: number, shift: MoonShift = 0): RamadanSpan {
  const r = ramadanOf(hijriYear)
  return { hijriYear, start: addDays(r.start, shift), end: addDays(r.end, shift), eid: addDays(r.eid, shift), days: r.days }
}

export type RamadanStatus =
  | { phase: 'during'; span: RamadanSpan; /** 1-based */ day: number; daysLeft: number }
  | { phase: 'before'; span: RamadanSpan; daysToStart: number }

const dayDiff = (a: Ymd, b: Ymd) => Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 864e5)

/** Where `today` (a calendar day in the user's zone) sits relative to Ramadan: inside it, or before the next one. */
export function ramadanStatus(today: Ymd, shift: MoonShift = 0): RamadanStatus {
  const h = hijriOf(addDays(today, -shift))
  if (h.m === 9) {
    const span = ramadanSpan(h.y, shift)
    return { phase: 'during', span, day: h.d, daysLeft: Math.max(0, span.days - h.d) }
  }
  const span = ramadanSpan(h.m < 9 ? h.y : h.y + 1, shift)
  return { phase: 'before', span, daysToStart: Math.max(0, dayDiff(today, span.start)) }
}

export interface RamadanDay {
  /** 1-based day of Ramadan */
  n: number
  date: Ymd
  /** suhoor ends (ms) */
  fajr: number
  /** iftar (ms) */
  maghrib: number
  /** Taraweeh follows the Isha prayer */
  isha: number
}

export interface RamadanLocation {
  lat: number
  lon: number
  method: string
  madhab: 'shafi' | 'hanafi'
}

/** Suhoor / iftar / Isha for every day of the span at the saved location (same calculation as the Prayer tab). */
export function ramadanTimetable(span: Pick<RamadanSpan, 'start' | 'days'>, loc: RamadanLocation): RamadanDay[] {
  return Array.from({ length: span.days }, (_, i) => {
    const date = addDays(span.start, i)
    const t = computeDay(loc.lat, loc.lon, new Date(date.y, date.m - 1, date.d), loc.method, loc.madhab)
    return { n: i + 1, date, fajr: t.fajr.getTime(), maghrib: t.maghrib.getTime(), isha: t.isha.getTime() }
  })
}

export interface FastingEvent {
  kind: 'suhoor' | 'iftar'
  at: number
  /** day of Ramadan the event belongs to */
  day: number
  /** the fast's start (Fajr) for an iftar event — for a progress bar */
  fastStart: number | null
}

/** The next suhoor-end / iftar after `now`, or null once the last iftar has passed. */
export function nextFastingEvent(days: RamadanDay[], now: number): FastingEvent | null {
  for (const d of days) {
    if (now < d.fajr) return { kind: 'suhoor', at: d.fajr, day: d.n, fastStart: null }
    if (now < d.maghrib) return { kind: 'iftar', at: d.maghrib, day: d.n, fastStart: d.fajr }
  }
  return null
}

/** 0..1 through today's fast (Fajr → Maghrib); 0 before it starts, 1 after iftar */
export function fastProgress(fastStart: number, iftar: number, now: number) {
  return Math.min(1, Math.max(0, (now - fastStart) / Math.max(1, iftar - fastStart)))
}

/** The juz to read on a given day to finish the Quran by the end of a 30-day Ramadan (1 per day). */
export const khatmJuz = (day: number) => Math.min(30, Math.max(1, day))
