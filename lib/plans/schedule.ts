/**
 * Splits the Quran into daily portions. Pure.
 *
 * A schedule of N days is a list of N+1 boundaries (ayah ordinals). Up to 604 days the cuts fall on mushaf PAGE
 * starts and follow the juz grid: boundary i sits at i·30/N juz, interpolated between the real juz start pages,
 * so 30 days = one juz a day, 15 = two juz, 60 = half a juz, and 7 days gets balanced page ranges. Beyond 604 days
 * a page can no longer be split across days, so the cuts are balanced by ayah count instead.
 */
import { JUZ_START_ORD, TOTAL_AYAHS, TOTAL_PAGES, juzOfOrd, juzStartPages, pageIndexOf, pageStartOrds, snapToPage } from './quran'

export const MAX_PLAN_DAYS = 730
export const MIN_PLAN_DAYS = 1

export interface Portion {
  /** 0-based position in the schedule */
  index: number
  /** first ayah ordinal (inclusive) */
  from: number
  /** end ordinal (exclusive) */
  to: number
  ayahs: number
}

export const clampDays = (d: number) => Math.max(MIN_PLAN_DAYS, Math.min(MAX_PLAN_DAYS, Math.round(Number.isFinite(d) ? d : MIN_PLAN_DAYS)))

const memo = new Map<number, number[]>()

/** the N+1 boundaries of an N-day schedule over the whole Quran */
export function boundaries(daysIn: number): number[] {
  const days = clampDays(daysIn)
  const hit = memo.get(days)
  if (hit) return hit
  const b: number[] = [0]
  if (days > TOTAL_PAGES) {
    for (let i = 1; i < days; i++) b.push(Math.round((i * TOTAL_AYAHS) / days))
  } else {
    const jp = juzStartPages()
    const ps = pageStartOrds()
    let prev = 0 // page index containing the previous cut
    for (let i = 1; i < days; i++) {
      const x = (i * 30) / days
      const k = Math.min(29, Math.floor(x))
      // at least one page per day, and enough pages left for the remaining days
      const p = Math.max(prev + 1, Math.min(TOTAL_PAGES - (days - i), Math.round(jp[k] + (x - k) * (jp[k + 1] - jp[k]))))
      // a whole juz boundary is the juz's real first ayah (it can sit mid-page); anything finer cuts on a page start
      const whole = Number.isInteger(x) && JUZ_START_ORD[x] > b[i - 1] && JUZ_START_ORD[x] < ps[TOTAL_PAGES - (days - i)]
      const cut = whole ? JUZ_START_ORD[x] : ps[p]
      b.push(cut)
      prev = pageIndexOf(cut)
    }
  }
  b.push(TOTAL_AYAHS)
  if (memo.size > 64) memo.clear()
  memo.set(days, b)
  return b
}

export function portionsOf(b: number[]): Portion[] {
  const out: Portion[] = []
  for (let i = 0; i + 1 < b.length; i++) out.push({ index: i, from: b[i], to: b[i + 1], ayahs: b[i + 1] - b[i] })
  return out
}

/** all portions of an N-day schedule */
export const schedule = (days: number): Portion[] => portionsOf(boundaries(days))

/**
 * Splits the ayahs [from, to) into `n` balanced parts, cutting at page starts when possible.
 * Returns fewer parts when there are fewer ayahs than days.
 */
export function splitRange(from: number, to: number, nIn: number): Portion[] {
  const total = Math.max(0, to - from)
  const n = Math.max(1, Math.min(Math.floor(nIn), total || 1))
  const cuts = [from]
  for (let i = 1; i < n; i++) {
    const ideal = from + Math.round((i * total) / n)
    const snapped = snapToPage(ideal)
    cuts.push(Math.max(cuts[i - 1] + 1, Math.min(to - (n - i), snapped)))
  }
  cuts.push(to)
  return portionsOf(cuts)
}

/** days between two YYYY-MM-DD strings (local calendar days, DST-safe) */
export function dayDiff(a: string, b: string): number {
  const p = (s: string) => {
    const [y, m, d] = s.split('-').map(Number)
    return Date.UTC(y, (m || 1) - 1, d || 1)
  }
  return Math.round((p(b) - p(a)) / 86_400_000)
}

export function addDays(date: string, n: number): string {
  const [y, m, d] = date.split('-').map(Number)
  const t = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + n))
  return `${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}-${String(t.getUTCDate()).padStart(2, '0')}`
}

/** juz numbers a portion touches, e.g. [5, 6] */
export function juzSpan(p: Pick<Portion, 'from' | 'to'>): [number, number] {
  return [juzOfOrd(p.from), juzOfOrd(Math.max(p.from, p.to - 1))]
}

/** true when the portion is exactly whole juz (starts and ends on juz boundaries) */
export const isWholeJuz = (p: Pick<Portion, 'from' | 'to'>) => JUZ_START_ORD.includes(p.from) && JUZ_START_ORD.includes(p.to)

/** rough reading time: ~2 minutes per mushaf page (the same rule of thumb the Khatam planner uses) */
export function minutesFor(p: Pick<Portion, 'ayahs'>): number {
  return Math.max(1, Math.round(((p.ayahs / TOTAL_AYAHS) * TOTAL_PAGES) * 2))
}

/** how many days a custom "finish by" date means, counting today (min 1) */
export function daysUntilDate(endDate: string, today: string): number {
  return clampDays(dayDiff(today, endDate) + 1)
}
