import { describe, it, expect } from 'vitest'
import { graceStreak, weekSummary } from '../../mobile/src/features/journey/stats'

const NOW = new Date('2026-06-15T10:00:00').getTime() // a Monday
const key = (back: number) => {
  const d = new Date(NOW)
  d.setHours(12, 0, 0, 0)
  d.setDate(d.getDate() - back)
  return d.toLocaleDateString('en-CA')
}
const act = (backs: number[], n = 3) => Object.fromEntries(backs.map((b) => [key(b), n]))

describe('weekSummary', () => {
  it('covers the last 7 days, oldest first, ending today', () => {
    const w = weekSummary({ [key(0)]: 10, [key(2)]: 4, [key(6)]: 8 }, 7, NOW)
    expect(w.days).toHaveLength(7)
    expect(w.days[6].date).toBe(key(0))
    expect(w.days[6].today).toBe(true)
    expect(w.days[0].date).toBe(key(6))
    expect(w.total).toBe(22)
    expect(w.activeDays).toBe(3)
    expect(w.goalDays).toBe(2)
    expect(w.best).toBe(10)
    expect(w.average).toBe(3)
  })
  it('ignores days outside the window and keeps the goal on the chart', () => {
    const w = weekSummary({ [key(7)]: 99 }, 20, NOW)
    expect(w.total).toBe(0)
    expect(w.max).toBe(20)
    expect(w.days.every((d) => !d.met)).toBe(true)
  })
  it('treats a goal below 1 as 1', () => {
    expect(weekSummary({ [key(0)]: 1 }, 0, NOW).goalDays).toBe(1)
  })
})

describe('graceStreak', () => {
  it('counts consecutive days, today still open', () => {
    expect(graceStreak(act([1, 2, 3]), NOW).streak).toBe(3)
    expect(graceStreak(act([0, 1, 2]), NOW).streak).toBe(3)
  })
  it('forgives one missed day', () => {
    const r = graceStreak(act([0, 1, 3, 4]), NOW)
    expect(r.streak).toBe(4)
    expect(r.forgiven).toBe(1)
    expect(r.recentlyUsed).toBe(true)
  })
  it('breaks on a second miss inside 7 days', () => {
    expect(graceStreak(act([0, 2, 4, 5]), NOW).streak).toBe(2)
  })
  it('allows another grace a week later', () => {
    const r = graceStreak(act([0, 1, 2, 3, 4, 5, 6, 7, 9, 10]), NOW)
    expect(r.streak).toBe(10)
    expect(r.forgiven).toBe(1)
  })
  it('does not bridge a long gap or empty history', () => {
    expect(graceStreak(act([5, 6]), NOW).streak).toBe(0)
    expect(graceStreak({}, NOW)).toEqual({ streak: 0, forgiven: 0, recentlyUsed: false })
  })
})
