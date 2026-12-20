import { describe, expect, it, vi } from 'vitest'
import {
  JUZ_START_ORD, TOTAL_AYAHS, TOTAL_PAGES, advanceFromReading, boundaries, clampDays, daysUntilDate, isWholeJuz, juzSpan, newPlan, normalizePlan,
  ordToAyah, pageStartOrds, planCalendar, planStatus, portionForDay, schedule, snapToPage, splitRange, startAyah, ayahOrdinal, addDays, dayDiff,
  type Plan,
} from '@/lib/plans'
import { mergeData } from '@/lib/sync/merge'
import { collectionItems, hasCollections } from '@/lib/sync/tombstones'
import { chapters } from '@/lib/quran/chapters'

const plan = (over: Partial<Plan> = {}): Plan => ({ id: 'p', preset: 'd30', start: '2026-03-01', days: 30, doneOrd: 0, log: {}, createdAt: '2026-03-01T00:00:00.000Z', finishedAt: null, ...over })

describe('ordinals', () => {
  it('juz table matches the data file', async () => {
    const juzs = (await import('../../data/quran/juzs.json')).default as { first: number }[]
    expect(JUZ_START_ORD.slice(0, 30)).toEqual(juzs.map((j) => j.first - 1))
    expect(JUZ_START_ORD[30]).toBe(TOTAL_AYAHS)
  })
  it('ordToAyah round-trips every ayah', () => {
    for (const c of chapters) for (const a of [1, c.versesCount]) expect(ordToAyah(ayahOrdinal(c.id, a))).toEqual([c.id, a])
    expect(ordToAyah(-5)).toEqual([1, 1])
    expect(ordToAyah(99999)).toEqual([114, 6])
  })
  it('page starts are increasing and snap lands on one', () => {
    const ps = pageStartOrds()
    expect(ps).toHaveLength(TOTAL_PAGES + 1)
    for (let i = 1; i < ps.length; i++) expect(ps[i]).toBeGreaterThan(ps[i - 1])
    expect(ps).toContain(snapToPage(1234))
    expect(snapToPage(TOTAL_AYAHS)).toBe(TOTAL_AYAHS)
  })
})

describe('schedule', () => {
  it.each([1, 2, 3, 7, 15, 29, 30, 31, 60, 90, 365, 604, 605, 730])('%i days: contiguous, non-empty, covers the whole Quran', (n) => {
    const b = boundaries(n)
    expect(b).toHaveLength(n + 1)
    expect(b[0]).toBe(0)
    expect(b[n]).toBe(TOTAL_AYAHS)
    for (let i = 1; i < b.length; i++) expect(b[i]).toBeGreaterThan(b[i - 1])
  })
  it('30 days is one juz a day, 15 days two', () => {
    const s30 = schedule(30)
    expect(s30.every(isWholeJuz)).toBe(true)
    expect(s30.map((p) => juzSpan(p)[0])).toEqual(Array.from({ length: 30 }, (_, i) => i + 1))
    const s15 = schedule(15)
    expect(juzSpan(s15[0])).toEqual([1, 2])
    expect(juzSpan(s15[14])).toEqual([29, 30])
  })
  it('the 7-day plan gives every day about the same number of pages', () => {
    const ps = pageStartOrds()
    for (const p of schedule(7)) {
      const pages = ps.indexOf(p.to) - ps.indexOf(p.from)
      expect(Math.abs(pages - TOTAL_PAGES / 7)).toBeLessThanOrEqual(3)
    }
  })
  it('long plans cut on pages up to 604 days and by ayah beyond', () => {
    const ps = new Set(pageStartOrds())
    expect(boundaries(365).every((o) => ps.has(o) || JUZ_START_ORD.includes(o))).toBe(true)
    expect(boundaries(700).every((o) => ps.has(o))).toBe(false)
  })
  it('clamps days and handles custom end dates', () => {
    expect(clampDays(0)).toBe(1)
    expect(clampDays(99999)).toBe(730)
    expect(clampDays(NaN)).toBe(1)
    expect(daysUntilDate('2026-03-30', '2026-03-01')).toBe(30)
    expect(daysUntilDate('2026-02-01', '2026-03-01')).toBe(1)
  })
  it('splitRange balances and never produces empty parts', () => {
    const parts = splitRange(1000, 1010, 20)
    expect(parts).toHaveLength(10)
    expect(parts.every((p) => p.ayahs === 1)).toBe(true)
    const r = splitRange(500, 5000, 6)
    expect(r[0].from).toBe(500)
    expect(r[5].to).toBe(5000)
    expect(r.reduce((n, p) => n + p.ayahs, 0)).toBe(4500)
  })
  it('date helpers cross month ends', () => {
    expect(addDays('2026-02-27', 3)).toBe('2026-03-02')
    expect(dayDiff('2026-02-27', '2026-03-02')).toBe(3)
  })
})

describe('planStatus', () => {
  it('day 1 on track: portion is the whole first part', () => {
    const s = planStatus(plan(), '2026-03-01')
    expect(s.dayIndex).toBe(0)
    expect(s.portion).toEqual(s.nominal)
    expect(s.behindDays).toBe(0)
    expect(s.rebalanced).toBe(false)
    expect(startAyah(s, 0)).toEqual([1, 1])
  })
  it('resumes mid-portion where the reader stopped', () => {
    const b = boundaries(30)
    const s = planStatus(plan({ doneOrd: 50 }), '2026-03-01')
    expect(s.portion).toMatchObject({ from: 50, to: b[1] })
    expect(startAyah(s, 50)).toEqual(ordToAyah(50))
  })
  it('done today → no portion, ahead counted', () => {
    const b = boundaries(30)
    const s = planStatus(plan({ doneOrd: b[3] }), '2026-03-01')
    expect(s.doneToday).toBe(true)
    expect(s.portion).toBeNull()
    expect(s.aheadDays).toBe(2)
  })
  it('behind: counts days, re-balances the remainder over the days left', () => {
    const b = boundaries(30)
    const s = planStatus(plan({ doneOrd: b[2] }), '2026-03-06') // day index 5, only 2 days read
    expect(s.dayIndex).toBe(5)
    expect(s.behindDays).toBe(3)
    expect(s.behindAyahs).toBe(b[5] - b[2])
    expect(s.rebalanced).toBe(true)
    expect(s.remainingDays).toBe(25)
    expect(s.portion!.from).toBe(b[2])
    // 25 days to read the remaining ~4.4k ayahs: portion is larger than a nominal day but finite
    expect(s.portion!.ayahs).toBeGreaterThan(s.nominal.ayahs * 0.5)
    const sum = splitRange(b[2], TOTAL_AYAHS, 25).reduce((n, p) => n + p.ayahs, 0)
    expect(sum).toBe(TOTAL_AYAHS - b[2])
  })
  it('a partly read missed day still reports one day behind', () => {
    const b = boundaries(30)
    const s = planStatus(plan({ doneOrd: b[1] + 5 }), '2026-03-03')
    expect(s.behindDays).toBe(1)
  })
  it('overdue offers an extension at the original pace', () => {
    const s = planStatus(plan({ doneOrd: 3000 }), '2026-04-15')
    expect(s.overdue).toBe(true)
    expect(s.remainingDays).toBe(0)
    expect(s.portion!.from).toBe(3000)
    expect(s.extendBy).toBeGreaterThanOrEqual(Math.ceil((TOTAL_AYAHS - 3000) / Math.ceil(TOTAL_AYAHS / 30)))
  })
  it('finished and not-yet-started', () => {
    const f = planStatus(plan({ doneOrd: TOTAL_AYAHS }), '2026-03-09')
    expect(f).toMatchObject({ finished: true, doneToday: true, portion: null, percent: 100, behindDays: 0, overdue: false })
    const n = planStatus(plan(), '2026-02-20')
    expect(n.notStarted).toBe(true)
    expect(n.dayIndex).toBe(0)
    expect(n.doneToday).toBe(false)
    expect(n.behindDays).toBe(0)
  })
  it('percent and clamps garbage progress', () => {
    expect(planStatus(plan({ doneOrd: TOTAL_AYAHS / 2 }), '2026-03-01').percent).toBe(50)
    expect(planStatus(plan({ doneOrd: -5 }), '2026-03-01').remainingAyahs).toBe(TOTAL_AYAHS)
  })
  it('one-day plan', () => {
    const s = planStatus(plan({ days: 1 }), '2026-03-01')
    expect(s.portion).toMatchObject({ from: 0, to: TOTAL_AYAHS })
  })
})

describe('planCalendar / portionForDay', () => {
  const b = boundaries(30)
  it('marks done, partial, today, missed and future days', () => {
    const cal = planCalendar(plan({ doneOrd: b[2] + 3 }), '2026-03-05') // day 4 is today
    expect(cal).toHaveLength(30)
    expect(cal.map((d) => d.state).slice(0, 7)).toEqual(['done', 'done', 'partial', 'missed', 'today', 'future', 'future'])
    expect(cal[0].date).toBe('2026-03-01')
    expect(cal[29].date).toBe('2026-03-30')
  })
  it('portionForDay: today real, later nominal, none after the end or when read', () => {
    const p = plan({ doneOrd: 10 })
    expect(portionForDay(p, '2026-03-01', 0)).toMatchObject({ from: 10, to: b[1] })
    expect(portionForDay(p, '2026-03-01', 2)).toMatchObject({ from: b[2], to: b[3] })
    expect(portionForDay(p, '2026-03-30', 1)).toBeNull()
    expect(portionForDay(plan({ doneOrd: b[5] }), '2026-03-01', 2)).toBeNull()
    expect(portionForDay(plan({ doneOrd: TOTAL_AYAHS }), '2026-03-01', 0)).toBeNull()
  })
})

describe('advanceFromReading', () => {
  const t = (d: string) => new Date(`${d}T10:00:00`).toISOString()
  const since = new Date('2026-03-01T00:00:00').getTime()
  const rv = (s: number, a: number, d = '2026-03-02') => ({ surahNumber: s, ayahNumber: a, timestamp: t(d) })
  it('advances across a contiguous run of read ayahs, stops at the first gap', () => {
    const snap = { readVerses: [rv(1, 1), rv(1, 2), rv(1, 3), rv(1, 5)], readingProgress: {} }
    expect(advanceFromReading(0, since, snap)).toBe(3)
  })
  it('ignores reading from before the plan started and never goes backwards', () => {
    expect(advanceFromReading(0, since, { readVerses: [rv(1, 1, '2026-02-01')], readingProgress: {} })).toBe(0)
    expect(advanceFromReading(100, since, { readVerses: [rv(1, 1)], readingProgress: {} })).toBe(100)
  })
  it('crosses surah boundaries', () => {
    const last = chapters[0].versesCount
    const read = Array.from({ length: last }, (_, i) => rv(1, i + 1)).concat([rv(2, 1)])
    expect(advanceFromReading(0, since, { readVerses: read, readingProgress: {} })).toBe(last + 1)
  })
  it('counts a surah completed since the start', () => {
    const snap = { readVerses: [], readingProgress: { 1: { completed: true, completedAt: t('2026-03-02'), lastAyahRead: 7, updatedAt: t('2026-03-02') } } }
    expect(advanceFromReading(0, since, snap)).toBe(7)
  })
  it('follows the resume point only when it continues from where the plan stands', () => {
    const near = { readVerses: [], readingProgress: { 2: { lastAyahRead: 20, updatedAt: t('2026-03-02') } } } // ordinal 26, plan at 7
    expect(advanceFromReading(7, since, near)).toBe(26)
    const jump = { readVerses: [], readingProgress: { 2: { lastAyahRead: 255, updatedAt: t('2026-03-02') } } }
    expect(advanceFromReading(7, since, jump)).toBe(7)
    const stale = { readVerses: [], readingProgress: { 2: { lastAyahRead: 20, updatedAt: t('2026-02-02') } } }
    expect(advanceFromReading(7, since, stale)).toBe(7)
  })
  it('tolerates junk entries', () => {
    const snap = { readVerses: [{ surahNumber: 999, ayahNumber: 1, timestamp: t('2026-03-02') }, { surahNumber: 1, ayahNumber: 99, timestamp: 'x' }], readingProgress: { 500: { lastAyahRead: 1, updatedAt: t('2026-03-02') } } }
    expect(advanceFromReading(0, since, snap)).toBe(0)
  })
  it('finishes at the very end', () => {
    expect(advanceFromReading(TOTAL_AYAHS - 1, since, { readVerses: [rv(114, 6)], readingProgress: {} })).toBe(TOTAL_AYAHS)
  })
})

describe('normalizePlan (backwards compatibility)', () => {
  it('fills defaults for old / partial data and rejects non-plans', () => {
    expect(normalizePlan(null, '2026-01-01')).toBeNull()
    expect(normalizePlan({ doneOrd: 5 }, '2026-01-01')).toBeNull()
    const p = normalizePlan({ id: 'a' }, '2026-01-01')!
    expect(p).toMatchObject({ id: 'a', preset: 'custom', start: '2026-01-01', days: 30, doneOrd: 0, finishedAt: null })
  })
  it('clamps bad numbers and drops bad log keys', () => {
    const p = normalizePlan({ id: 'a', doneOrd: 99999, days: -4, log: { '2026-01-01': 5, nope: 3, '2026-01-02': 'x' } }, '2026-01-01')!
    expect(p.doneOrd).toBe(TOTAL_AYAHS)
    expect(p.days).toBe(1)
    expect(p.log['2026-01-01']).toBe(5)
    expect(Object.keys(p.log).sort()).toEqual(['2026-01-01', '2026-01-02'])
    expect(p.finishedAt).not.toBeNull()
  })
  it('newPlan builds each preset', () => {
    const base = { id: 'x', today: '2026-03-01', nowIso: '2026-03-01T00:00:00.000Z' }
    expect(newPlan({ ...base, preset: 'd7' }).days).toBe(7)
    expect(newPlan({ ...base, preset: 'd365' }).days).toBe(365)
    expect(newPlan({ ...base, preset: 'custom', endDate: '2026-03-20' })).toMatchObject({ days: 20, endDate: '2026-03-20' })
    expect(newPlan({ ...base, preset: 'd30', start: '2026-03-10' }).start).toBe('2026-03-10')
  })
})

describe('sync merge of noor-plans', () => {
  const T1 = '2026-03-01T10:00:00.000Z'
  const T2 = '2026-03-02T10:00:00.000Z'
  it('keeps the furthest progress, unions logs, never shortens an extension', () => {
    const a = { plans: [plan({ doneOrd: 100, days: 30, log: { '2026-03-01': 100 } })], activeId: 'p' }
    const b = { plans: [plan({ doneOrd: 400, days: 40, log: { '2026-03-02': 400 } }), plan({ id: 'q', doneOrd: 5 })], activeId: 'q' }
    const m = mergeData('noor-plans', a, b, T1, T2) as { plans: Plan[]; activeId: string }
    const p = m.plans.find((x) => x.id === 'p')!
    expect(p.doneOrd).toBe(400)
    expect(p.days).toBe(40)
    expect(p.log).toEqual({ '2026-03-01': 100, '2026-03-02': 400 })
    expect(m.plans).toHaveLength(2)
    expect(m.activeId).toBe('q')
  })
  it('archived and finished on either side stick; a dangling activeId is cleared', () => {
    const a = { plans: [plan({ archived: true })], activeId: null }
    const b = { plans: [plan({ finishedAt: '2026-03-09T00:00:00.000Z' })], activeId: 'gone' }
    const m = mergeData('noor-plans', a, b, T1, T2) as { plans: Plan[]; activeId: string | null }
    expect(m.plans[0].archived).toBe(true)
    expect(m.plans[0].finishedAt).toBe('2026-03-09T00:00:00.000Z')
    expect(m.activeId).toBeNull()
  })
  it('archived resolves last-write-wins on flagAt: a restore on one device is not undone by an older archive', () => {
    const a = { plans: [plan({ archived: true, flagAt: '2026-03-03T00:00:00.000Z' })], activeId: null }
    const b = { plans: [plan({ flagAt: '2026-03-04T00:00:00.000Z' })], activeId: 'p' }
    for (const m of [mergeData('noor-plans', a, b, T2, T1), mergeData('noor-plans', b, a, T1, T2)] as { plans: Plan[]; activeId: string | null }[]) {
      expect(m.plans[0].archived).toBeUndefined()
      expect(m.plans[0].flagAt).toBe('2026-03-04T00:00:00.000Z')
      expect(m.activeId).toBe('p')
    }
  })
  it('the newer side archived its active plan (activeId null): the older side\'s activeId does not bring it back', () => {
    const a = { plans: [plan({ archived: true, flagAt: '2026-03-02T09:00:00.000Z' })], activeId: null }
    const b = { plans: [plan()], activeId: 'p' }
    const m = mergeData('noor-plans', a, b, T2, T1) as { plans: Plan[]; activeId: string | null }
    expect(m.plans[0].archived).toBe(true)
    expect(m.activeId).toBeNull()
  })
  it('an explicit position set ("I\'m at…", backwards) wins over furthest when newer; otherwise furthest wins', () => {
    const set = plan({ doneOrd: 50, positionSetAt: '2026-03-05T00:00:00.000Z', log: { '2026-03-05': 50 } })
    const auto = plan({ doneOrd: 900, log: { '2026-03-04': 900, '2026-03-05': 900 } })
    for (const m of [mergeData('noor-plans', { plans: [set] }, { plans: [auto] }, T1, T2), mergeData('noor-plans', { plans: [auto] }, { plans: [set] }, T2, T1)] as { plans: Plan[] }[]) {
      expect(m.plans[0].doneOrd).toBe(50)
      expect(m.plans[0].log['2026-03-05']).toBe(50)
    }
    const older = plan({ doneOrd: 50, positionSetAt: '2026-03-01T00:00:00.000Z' })
    const newer = plan({ doneOrd: 300, positionSetAt: '2026-03-06T00:00:00.000Z' })
    expect((mergeData('noor-plans', { plans: [older] }, { plans: [newer] }, T2, T1) as { plans: Plan[] }).plans[0].doneOrd).toBe(300)
  })
  it('malformed remote plans are validated (repaired or dropped)', () => {
    const m = mergeData('noor-plans', { plans: [plan()] }, { plans: [{ id: 'p', doneOrd: 99999, days: 'x', log: { bad: 1, '2026-03-02': -4 } }, null, { nope: 1 }] }, T1, T2) as { plans: Plan[] }
    expect(m.plans).toHaveLength(1)
    expect(m.plans[0].doneOrd).toBe(TOTAL_AYAHS)
    expect(m.plans[0].log).toEqual({ '2026-03-02': 0 })
  })
  it('plans carry per-item tombstones, so a deleted plan is not resurrected by the other device', () => {
    expect(hasCollections('noor-plans')).toBe(true)
    expect([...collectionItems('noor-plans', { plans: [plan({ id: 'a' }), plan({ id: 'b' })] }).keys()].sort()).toEqual(['plans/a', 'plans/b'])
  })
  it('an old payload without plans merges cleanly', () => {
    const m = mergeData('noor-plans', {}, { plans: [plan()], activeId: 'p' }, T1, T2) as { plans: Plan[] }
    expect(m.plans).toHaveLength(1)
  })
})

describe('usePlans store', () => {
  it('creates, auto-advances, checks off, extends and persists defensively', async () => {
    const mem = new Map<string, string>()
    const ls = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) }
    vi.resetModules()
    vi.stubGlobal('localStorage', ls)
    vi.stubGlobal('window', { localStorage: ls })
    const { usePlans, selectActivePlan } = await import('@/lib/stores/plans')
    const id = usePlans.getState().create({ preset: 'd30' })
    expect(selectActivePlan(usePlans.getState())?.id).toBe(id)
    const first = usePlans.getState().create({ preset: 'd7' })
    expect(usePlans.getState().plans.find((p) => p.id === id)?.archived).toBe(true)
    const now = new Date().toISOString()
    usePlans.getState().syncReading({ readVerses: [{ surahNumber: 1, ayahNumber: 1, timestamp: now }, { surahNumber: 1, ayahNumber: 2, timestamp: now }], readingProgress: {} })
    expect(usePlans.getState().plans.find((p) => p.id === first)?.doneOrd).toBe(2)
    expect(usePlans.getState().plans.find((p) => p.id === id)?.doneOrd).toBe(0) // archived plans are left alone
    usePlans.getState().checkOff(first, 500)
    usePlans.getState().checkOff(first, 100) // never lowers
    expect(usePlans.getState().plans.find((p) => p.id === first)?.doneOrd).toBe(500)
    usePlans.getState().extend(first, 3)
    expect(usePlans.getState().plans.find((p) => p.id === first)?.days).toBe(10)
    usePlans.getState().checkOff(first, TOTAL_AYAHS)
    expect(usePlans.getState().plans.find((p) => p.id === first)?.finishedAt).toBeTruthy()
    // a rehydrate from storage that holds junk must not crash or invent plans
    mem.set('noor-plans', JSON.stringify({ state: { plans: [{ id: 'z', doneOrd: 'bad' }, 5, null], activeId: 'nope' }, version: 1 }))
    await usePlans.persist.rehydrate()
    expect(usePlans.getState().plans.map((p) => p.id)).toEqual(['z'])
    expect(usePlans.getState().activeId).toBeNull()
    expect(typeof usePlans.getState().create).toBe('function')
    vi.unstubAllGlobals()
  })
})
