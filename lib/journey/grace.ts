/** Streak with a grace day. Pure; shared by the journey screens and the worship tracker. */
import { dateStr } from '../hifz/srs'

/** date key and weekday of the calendar day `back` days before `now` (noon-anchored, so DST never skips a day) */
export const keyAt = (now: number, back: number) => {
  const d = new Date(now)
  d.setHours(12, 0, 0, 0)
  d.setDate(d.getDate() - back)
  return { key: dateStr(d.getTime()), weekday: d.getDay() }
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
