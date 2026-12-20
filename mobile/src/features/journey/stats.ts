/**
 * Pure journey maths (no React / RN) so it can be unit-tested from the repo root.
 * Imports use relative paths into the shared web libs for that reason.
 */
import { dateStr, type Card } from '../../../../lib/hifz/srs'

export interface DayLog {
  reviewed: number
  learned: number
}
export interface HistoryEntry {
  date: string
  versesRead: number
}

/** date → verses read + ayahs practised in hifz */
export function activityMap(history: HistoryEntry[], hifzLog: Record<string, DayLog>): Record<string, number> {
  const m: Record<string, number> = {}
  for (const h of history) m[h.date] = (m[h.date] ?? 0) + h.versesRead
  for (const [d, l] of Object.entries(hifzLog)) m[d] = (m[d] ?? 0) + l.learned + l.reviewed
  return m
}

export const versesToday = (history: HistoryEntry[], today = dateStr()) => history.find((h) => h.date === today)?.versesRead ?? 0

const yesterdayOf = (today: number) => {
  const y = new Date(today)
  y.setHours(12, 0, 0, 0)
  y.setDate(y.getDate() - 1)
  return dateStr(y.getTime())
}

/** A streak only counts while it is still alive (read today or yesterday). */
export function liveStreak(lastReadDate: string | null, currentStreak: number, now = Date.now()) {
  return lastReadDate === dateStr(now) || lastReadDate === yesterdayOf(now) ? currentStreak : 0
}

export interface HeatCell {
  date: string
  n: number
  /** 0..4 intensity bucket */
  level: 0 | 1 | 2 | 3 | 4
  future: boolean
  col: number
  row: number
}

export const levelFor = (n: number): 0 | 1 | 2 | 3 | 4 => (n <= 0 ? 0 : n < 5 ? 1 : n < 10 ? 2 : n < 20 ? 3 : 4)

/** GitHub-style grid: `weeks` columns × 7 rows (Sunday first), ending with the current week. */
export function heatGrid(data: Record<string, number>, weeks = 12, now = Date.now()) {
  const end = new Date(now)
  end.setHours(12, 0, 0, 0)
  const start = new Date(end)
  start.setDate(start.getDate() - (weeks - 1) * 7 - end.getDay())
  const cells: HeatCell[] = []
  const months: { col: number; month: number }[] = []
  let total = 0
  let activeDays = 0
  for (let i = 0; i < weeks * 7; i++) {
    const d = new Date(start)
    d.setDate(start.getDate() + i)
    const key = dateStr(d.getTime())
    const n = data[key] ?? 0
    const future = d.getTime() > end.getTime()
    if (!future) {
      total += n
      if (n > 0) activeDays++
    }
    const col = Math.floor(i / 7)
    if (d.getDay() === 0 && (col === 0 || d.getDate() <= 7)) months.push({ col, month: d.getMonth() })
    cells.push({ date: key, n, level: future ? 0 : levelFor(n), future, col, row: i % 7 })
  }
  return { cells, months, total, activeDays }
}

/** surah ids whose every ayah has been reviewed at least once */
export function memorisedSurahs(cards: Record<string, Card>, versesCount: number[]): number[] {
  const n = versesCount.map(() => 0)
  for (const [k, c] of Object.entries(cards)) if (c.reps > 0) n[+k.split(':')[0] - 1]++
  return versesCount.map((v, i) => (n[i] >= v ? i + 1 : 0)).filter(Boolean)
}

export interface SurahMemory {
  surah: number
  total: number
  known: number
  learning: number
  due: number
}

/** per-surah card counts for the hifz list (only surahs with at least one card) */
export function surahMemory(cards: Record<string, Card>, versesCount: number[], now: number): SurahMemory[] {
  const m = new Map<number, SurahMemory>()
  for (const [k, c] of Object.entries(cards)) {
    const s = +k.split(':')[0]
    const e = m.get(s) ?? { surah: s, total: versesCount[s - 1] ?? 0, known: 0, learning: 0, due: 0 }
    if (c.reps > 0) e.known++
    else e.learning++
    if (c.due <= now) e.due++
    m.set(s, e)
  }
  return [...m.values()].sort((a, b) => a.surah - b.surah)
}

/* ───────── weekly summary + streak grace ───────── */

const keyAt = (now: number, back: number) => {
  const d = new Date(now)
  d.setHours(12, 0, 0, 0)
  d.setDate(d.getDate() - back)
  return { key: dateStr(d.getTime()), weekday: d.getDay() }
}

export interface WeekDay {
  date: string
  /** 0 = Sunday … 6 = Saturday */
  weekday: number
  n: number
  met: boolean
  today: boolean
}

export interface WeekSummary {
  /** oldest → today */
  days: WeekDay[]
  total: number
  activeDays: number
  goalDays: number
  best: number
  /** whole-number average over the 7 days */
  average: number
  /** highest bar, never below the goal, so the goal line always fits the chart */
  max: number
}

/** The last 7 days (ending today) against the daily goal. */
export function weekSummary(activity: Record<string, number>, goal: number, now = Date.now()): WeekSummary {
  const g = Math.max(1, goal)
  const days: WeekDay[] = []
  for (let back = 6; back >= 0; back--) {
    const { key, weekday } = keyAt(now, back)
    const n = activity[key] ?? 0
    days.push({ date: key, weekday, n, met: n >= g, today: back === 0 })
  }
  const total = days.reduce((a, d) => a + d.n, 0)
  const best = days.reduce((a, d) => Math.max(a, d.n), 0)
  return {
    days,
    total,
    activeDays: days.filter((d) => d.n > 0).length,
    goalDays: days.filter((d) => d.met).length,
    best,
    average: Math.round(total / 7),
    max: Math.max(best, g),
  }
}

export interface GraceStreak {
  streak: number
  /** days forgiven inside the streak */
  forgiven: number
  /** a grace day was used in the last 7 days (so the next miss would break the streak) */
  recentlyUsed: boolean
}

/**
 * Streak with a grace rule: one missed day is forgiven per 7 days, as long as the streak continues before it
 * (a forgiven day keeps the chain but does not add to the count). Today may still be empty without breaking it.
 * Derived from the activity map, so nothing extra is persisted.
 */
export function graceStreak(activity: Record<string, number>, now = Date.now(), graceEvery = 7, maxDays = 800): GraceStreak {
  let streak = 0
  let forgiven = 0
  let lastForgiven = -Infinity
  let recentlyUsed = false
  for (let back = 0; back < maxDays; back++) {
    const n = activity[keyAt(now, back).key] ?? 0
    if (n > 0) {
      streak++
      continue
    }
    if (back === 0) continue // today is still open
    const earlier = activity[keyAt(now, back + 1).key] ?? 0
    if (earlier > 0 && back - lastForgiven >= graceEvery) {
      lastForgiven = back
      forgiven++
      if (back < 7) recentlyUsed = true
      continue
    }
    break
  }
  return { streak, forgiven, recentlyUsed }
}
