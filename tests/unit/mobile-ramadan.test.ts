import { describe, expect, it } from 'vitest'
import { fastProgress, isRamadan, khatmJuz, nextFastingEvent, ramadanSpan, ramadanStatus, ramadanTimetable, type RamadanDay } from '../../mobile/src/features/prayer/ramadan'
import { ALARM_LEADS, DEFAULT_RAMADAN_ALARMS, RAMADAN_ALARM_MAX, RAMADAN_CHANNEL, planRamadanAlarms } from '../../mobile/src/features/notifications/ramadan-alarms'
import { MAX_PENDING } from '../../mobile/src/features/notifications/plan'
import { ADHKAR_DAYS } from '../../mobile/src/features/notifications/adhkar-reminders'
import { DAILY_AYAH_DAYS } from '../../mobile/src/features/notifications/daily-ayah'
import { ramadanOf } from '../../lib/places/hijri'
import { addDays } from '../../lib/places/dates'

const DHAKA = { lat: 23.8103, lon: 90.4125, method: 'Karachi', madhab: 'hanafi' as const }
const r1448 = ramadanOf(1448)

describe('Ramadan date detection', () => {
  it('knows the Umm al-Qura span of Ramadan 1448 (Feb–Mar 2027)', () => {
    expect(r1448.start).toEqual({ y: 2027, m: 2, d: 8 })
    expect(r1448.days === 29 || r1448.days === 30).toBe(true)
  })
  it('isRamadan is true on every day of the span and false the day before / after', () => {
    for (let i = 0; i < r1448.days; i++) expect(isRamadan(addDays(r1448.start, i))).toBe(true)
    expect(isRamadan(addDays(r1448.start, -1))).toBe(false)
    expect(isRamadan(r1448.eid)).toBe(false)
  })
  it('counts the day of Ramadan and the days left', () => {
    const s = ramadanStatus(addDays(r1448.start, 4))
    expect(s.phase).toBe('during')
    if (s.phase === 'during') {
      expect(s.day).toBe(5)
      expect(s.daysLeft).toBe(r1448.days - 5)
      expect(s.span.hijriYear).toBe(1448)
    }
    const last = ramadanStatus(r1448.end)
    expect(last.phase === 'during' && last.day).toBe(r1448.days)
  })
  it('before Ramadan it points at the next one with a day countdown', () => {
    const s = ramadanStatus({ y: 2026, m: 12, d: 20 })
    expect(s.phase).toBe('before')
    if (s.phase === 'before') {
      expect(s.span.start).toEqual(r1448.start)
      expect(s.daysToStart).toBe(Math.round((Date.UTC(2027, 1, 8) - Date.UTC(2026, 11, 20)) / 864e5))
    }
    const eve = ramadanStatus(addDays(r1448.start, -1))
    expect(eve.phase === 'before' && eve.daysToStart).toBe(1)
  })
  it('after Eid the next Ramadan is a year away', () => {
    const s = ramadanStatus(addDays(r1448.eid, 3))
    expect(s.phase).toBe('before')
    if (s.phase === 'before') {
      expect(s.span.hijriYear).toBe(1449)
      expect(s.daysToStart).toBeGreaterThan(300)
    }
  })
  it('a moon-sighting country starts one day later, with the same length', () => {
    const sa = ramadanSpan(1448, 0)
    const bd = ramadanSpan(1448, 1)
    expect(bd.start).toEqual(addDays(sa.start, 1))
    expect(bd.end).toEqual(addDays(sa.end, 1))
    expect(bd.days).toBe(sa.days)
    // the Saudi first day is still the eve for Bangladesh
    const s = ramadanStatus(sa.start, 1)
    expect(s.phase).toBe('before')
    expect(s.phase === 'before' && s.daysToStart).toBe(1)
    const s2 = ramadanStatus(bd.start, 1)
    expect(s2.phase === 'during' && s2.day).toBe(1)
    // and Saudi's Eid (1 Shawwal) is still the last day of Ramadan there
    const last = ramadanStatus(sa.eid, 1)
    expect(last.phase === 'during' && last.day).toBe(sa.days)
  })
})

describe('timetable and the next fast event', () => {
  const days = ramadanTimetable(r1448, DHAKA)
  it('has one row per day with suhoor before iftar and Isha after', () => {
    expect(days).toHaveLength(r1448.days)
    expect(days[0].date).toEqual(r1448.start)
    for (const d of days) {
      expect(d.fajr).toBeLessThan(d.maghrib)
      expect(d.isha).toBeGreaterThan(d.maghrib)
    }
    // Dhaka in February: Fajr ~5:15, Maghrib ~17:50 local (UTC+6)
    expect(days[0].maghrib - days[0].fajr).toBeGreaterThan(11 * 36e5)
    expect(days[0].maghrib - days[0].fajr).toBeLessThan(13.5 * 36e5)
  })
  it('walks suhoor → iftar → next suhoor and ends after the last iftar', () => {
    const d1 = days[0]
    expect(nextFastingEvent(days, d1.fajr - 1000)).toMatchObject({ kind: 'suhoor', day: 1, at: d1.fajr })
    expect(nextFastingEvent(days, d1.fajr + 1000)).toMatchObject({ kind: 'iftar', day: 1, at: d1.maghrib, fastStart: d1.fajr })
    expect(nextFastingEvent(days, d1.maghrib + 1000)).toMatchObject({ kind: 'suhoor', day: 2, at: days[1].fajr })
    expect(nextFastingEvent(days, days[days.length - 1].maghrib + 1000)).toBeNull()
  })
  it('fast progress is clamped to 0..1', () => {
    expect(fastProgress(100, 200, 50)).toBe(0)
    expect(fastProgress(100, 200, 150)).toBe(0.5)
    expect(fastProgress(100, 200, 999)).toBe(1)
  })
  it('one juz a day', () => {
    expect([khatmJuz(0), khatmJuz(1), khatmJuz(17), khatmJuz(30), khatmJuz(31)]).toEqual([1, 1, 17, 30, 30])
  })
})

describe('suhoor / iftar alarms', () => {
  const days = ramadanTimetable(r1448, DHAKA)
  const both = { suhoor: { on: true, before: 30 }, iftar: { on: true, before: 10 } }
  const plan = (now: number, prefs = both, extra = {}) => planRamadanAlarms({ now, days, prefs, lang: 'en', tz: 'Asia/Dhaka', city: 'Dhaka', ...extra })

  it('plans nothing when both alarms are off (the default)', () => {
    expect(plan(days[0].fajr - 864e5, DEFAULT_RAMADAN_ALARMS)).toEqual([])
  })
  it('fires X minutes before Fajr and before Maghrib', () => {
    const p = plan(days[0].fajr - 36e5)
    expect(p[0].fireAt).toBe(days[0].fajr - 30 * 60_000)
    expect(p[0].title).toBe('Suhoor ends in 30 min')
    expect(p[1].fireAt).toBe(days[0].maghrib - 10 * 60_000)
    expect(p[1].title).toBe('Iftar in 10 min')
    expect(p.every((x) => x.channelId === RAMADAN_CHANNEL && x.url === 'noorquran://ramadan')).toBe(true)
  })
  it('only plans the next few days, never the whole month', () => {
    const p = plan(days[0].fajr - 36e5)
    expect(p.length).toBeLessThanOrEqual(RAMADAN_ALARM_MAX)
    expect(p.every((x) => x.fireAt <= days[0].fajr - 36e5 + 3 * 864e5)).toBe(true)
    expect(new Set(p.map((x) => x.id)).size).toBe(p.length)
  })
  it('plans nothing outside Ramadan: far before the first day, and after the last iftar', () => {
    expect(plan(days[0].fajr - 40 * 864e5)).toEqual([])
    expect(plan(days[days.length - 1].maghrib + 1000)).toEqual([])
  })
  it('skips alarms already in the past', () => {
    const p = plan(days[2].fajr - 5 * 60_000) // the day-3 suhoor alarm (30 min before) has passed
    expect(p[0].fireAt).toBe(days[2].maghrib - 10 * 60_000)
  })
  it('localises the text and handles "at the time"', () => {
    const bn = plan(days[0].fajr - 36e5, { suhoor: { on: true, before: 0 }, iftar: { on: true, before: 15 } }, { lang: 'bn' })
    expect(bn[0].title).toBe('সেহরির সময় শেষ')
    expect(bn[1].title).toBe('১৫ মিনিট পর ইফতার')
    const ar = plan(days[0].fajr - 36e5, both, { lang: 'ar' })
    expect(ar[1].title).toBe('الإفطار بعد 10 د')
  })
  it('stays inside the iOS limit together with every other kind of notification', () => {
    // worst case: all five prayers × days is trimmed to what is left after the reserved slots
    const reserved = DAILY_AYAH_DAYS + 2 * ADHKAR_DAYS + RAMADAN_ALARM_MAX
    expect(reserved).toBeLessThan(MAX_PENDING)
    expect(MAX_PENDING).toBeLessThan(64)
    expect(MAX_PENDING - reserved).toBeGreaterThanOrEqual(30) // ≥ 6 days of the five prayers remain
    expect(ALARM_LEADS).toContain(DEFAULT_RAMADAN_ALARMS.suhoor.before)
    expect(ALARM_LEADS).toContain(DEFAULT_RAMADAN_ALARMS.iftar.before)
  })
})
