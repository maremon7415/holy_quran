import { describe, expect, it } from 'vitest'
import { PLAN_REMINDER_CHANNEL, PLAN_REMINDER_DAYS, planPlanReminders, planReminderContent } from '../../mobile/src/features/notifications/plan-reminder'
import { MAX_PENDING } from '../../mobile/src/features/notifications/plan'
import { DAILY_AYAH_DAYS } from '../../mobile/src/features/notifications/daily-ayah'
import { parseAppHref, planUrl } from '../../mobile/src/features/native/links'
import { boundaries, TOTAL_AYAHS, type Plan } from '@/lib/plans'

const local = (y: number, m: number, d: number, h = 0, min = 0) => new Date(y, m, d, h, min).getTime()
const plan = (over: Partial<Plan> = {}): Plan => ({ id: 'p', preset: 'd30', start: '2026-12-18', days: 30, doneOrd: 0, log: {}, createdAt: '', finishedAt: null, ...over })
const base = { now: local(2026, 11, 20, 9, 0), hour: 20, minute: 0 }

describe('planPlanReminders', () => {
  it('plans one reminder per upcoming day on its own channel, soonest first, opening the plan screen', () => {
    const r = planPlanReminders({ ...base, lang: 'en', plan: plan() })
    expect(r).toHaveLength(PLAN_REMINDER_DAYS)
    expect(r[0].fireAt).toBe(local(2026, 11, 20, 20, 0))
    expect(r.every((x) => x.channelId === PLAN_REMINDER_CHANNEL && x.url === planUrl())).toBe(true)
    expect(new Set(r.map((x) => x.id)).size).toBe(r.length)
    expect(r.every((x, i) => i === 0 || x.fireAt > r[i - 1].fireAt)).toBe(true)
    expect(parseAppHref(r[0].url)).toBe('/plan')
  })
  it('names each day’s portion (later days nominal)', () => {
    const r = planPlanReminders({ ...base, lang: 'en', plan: plan() })
    expect(r[0].title).toBe("Today's Quran reading")
    expect(r[0].body).toContain('Juz 3') // 2026-12-20 is day index 2 of a plan that started on the 18th
    expect(r[1].body).toContain('Juz 4')
  })
  it('skips a day that is already read, and everything after the plan ends', () => {
    const b = boundaries(30)
    const done = planPlanReminders({ ...base, lang: 'en', plan: plan({ doneOrd: b[3] }) })
    expect(done[0].fireAt).toBe(local(2026, 11, 21, 20, 0)) // today (day 3) is finished
    const late = planPlanReminders({ ...base, now: local(2027, 0, 14, 9), lang: 'en', plan: plan() }) // last day is 2027-01-16
    expect(late.map((x) => new Date(x.fireAt).getDate())).toEqual([14, 15, 16])
  })
  it('says how far behind the reader is, today only', () => {
    const r = planPlanReminders({ ...base, lang: 'en', plan: plan({ doneOrd: 0 }) })
    expect(r[0].body).toMatch(/2 days behind/)
    expect(r[1].body).not.toMatch(/behind/)
  })
  it('does not change while the reader moves through today’s portion (keeps the scheduler quiet)', () => {
    const b = boundaries(30)
    const a = planPlanReminders({ ...base, lang: 'en', plan: plan({ doneOrd: b[2] }) })
    const c = planPlanReminders({ ...base, lang: 'en', plan: plan({ doneOrd: b[2] + 40 }) })
    expect(a.map((x) => x.body)).toEqual(c.map((x) => x.body))
  })
  it('is empty without an active, unfinished plan', () => {
    expect(planPlanReminders({ ...base, lang: 'en', plan: null })).toEqual([])
    expect(planPlanReminders({ ...base, lang: 'en', plan: plan({ finishedAt: 'x', doneOrd: TOTAL_AYAHS }) })).toEqual([])
    expect(planPlanReminders({ ...base, lang: 'en', plan: plan({ archived: true }) })).toEqual([])
  })
  it('localises to Bangla and Arabic', () => {
    const bn = planReminderContent({ portion: { from: 0, to: 148, ayahs: 148 }, behindDays: 2 }, 'bn')
    expect(bn.title).toBe('আজকের কুরআন পাঠ')
    expect(bn.body).toContain('পারা ১')
    expect(bn.body).toContain('পিছিয়ে')
    const ar = planReminderContent({ portion: { from: 0, to: 148, ayahs: 148 }, behindDays: 0 }, 'ar')
    expect(ar.title).toBe('ورد القرآن اليوم')
    expect(ar.body).toContain('الجزء')
  })
  it('leaves room under iOS’s 64 limit next to every other reservation', () => {
    // ayah 7 + adhkar 8 + ramadan 8 + plan 7, prayers trimmed to the rest of MAX_PENDING
    const reserved = DAILY_AYAH_DAYS + 8 + 8 + PLAN_REMINDER_DAYS
    expect(reserved).toBeLessThan(MAX_PENDING) // prayers keep a real budget
    expect(MAX_PENDING).toBeLessThan(64) // prayers (MAX_PENDING - reserved) + reserved never exceed iOS's limit
  })
})
