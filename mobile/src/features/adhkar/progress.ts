/**
 * Per-day adhkar progress (pure — unit-tested from the repo root, tests/unit/mobile-adhkar.test.ts).
 * Counts live under one calendar day (device-local); the first read or tap on a new day starts from zero, so there is
 * no timer to reset anything and an app left open across midnight resets too.
 */
import { adhkarFor, type AdhkarSet } from '@shared/data/content/adhkar'

export interface AdhkarDay {
  /** local calendar day, yyyy-mm-dd */
  day: string
  /** "morning:three-quls" → times said today */
  counts: Record<string, number>
}

const pad = (n: number) => String(n).padStart(2, '0')
export const dayKey = (ms: number) => {
  const d = new Date(ms)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
export const progressKey = (set: AdhkarSet, id: string) => `${set}:${id}`

export const emptyDay = (day: string): AdhkarDay => ({ day, counts: {} })

/** the state as it applies on `today`: yesterday's counts are gone */
export const rollover = (s: AdhkarDay, today: string): AdhkarDay => (s.day === today ? s : emptyDay(today))

export const countOf = (s: AdhkarDay, today: string, key: string) => (s.day === today ? (s.counts[key] ?? 0) : 0)

/** +1, capped at the target. */
export function bump(s: AdhkarDay, today: string, key: string, target: number): AdhkarDay {
  const cur = rollover(s, today)
  const n = cur.counts[key] ?? 0
  if (n >= target) return cur
  return { day: today, counts: { ...cur.counts, [key]: n + 1 } }
}

/** −1, never below zero */
export function unbump(s: AdhkarDay, today: string, key: string): AdhkarDay {
  const cur = rollover(s, today)
  const n = cur.counts[key] ?? 0
  if (n <= 0) return cur
  return { day: today, counts: { ...cur.counts, [key]: n - 1 } }
}

/** mark one dhikr complete (jump to its target) */
export function complete(s: AdhkarDay, today: string, key: string, target: number): AdhkarDay {
  const cur = rollover(s, today)
  return { day: today, counts: { ...cur.counts, [key]: target } }
}

/** clear one set (morning / evening / after salah) for today */
export function resetSet(s: AdhkarDay, today: string, set: AdhkarSet): AdhkarDay {
  const cur = rollover(s, today)
  const counts = { ...cur.counts }
  for (const k of Object.keys(counts)) if (k.startsWith(`${set}:`)) delete counts[k]
  return { day: today, counts }
}

export interface SetSummary {
  /** dhikr completed */
  done: number
  total: number
  /** repetitions said / repetitions asked, for a smooth progress bar */
  said: number
  asked: number
  complete: boolean
}

export function setSummary(s: AdhkarDay, today: string, set: AdhkarSet): SetSummary {
  let done = 0
  let said = 0
  let asked = 0
  const items = adhkarFor(set)
  for (const d of items) {
    const n = Math.min(d.count, countOf(s, today, progressKey(set, d.id)))
    said += n
    asked += d.count
    if (n >= d.count) done++
  }
  return { done, total: items.length, said, asked, complete: items.length > 0 && done === items.length }
}

/** which set to open first: the morning routine until early afternoon, the evening one after (never after-salah) */
export function defaultSet(hour: number): 'morning' | 'evening' {
  return hour >= 3 && hour < 14 ? 'morning' : 'evening'
}
