import { describe, expect, it } from 'vitest'
import { channelFor, LEGACY_CHANNELS, MAX_PENDING, planNotifications, planSignature } from '../../mobile/src/features/notifications/plan'
import { buildReminders } from '../../lib/prayer/reminders'
import { REMINDER_KEYS } from '../../lib/prayer/times'

const reminders = (on: string[], sound: 'azan' | 'chime' | 'silent' = 'chime', before = 10) =>
  Object.fromEntries(REMINDER_KEYS.map((k) => [k, { on: on.includes(k), before, sound }])) as never

const base = { lat: 23.8103, lon: 90.4125, method: 'Karachi', madhab: 'hanafi' as const, tz: 'Asia/Dhaka', city: 'Dhaka' }
const now = Date.UTC(2026, 11, 19, 6, 0) // 12:00 in Dhaka

describe('planNotifications', () => {
  it('plans only future items, soonest first, in the chosen language', () => {
    const items = buildReminders({ ...base, reminders: reminders(['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']), now, days: 7 })
    const plan = planNotifications(items, { now, lang: 'bn' })
    expect(plan.length).toBeGreaterThan(25)
    expect(plan.every((p) => p.fireAt > now)).toBe(true)
    expect([...plan].sort((a, b) => a.fireAt - b.fireAt)).toEqual(plan)
    expect(plan[0].title).toMatch(/[০-৯]|নামাজ|আসর|মাগরিব|এশা/)
  })
  it('never exceeds the iOS pending limit', () => {
    const all = buildReminders({ ...base, reminders: reminders([...REMINDER_KEYS]), now, days: 14 })
    expect(all.length).toBeGreaterThan(MAX_PENDING)
    expect(planNotifications(all, { now, lang: 'en' })).toHaveLength(MAX_PENDING)
    expect(MAX_PENDING).toBeLessThan(64)
  })
  it('routes each sound to its Android channel', () => {
    const items = buildReminders({ ...base, reminders: reminders(['maghrib'], 'azan'), now, days: 2 })
    const plan = planNotifications(items, { now, lang: 'en' })
    expect(plan.every((p) => p.channelId === channelFor('azan') && p.sound === 'azan')).toBe(true)
  })
  it('versions the azan / chime channels so new sounds reach existing installs', () => {
    expect(channelFor('azan')).toBe('prayer-azan-v2')
    expect(channelFor('chime')).toBe('prayer-chime-v2')
    expect(channelFor('silent')).toBe('prayer-silent')
    expect(LEGACY_CHANNELS).toEqual(['prayer-azan', 'prayer-chime'])
  })
  it('drops reminders that are about to fire / already passed', () => {
    const items = buildReminders({ ...base, reminders: reminders(['fajr']), now, days: 1 })
    expect(planNotifications(items, { now: Date.UTC(2026, 11, 20, 0, 0), lang: 'en' }).length).toBe(0)
  })
  it('signature changes only when the plan changes', () => {
    const items = buildReminders({ ...base, reminders: reminders(['asr']), now, days: 3 })
    const a = planNotifications(items, { now, lang: 'en' })
    const b = planNotifications(items, { now, lang: 'en' })
    expect(planSignature(a)).toBe(planSignature(b))
    expect(planSignature(a)).not.toBe(planSignature(planNotifications(items, { now, lang: 'bn' })))
    expect(planSignature(a)).not.toBe(planSignature(a.slice(1)))
  })
})
