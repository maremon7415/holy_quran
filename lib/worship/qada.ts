/** Make-up prayers and fasts: how many are left, an estimate to start from, and a pace. Pure. */
import { decodeDay } from './codec'
import { countingSince, type QadaKind, type WorshipData } from './state'

export const PRAYER_KINDS = ['f', 'd', 'a', 'm', 'i'] as const

export interface OwedInput {
  /** Ramadan days that were excused and have no fast logged (from the private store) */
  excusedRamadan?: Iterable<string>
  /** when each of those was marked, epoch seconds (defaults to counting them) */
  excusedAt?: (date: string) => number
}

/**
 * Count still owed, before clamping at zero:
 *   the number the user set + days marked "to make up" since − made up since (all devices).
 * Marks made before the number was set are part of that number. For fasts a day logged as a make-up fast counts down and
 * an excused Ramadan day counts up.
 */
export function rawOwed(s: WorshipData, input: OwedInput = {}): Record<QadaKind, number> {
  const out: Record<QadaKind, number> = { f: 0, d: 0, a: 0, m: 0, i: 0, w: 0, z: 0 }
  const kinds = Object.keys(out) as QadaKind[]
  const since = (k: QadaKind) => countingSince(s, k)
  for (const k of kinds) out[k] += s.base[k]?.[0] ?? 0
  for (const [d, v] of Object.entries(s.days)) {
    if (!/[qu]/.test(v)) continue
    const marks = decodeDay(d, v)
    for (const k of kinds) if (marks[k]?.v === 'q' && marks[k].at > since(k)) out[k]++
    if (marks.z?.v === 'u' && marks.z.at > since('z')) out.z--
  }
  for (const d of input.excusedRamadan ?? []) {
    const z = s.days[d] ? decodeDay(d, s.days[d]).z?.v : undefined
    // already logged as fasted, or already counted as a fast to make up
    if (z === 'y' || z === 'u' || z === 'q') continue
    if ((input.excusedAt?.(d) ?? Infinity) > since('z')) out.z++
  }
  for (const row of Object.values(s.done)) for (const k of kinds) if (row[k] && row[k]![1] === since(k)) out[k] -= row[k]![0]
  return out
}

export type Owed = Record<QadaKind, number> & { prayers: number }
export function owed(s: WorshipData, input: OwedInput = {}, witr = true): Owed {
  const r = rawOwed(s, input)
  for (const k of Object.keys(r) as QadaKind[]) r[k] = Math.max(0, r[k])
  if (!witr) r.w = 0
  return { ...r, prayers: r.f + r.d + r.a + r.m + r.i + r.w }
}

export interface Estimate {
  years: number
  months: number
  /** days in each month when prayer was not due (menstruation), 0–15 */
  excusedPerMonth: number
}
const DAYS_IN_YEAR = 365.2425

/** Days of prayer missed: the span, less the days when prayer was not due. */
export function estimateDays({ years, months, excusedPerMonth }: Estimate): number {
  const m = Math.max(0, years) * 12 + Math.max(0, months)
  const days = (m / 12) * DAYS_IN_YEAR
  const away = m * Math.min(15, Math.max(0, excusedPerMonth))
  return Math.max(0, Math.round(days - away))
}

/** sets per day: 1 = one of each prayer daily, 0.5 = every other day … */
export const PACES = ['x1', 'x2', 'x3', 'd1'] as const
export type Pace = (typeof PACES)[number]
/** Days until the prayer count reaches zero. x1–x3 = that many of each prayer a day; d1 = a single prayer a day. */
export function daysToFinish(o: Owed, pace: Pace): number {
  if (o.prayers <= 0) return 0
  if (pace === 'd1') return o.prayers
  const per = Number(pace.slice(1))
  return Math.ceil(Math.max(o.f, o.d, o.a, o.m, o.i, o.w) / per)
}

/** days → the largest unit that still says something: 40 → 40 days, 400 → 13 months, 1500 → 4.1 years */
export function roughSpan(days: number): { n: number; unit: 'day' | 'month' | 'year' } {
  if (days < 60) return { n: Math.max(0, Math.round(days)), unit: 'day' }
  if (days < 730) return { n: Math.round(days / 30.44), unit: 'month' }
  return { n: Math.round(days / 36.52425) / 10, unit: 'year' }
}
