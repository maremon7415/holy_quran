import { describe, expect, it } from 'vitest'
import s2 from '../../data/quran/surah/2.json'
import s112 from '../../data/quran/surah/112.json'
import { ADHKAR_ORDER, ADHKAR_SETS, DHIKR, adhkarFor, dhikrById } from '../../data/content/adhkar'
import { bump, complete, countOf, dayKey, defaultSet, emptyDay, progressKey, resetSet, rollover, setSummary, unbump } from '../../mobile/src/features/adhkar/progress'
import { ADHKAR_CHANNEL, ADHKAR_DAYS, DEFAULT_ADHKAR_PREFS, planAdhkarReminders } from '../../mobile/src/features/notifications/adhkar-reminders'
import { parseAppHref, hrefToRoute } from '../../mobile/src/features/native/links'

const surah: Record<number, unknown> = { 2: s2, 112: s112 }
const local = (y: number, m: number, d: number, h = 0, min = 0) => new Date(y, m, d, h, min).getTime()

describe('adhkar data', () => {
  it('every set resolves to real entries', () => {
    for (const s of ADHKAR_SETS) {
      expect(adhkarFor(s).length).toBe(ADHKAR_ORDER[s].length)
      expect(adhkarFor(s).length).toBeGreaterThan(3)
    }
    expect(new Set(DHIKR.map((d) => d.id)).size).toBe(DHIKR.length)
  })
  it('each dhikr has Arabic, both translations, a reference and a positive count', () => {
    for (const d of DHIKR) {
      expect(d.ar.length, d.id).toBeGreaterThan(5)
      expect(/[\u0600-\u06FF]/.test(d.ar), d.id).toBe(true)
      expect(d.en.length, d.id).toBeGreaterThan(5)
      expect(/[\u0980-\u09FF]/.test(d.bn), d.id).toBe(true)
      expect(d.ref.length, d.id).toBeGreaterThan(5)
      expect(Number.isInteger(d.count) && d.count > 0, d.id).toBe(true)
    }
  })
  it('keeps the well-known repetition counts', () => {
    expect(dhikrById('three-quls')!.count).toBe(3)
    expect(dhikrById('subhanallah-bihamdihi')!.count).toBe(100)
    expect(dhikrById('tasbih')!.count + dhikrById('tahmid')!.count + dhikrById('takbir')!.count).toBe(99)
    expect(dhikrById('ayat-al-kursi')!.count).toBe(1)
  })
  it('morning and evening use their own opening (asbahna / amsayna)', () => {
    expect(ADHKAR_ORDER.morning).toContain('asbahna')
    expect(ADHKAR_ORDER.morning).not.toContain('amsayna')
    expect(ADHKAR_ORDER.evening).toContain('amsayna')
    expect(ADHKAR_ORDER.evening).not.toContain('asbahna')
  })
  it('the Quran passages are exactly the corpus text (never retyped)', () => {
    const verse = (s: number, n: number): string => (surah[s] as { n: number; ar: string }[]).find((v) => v.n === n)!.ar
    expect(dhikrById('ayat-al-kursi')!.ar).toBe(verse(2, 255))
    const quls = dhikrById('three-quls')!.ar.split('\n')
    expect(quls).toHaveLength(3)
    expect(quls[0]).toBe((surah[112] as { ar: string }[]).map((v) => v.ar).join(' ').trim())
    expect(quls[0].startsWith('قُلْ')).toBe(true)
  })
})

describe('daily progress and the daily reset', () => {
  const d1 = dayKey(local(2026, 11, 20, 9))
  const d2 = dayKey(local(2026, 11, 21, 0, 1))
  const key = progressKey('morning', 'three-quls')

  it('dayKey is the local calendar day, padded', () => {
    expect(d1).toBe('2026-12-20')
    expect(dayKey(local(2027, 0, 5, 23, 59))).toBe('2027-01-05')
  })
  it('counts up to the target and no further', () => {
    let s = emptyDay(d1)
    for (let i = 0; i < 5; i++) s = bump(s, d1, key, 3)
    expect(countOf(s, d1, key)).toBe(3)
  })
  it('undo never goes below zero', () => {
    let s = bump(emptyDay(d1), d1, key, 3)
    s = unbump(unbump(s, d1, key), d1, key)
    expect(countOf(s, d1, key)).toBe(0)
  })
  it('does not mutate the previous state', () => {
    const a = emptyDay(d1)
    const b = bump(a, d1, key, 3)
    expect(a.counts).toEqual({})
    expect(b).not.toBe(a)
  })
  it('resets on a new day: yesterday’s counts are not shown and the first tap starts from one', () => {
    let s = emptyDay(d1)
    for (let i = 0; i < 3; i++) s = bump(s, d1, key, 3)
    expect(countOf(s, d1, key)).toBe(3)
    expect(countOf(s, d2, key)).toBe(0)
    expect(rollover(s, d2)).toEqual({ day: d2, counts: {} })
    const next = bump(s, d2, key, 3)
    expect(next.day).toBe(d2)
    expect(countOf(next, d2, key)).toBe(1)
    expect(unbump(s, d2, key)).toEqual({ day: d2, counts: {} })
  })
  it('the same day keeps its counts', () => {
    const s = bump(emptyDay(d1), d1, key, 3)
    expect(rollover(s, d1)).toBe(s)
  })
  it('summarises a set and detects "completed"', () => {
    let s = emptyDay(d1)
    expect(setSummary(s, d1, 'after-salah')).toMatchObject({ done: 0, total: ADHKAR_ORDER['after-salah'].length, complete: false })
    for (const d of adhkarFor('after-salah')) s = complete(s, d1, progressKey('after-salah', d.id), d.count)
    expect(setSummary(s, d1, 'after-salah')).toMatchObject({ complete: true, done: 7, total: 7 })
    // the other sets are independent, and a new day starts again
    expect(setSummary(s, d1, 'morning').done).toBe(0)
    expect(setSummary(s, d2, 'after-salah').complete).toBe(false)
  })
  it('resetSet clears only that set', () => {
    let s = complete(emptyDay(d1), d1, progressKey('morning', 'asbahna'), 1)
    s = complete(s, d1, progressKey('evening', 'amsayna'), 1)
    s = resetSet(s, d1, 'morning')
    expect(countOf(s, d1, progressKey('morning', 'asbahna'))).toBe(0)
    expect(countOf(s, d1, progressKey('evening', 'amsayna'))).toBe(1)
  })
  it('opens the morning set until early afternoon, the evening set after', () => {
    expect([2, 3, 6, 13].map(defaultSet)).toEqual(['evening', 'morning', 'morning', 'morning'])
    expect([14, 18, 23, 0].map(defaultSet)).toEqual(['evening', 'evening', 'evening', 'evening'])
  })
})

describe('adhkar reminders', () => {
  const on = { morning: { on: true, hour: 6, minute: 30 }, evening: { on: true, hour: 17, minute: 30 } }
  it('is off by default', () => {
    expect(planAdhkarReminders({ now: local(2026, 11, 20, 5), prefs: DEFAULT_ADHKAR_PREFS, lang: 'en' })).toEqual([])
  })
  it('schedules a rolling window for both slots, soonest first, within the budget', () => {
    const p = planAdhkarReminders({ now: local(2026, 11, 20, 7), prefs: on, lang: 'en' })
    expect(p).toHaveLength(2 * ADHKAR_DAYS)
    expect(p[0].fireAt).toBe(local(2026, 11, 20, 17, 30)) // today's morning slot has passed
    expect(p.every((x, i) => i === 0 || x.fireAt >= p[i - 1].fireAt)).toBe(true)
    expect(new Set(p.map((x) => x.id)).size).toBe(p.length)
    expect(p.every((x) => x.channelId === ADHKAR_CHANNEL)).toBe(true)
  })
  it('one slot only, at the user-set time, localised, opening the right set', () => {
    const p = planAdhkarReminders({ now: local(2026, 11, 20, 5), prefs: { ...on, evening: { ...on.evening, on: false }, morning: { on: true, hour: 5, minute: 45 } }, lang: 'bn' })
    expect(p).toHaveLength(ADHKAR_DAYS)
    expect(p[0].fireAt).toBe(local(2026, 11, 20, 5, 45))
    expect(p[0].title).toBe('সকালের যিকির')
    expect(p[0].url).toBe('noorquran://adhkar?set=morning')
  })
  it('deep links open the adhkar screen on the right set', () => {
    expect(parseAppHref('noorquran://adhkar?set=evening')).toBe('/adhkar?set=evening')
    expect(parseAppHref('noorquran://adhkar?set=bogus')).toBe('/adhkar')
    expect(parseAppHref('noorquran://ramadan')).toBe('/ramadan')
    expect(hrefToRoute('/adhkar?set=morning')).toEqual({ pathname: '/adhkar', params: { set: 'morning' } })
  })
})
