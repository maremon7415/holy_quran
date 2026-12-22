/**
 * Per-day adhkar progress (pure, unit-tested in tests/unit/web-adhkar.test.ts). Mirrors mobile/src/features/adhkar/progress.ts:
 * counts belong to one local calendar day, and the first read or tap on a new day starts from zero (no timer needed).
 */
import { adhkarFor, type AdhkarSet } from '@/data/content/adhkar'

export interface AdhkarDay {
  /** local calendar day, yyyy-mm-dd */
  day: string
  /** "morning:three-quls" -> times said today */
  counts: Record<string, number>
}

const pad = (n: number) => String(n).padStart(2, '0')
export const dayKey = (ms: number) => {
  const d = new Date(ms)
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}
export const progressKey = (set: AdhkarSet, id: string) => `${set}:${id}`
export const emptyDay = (day: string): AdhkarDay => ({ day, counts: {} })

/** "today" = the later of the stored day and the clock day, so a clock set back never re-opens a finished day. */
export const effectiveDay = (stored: string, clockDay: string) => (stored > clockDay ? stored : clockDay)

export const rollover = (s: AdhkarDay, today: string): AdhkarDay => (s.day === today ? s : emptyDay(today))
export const countOf = (s: AdhkarDay, today: string, key: string) => (s.day === today ? (s.counts[key] ?? 0) : 0)

export function bump(s: AdhkarDay, today: string, key: string, target: number): AdhkarDay {
  const cur = rollover(s, today)
  const n = cur.counts[key] ?? 0
  return n >= target ? cur : { day: today, counts: { ...cur.counts, [key]: n + 1 } }
}
export function unbump(s: AdhkarDay, today: string, key: string): AdhkarDay {
  const cur = rollover(s, today)
  const n = cur.counts[key] ?? 0
  return n <= 0 ? cur : { day: today, counts: { ...cur.counts, [key]: n - 1 } }
}
export function resetSet(s: AdhkarDay, today: string, set: AdhkarSet): AdhkarDay {
  const cur = rollover(s, today)
  const counts = { ...cur.counts }
  for (const k of Object.keys(counts)) if (k.startsWith(`${set}:`)) delete counts[k]
  return { day: today, counts }
}

export interface SetSummary { done: number; total: number; said: number; asked: number; complete: boolean }
export function setSummary(s: AdhkarDay, today: string, set: AdhkarSet): SetSummary {
  let done = 0, said = 0, asked = 0
  const items = adhkarFor(set)
  for (const d of items) {
    const n = Math.min(d.count, countOf(s, today, progressKey(set, d.id)))
    said += n
    asked += d.count
    if (n >= d.count) done++
  }
  return { done, total: items.length, said, asked, complete: items.length > 0 && done === items.length }
}

/** morning routine until early afternoon, evening after */
export const defaultSet = (hour: number): 'morning' | 'evening' => (hour >= 3 && hour < 14 ? 'morning' : 'evening')

/**
 * Runs before the first paint of /adhkar. The server HTML shows the morning set; when this visit opens another one (?set=, else the hour, as in
 * AdhkarView) the list waits for its text instead of swapping under the reader. The morning set is readable at once, without waiting for JavaScript.
 */
export const adhkarWaitScript = `(function(){try{var q=new URLSearchParams(location.search).get('set'),h=new Date().getHours();if(!/^(morning|evening|after-salah)$/.test(q||''))q=h>=3&&h<14?'morning':'evening';if(q!=='morning')document.documentElement.dataset.adhkarWait='1'}catch(e){}})();`
