/** The per-day counts (day.ts) plus the totals of a set, which need the adhkar themselves. */
import { adhkarFor, type AdhkarSet } from '@shared/data/content/adhkar'
import { countOf, progressKey, type AdhkarDay } from './day'

export * from './day'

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
