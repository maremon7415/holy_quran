/**
 * Per-day adhkar counts (pure — unit-tested from the repo root, tests/unit/mobile-adhkar.test.ts). No adhkar text in
 * here: the stores and Home use it at launch, and the texts (190 KB with the duas) are only needed to total a set.
 * Counts live under one calendar day (device-local); the first read or tap on a new day starts from zero, so there is
 * no timer to reset anything and an app left open across midnight resets too.
 */
import type { AdhkarSet } from '@shared/data/content/adhkar'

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

/** which set to open first: the morning routine until early afternoon, the evening one after (never after-salah) */
export function defaultSet(hour: number): 'morning' | 'evening' {
  return hour >= 3 && hour < 14 ? 'morning' : 'evening'
}
