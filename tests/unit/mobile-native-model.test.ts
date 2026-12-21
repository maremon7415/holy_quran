import { describe, expect, it } from 'vitest'
import {
  AUTO_START_MIN,
  ayahKeyFor,
  ayahProps,
  ayahSchedule,
  buildPrayerTimeline,
  clock,
  countdownAlarms,
  countdownEndsAt,
  countdownProps,
  digits,
  emptyPrayerProps,
  inAutoWindow,
  mix,
  nextFard,
  nextLocalMidnight,
  nextMidnight,
  prayerPropsAt,
  shouldAutoStart,
  siriPrayerCatalog,
  slotsOf,
  widgetPalettes,
  withoutDismissed,
  type PrayerInput,
} from '../../mobile/src/features/native/model'
import { computeSchedule, dayParts } from '../../lib/prayer/times'
import { curatedAyahKeys } from '../../lib/reader/famous'

const MIN = 60_000
const tz = 'Asia/Dhaka'
const now = Date.UTC(2026, 11, 19, 6, 0) // Sat 19 Dec 2026, 12:00 in Dhaka
const days = computeSchedule({ lat: 23.8103, lon: 90.4125, method: 'Karachi', madhab: 'hanafi', tz, days: 5, from: now - 864e5 })
const colors = widgetPalettes('system', 'light', 'dark')
const input = (lang: 'en' | 'bn' | 'ar' = 'en'): PrayerInput => ({ days, tz, shift: 1, lang, city: 'Dhaka', colors })

describe('colours', () => {
  it('mixes solid hex colours', () => {
    expect(mix('#ffffff', '#000000', 1)).toBe('#ffffff')
    expect(mix('#ffffff', '#000000', 0)).toBe('#000000')
    expect(mix('#ffffff', '#000000', 0.5)).toBe('#808080')
  })
  it('follows the chosen palette for its own appearance and the system pair for the other', () => {
    expect(widgetPalettes('sand', 'light', 'dark').light.bg).toBe(widgetPalettes('system', 'sand', 'dark').light.bg)
    expect(widgetPalettes('black', 'light', 'dusk').dark.bg).toBe(widgetPalettes('system', 'light', 'black').dark.bg)
    expect(colors.light.dark).toBe(false)
    expect(colors.dark.dark).toBe(true)
    expect(colors.light.heroMuted).toMatch(/^#[0-9a-f]{6}$/)
  })
})

describe('formatting', () => {
  it('localises digits and the clock suffix', () => {
    expect(digits('12:05', 'bn')).toBe('১২:০৫')
    expect(digits('12:05', 'ar')).toBe('١٢:٠٥')
    const at = Date.UTC(2026, 11, 19, 9, 42) // 3:42 PM in Dhaka
    expect(clock(at, tz, 'en')).toBe('3:42 PM')
    expect(clock(at, tz, 'bn')).toBe('বিকাল ৩:৪২')
    expect(clock(at, tz, 'ar')).toBe('٣:٤٢ م')
    expect(clock(at, tz, 'en', false)).toBe('3:42')
  })
  it('finds the next local midnight in the location time zone', () => {
    const m = nextMidnight(now, tz)
    expect(m).toBe(Date.UTC(2026, 11, 19, 18, 0)) // 00:00 Dhaka (UTC+6)
    expect(dayParts(m, tz).d).toBe(20)
    expect(dayParts(m - MIN, tz).d).toBe(19)
  })
  it('handles a DST change (New York, spring forward)', () => {
    const ny = Date.UTC(2026, 2, 7, 17, 0) // Sat 7 Mar 12:00 EST
    const m = nextMidnight(ny, 'America/New_York')
    expect(m).toBe(Date.UTC(2026, 2, 8, 5, 0))
    const m2 = nextMidnight(m, 'America/New_York') // the 23-hour day
    expect(m2 - m).toBe(23 * 3600_000)
  })
})

describe('prayer widget', () => {
  it('lists slots in order and renames Friday dhuhr to Jumu’ah', () => {
    const s = slotsOf(days, tz, 'en')
    expect([...s].sort((a, b) => a.at - b.at)).toEqual(s)
    const friday = days.find((d) => d.friday)
    if (friday) expect(s.some((x) => x.key === 'jumuah' && x.at === friday.times.dhuhr)).toBe(true)
  })

  it('shows the next time, the running period and today’s five prayers', () => {
    const p = prayerPropsAt(input(), now)
    expect(p.state).toBe('ok')
    expect(p.next && p.next.at).toBeGreaterThan(now)
    expect(p.prev && p.prev.at).toBeLessThanOrEqual(now)
    expect(p.row.map((r) => r.key)).toEqual(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'])
    expect(p.row.filter((r) => r.isNext).length).toBeLessThanOrEqual(1)
    expect(p.row.find((r) => r.key === 'fajr')?.past).toBe(true)
    expect(p.upcoming.every((s) => s.at > now)).toBe(true)
    expect(p.url).toBe('noorquran://prayer')
    expect(p.hijri.length).toBeGreaterThan(3)
  })

  it('flags "starting soon" only inside the last 30 minutes', () => {
    const next = prayerPropsAt(input(), now).next!
    expect(prayerPropsAt(input(), next.at - 31 * MIN).soon).toBe(false)
    expect(prayerPropsAt(input(), next.at - 29 * MIN).soon).toBe(true)
  })

  it('builds a timeline with an entry at every change and ends stale', () => {
    const tl = buildPrayerTimeline(input(), now)
    expect(tl[0].date).toBe(now)
    expect([...tl].sort((a, b) => a.date - b.date)).toEqual(tl)
    expect(new Set(tl.map((e) => e.date)).size).toBe(tl.length)
    const slots = slotsOf(days, tz, 'en').filter((s) => s.at > now)
    for (const s of slots) {
      expect(tl.some((e) => e.date === s.at)).toBe(true)
      expect(tl.some((e) => e.date === s.at - 30 * MIN)).toBe(true)
    }
    expect(tl.some((e) => e.date === nextMidnight(now, tz))).toBe(true)
    // each entry already points at the right "next" for its moment
    for (const e of tl.slice(0, -1)) expect(e.props.next!.at).toBeGreaterThan(e.date)
    expect(tl[tl.length - 1].props.state).toBe('stale')
    // covers the rest of today plus ~3 days
    expect(tl[tl.length - 1].date - now).toBeGreaterThan(3 * 864e5)
  })

  it('has an empty state for users without a location', () => {
    const p = emptyPrayerProps('bn', colors)
    expect(p.state).toBe('noLocation')
    expect(p.t.noLocation).toBe('লোকেশন সেট করুন')
  })
})

describe('ayah of the day', () => {
  it('matches the Home screen formula and changes at local midnight', () => {
    const day = Math.floor((now - new Date(now).getTimezoneOffset() * MIN) / 864e5)
    expect(ayahKeyFor(now)).toBe(curatedAyahKeys[day % curatedAyahKeys.length])
    const m = nextLocalMidnight(now)
    expect(ayahKeyFor(m - 1)).toBe(ayahKeyFor(now))
    expect(ayahKeyFor(m)).not.toBe(ayahKeyFor(m - 1))
  })
  it('schedules today plus the next days', () => {
    const s = ayahSchedule(now, 3)
    expect(s).toHaveLength(4)
    expect(s[0].date).toBe(now)
    expect(s[1].date).toBe(nextLocalMidnight(now))
  })
  it('builds localised props with a deep link', () => {
    const p = ayahProps('2:255', { ar: 'ٱللَّهُ لَآ إِلَٰهَ', en: 'Allah — there is no deity', bn: 'আল্লাহ' }, 'bn', colors)
    expect(p.state).toBe('ok')
    expect(p.translation).toBe('আল্লাহ')
    expect(p.ref).toContain('২:২৫৫')
    expect(p.url).toBe('noorquran://surah/2?ayah=255')
    expect(ayahProps('2:255', { ar: 'x', en: 'en', bn: null }, 'bn', colors).translation).toBe('en')
    expect(ayahProps('1:1', null, 'en', colors).state).toBe('loading')
  })
})

describe('live countdown', () => {
  it('targets the next real prayer, never sunrise', () => {
    const early = Date.UTC(2026, 11, 19, 0, 30) // 06:30 Dhaka: between fajr and sunrise
    const n = nextFard(days, tz, 'en', early)!
    expect(n.key).not.toBe('sunrise')
    expect(['dhuhr', 'jumuah']).toContain(n.key)
  })
  it('auto-starts only inside the window', () => {
    const n = nextFard(days, tz, 'en', now)!
    expect(inAutoWindow(n, n.at - (AUTO_START_MIN + 1) * MIN)).toBe(false)
    expect(inAutoWindow(n, n.at - (AUTO_START_MIN - 1) * MIN)).toBe(true)
    expect(inAutoWindow(n, n.at + MIN)).toBe(false)
    expect(inAutoWindow(null, now)).toBe(false)
    expect(countdownEndsAt(n.at)).toBe(n.at + 10 * MIN)
  })
  it('does not auto-start a prayer the user dismissed, nor one already covered', () => {
    const n = nextFard(days, tz, 'en', now)!
    const t = n.at - 10 * MIN
    expect(shouldAutoStart(n, t, null, null)).toBe(true)
    expect(shouldAutoStart(n, t, n.at, null)).toBe(false)
    expect(shouldAutoStart(n, t, null, n.at)).toBe(false)
    // a dismissal of an earlier prayer does not block this one
    expect(shouldAutoStart(n, t, null, n.at - 5 * 3600_000)).toBe(true)
    expect(shouldAutoStart(n, n.at - (AUTO_START_MIN + 1) * MIN, null, null)).toBe(false)
    expect(shouldAutoStart(null, t, null, null)).toBe(false)
  })
  it('drops the dismissed prayer from the Android auto-start alarms', () => {
    const alarms = countdownAlarms(days, tz, 'en', now, 6)
    expect(alarms.length).toBeGreaterThan(1)
    const out = withoutDismissed(alarms, alarms[0].at)
    expect(out).toHaveLength(alarms.length - 1)
    expect(out.some((a) => a.at === alarms[0].at)).toBe(false)
    expect(withoutDismissed(alarms, null)).toHaveLength(alarms.length)
  })
  it('builds Live Activity props with a progress origin before the target', () => {
    const n = nextFard(days, tz, 'ar', now)!
    const p = countdownProps(n, now, tz, 'ar', 'Dhaka')
    expect(p.at).toBe(n.at)
    expect(p.from).toBeLessThan(p.at)
    expect(p.rtl).toBe(true)
    expect(p.nameAr.length).toBeGreaterThan(0)
    // starting a minute before still leaves a visible progress span
    expect(countdownProps(n, n.at - 10_000, tz, 'en', null).from).toBe(n.at - MIN)
  })
  it('plans Android alarms 30 minutes before each upcoming prayer', () => {
    const a = countdownAlarms(days, tz, 'en', now, 5)
    expect(a).toHaveLength(5)
    for (const x of a) {
      expect(x.fireAt).toBe(x.at - AUTO_START_MIN * MIN)
      expect(x.fireAt).toBeGreaterThan(now)
    }
    expect(new Set(a.map((x) => x.id)).size).toBe(5)
  })
})

describe('siri catalog', () => {
  it('publishes recent and upcoming prayers with machine-readable metadata', () => {
    const c = siriPrayerCatalog(days, tz, 'en', now, 'Dhaka')
    expect(c.length).toBeGreaterThan(5)
    expect(c.length).toBeLessThanOrEqual(16)
    expect(c.some((x) => Number(x.metadata.at) > now)).toBe(true)
    expect(c.every((x) => x.id && x.title && x.metadata.lang === 'en' && x.metadata.city === 'Dhaka')).toBe(true)
    expect(new Set(c.map((x) => x.id)).size).toBe(c.length)
  })
})
