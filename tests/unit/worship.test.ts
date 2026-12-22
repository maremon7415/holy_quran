import { describe, expect, it } from 'vitest'
import { decodeDay, encodeDay, mergeDayMarks, PRAYERS } from '@/lib/worship/codec'
import { countQada, emptyWorship, isUntouched, mergeWorship, normalizeWorship, resetWorship, setMarks, setPref, setQadaBase, toWire, type QadaKind, type WorshipData } from '@/lib/worship/state'
import { applyExcusedWire, emptyExcused, excusedDates, excusedTakesPart, excusedWire, isExcused, isSharing, mergeExcusedWire, resetExcused, setExcusedDay, setSharing } from '@/lib/worship/excused'
import { canMark, currentPrayer, openDay, worshipDay } from '@/lib/worship/day'
import { daysToFinish, estimateDays, owed, rawOwed, roughSpan } from '@/lib/worship/qada'
import { fastKinds, noFasting, shawwalCount, upcomingFasts } from '@/lib/worship/fasts'
import { consistency, kindLine, monthView, weekOf, worshipStreak } from '@/lib/worship/insights'
import { chosenDeeds, DEEDS, deedState, NO_AUTO, toggledDeed } from '@/lib/worship/deeds'
import { computeSchedule } from '@/lib/prayer/times'
import { hashData, mergeData } from '@/lib/sync/merge'

const T = (iso: string) => Date.parse(iso) / 1000
const T0 = T('2026-03-01T08:00:00Z')
const v = (s: WorshipData, d: string, f: string) => decodeDay(d, s.days[d] ?? '')[f]?.v

describe('day codec', () => {
  it('round-trips and is canonical', () => {
    const d = '2026-03-01'
    const s = encodeDay(d, { z: { v: 'y', at: T0 + 9 }, f: { v: 'o', at: T0 }, '~ab12': { v: 'y', at: T0 + 5 } })
    expect(s.split(' ')).toHaveLength(3)
    expect(decodeDay(d, s)).toEqual({ f: { v: 'o', at: T0 }, z: { v: 'y', at: T0 + 9 }, '~ab12': { v: 'y', at: T0 + 5 } })
    expect(encodeDay(d, decodeDay(d, s.split(' ').reverse().join(' ')))).toBe(s)
  })
  it('skips garbage and keeps fields it does not know', () => {
    expect(Object.keys(decodeDay('2026-03-01', 'fo1a ?? x9zz fj toolongtoken!! '))).toEqual(['f', 'x'])
  })
  it('a tie falls the same way on both devices, and a mark beats a clear', () => {
    const a = { f: { v: '-', at: T0 } }
    const b = { f: { v: 'o', at: T0 } }
    expect(mergeDayMarks(a, b)).toEqual(mergeDayMarks(b, a))
    expect(mergeDayMarks(a, b).f.v).toBe('o')
  })
  it('ten years of complete use stays small', () => {
    let s = emptyWorship()
    const days: Record<string, string> = {}
    for (let i = 0; i < 3650; i++) {
      const at = T0 + i * 86400
      const d = new Date(at * 1000).toISOString().slice(0, 10)
      days[d] = encodeDay(d, Object.fromEntries(['f', 'd', 'a', 'm', 'i', 'w', 's', 'z', 'r', 'b', 'e', 'g'].map((f, k) => [f, { v: 'o', at: at + k * 4000 }])))
    }
    s = normalizeWorship({ ...s, days })
    const bytes = JSON.stringify(toWire(s)).length
    expect(Object.keys(s.days)).toHaveLength(3650)
    expect(bytes).toBeLessThan(420_000) // of the 2 MB the server accepts for everything
  })
})

describe('merging two devices', () => {
  const base = setMarks(emptyWorship(), '2026-03-01', { f: 'o' }, T0)

  it('keeps marks made on both while offline, on the same day', () => {
    const a = setMarks(base, '2026-03-01', { d: 'j' }, T0 + 100)
    const b = setMarks(setMarks(base, '2026-03-01', { a: 'l' }, T0 + 50), '2026-02-28', { i: 'o' }, T0 + 60)
    const m = mergeWorship(a, b)
    expect(['f', 'd', 'a'].map((f) => v(m, '2026-03-01', f))).toEqual(['o', 'j', 'l'])
    expect(v(m, '2026-02-28', 'i')).toBe('o')
  })
  it('the later change of one field wins, also when it is a clear', () => {
    const a = setMarks(base, '2026-03-01', { f: null }, T0 + 200)
    const b = setMarks(base, '2026-03-01', { f: 'j' }, T0 + 100)
    expect(v(mergeWorship(a, b), '2026-03-01', 'f')).toBe('-')
    expect(v(mergeWorship(b, setMarks(a, '2026-03-01', { f: 'l' }, T0 + 300)), '2026-03-01', 'f')).toBe('l')
  })
  it('a change always beats what it replaced, even on a device whose clock runs behind', () => {
    const slow = setMarks(base, '2026-03-01', { f: 'l' }, T0 - 5000)
    expect(v(mergeWorship(base, slow), '2026-03-01', 'f')).toBe('l')
  })
  it('settings merge one by one', () => {
    const a = setPref(setPref(emptyWorship(), 'witr', true, T0), 'd:charity', true, T0 + 1)
    const b = setPref(emptyWorship(), 'witr', false, T0 + 5)
    expect(mergeWorship(a, b).prefs).toMatchObject({ witr: [false, T0 + 5], 'd:charity': [true, T0 + 1] })
  })

  it('make-up counts from both devices add up', () => {
    const s = setQadaBase(emptyWorship(), { f: 100 }, T0)
    let a = s
    let b = s
    for (let i = 0; i < 3; i++) a = countQada(a, 'aaaa', 'f', 1, T0 + 10 + i)
    for (let i = 0; i < 5; i++) b = countQada(b, 'bbbb', 'f', 1, T0 + 10 + i)
    const m = mergeWorship(a, b)
    expect(owed(m).f).toBe(92)
    // merged again with either side: nothing is counted twice
    expect(owed(mergeWorship(mergeWorship(m, a), b)).f).toBe(92)
    // undo on the other device than the one that counted
    expect(owed(mergeWorship(m, countQada(m, 'bbbb', 'f', -1, T0 + 50))).f).toBe(93)
  })
  it('setting a new number starts the count again, and an old count cannot eat into it', () => {
    const s = countQada(setQadaBase(emptyWorship(), { f: 100 }, T0), 'aaaa', 'f', 10, T0 + 5)
    const b = setQadaBase(s, { f: 40 }, T0 + 20)
    const a = countQada(s, 'aaaa', 'f', 1, T0 + 30)
    expect(owed(b).f).toBe(40)
    expect(owed(mergeWorship(a, b)).f).toBe(40)
    expect(owed(countQada(mergeWorship(a, b), 'aaaa', 'f', 2, T0 + 40)).f).toBe(38)
  })
  it('one missed prayer added to make-up on both devices counts once, and correcting the day takes it off', () => {
    const a = setMarks(emptyWorship(), '2026-03-01', { a: 'q' }, T0)
    const b = setMarks(emptyWorship(), '2026-03-01', { a: 'q' }, T0 + 9)
    const m = mergeWorship(a, b)
    expect(owed(m).a).toBe(1)
    expect(owed(setMarks(m, '2026-03-01', { a: 'l' }, T0 + 20)).a).toBe(0)
  })
  it('a number set by hand already includes the days marked before it', () => {
    const s = setQadaBase(setMarks(emptyWorship(), '2026-03-01', { a: 'q' }, T0), { a: 7 }, T0)
    expect(owed(s).a).toBe(7)
    expect(owed(setMarks(s, '2026-03-02', { a: 'q' }, T0)).a).toBe(8)
  })

  it('a reset is not undone by an old copy, but marks made after it stay', () => {
    const old = countQada(setQadaBase(setPref(base, 'witr', true, T0), { f: 9 }, T0 + 1), 'bbbb', 'f', 2, T0 + 3)
    const cleared = resetWorship(old, T0 + 10)
    const stillOffline = countQada(setMarks(old, '2026-03-01', { d: 'o' }, T0 + 8), 'bbbb', 'f', 1, T0 + 8)
    const m = mergeWorship(cleared, stillOffline)
    expect({ ...m, resetAt: 0 }).toEqual(emptyWorship())
    const after = setMarks(stillOffline, '2026-03-02', { f: 'o' }, T0 + 90)
    expect(Object.keys(mergeWorship(cleared, after).days)).toEqual(['2026-03-02'])
    // and a count still running against the number that was cleared does not turn into credit
    expect(rawOwed(mergeWorship(cleared, countQada(after, 'bbbb', 'f', 1, T0 + 95))).f).toBe(0)
  })

  it('is commutative, associative and idempotent whatever three devices did (400 random histories)', () => {
    let seed = 7
    const rnd = (n: number) => {
      seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff
      return seed % n
    }
    const pick = <X,>(a: readonly X[]) => a[rnd(a.length)]
    const dates = ['2026-02-27', '2026-02-28', '2026-03-01']
    const act = (s: WorshipData, dev: string): WorshipData => {
      const now = T0 + rnd(6) * 7 // few distinct times, so ties are common
      switch (rnd(12)) {
        case 0: return setPref(s, pick(['witr', 'pace', 'c:ab12']), pick([true, false, 'x1', 3]), now)
        case 1: return setQadaBase(s, { [pick(['f', 'a', 'z'] as QadaKind[])]: rnd(30) }, now)
        case 2:
        case 3:
        case 4: return countQada(s, dev, pick(['f', 'a', 'z'] as QadaKind[]), pick([1, 1, 2, -1]), now)
        case 5: return rnd(6) ? s : resetWorship(s, now)
        default: return setMarks(s, pick(dates), { [pick(['f', 'd', 'a', 'z', 'r'])]: pick(['o', 'j', 'q', 'm', 'u', null]) }, now)
      }
    }
    for (let round = 0; round < 400; round++) {
      let shared = emptyWorship()
      for (let i = 0; i < 6; i++) shared = act(shared, 'base')
      const [a, b, c] = ['aaaa', 'bbbb', 'cccc'].map((d) => {
        let s = shared
        for (let i = 0; i < 6; i++) s = act(s, d)
        return s
      })
      const h = (x: WorshipData) => hashData(toWire(x))
      expect(h(mergeWorship(a, b))).toBe(h(mergeWorship(b, a)))
      expect(h(mergeWorship(mergeWorship(a, b), c))).toBe(h(mergeWorship(a, mergeWorship(b, c))))
      expect(h(mergeWorship(mergeWorship(a, b), a))).toBe(h(mergeWorship(a, b)))
      expect(h(normalizeWorship(toWire(a)))).toBe(h(a)) // what a device sends is what another one stores
    }
  })
  it('repairs malformed data instead of throwing', () => {
    const bad = { days: { x: 'fo1', '2026-13-40': 'fo1', '2026-03-01': 5, '2026-03-02': 'fo1a !!' }, prefs: { witr: 1, a: [{}, 3], ok: [true, 5] }, base: { f: ['x', 1], q: [1, 1], d: [-5, 9] }, done: { dev: { f: [1] }, '$bad': {} }, resetAt: 'no' }
    expect(normalizeWorship(bad)).toEqual({ days: { '2026-03-02': 'fo1a' }, prefs: { ok: [true, 5] }, base: { d: [0, 9] }, done: {}, resetAt: 0 })
    expect(normalizeWorship(null)).toEqual(emptyWorship())
  })
  it('an unused tracker is an empty payload', () => {
    expect(isUntouched(emptyWorship())).toBe(true)
    expect(toWire(emptyWorship())).toEqual({})
    expect(mergeData('noor-worship', {}, {}, '', '')).toEqual({})
    // clearing something that was never marked leaves it unused
    expect(setMarks(emptyWorship(), '2026-03-01', { f: null }, T0)).toEqual(emptyWorship())
  })
})

describe('excused days', () => {
  const day = '2026-03-01'
  it('never leave the device by default', () => {
    const s = setExcusedDay(emptyExcused(), day, true, T0)
    expect(isExcused(s, day)).toBe(true)
    expect(excusedWire(s)).toEqual({})
    expect(excusedTakesPart(s, undefined)).toBe(false)
    expect(excusedTakesPart(s, { days: { [day]: '1abc' } })).toBe(false)
  })
  it('sync only while sharing, per day, the later change winning', () => {
    const s = setSharing(setExcusedDay(emptyExcused(), day, true, T0), true, T0 + 1)
    const other = setSharing(setExcusedDay(emptyExcused(), '2026-03-02', true, T0), true, T0 + 1)
    const m = mergeExcusedWire(excusedWire(s), excusedWire(other))
    expect(Object.keys(m.days!)).toEqual([day, '2026-03-02'])
    const removed = setExcusedDay(applyExcusedWire(s, m), day, false, T0 + 5)
    expect([...excusedDates(applyExcusedWire(other, mergeExcusedWire(m, excusedWire(removed))))]).toEqual(['2026-03-02'])
  })
  it('turning sharing off takes the cloud copy down for good, and no device loses its own days', () => {
    const a = setSharing(setExcusedDay(emptyExcused(), day, true, T0), true, T0 + 1)
    const cloud = excusedWire(a)
    const b = applyExcusedWire(setSharing(emptyExcused(), true, T0), cloud)
    expect(isExcused(b, day)).toBe(true)
    const a2 = setSharing(a, false, T0 + 50)
    expect(excusedWire(a2)).toEqual({ off: T0 + 50 })
    expect(excusedTakesPart(a2, cloud)).toBe(true)
    const wiped = mergeExcusedWire(cloud, excusedWire(a2))
    expect(wiped).toEqual({ off: T0 + 50 })
    // b still had an offline change: it must not bring the shared copy back
    const b2 = setExcusedDay(b, '2026-03-02', true, T0 + 60)
    expect(mergeExcusedWire(excusedWire(b2), wiped)).toEqual({ off: T0 + 50 })
    const b3 = applyExcusedWire(b2, wiped)
    expect(isSharing(b3)).toBe(false)
    expect(excusedDates(b3).size).toBe(2)
    expect(excusedTakesPart(a2, wiped)).toBe(false)
    // and turning it on again shares everything on that device
    expect(Object.keys(mergeExcusedWire(wiped, excusedWire(setSharing(b3, true, T0 + 70))).days!)).toHaveLength(2)
  })
  it('clearing does not come back from another device', () => {
    const a = setSharing(setExcusedDay(emptyExcused(), day, true, T0), true, T0 + 1)
    const cleared = resetExcused(a, T0 + 10)
    expect(mergeExcusedWire(excusedWire(cleared), excusedWire(a)).days).toBeUndefined()
  })
})

describe('which day a mark belongs to', () => {
  const dhaka = (now: number) => computeSchedule({ lat: 23.81, lon: 90.41, method: 'Karachi', madhab: 'hanafi', tz: 'Asia/Dhaka', days: 3, from: now - 864e5 })
  const at = (s: string) => Date.parse(`${s}+06:00`)
  const open = (now: number) => openDay(now, dhaka(now), 'Asia/Dhaka')

  it('after midnight and before Fajr the open day is still yesterday', () => {
    const now = at('2026-03-02T00:40:00')
    const d = open(now)
    expect(d.date).toBe('2026-03-01')
    expect(currentPrayer(d, now)).toEqual({ prayer: 'isha', phase: 'now' })
    expect(canMark('2026-03-01', 'isha', d, now)).toBe(true)
    // nothing of the new calendar day may be marked yet
    expect(PRAYERS.some((p) => canMark('2026-03-02', p, d, now))).toBe(false)
  })
  it('turns over exactly when Fajr begins', () => {
    const fajr = dhaka(at('2026-03-02T12:00:00')).find((x) => x.date === '2026-03-02')!.times.fajr
    expect(open(fajr - 1000).date).toBe('2026-03-01')
    expect(open(fajr).date).toBe('2026-03-02')
    expect(canMark('2026-03-02', 'fajr', open(fajr), fajr)).toBe(true)
    expect(canMark('2026-03-02', 'dhuhr', open(fajr), fajr)).toBe(false)
  })
  it('only prayers that have begun can be marked today; past days are open, future days are not', () => {
    const now = at('2026-03-01T16:45:00')
    const d = open(now)
    expect(PRAYERS.filter((p) => canMark(d.date, p, d, now))).toEqual(['fajr', 'dhuhr', 'asr'])
    expect(PRAYERS.every((p) => canMark('2026-02-20', p, d, now))).toBe(true)
    expect(canMark('2026-03-02', 'fajr', d, now)).toBe(false)
  })
  it('an Isha that itself begins after midnight still belongs to the evening before (London in June)', () => {
    const tz = 'Europe/London'
    const sched = (now: number) => computeSchedule({ lat: 51.5, lon: -0.12, method: 'MoonsightingCommittee', madhab: 'shafi', tz, days: 3, from: now - 864e5 })
    const now = Date.parse('2026-06-21T00:20:00+01:00')
    const d = openDay(now, sched(now), tz)
    expect(d.date).toBe('2026-06-20')
    expect(d.windows.isha.end).toBeGreaterThan(d.windows.isha.at)
  })
  it('without a location, or where the sun does not set, typical times stand in', () => {
    const d = openDay(new Date(2026, 2, 1, 13, 0).getTime(), null, null)
    expect(d.date).toBe('2026-03-01')
    const now = new Date(2026, 2, 1, 13, 0).getTime()
    expect(PRAYERS.filter((p) => canMark(d.date, p, d, now))).toEqual(['fajr', 'dhuhr'])
    expect(openDay(new Date(2026, 2, 1, 1, 0).getTime(), null, null).date).toBe('2026-02-28')
    const polar = worshipDay('2026-06-21', { date: '2026-06-21', friday: false, times: Object.fromEntries(['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha', 'jumuah', 'tahajjud'].map((k) => [k, NaN])) as never }, null, 'Europe/Oslo')
    expect(PRAYERS.map((p) => polar.windows[p].at).every(Number.isFinite)).toBe(true)
    expect(new Date(polar.windows.dhuhr.at).toISOString()).toBe('2026-06-21T10:00:00.000Z')
  })
})

describe('make-up counts', () => {
  it('estimates from years and months, leaving out days when prayer was not due', () => {
    expect(estimateDays({ years: 1, months: 0, excusedPerMonth: 0 })).toBe(365)
    expect(estimateDays({ years: 10, months: 6, excusedPerMonth: 0 })).toBe(3835)
    expect(estimateDays({ years: 1, months: 0, excusedPerMonth: 7 })).toBe(281)
    expect(estimateDays({ years: 0, months: 0, excusedPerMonth: 7 })).toBe(0)
  })
  it('offers a pace', () => {
    const s = setQadaBase(emptyWorship(), { f: 365, d: 365, a: 365, m: 365, i: 365, w: 365 }, T0)
    const o = owed(s)
    expect(o.prayers).toBe(2190)
    expect(daysToFinish(o, 'x1')).toBe(365)
    expect(daysToFinish(o, 'x2')).toBe(183)
    expect(owed(s, {}, false).prayers).toBe(1825)
    expect(daysToFinish(owed(s, {}, false), 'd1')).toBe(1825)
    expect([40, 400, 1825].map((d) => roughSpan(d))).toEqual([{ n: 40, unit: 'day' }, { n: 13, unit: 'month' }, { n: 5, unit: 'year' }])
  })
  it('excused Ramadan days add a fast to make up, prayers stay as they are', () => {
    const s = emptyWorship()
    expect(owed(s, { excusedRamadan: ['2026-02-20', '2026-02-21'] })).toMatchObject({ z: 2, prayers: 0 })
    // a make-up fast logged on any later day brings it down; the same day is never counted twice
    const s2 = setMarks(setMarks(s, '2026-04-02', { z: 'u' }, T0), '2026-02-20', { z: 'q' }, T0)
    expect(owed(s2, { excusedRamadan: ['2026-02-20', '2026-02-21'] }).z).toBe(1)
  })
})

describe('fasting days', () => {
  it('knows Ramadan, the days without fasting and the voluntary days', () => {
    expect(fastKinds('2026-02-18', 0)).toEqual(['ramadan'])
    expect(fastKinds('2026-02-18', 1)).not.toContain('ramadan')
    expect(noFasting('2026-03-20', 0)).toBe('eid')
    expect(fastKinds('2026-03-20', 0)).toEqual([])
    expect(noFasting('2026-05-28', 0)).toBe('tashreeq')
    expect(fastKinds('2026-05-26', 0)[0]).toBe('arafah')
    expect(fastKinds('2026-06-25', 0)).toEqual(['ashura', 'monthu'])
  })
  it('lists what is coming, soonest first', () => {
    const u = upcomingFasts('2026-03-21', 0)
    expect(u.map((x) => x.kind)).toEqual(['shawwal', 'monthu', 'white'])
    expect(u[1]).toMatchObject({ from: '2026-03-23', daysAway: 2 })
    expect(u[2]).toMatchObject({ from: '2026-04-01', to: '2026-04-03' })
  })
  it('counts the six of Shawwal', () => {
    const f = new Set(['2026-03-23', '2026-03-24', '2026-03-19'])
    expect(shawwalCount('2026-03-26', 0, (d) => f.has(d))).toBe(2)
    expect(shawwalCount('2026-03-10', 0, () => true)).toBeNull()
  })
})

describe('looking back', () => {
  const none = new Set<string>()
  const over = () => true
  const five = (s: WorshipData, d: string) => setMarks(s, d, { f: 'o', d: 'j', a: 'l', m: 'o', i: 'o' }, T0)
  const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => `2026-03-${String(from + i).padStart(2, '0')}`)

  it('excused days neither break the run nor use the grace day', () => {
    let s = emptyWorship()
    for (const d of [...range(1, 8), ...range(16, 20)]) s = five(s, d)
    expect(worshipStreak(s, none, '2026-03-20').streak).toBe(5)
    const ex = new Set(range(9, 15))
    expect(worshipStreak(s, ex, '2026-03-20')).toMatchObject({ streak: 13, forgiven: 0 })
    // one day not marked is forgiven as on the journey screen, also right beside the excused days
    const s2 = { ...s, days: Object.fromEntries(Object.entries(s.days).filter(([d]) => d !== '2026-03-08')) }
    expect(worshipStreak(s2, ex, '2026-03-20')).toMatchObject({ streak: 12, forgiven: 1 })
    // today still empty does not break it
    expect(worshipStreak(s, ex, '2026-03-21').streak).toBe(13)
  })
  it('consistency leaves out excused days and days before the log began', () => {
    let s = emptyWorship()
    for (const d of range(1, 10)) s = five(s, d)
    s = setMarks(s, '2026-03-04', { f: 'm' }, T0 + 9)
    const c = consistency(s, new Set(['2026-03-05']), '2026-03-10', over)
    expect(c[0]).toEqual({ prayer: 'fajr', prayed: 8, jamaah: 0, of: 9 })
    expect(c[1]).toMatchObject({ prayed: 9, jamaah: 9, of: 9 })
    // a prayer whose time is still running today is not held against anyone
    expect(consistency(s, none, '2026-03-11', () => false)[0].of).toBe(10)
  })
  it('lays out a month and the week of a day', () => {
    const s = five(emptyWorship(), '2026-03-02')
    const m = monthView(s, none, 2026, 3, '2026-03-05')
    expect(m).toMatchObject({ lead: 0, full: 1, prayed: 5 })
    expect(m.days[5].future).toBe(true)
    expect(weekOf('2026-03-05', '2026-03-05')).toEqual(['2026-02-27', '2026-02-28', ...range(1, 5)])
    expect(weekOf('2026-02-26', '2026-03-05').at(-1)).toBe('2026-02-26')
  })
  it('says something kind and true', () => {
    expect(kindLine(emptyWorship(), none, '2026-03-05', over)).toEqual({ id: 'start' })
    expect(kindLine(emptyWorship(), new Set(['2026-03-05']), '2026-03-05', over)).toEqual({ id: 'excused' })
    expect(kindLine(five(emptyWorship(), '2026-03-05'), none, '2026-03-05', over)).toEqual({ id: 'full' })
    let s = five(emptyWorship(), '2026-02-01')
    s = setMarks(s, '2026-03-05', { f: 'o' }, T0)
    expect(kindLine(s, none, '2026-03-05', over)).toEqual({ id: 'return' })
  })
})

describe('good deeds', () => {
  it('fills in what the app knows, and respects a tick that was removed', () => {
    const quran = DEEDS[0]
    const auto = { ...NO_AUTO, quran: new Set(['2026-03-01']) }
    expect(deedState(undefined, quran, '2026-03-01', auto)).toBe('auto')
    expect(deedState('n', quran, '2026-03-01', auto)).toBe('open')
    expect(deedState(undefined, quran, '2026-03-02', auto)).toBe('open')
    expect([toggledDeed('open', true), toggledDeed('auto', true), toggledDeed('done', true), toggledDeed('done', false)]).toEqual(['y', 'n', 'n', null])
  })
  it('lists the chosen ones and the user’s own', () => {
    let s = setPref(emptyWorship(), 'c:ab12', 'Call my mother', T0)
    s = setPref(s, 'd:quran', false, T0)
    expect(chosenDeeds(s).map((d) => d.field)).toEqual(['b', 'e', 'g', '~ab12'])
    expect(chosenDeeds(setPref(s, 'c:ab12', '', T0 + 1)).map((d) => d.field)).toEqual(['b', 'e', 'g'])
  })
})
