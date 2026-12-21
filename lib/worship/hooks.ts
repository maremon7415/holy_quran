'use client'
/** The worship screen as data, shared by the website and the app; each only draws it. */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAppStore } from '@/lib/store'
import { usePrayerPrefs } from '@/lib/stores/prayer'
import { selectExcused, useExcused, useWorship } from '@/lib/stores/worship'
import { computeSchedule } from '@/lib/prayer/times'
import { parseYmd } from '@/lib/places/dates'
import { FIELD, PRAYERS, type Prayer } from './codec'
import { calendarDate, canMark, currentPrayer, openDay, phaseOf, shiftDay, worshipDay, type PrayerPhase, type WorshipDay } from './day'
import { chosenDeeds, deedState, type AutoDone } from './deeds'
import { defaultMoonShift, fastKinds, isRamadanDay, noFasting, shawwalCount, upcomingFasts, type MoonShift } from './fasts'
import { consistency, daySummary, isPrayed, kindLine, marksOn, valueOf, weekOf, worshipStreak } from './insights'
import { owed, PACES, type OwedInput, type Pace } from './qada'

/** the clock in 20-second steps; also catches up when the page or app comes back to the front */
export function useWorshipClock(step = 20_000): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const tick = () => setNow(Date.now())
    const id = setInterval(tick, step)
    const doc = typeof document !== 'undefined' && typeof document.addEventListener === 'function' ? document : null
    doc?.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(id)
      doc?.removeEventListener('visibilitychange', tick)
    }
  }, [step])
  return now
}

const HOUR = 36e5
function usePlace() {
  const loc = useAppStore((s) => s.location)
  const method = useAppStore((s) => s.prayerMethod)
  const madhab = usePrayerPrefs((s) => s.madhab)
  const tz = usePrayerPrefs((s) => s.tz)
  const { latitude: lat, longitude: lon } = loc
  const compute = useCallback(
    (from: number, days: number) => (lat == null || lon == null ? null : computeSchedule({ lat, lon, method, madhab, tz, from, days })),
    [lat, lon, method, madhab, tz],
  )
  return { compute, tz, madhab, located: lat != null && lon != null }
}

/** the open day and its prayer windows (yesterday's until Fajr begins) */
export function useOpenDay(now: number): { open: WorshipDay; tz: string | null; located: boolean } {
  const { compute, tz, located } = usePlace()
  const hour = Math.floor(now / HOUR)
  const schedule = useMemo(() => compute(hour * HOUR - 864e5, 4), [compute, hour])
  return { open: useMemo(() => openDay(now, schedule, tz), [now, schedule, tz]), tz, located }
}

/** excused Ramadan days, for the count of fasts to make up */
export function useOwedInput(shift: MoonShift): OwedInput {
  const days = useExcused((s) => s.days)
  return useMemo(() => ({ excusedRamadan: Object.keys(days).filter((d) => days[d][0] === '1' && isRamadanDay(d, shift)), excusedAt: (d) => parseInt(days[d].slice(1), 36) }), [days, shift])
}

const deviceZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone
  } catch {
    return null
  }
}
export function useMoonShift(): MoonShift {
  const tz = usePrayerPrefs((s) => s.tz)
  const pref = useWorship((s) => s.prefs.moon?.[0])
  return pref === 0 || pref === 1 ? pref : defaultMoonShift(tz ?? deviceZone())
}

export function useOwed() {
  const days = useWorship((s) => s.days)
  const base = useWorship((s) => s.base)
  const done = useWorship((s) => s.done)
  const resetAt = useWorship((s) => s.resetAt)
  const prefs = useWorship((s) => s.prefs)
  const madhab = usePrayerPrefs((s) => s.madhab)
  const input = useOwedInput(useMoonShift())
  // Hanafi scholars hold witr to be wajib, so it is made up as well; anyone can switch this
  const witr = (prefs.witr?.[0] as boolean | undefined) ?? madhab === 'hanafi'
  const pace = PACES.includes(prefs.pace?.[0] as Pace) ? (prefs.pace[0] as Pace) : 'x1'
  const count = useMemo(() => owed({ days, base, done, resetAt, prefs }, input, witr), [days, base, done, resetAt, prefs, input, witr])
  return { owed: count, input, witr, pace, started: Object.keys(base).length > 0 || Object.keys(done).length > 0 }
}

/** everything the day view needs for one selected date */
export function useWorshipDay(now: number, selected: string | null, auto: Omit<AutoDone, 'quran'>) {
  const { open, tz, located } = useOpenDay(now)
  const { compute } = usePlace()
  const days = useWorship((s) => s.days)
  const prefs = useWorship((s) => s.prefs)
  const excused = useExcused(selectExcused)
  const shift = useMoonShift()
  const date = selected && selected <= open.date ? selected : open.date
  const isOpen = date === open.date

  const past = useMemo(() => {
    if (isOpen) return null
    const v = parseYmd(date)!
    const s = compute(Date.UTC(v.y, v.m - 1, v.d, 12) - 864e5, 4)
    const on = (d: string) => s?.find((x) => x.date === d) ?? null
    return worshipDay(date, on(date), on(shiftDay(date, 1)), tz)
  }, [isOpen, date, compute, tz])
  const day = past ?? open

  const history = useAppStore((s) => s.readingStats.readingHistory)
  const quran = useMemo(() => new Set(history.filter((h) => h.versesRead > 0).map((h) => h.date)), [history])

  const log = useMemo(() => ({ days }), [days])
  const marks = useMemo(() => marksOn(log, date), [log, date])
  const value = (field: string) => valueOf(marks, field)
  const prayers = PRAYERS.map((p) => ({
    prayer: p,
    window: day.windows[p],
    value: value(FIELD[p]),
    phase: (isOpen ? phaseOf(day.windows[p], now) : 'past') as PrayerPhase,
    markable: canMark(date, p, open, now),
  }))
  const deeds = chosenDeeds({ prefs }).map((deed) => ({ deed, state: deedState(value(deed.field), deed, date, { ...auto, quran }) }))
  const fasted = useCallback((d: string) => ['y', 'u'].includes(valueOf(marksOn(log, d), FIELD.fast) ?? ''), [log])
  const fast = useMemo(
    () => ({ kinds: fastKinds(date, shift), closed: noFasting(date, shift), coming: upcomingFasts(shiftDay(open.date, 1), shift).slice(0, 3).map((x) => ({ ...x, daysAway: x.daysAway + 1 })), shawwal: shawwalCount(open.date, shift, fasted) }),
    [date, open.date, shift, fasted],
  )
  return {
    now, tz, located, open, date, isOpen, day, prayers, deeds, shift,
    excused: excused.has(date),
    excusedSet: excused,
    value,
    fast: { ...fast, value: value(FIELD.fast) },
    current: currentPrayer(open, now),
    prayed: prayers.filter((p) => isPrayed(p.value)).length,
    /** still marking last night's prayers after midnight */
    lateNight: isOpen && calendarDate(now, tz) > open.date,
  }
}

export function useWeek(openDate: string, date: string) {
  const days = useWorship((s) => s.days)
  const excused = useExcused(selectExcused)
  return useMemo(() => weekOf(date, openDate).map((d) => daySummary({ days }, excused, d, openDate)), [days, excused, date, openDate])
}

export function useInsights(open: WorshipDay, now: number) {
  const days = useWorship((s) => s.days)
  const excused = useExcused(selectExcused)
  // recompute when a prayer time ends, not on every tick
  const ended = PRAYERS.filter((p) => now >= open.windows[p].end).length
  return useMemo(() => {
    const over = (p: Prayer) => PRAYERS.indexOf(p) < ended
    return { kind: kindLine({ days }, excused, open.date, over), streak: worshipStreak({ days }, excused, open.date), rows: consistency({ days }, excused, open.date, over) }
  }, [days, excused, open.date, ended])
}
