/**
 * Pure logic behind the Events and Hijri converter screens (no React / RN, so it is unit-tested from the repo root).
 * Dates come from the shared Umm al-Qura helpers, moved by the reader's Hijri offset (lib/places/moon.ts).
 */
import { addDays, cmpYmd, daysInMonth, parseYmd, weekdayOf, ymdKey, type Ymd } from '@shared/lib/places/dates'
import { gregorianOf, hijriOf, type Hijri } from '@shared/lib/places/hijri'
import type { MoonShift } from '@shared/lib/places/moon'
import { wallClock } from '@shared/lib/worship/day'
import { EVENT_SLUGS, localRange, localTimeline, occurrencesInYear, type EventOccurrence, type EventSlug } from '@shared/lib/events/calendar'

/** Whose dates: the offset of the months from Umm al-Qura, and the zone whose midnight starts a day (null = the device's). */
export interface DateBasis {
  shift: MoonShift
  tz: string | null
}
export const SAUDI: DateBasis = { shift: 0, tz: 'Asia/Riyadh' }

/** instant the event begins: midnight of its first day; a night event (Laylatul Qadr) is already listed by the evening on
 *  which the night begins, so it starts at sunset-ish (18:00) of that date */
export const eventStartMs = (o: EventOccurrence, b: DateBasis) => wallClock(localRange(o, b.shift).start, o.slug === 'laylatul-qadr' ? 18 : 0, 0, b.tz)
/** instant the event is over: midnight after its last day */
export const eventEndMs = (o: EventOccurrence, b: DateBasis) => wallClock(addDays(localRange(o, b.shift).end, 1), 0, 0, b.tz)

export interface NextEvent {
  occ: EventOccurrence
  startMs: number
  ongoing: boolean
}

/** The event that is running now, else the next one to start. `today` is the viewer's calendar day. */
export function nextEvent(now: number, today: Ymd, b: DateBasis): NextEvent | null {
  const rows = localTimeline(addDays(today, -1), b.shift, 14)
    .map((occ) => ({ occ, startMs: eventStartMs(occ, b), endMs: eventEndMs(occ, b) }))
    .filter((x) => x.endMs > now)
    .sort((a, b) => a.startMs - b.startMs)
  const x = rows[0]
  return x ? { occ: x.occ, startMs: x.startMs, ongoing: x.startMs <= now } : null
}

export interface Countdown {
  days: number
  hours: number
  minutes: number
  seconds: number
}
export function countdown(ms: number): Countdown {
  const s = Math.max(0, Math.floor(ms / 1000))
  return { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60 }
}

/** whole calendar days from `a` to `b` */
export const dayDiff = (a: Ymd, b: Ymd) => Math.round(cmpYmd(b, a) / 864e5)

/** Gregorian month laid out Sunday-first: `lead` empty cells, then every day. */
export function monthCells(y: number, m: number) {
  const n = daysInMonth(y, m)
  return { lead: weekdayOf({ y, m, d: 1 }), days: Array.from({ length: n }, (_, i): Ymd => ({ y, m, d: i + 1 })) }
}

/** ymdKey → events on that day (by the reader's dates), for the Gregorian months a view may touch. */
export function eventDayMap(years: number[], shift: MoonShift): Map<string, { slug: EventSlug; occ: EventOccurrence }[]> {
  const map = new Map<string, { slug: EventSlug; occ: EventOccurrence }[]>()
  for (const y of new Set(years))
    for (const slug of EVENT_SLUGS)
      for (const occ of occurrencesInYear(slug, y))
        for (const d of occ.days) {
          const k = ymdKey(addDays(d.saudi, shift))
          const row = map.get(k) ?? []
          if (!row.some((e) => e.occ === occ)) row.push({ slug, occ })
          map.set(k, row)
        }
  return map
}

/** the step a month arrow takes */
export const shiftMonth = (v: { y: number; m: number }, d: 1 | -1) => {
  const m = v.m + d
  return m > 12 ? { y: v.y + 1, m: 1 } : m < 1 ? { y: v.y - 1, m: 12 } : { y: v.y, m }
}

/* ───────── converter ───────── */

export const G_MIN = 1900
export const G_MAX = 2100
export const H_MIN = 1318
export const H_MAX = 1520

/** "٢٠٢٦" / "২০২৬" / "2026" → 2026, anything else → null */
export function parseDigits(s: string): number | null {
  const ascii = s.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d))).replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d))).trim()
  return /^\d{1,4}$/.test(ascii) ? parseInt(ascii, 10) : null
}

export type Conversion<T> = { ok: true; value: T } | { ok: false; reason: 'incomplete' | 'range' | 'invalid' }

export function toHijri(g: { y: number | null; m: number | null; d: number | null }): Conversion<Hijri> {
  if (g.y == null || g.m == null || g.d == null) return { ok: false, reason: 'incomplete' }
  if (g.y < G_MIN || g.y > G_MAX) return { ok: false, reason: 'range' }
  if (!parseYmd(ymdKey({ y: g.y, m: g.m, d: g.d }))) return { ok: false, reason: 'invalid' }
  return { ok: true, value: hijriOf({ y: g.y, m: g.m, d: g.d }) }
}

export function toGregorian(h: { y: number | null; m: number | null; d: number | null }): Conversion<Ymd> {
  if (h.y == null || h.m == null || h.d == null) return { ok: false, reason: 'incomplete' }
  if (h.y < H_MIN || h.y > H_MAX) return { ok: false, reason: 'range' }
  if (h.m < 1 || h.m > 12 || h.d < 1 || h.d > 30) return { ok: false, reason: 'invalid' }
  const g = gregorianOf(h.y, h.m, h.d)
  return g ? { ok: true, value: g } : { ok: false, reason: 'invalid' }
}

/** length (29 or 30) of a Hijri month, or null outside the supported range */
export function hijriMonthLength(y: number, m: number): 29 | 30 | null {
  if (y < H_MIN || y > H_MAX || m < 1 || m > 12) return null
  return gregorianOf(y, m, 30) ? 30 : 29
}
