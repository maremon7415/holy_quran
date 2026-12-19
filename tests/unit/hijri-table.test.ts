import { describe, expect, it } from 'vitest'
import { hijriOf } from '@/lib/places/hijri'

// The generated table (lib/places/hijri-table.ts) must agree with ICU's Umm al-Qura calendar
// on every day it covers — the mobile app (Hermes, no Intl calendars) relies on it.
describe('hijri table', () => {
  it('matches Intl islamic-umalqura for every day 1883–2169', () => {
    const fmt = new Intl.DateTimeFormat('en-US-u-ca-islamic-umalqura-nu-latn', { timeZone: 'UTC', year: 'numeric', month: 'numeric', day: 'numeric' })
    const bad: string[] = []
    for (let t = Date.UTC(1883, 0, 1); t < Date.UTC(2170, 0, 1); t += 864e5) {
      const g = new Date(t)
      const v = { y: g.getUTCFullYear(), m: g.getUTCMonth() + 1, d: g.getUTCDate() }
      const p = Object.fromEntries(fmt.formatToParts(t + 432e5).map((x) => [x.type, x.value]))
      const h = hijriOf(v)
      if (h.y !== parseInt(p.year, 10) || h.m !== +p.month || h.d !== +p.day) bad.push(`${v.y}-${v.m}-${v.d}`)
    }
    expect(bad.slice(0, 5)).toEqual([])
  })
  it('falls back to Intl outside the table', () => {
    expect(hijriOf({ y: 1800, m: 1, d: 1 }).y).toBeLessThan(1300)
  })
})
