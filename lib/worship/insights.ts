/** Looking back over the log. Pure. An unmarked prayer is never counted as missed: it is only not lit. */
import { dateStr } from '../hifz/srs'
import { graceStreak, keyAt } from '../journey/grace'
import { daysInMonth } from '../places/dates'
import { decodeDay, PRAYERS, FIELD, type DayMarks, type Prayer } from './codec'
import { shiftDay } from './day'
import type { WorshipData } from './state'

const PRAYED = new Set(['o', 'j', 'l'])
export const isPrayed = (v: string | undefined) => !!v && PRAYED.has(v)

export const marksOn = (s: Pick<WorshipData, 'days'>, date: string): DayMarks => (s.days[date] ? decodeDay(date, s.days[date]) : {})
/** value of a field, undefined when unmarked or cleared */
export const valueOf = (marks: DayMarks, field: string): string | undefined => (marks[field] && marks[field].v !== '-' ? marks[field].v : undefined)

export interface DaySummary {
  date: string
  prayed: number
  byPrayer: Record<Prayer, string | undefined>
  excused: boolean
  fasted: boolean
  future: boolean
}
export function daySummary(s: Pick<WorshipData, 'days'>, excused: ReadonlySet<string>, date: string, openDate: string): DaySummary {
  const m = marksOn(s, date)
  const byPrayer = Object.fromEntries(PRAYERS.map((p) => [p, valueOf(m, FIELD[p])])) as DaySummary['byPrayer']
  const z = valueOf(m, FIELD.fast)
  return { date, byPrayer, prayed: PRAYERS.filter((p) => isPrayed(byPrayer[p])).length, excused: excused.has(date), fasted: z === 'y' || z === 'u', future: date > openDate }
}

/** the 7 days ending with the open day, or the week that contains an earlier selected day */
export function weekOf(selected: string, openDate: string): string[] {
  const ago = Math.round((Date.parse(openDate) - Date.parse(selected)) / 864e5)
  const end = shiftDay(openDate, -7 * Math.floor(Math.max(0, ago) / 7))
  return Array.from({ length: 7 }, (_, i) => shiftDay(end, i - 6))
}

export interface MonthView {
  /** empty cells before the 1st */
  lead: number
  days: DaySummary[]
  /** days with all five prayers */
  full: number
  prayed: number
  fasts: number
}
export function monthView(s: Pick<WorshipData, 'days'>, excused: ReadonlySet<string>, y: number, m: number, openDate: string, firstWeekday = 0): MonthView {
  const p = (n: number) => String(n).padStart(2, '0')
  const days = Array.from({ length: daysInMonth(y, m) }, (_, i) => daySummary(s, excused, `${y}-${p(m)}-${p(i + 1)}`, openDate))
  const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay()
  return { lead: (first - firstWeekday + 7) % 7, days, full: days.filter((d) => d.prayed === 5).length, prayed: days.reduce((a, d) => a + d.prayed, 0), fasts: days.filter((d) => d.fasted).length }
}

const firstDate = (s: Pick<WorshipData, 'days'>) => Object.keys(s.days).sort()[0]

export interface Consistency {
  prayer: Prayer
  prayed: number
  jamaah: number
  /** days it was due: since the log began, not excused, its time over or already prayed */
  of: number
}
/** Per prayer over the last `span` days, counting only days since the log began and leaving out excused days. */
export function consistency(s: Pick<WorshipData, 'days'>, excused: ReadonlySet<string>, openDate: string, over: (p: Prayer) => boolean, span = 30): Consistency[] {
  const first = firstDate(s)
  const rows = PRAYERS.map((prayer): Consistency => ({ prayer, prayed: 0, jamaah: 0, of: 0 }))
  if (!first) return rows
  for (let i = 0; i < span; i++) {
    const d = shiftDay(openDate, -i)
    if (d < first) break
    if (excused.has(d)) continue
    const m = marksOn(s, d)
    for (const r of rows) {
      const v = valueOf(m, FIELD[r.prayer])
      // today's prayer counts once it is prayed; until its time ends it is simply still open
      if (i === 0 && !isPrayed(v) && !over(r.prayer)) continue
      r.of++
      if (isPrayed(v)) r.prayed++
      if (v === 'j') r.jamaah++
    }
  }
  return rows
}

/**
 * Days in a row with at least one prayer marked, with the journey screen's grace day. Excused days are stepped over as
 * if they were not on the calendar: they neither break the run nor use up the grace day.
 */
export function worshipStreak(s: Pick<WorshipData, 'days'>, excused: ReadonlySet<string>, openDate: string) {
  const first = firstDate(s)
  const activity: Record<string, number> = {}
  const [y, m, d] = openDate.split('-').map(Number)
  const noon = new Date(y, m - 1, d, 12).getTime()
  if (first)
    for (let date = openDate, slot = 0; date >= first && slot < 800; date = shiftDay(date, -1)) {
      const marks = marksOn(s, date)
      const n = PRAYERS.filter((p) => isPrayed(valueOf(marks, FIELD[p]))).length
      // an excused day with a prayer on it (the day it began or ended) still counts
      if (excused.has(date) && n === 0) continue
      activity[keyAt(noon, slot++).key] = n
    }
  return graceStreak(activity, noon)
}

export type Kind =
  | { id: 'start' }
  | { id: 'excused' }
  | { id: 'full' }
  | { id: 'return' }
  | { id: 'more'; n: number }
  | { id: 'best'; prayer: Prayer; n: number; of: number }
  | { id: 'streak'; n: number }
  | { id: 'steady' }

/** One kind, true sentence about the log. Never compares with other people and never mentions what was not prayed. */
export function kindLine(s: Pick<WorshipData, 'days'>, excused: ReadonlySet<string>, openDate: string, over: (p: Prayer) => boolean): Kind {
  const count = (from: number) => {
    let n = 0
    for (let i = from; i < from + 7; i++) n += daySummary(s, excused, shiftDay(openDate, -i), openDate).prayed
    return n
  }
  const total = Object.keys(s.days).some((d) => daySummary(s, excused, d, openDate).prayed > 0)
  if (excused.has(openDate)) return { id: 'excused' }
  if (!total) return { id: 'start' }
  if (daySummary(s, excused, openDate, openDate).prayed === 5) return { id: 'full' }
  const week = count(0)
  const before = count(7)
  if (week > 0 && before === 0 && firstDate(s)! < shiftDay(openDate, -14)) return { id: 'return' }
  if (before > 0 && week > before) return { id: 'more', n: week - before }
  const streak = worshipStreak(s, excused, openDate).streak
  if (streak >= 7) return { id: 'streak', n: streak }
  const best = consistency(s, excused, openDate, over).filter((r) => r.of >= 7).sort((a, b) => b.prayed / b.of - a.prayed / a.of)[0]
  if (best && best.prayed >= 5) return { id: 'best', prayer: best.prayer, n: best.prayed, of: best.of }
  return { id: 'steady' }
}

export { dateStr }
