import { describe, it, expect } from 'vitest'
import { countdown, dayDiff, eventDayMap, eventEndMs, eventStartMs, hijriMonthLength, monthCells, nextEvent, parseDigits, SAUDI, shiftMonth, toGregorian, toHijri } from '../../mobile/src/features/events/logic'
import { occurrencesInYear } from '../../lib/events/calendar'
import { ymdKey } from '../../lib/places/dates'

const DHAKA = { shift: 1, tz: 'Asia/Dhaka' } as const

describe('events logic', () => {
  it('finds the next event and flags ongoing ones', () => {
    const today = { y: 2026, m: 12, d: 20 }
    const now = Date.parse('2026-12-20T09:00:00Z')
    const n = nextEvent(now, today, SAUDI)!
    expect(n.startMs).toBeGreaterThan(now - 864e5 * 5)
    expect(eventEndMs(n.occ, SAUDI)).toBeGreaterThan(now)
    // pick a moment inside Eid al-Adha 2027 and expect it ongoing
    const eid = occurrencesInYear('eid-al-adha', 2027)[0]
    const mid = eventStartMs(eid, SAUDI) + 3600e3
    const during = nextEvent(mid, eid.primary.saudi, SAUDI)!
    expect(during.occ.slug).toBe('eid-al-adha')
    expect(during.ongoing).toBe(true)
  })
  it('bangladesh events start a day after saudi', () => {
    const o = occurrencesInYear('eid-al-fitr', 2027)[0]
    expect(eventStartMs(o, DHAKA) - eventStartMs(o, SAUDI)).toBe(3 * 3600e3 * -1 + 864e5)
  })
  it('begins Laylatul Qadr on the evening the night begins, not a day before', () => {
    const o = occurrencesInYear('laylatul-qadr', 2027)[0]
    expect(eventStartMs(o, SAUDI)).toBe(Date.UTC(o.start.y, o.start.m - 1, o.start.d, 15)) // 18:00 in Riyadh
  })
  it('counts to midnight in a zone that changes its clocks', () => {
    const o = occurrencesInYear('eid-al-fitr', 2025)[0] // 30 March 2025, the day London springs forward
    expect(eventStartMs(o, { shift: 0, tz: 'Europe/London' })).toBe(Date.UTC(2025, 2, 30, 0))
    expect(eventEndMs(o, { shift: 0, tz: 'Europe/London' })).toBe(Date.UTC(2025, 2, 30, 23))
  })
  it('keeps an event of a later-sighting reader until their own last day is over', () => {
    const eid = occurrencesInYear('eid-al-fitr', 2026)[0] // Umm al-Qura 20 March
    const noon = Date.UTC(2026, 2, 21, 6) // 21 March 12:00 in Dhaka
    expect(nextEvent(noon, { y: 2026, m: 3, d: 21 }, DHAKA)).toMatchObject({ occ: { slug: eid.slug }, ongoing: true })
    expect(nextEvent(noon, { y: 2026, m: 3, d: 21 }, SAUDI)!.occ.slug).not.toBe('eid-al-fitr')
    // and with two days, still found although the shared timeline already counts it as over
    expect(nextEvent(noon + 864e5, { y: 2026, m: 3, d: 22 }, { shift: 2, tz: 'Asia/Dhaka' })).toMatchObject({ occ: { slug: 'eid-al-fitr' }, ongoing: true })
  })
  it('splits a countdown', () => {
    expect(countdown(((2 * 24 + 3) * 3600 + 4 * 60 + 5) * 1000)).toEqual({ days: 2, hours: 3, minutes: 4, seconds: 5 })
    expect(countdown(-5)).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 0 })
  })
  it('counts day differences and lays out months', () => {
    expect(dayDiff({ y: 2026, m: 12, d: 31 }, { y: 2027, m: 1, d: 2 })).toBe(2)
    const m = monthCells(2026, 2)
    expect(m.days).toHaveLength(28)
    expect(m.lead).toBe(0) // 1 Feb 2026 is a Sunday
    expect(shiftMonth({ y: 2026, m: 12 }, 1)).toEqual({ y: 2027, m: 1 })
    expect(shiftMonth({ y: 2026, m: 1 }, -1)).toEqual({ y: 2025, m: 12 })
  })
  it('marks event days by the reader offset', () => {
    const o = occurrencesInYear('eid-al-adha', 2027)[0]
    expect(eventDayMap([2027], 0).get(ymdKey(o.primary.saudi))?.some((e) => e.slug === 'eid-al-adha')).toBe(true)
    expect(eventDayMap([2027], 1).get(ymdKey(o.primary.bangladesh))?.some((e) => e.slug === 'eid-al-adha')).toBe(true)
  })
})

describe('converter', () => {
  it('parses Latin, Bangla and Arabic-Indic digits', () => {
    expect([parseDigits('2026'), parseDigits('২০২৬'), parseDigits('٢٠٢٦'), parseDigits(''), parseDigits('12a')]).toEqual([2026, 2026, 2026, null, null])
  })
  it('converts Gregorian to Hijri and back', () => {
    const h = toHijri({ y: 2025, m: 3, d: 1 })
    expect(h.ok && h.value).toEqual({ y: 1446, m: 9, d: 1 })
    const g = toGregorian({ y: 1446, m: 9, d: 1 })
    expect(g.ok && g.value).toEqual({ y: 2025, m: 3, d: 1 })
  })
  it('rejects bad input', () => {
    expect(toHijri({ y: 2026, m: 2, d: 30 })).toEqual({ ok: false, reason: 'invalid' })
    expect(toHijri({ y: 1500, m: 1, d: 1 })).toEqual({ ok: false, reason: 'range' })
    expect(toHijri({ y: null, m: 1, d: 1 })).toEqual({ ok: false, reason: 'incomplete' })
    expect(toGregorian({ y: 1446, m: 13, d: 1 })).toEqual({ ok: false, reason: 'invalid' })
    expect(toGregorian({ y: 1000, m: 1, d: 1 })).toEqual({ ok: false, reason: 'range' })
  })
  it('knows a 29 or 30 day month and rejects the missing day', () => {
    const len = hijriMonthLength(1446, 9)
    expect([29, 30]).toContain(len)
    if (len === 29) expect(toGregorian({ y: 1446, m: 9, d: 30 }).ok).toBe(false)
  })
})
