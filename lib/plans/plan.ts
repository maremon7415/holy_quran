/**
 * Reading-plan model + status. Pure: dates are passed in as YYYY-MM-DD strings, nothing reads the clock or a store.
 *
 * A plan is `days` portions starting on `start`. Progress is ONE number, `doneOrd`: everything before that ayah
 * ordinal has been read (a khatm is read in order). It only ever moves forward through the normal flows, which is
 * what makes the sync merge simple (furthest wins) and the catch-up maths exact.
 */
import { TOTAL_AYAHS, ordToAyah, snapToPage } from './quran'
import { addDays, boundaries, clampDays, dayDiff, splitRange, type Portion } from './schedule'

export type PlanPreset = 'd7' | 'd15' | 'd30' | 'd60' | 'd365' | 'custom'

export const PRESET_DAYS: Record<Exclude<PlanPreset, 'custom'>, number> = { d7: 7, d15: 15, d30: 30, d60: 60, d365: 365 }
export const PRESETS: PlanPreset[] = ['d7', 'd15', 'd30', 'd60', 'd365', 'custom']

export interface Plan {
  id: string
  preset: PlanPreset
  /** YYYY-MM-DD of day 1 */
  start: string
  /** length of the schedule in days (grows with `extend`) */
  days: number
  /** the finish date a custom plan was created with */
  endDate?: string
  /** every ayah with an ordinal below this has been read (0..6236) */
  doneOrd: number
  /** date → doneOrd at the end of that date (used for the calendar and streaks) */
  log: Record<string, number>
  createdAt: string
  finishedAt: string | null
  archived?: boolean
  /** ISO time `archived` was last changed (archive / restore); the sync merge resolves the flag last-write-wins on it */
  flagAt?: string
  /** ISO time of the last explicit position set ("I'm at…"); a newer one wins the merge even when it moved backwards */
  positionSetAt?: string
}

const isDate = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s)
const isIso = (s: unknown): s is string => typeof s === 'string' && Number.isFinite(Date.parse(s))
const clampOrd = (n: unknown) => (typeof n === 'number' && Number.isFinite(n) ? Math.max(0, Math.min(TOTAL_AYAHS, Math.round(n))) : 0)

/** Makes any persisted / synced / hand-edited value into a valid Plan (or null). Keeps old data loading after upgrades. */
export function normalizePlan(raw: unknown, fallbackStart: string): Plan | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  if (typeof r.id !== 'string' || !r.id) return null
  const preset = (PRESETS as string[]).includes(r.preset as string) ? (r.preset as PlanPreset) : 'custom'
  const log: Record<string, number> = {}
  if (r.log && typeof r.log === 'object') for (const [k, v] of Object.entries(r.log)) if (isDate(k)) log[k] = clampOrd(v)
  const doneOrd = clampOrd(r.doneOrd)
  return {
    id: r.id,
    preset,
    start: isDate(r.start) ? r.start : fallbackStart,
    days: clampDays(typeof r.days === 'number' ? r.days : 30),
    endDate: isDate(r.endDate) ? r.endDate : undefined,
    doneOrd,
    log,
    createdAt: typeof r.createdAt === 'string' ? r.createdAt : new Date(0).toISOString(),
    finishedAt: typeof r.finishedAt === 'string' ? r.finishedAt : doneOrd >= TOTAL_AYAHS ? new Date(0).toISOString() : null,
    archived: r.archived ? true : undefined,
    flagAt: isIso(r.flagAt) ? r.flagAt : undefined,
    positionSetAt: isIso(r.positionSetAt) ? r.positionSetAt : undefined,
  }
}

export interface PlanStatus {
  /** 0-based day of the plan for `today` (0 before the start date, may exceed days-1 when overdue) */
  dayIndex: number
  /** the plan's start date is still ahead */
  notStarted: boolean
  finished: boolean
  /** the last day has passed and the Quran is not finished */
  overdue: boolean
  /** today's portion is complete (or the whole plan is) */
  doneToday: boolean
  /** what is left to read today — null when done / finished. Starts exactly where reading should resume. */
  portion: Portion | null
  /** today's portion as originally scheduled */
  nominal: Portion
  /** true when `portion` was re-balanced because the reader is behind */
  rebalanced: boolean
  /** whole scheduled days not yet read */
  behindDays: number
  behindAyahs: number
  /** whole scheduled days read in advance (only meaningful once today is done) */
  aheadDays: number
  remainingAyahs: number
  /** days left including today (0 when overdue / finished) */
  remainingDays: number
  /** days to add to finish at the original daily pace — meaningful when overdue or far behind */
  extendBy: number
  /** 0..100 */
  percent: number
}

/** number of whole scheduled days that are completely read: the largest j with boundaries[j] <= doneOrd */
function daysCompleted(b: number[], doneOrd: number): number {
  let lo = 0
  let hi = b.length - 1
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if (b[mid] <= doneOrd) lo = mid
    else hi = mid - 1
  }
  return lo
}

export function planStatus(plan: Pick<Plan, 'start' | 'days' | 'doneOrd'>, today: string): PlanStatus {
  const days = clampDays(plan.days)
  const b = boundaries(days)
  const doneOrd = clampOrd(plan.doneOrd)
  const raw = dayDiff(plan.start, today)
  const notStarted = raw < 0
  const d = Math.max(0, raw)
  const finished = doneOrd >= TOTAL_AYAHS
  const overdue = !finished && d >= days
  const di = Math.min(d, days - 1)
  const nominal: Portion = { index: di, from: b[di], to: b[di + 1], ayahs: b[di + 1] - b[di] }
  const remainingAyahs = TOTAL_AYAHS - doneOrd
  const completed = daysCompleted(b, doneOrd)
  const expected = b[Math.min(d, days)] // what should be read by the start of today
  const behindAyahs = notStarted || finished ? 0 : Math.max(0, expected - doneOrd)
  const behindDays = behindAyahs > 0 ? Math.max(1, Math.min(d, days) - completed) : 0
  const perDay = Math.max(1, Math.ceil(TOTAL_AYAHS / days))
  const extendBy = finished ? 0 : Math.max(1, Math.ceil(remainingAyahs / perDay) - Math.max(0, days - d))
  const base = { dayIndex: d, notStarted, finished, nominal, behindDays, behindAyahs, remainingAyahs, percent: Math.round((doneOrd / TOTAL_AYAHS) * 100) }

  if (finished) return { ...base, overdue: false, doneToday: true, portion: null, rebalanced: false, aheadDays: 0, remainingDays: 0, extendBy: 0 }

  if (overdue) {
    // past the end date: keep the original pace as a suggestion and offer to extend
    const to = Math.min(TOTAL_AYAHS, Math.max(doneOrd + 1, snapToPage(doneOrd + perDay)))
    const portion: Portion = { index: 0, from: doneOrd, to, ayahs: to - doneOrd }
    return { ...base, overdue: true, doneToday: false, portion, rebalanced: false, aheadDays: 0, remainingDays: 0, extendBy }
  }

  const remainingDays = days - d
  if (behindAyahs > 0) {
    // behind: spread everything that is left over the days that remain (today included)
    const portion = splitRange(doneOrd, TOTAL_AYAHS, remainingDays)[0]
    return { ...base, overdue: false, doneToday: false, portion, rebalanced: true, aheadDays: 0, remainingDays, extendBy: 0 }
  }
  const doneToday = !notStarted && doneOrd >= nominal.to
  const from = Math.max(doneOrd, nominal.from)
  const portion: Portion | null = doneToday ? null : { index: di, from, to: nominal.to, ayahs: nominal.to - from }
  return { ...base, overdue: false, doneToday, portion, rebalanced: false, aheadDays: doneToday ? Math.max(0, completed - d - 1) : 0, remainingDays, extendBy: 0 }
}

/** where "Read now" should open: the first unread ayah of today's portion (or of the plan when today is done) */
export function startAyah(status: Pick<PlanStatus, 'portion' | 'nominal'>, doneOrd: number): [number, number] {
  return ordToAyah(status.portion ? status.portion.from : Math.min(TOTAL_AYAHS - 1, Math.max(doneOrd, status.nominal.from)))
}

export type DayState = 'done' | 'partial' | 'today' | 'missed' | 'future'
export interface CalendarDay {
  index: number
  date: string
  state: DayState
  portion: Portion
}

/** one cell per scheduled day, for the progress calendar */
export function planCalendar(plan: Pick<Plan, 'start' | 'days' | 'doneOrd'>, today: string): CalendarDay[] {
  const days = clampDays(plan.days)
  const b = boundaries(days)
  const d = dayDiff(plan.start, today)
  const out: CalendarDay[] = []
  for (let i = 0; i < days; i++) {
    const portion: Portion = { index: i, from: b[i], to: b[i + 1], ayahs: b[i + 1] - b[i] }
    let state: DayState
    if (plan.doneOrd >= portion.to) state = 'done'
    else if (i === d) state = 'today'
    else if (i < d) state = 'missed'
    else state = 'future'
    if (state !== 'done' && plan.doneOrd > portion.from && i <= d) state = state === 'today' ? 'today' : 'partial'
    out.push({ index: i, date: addDays(plan.start, i), state, portion })
  }
  return out
}

/** the portion planned for a future day offset (0 = today), for reminders: today's real status, later days nominal */
export function portionForDay(plan: Pick<Plan, 'start' | 'days' | 'doneOrd'>, today: string, offset: number): Portion | null {
  const days = clampDays(plan.days)
  const d = dayDiff(plan.start, today) + offset
  if (d < 0 || d >= days || plan.doneOrd >= TOTAL_AYAHS) return null
  if (offset === 0) return planStatus(plan, today).portion
  const b = boundaries(days)
  if (b[d + 1] <= plan.doneOrd) return null
  return { index: d, from: Math.max(b[d], plan.doneOrd), to: b[d + 1], ayahs: b[d + 1] - Math.max(b[d], plan.doneOrd) }
}

/** first and last ayah of a portion as [surah, ayah] pairs */
export function portionEnds(p: Pick<Portion, 'from' | 'to'>): { start: [number, number]; end: [number, number] } {
  return { start: ordToAyah(p.from), end: ordToAyah(Math.max(p.from, p.to - 1)) }
}

/**
 * What a reminder for the day `offset` days from today should say. Unlike the live portion this does NOT depend on how
 * far into today's portion the reader is, so the text only changes when the day's situation changes (which keeps the
 * scheduled notifications stable while someone reads). null = nothing to remind about (finished, past the end, or the
 * day is already read).
 */
export function reminderForDay(plan: Pick<Plan, 'start' | 'days' | 'doneOrd'>, today: string, offset: number): { portion: Portion; behindDays: number } | null {
  const days = clampDays(plan.days)
  const d = dayDiff(plan.start, today) + offset
  if (d < 0 || d >= days || plan.doneOrd >= TOTAL_AYAHS) return null
  const b = boundaries(days)
  if (b[d + 1] <= plan.doneOrd) return null
  const portion: Portion = { index: d, from: b[d], to: b[d + 1], ayahs: b[d + 1] - b[d] }
  const st = planStatus(plan, today)
  return { portion, behindDays: offset === 0 ? st.behindDays : 0 }
}
