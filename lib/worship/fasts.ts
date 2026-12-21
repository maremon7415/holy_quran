/** Which days invite a fast, and how the coming ones are found. Dates use the app's Umm al-Qura calendar and event rules. */
import { RULES } from '../events/calendar'
import { addDays, parseYmd, type Ymd } from '../places/dates'
import { hijriOf, type Hijri } from '../places/hijri'
import { shiftDay, weekday } from './day'

/** days a country that sights its own moon is usually behind Saudi Arabia */
export type MoonShift = 0 | 1
export const SHIFTED_ZONES = ['Asia/Dhaka', 'Asia/Kolkata', 'Asia/Calcutta', 'Asia/Karachi', 'Asia/Colombo', 'Asia/Kathmandu']
export const defaultMoonShift = (tz: string | null | undefined): MoonShift => (tz && SHIFTED_ZONES.includes(tz) ? 1 : 0)

export type FastKind = 'ramadan' | 'arafah' | 'ashura' | 'shawwal' | 'white' | 'monthu'

export const hijriOn = (date: string, shift: MoonShift): Hijri => hijriOf(addDays(parseYmd(date) as Ymd, -shift))
export const isRamadanDay = (date: string, shift: MoonShift) => hijriOn(date, shift).m === 9

/** the two Eids and the days of Tashreeq, when fasting is not allowed */
export function noFasting(date: string, shift: MoonShift): 'eid' | 'tashreeq' | null {
  const h = hijriOn(date, shift)
  if ((h.m === RULES['eid-al-fitr'].month && h.d === RULES['eid-al-fitr'].day) || (h.m === RULES['eid-al-adha'].month && h.d === RULES['eid-al-adha'].day)) return 'eid'
  return h.m === 12 && h.d >= 11 && h.d <= 13 ? 'tashreeq' : null
}

/** every reason a day is a day to fast, the weightiest first */
export function fastKinds(date: string, shift: MoonShift): FastKind[] {
  if (noFasting(date, shift)) return []
  const h = hijriOn(date, shift)
  if (h.m === 9) return ['ramadan']
  const out: FastKind[] = []
  const on = (slug: 'day-of-arafah' | 'ashura') => RULES[slug].month === h.m && RULES[slug].days.includes(h.d)
  if (on('day-of-arafah')) out.push('arafah')
  if (on('ashura')) out.push('ashura')
  const white = RULES['white-days']
  if (white.days.includes(h.d) && !white.skipMonths?.includes(h.m)) out.push('white')
  const wd = weekday(date)
  if (wd === 1 || wd === 4) out.push('monthu')
  if (h.m === 10) out.push('shawwal')
  return out
}

export interface FastSuggestion {
  kind: FastKind
  /** first and last day of the run (equal for a single day) */
  from: string
  to: string
  daysAway: number
}

/** The next occurrence of each kind, soonest first, looking `horizon` days ahead from (and including) `today`. */
export function upcomingFasts(today: string, shift: MoonShift, horizon = 45): FastSuggestion[] {
  const out = new Map<FastKind, FastSuggestion>()
  const closed = new Set<FastKind>()
  for (let i = 0; i <= horizon; i++) {
    const d = shiftDay(today, i)
    const kinds = fastKinds(d, shift)
    for (const k of kinds) {
      const s = out.get(k)
      if (!s) out.set(k, { kind: k, from: d, to: d, daysAway: i })
      // consecutive days (white days, Ashura with the 9th, Ramadan, Shawwal) read as one run
      else if (!closed.has(k) && k !== 'monthu') s.to = d
    }
    for (const k of out.keys()) if (!kinds.includes(k)) closed.add(k)
  }
  const weight: FastKind[] = ['ramadan', 'arafah', 'ashura', 'white', 'monthu', 'shawwal']
  return [...out.values()].sort((a, b) => a.daysAway - b.daysAway || weight.indexOf(a.kind) - weight.indexOf(b.kind))
}

/** fasts of Shawwal kept in the Hijri year of `today` (0…6), or null outside Shawwal */
export function shawwalCount(today: string, shift: MoonShift, fasted: (date: string) => boolean): number | null {
  const h = hijriOn(today, shift)
  if (h.m !== 10) return null
  let n = 0
  for (let i = 0; i < h.d - 1; i++) if (fasted(shiftDay(today, -i))) n++
  return Math.min(6, n)
}
