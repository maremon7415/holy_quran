import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { addDays, ymdKey, type Ymd } from '@/lib/places/dates'
import { gregorianOf, hijriOf } from '@/lib/places/hijri'
import { countryMoonShift, localGregorian, localHijri, MOON_SETTINGS, resolveMoonShift, toMoonSetting, zoneMoonShift, type MoonShift } from '@/lib/places/moon'
import { BD_OFFSET_DAYS, localRange, localTimeline, occurrencesInYear } from '@/lib/events/calendar'
import { dayParts } from '@/lib/prayer/times'
import { adoptRamadanShift, emptyWorship, isUntouched, setPref, toWire, usesTracker } from '@/lib/worship/state'

const ymd = (s: string): Ymd => { const [y, m, d] = s.split('-').map(Number); return { y, m, d } }
const SHIFTS: MoonShift[] = [-1, 0, 1, 2]

describe('which offset', () => {
  it('takes the choice, else what is usual there, else Umm al-Qura', () => {
    expect(resolveMoonShift('auto', 'Asia/Dhaka')).toBe(1)
    expect(resolveMoonShift(undefined, 'Asia/Calcutta')).toBe(1)
    expect(resolveMoonShift(0, 'Asia/Dhaka')).toBe(0)
    expect(resolveMoonShift(-1, 'Asia/Dhaka')).toBe(-1)
    expect(resolveMoonShift(2, 'Europe/London')).toBe(2)
    for (const tz of ['Europe/London', 'Asia/Riyadh', 'Asia/Jakarta', 'Asia/Muscat', 'toString', null, undefined]) expect(resolveMoonShift('auto', tz)).toBe(0)
  })
  it('gives a country and its time zone the same default', () => {
    for (const [cc, tz] of [['BD', 'Asia/Dhaka'], ['IN', 'Asia/Kolkata'], ['PK', 'Asia/Karachi'], ['LK', 'Asia/Colombo'], ['NP', 'Asia/Kathmandu'], ['MA', 'Africa/Casablanca'], ['SA', 'Asia/Riyadh'], ['GB', 'Europe/London']]) expect(zoneMoonShift(tz)).toBe(countryMoonShift(cc))
    expect(countryMoonShift(null)).toBe(0)
    expect(BD_OFFSET_DAYS).toBe(1)
  })
  it('reads an unknown stored value as automatic', () => {
    for (const v of [undefined, null, '1', 3, true, 'moon', NaN]) expect(toMoonSetting(v)).toBe('auto')
    for (const v of MOON_SETTINGS) expect(toMoonSetting(v)).toBe(v)
  })
})

describe('month boundaries', () => {
  it('shows the 29th or 30th, whichever the month has, on the day before the local 1st', () => {
    for (let y = 1444; y <= 1450; y++)
      for (let m = 1; m <= 12; m++)
        for (const s of SHIFTS) {
          const first = localGregorian(y, m, 1, s)!
          const before = localHijri(addDays(first, -1), s)
          const [py, pm] = m === 1 ? [y - 1, 12] : [y, m - 1]
          expect(localHijri(first, s)).toEqual({ y, m, d: 1 })
          expect(before).toEqual({ y: py, m: pm, d: gregorianOf(py, pm, 30) ? 30 : 29 })
        }
  })
  it('never skips or repeats a day, and converts back', () => {
    for (const s of SHIFTS) {
      let g = ymd('2025-01-01')
      let prev = localHijri(addDays(g, -1), s)
      for (let i = 0; i < 800; i++, g = addDays(g, 1)) {
        const h = localHijri(g, s)
        expect(h.d === prev.d + 1 ? h.m === prev.m : h.d === 1 && prev.d >= 29 && h.m === (prev.m % 12) + 1).toBe(true)
        expect(localGregorian(h.y, h.m, h.d, s)).toEqual(g)
        prev = h
      }
    }
  })
  it('has no 30th in a 29-day month', () => {
    const m = [...Array(12)].findIndex((_, i) => !gregorianOf(1447, i + 1, 30)) + 1
    for (const s of SHIFTS) expect(localGregorian(1447, m, 30, s)).toBeNull()
  })
  it('agrees with what was announced', () => {
    // 1 Ramadan and 1 Shawwal 1447: Saudi Arabia 18 Feb / 20 March, Bangladesh and India 19 Feb / 21 March 2026
    expect([localGregorian(1447, 9, 1, 0), localGregorian(1447, 10, 1, 0)].map((d) => ymdKey(d!))).toEqual(['2026-02-18', '2026-03-20'])
    expect([localGregorian(1447, 9, 1, 1), localGregorian(1447, 10, 1, 1)].map((d) => ymdKey(d!))).toEqual(['2026-02-19', '2026-03-21'])
    // 1 Rabi al-Awwal 1447 in Bangladesh: 26 August 2025, two days later
    expect(ymdKey(localGregorian(1447, 3, 1, 2)!)).toBe('2025-08-26')
  })
  it('changes at local midnight', () => {
    const at = Date.UTC(2026, 1, 18, 18) // 19 Feb 00:00 in Dhaka, 18 Feb 21:00 in Makkah
    expect(localHijri(dayParts(at - 1, 'Asia/Dhaka'), 1)).toEqual({ y: 1447, m: 8, d: gregorianOf(1447, 8, 30) ? 30 : 29 })
    expect(localHijri(dayParts(at, 'Asia/Dhaka'), 1)).toEqual({ y: 1447, m: 9, d: 1 })
    expect(localHijri(dayParts(at, 'Asia/Riyadh'), 0)).toEqual({ y: 1447, m: 9, d: 1 })
    expect(hijriOf(dayParts(at, 'Asia/Dhaka'))).toEqual({ y: 1447, m: 9, d: 2 })
  })
})

describe('upcoming events', () => {
  it('keeps an event through its last local day and drops it the day after', () => {
    const eid = occurrencesInYear('eid-al-fitr', 2026)[0]
    const has = (d: Ymd, s: MoonShift) => localTimeline(d, s).some((o) => o.slug === 'eid-al-fitr' && ymdKey(o.start) === ymdKey(eid.start))
    for (const s of SHIFTS) {
      const { end } = localRange(eid, s)
      expect(has(end, s)).toBe(true)
      expect(has(addDays(end, 1), s)).toBe(false)
    }
  })
})

describe('the stored setting', () => {
  it('moves the old Ramadan switch without overruling a dated choice', () => {
    const fresh = adoptRamadanShift(emptyWorship())
    expect(fresh.prefs.moon).toEqual([1, 1])
    for (const v of [1, 2, -1, 'auto'] as const) { const s = setPref(emptyWorship(), 'moon', v, 500); expect(adoptRamadanShift(s)).toBe(s) }
    expect(adoptRamadanShift(setPref(emptyWorship(), 'moon', 0, 500)).prefs.moon[0]).toBe(1)
  })
  it('is not tracking, and an untouched log stays empty on the wire', () => {
    expect(toWire(emptyWorship())).toEqual({})
    const s = setPref(emptyWorship(), 'moon', 1, 500)
    expect([isUntouched(s), usesTracker(s)]).toEqual([false, false])
    expect(usesTracker(setPref(s, 'other', true, 500))).toBe(true)
  })
})

describe('stores', () => {
  const mem = new Map<string, string>()
  const storage = { get length() { return mem.size }, key: (i: number) => [...mem.keys()][i] ?? null, getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) }
  beforeEach(() => { mem.clear(); vi.resetModules(); vi.stubGlobal('localStorage', storage); vi.stubGlobal('window', { localStorage: storage, addEventListener() {}, removeEventListener() {} }) })
  afterEach(() => vi.unstubAllGlobals())
  const boot = async () => {
    const moon = await import('@/lib/stores/moon')
    const { useWorship } = await import('@/lib/stores/worship')
    const { usePrayerPrefs } = await import('@/lib/stores/prayer')
    return { moon, useWorship, usePrayerPrefs }
  }
  const legacy = (shift: number) => mem.set('noor-ramadan', JSON.stringify({ version: 1, state: { suhoor: { on: true, minutes: 45 }, iftar: { on: false, minutes: 0 }, shift } }))

  it('stores nothing for "automatic" until something was chosen, and follows the place', async () => {
    const { moon, useWorship, usePrayerPrefs } = await boot()
    const before = JSON.stringify(useWorship.getState())
    moon.setMoonSetting('auto')
    expect(JSON.stringify(useWorship.getState())).toBe(before)
    usePrayerPrefs.setState({ tz: 'Asia/Dhaka' })
    expect(moon.getMoonShift()).toBe(1)
    const seen = vi.fn()
    const off = moon.onMoonShift(seen)
    moon.setMoonSetting(1) // same offset: nothing to reschedule
    expect(seen).toHaveBeenCalledTimes(0)
    moon.setMoonSetting(0)
    expect(seen).toHaveBeenCalledTimes(1)
    moon.setMoonSetting('auto')
    expect([moon.getMoonShift(), seen.mock.calls.length]).toEqual([1, 2])
    off()
    moon.setMoonSetting(2)
    expect(seen).toHaveBeenCalledTimes(2)
  })
  it('clearing the worship log keeps the Hijri date', async () => {
    const { moon, useWorship, usePrayerPrefs } = await boot()
    usePrayerPrefs.setState({ tz: 'Europe/London' })
    moon.setMoonSetting(1)
    useWorship.getState().reset()
    expect(moon.getMoonShift()).toBe(1)
  })
  it('migrates the app switch once and keeps the alarms', async () => {
    legacy(1)
    let { useRamadanPrefs } = await import('../../mobile/src/features/notifications/ramadan-prefs')
    let b = await boot()
    b.usePrayerPrefs.setState({ tz: 'Europe/London' })
    expect(b.moon.getMoonShift()).toBe(1)
    expect(useRamadanPrefs.getState().suhoor).toMatchObject({ on: true, minutes: 45 })
    expect(JSON.parse(mem.get('noor-ramadan')!).state).not.toHaveProperty('shift')
    b.moon.setMoonSetting(0)
    vi.resetModules()
    ;({ useRamadanPrefs } = await import('../../mobile/src/features/notifications/ramadan-prefs'))
    b = await boot()
    expect(b.moon.getMoonShift()).toBe(0)
    expect(useRamadanPrefs.getState().suhoor.on).toBe(true)
  })
  it('treats the old default as never chosen', async () => {
    legacy(0)
    await import('../../mobile/src/features/notifications/ramadan-prefs')
    const { useWorship } = await boot()
    expect(useWorship.getState().prefs.moon).toBeUndefined()
    expect(JSON.parse(mem.get('noor-ramadan')!).state).not.toHaveProperty('shift')
  })
})
