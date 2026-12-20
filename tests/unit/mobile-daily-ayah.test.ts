import { describe, expect, it } from 'vitest'
import { DAILY_AYAH_CHANNEL, DAILY_AYAH_DAYS, dailyAyahContent, dailyTimes, formatTime, planDailyAyah, stepTime } from '../../mobile/src/features/notifications/daily-ayah'
import { ayahKeyFor } from '../../mobile/src/features/native/model'
import { parseAppHref } from '../../mobile/src/features/native/links'

const local = (y: number, m: number, d: number, h = 0, min = 0) => new Date(y, m, d, h, min).getTime()

describe('dailyTimes', () => {
  it('starts today when the time is still ahead', () => {
    const now = local(2026, 11, 20, 6, 30)
    const t = dailyTimes(now, 8, 0)
    expect(t).toHaveLength(DAILY_AYAH_DAYS)
    expect(t[0]).toBe(local(2026, 11, 20, 8, 0))
    expect(t[6]).toBe(local(2026, 11, 26, 8, 0))
  })
  it('starts tomorrow once today’s time has passed', () => {
    const now = local(2026, 11, 20, 8, 0)
    expect(dailyTimes(now, 8, 0)[0]).toBe(local(2026, 11, 21, 8, 0))
  })
  it('crosses month and year boundaries in local time', () => {
    const t = dailyTimes(local(2026, 11, 30, 23, 0), 21, 15, 3)
    expect(t).toEqual([local(2026, 11, 31, 21, 15), local(2027, 0, 1, 21, 15), local(2027, 0, 2, 21, 15)])
  })
  it('clamps out-of-range input', () => {
    const t = dailyTimes(local(2026, 0, 1, 0, 0), 30, 99, 1)
    expect(new Date(t[0]).getHours()).toBe(23)
    expect(new Date(t[0]).getMinutes()).toBe(59)
  })
})

describe('planDailyAyah', () => {
  const now = local(2026, 11, 20, 9, 0)
  const plan = planDailyAyah({ now, hour: 8, minute: 0, lang: 'en', text: () => ({ ar: 'آية', en: 'Indeed, with hardship comes ease.', bn: 'নিশ্চয়ই কষ্টের সাথে স্বস্তি আছে।' }) })

  it('plans one notification per day on its own channel, soonest first', () => {
    expect(plan).toHaveLength(DAILY_AYAH_DAYS)
    expect(plan.every((p) => p.channelId === DAILY_AYAH_CHANNEL)).toBe(true)
    expect(plan.every((p, i) => i === 0 || p.fireAt > plan[i - 1].fireAt)).toBe(true)
    expect(new Set(plan.map((p) => p.id)).size).toBe(plan.length)
  })
  it('uses the same ayah as the Home card / widget for that day, and each day differs', () => {
    for (const p of plan) expect(p.key).toBe(ayahKeyFor(p.fireAt))
    for (let i = 1; i < plan.length; i++) expect(plan[i].key).not.toBe(plan[i - 1].key)
  })
  it('deep-links to the reader at that ayah', () => {
    for (const p of plan) {
      const [s, a] = p.key.split(':')
      expect(parseAppHref(p.url)).toBe(`/surah/${s}?ayah=${a}`)
    }
  })
  it('falls back to a "tap to read" body without the verse text', () => {
    const bare = planDailyAyah({ now, hour: 8, minute: 0, lang: 'bn', days: 1 })
    expect(bare[0].body).toMatch(/ট্যাপ/)
    expect(bare[0].title).toMatch(/আজকের আয়াত/)
  })
})

describe('dailyAyahContent', () => {
  it('names famous ayahs and keeps the body short', () => {
    const long = 'word '.repeat(200)
    const c = dailyAyahContent('2:255', { ar: 'x', en: long, bn: null }, 'en')
    expect(c.title).toBe('Ayah of the day · Ayatul Kursi')
    expect(c.body.length).toBeLessThan(220)
    expect(c.body).toMatch(/…/)
    expect(c.body).toMatch(/2:255/)
  })
  it('uses Bangla (or English when missing) and Arabic texts', () => {
    expect(dailyAyahContent('94:5', { ar: 'فَإِنَّ', en: 'So verily', bn: 'নিশ্চয়ই' }, 'bn').body).toMatch(/^নিশ্চয়ই/)
    expect(dailyAyahContent('94:5', { ar: 'فَإِنَّ', en: 'So verily', bn: null }, 'bn').body).toMatch(/^So verily/)
    expect(dailyAyahContent('94:5', { ar: 'فَإِنَّ', en: 'So verily', bn: null }, 'ar').body).toMatch(/^فَإِنَّ/)
  })
})

describe('time helpers', () => {
  it('formats in each language', () => {
    expect(formatTime(8, 0, 'en')).toBe('8:00 AM')
    expect(formatTime(0, 5, 'en')).toBe('12:05 AM')
    expect(formatTime(20, 30, 'en')).toBe('8:30 PM')
    expect(formatTime(20, 30, 'bn')).toBe('২০:৩০')
  })
  it('steps and wraps around midnight', () => {
    expect(stepTime(8, 0, 15)).toEqual({ hour: 8, minute: 15 })
    expect(stepTime(0, 0, -15)).toEqual({ hour: 23, minute: 45 })
    expect(stepTime(23, 50, 15)).toEqual({ hour: 0, minute: 5 })
  })
})
