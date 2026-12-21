import { describe, expect, it } from 'vitest'
import { computeSchedule } from '@/lib/prayer/times'
import { clock, dateText, digits } from '@/mobile/src/lib/format'
import { cityLabel } from '@/mobile/src/lib/place-name'
import { nextPrayer } from '@/mobile/src/features/prayer/next'

const tz = 'Asia/Dhaka'
const at = (h: number, m = 0) => Date.UTC(2026, 11, 22, h - 6, m) // Dhaka wall clock, 22 Dec 2026

describe('clock', () => {
  it('names the part of the day in Bangla instead of AM / PM', () => {
    expect(clock(at(5, 16), tz, 'bn')).toBe('ভোর ৫:১৬')
    expect(clock(at(0, 5), tz, 'bn')).toBe('রাত ১২:০৫')
    expect(clock(at(9), tz, 'bn')).toBe('সকাল ৯:০০')
    expect(clock(at(12, 1), tz, 'bn')).toBe('দুপুর ১২:০১')
    expect(clock(at(17, 17), tz, 'bn')).toBe('সন্ধ্যা ৫:১৭')
    expect(clock(at(23, 59), tz, 'bn')).toBe('রাত ১১:৫৯')
  })
  it('uses Arabic-Indic digits and ص / م in Arabic', () => {
    expect(clock(at(5, 16), tz, 'ar')).toBe('٥:١٦ ص')
    expect(clock(at(18, 40), tz, 'ar')).toBe('٦:٤٠ م')
  })
  it('keeps English and drops the suffix on request', () => {
    expect(clock(at(5, 16), tz, 'en')).toBe('5:16 AM')
    expect(clock(at(17, 17), tz, 'bn', false)).toBe('৫:১৭')
  })
})

describe('dates and digits', () => {
  it('never leaves Latin digits in Bangla or Arabic dates', () => {
    const o = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: tz } as const
    expect(dateText(at(12), 'bn', o)).toMatch(/২২ ডিসেম্বর/)
    expect(dateText(at(12), 'bn', o)).not.toMatch(/\d/)
    expect(dateText(at(12), 'ar', o)).toMatch(/٢٢ ديسمبر/)
    expect(digits('37:56', 'bn')).toBe('৩৭:৫৬')
    expect(digits('37:56', 'ar')).toBe('٣٧:٥٦')
  })
})

describe('cityLabel', () => {
  const dhaka = { latitude: 23.78, longitude: 90.4 }
  it('shows a known city in the UI language, whichever language it was saved in', () => {
    expect(cityLabel('Dhaka', 'bn', dhaka)).toBe('ঢাকা')
    expect(cityLabel('ঢাকা', 'en', dhaka)).toBe('Dhaka')
    expect(cityLabel('ঢাকা', 'ar', dhaka)).toBe('Dhaka')
    expect(cityLabel('Chittagong', 'bn')).toBe('চট্টগ্রাম')
  })
  it('leaves unknown places and far-away namesakes alone', () => {
    expect(cityLabel('Savar Upazila X', 'bn', dhaka)).toBe('Savar Upazila X')
    expect(cityLabel('London', 'bn', { latitude: 42.98, longitude: -81.25 })).toBe('London') // Ontario
    expect(cityLabel(null, 'bn')).toBeNull()
  })
})

describe('nextPrayer before Fajr', () => {
  const now = at(4, 38)
  const opts = { lat: 23.7104, lon: 90.4074, method: 'Karachi', madhab: 'hanafi', tz } as const
  it('runs from last night’s Isha, so the bar is nearly full', () => {
    const p = nextPrayer(computeSchedule({ ...opts, days: 3, from: now - 864e5 }), now)!
    expect(p.key).toBe('fajr')
    expect(p.current?.key).toBe('isha')
    expect(p.progress).toBeGreaterThan(0.9)
    expect(p.progress).toBeLessThan(1)
  })
})
