/**
 * Turns the web's reminder list (lib/prayer/reminders.ts buildReminders) into the exact set of local
 * notifications to schedule. Pure — no expo imports — so it is unit-tested from the repo root.
 */
import type { ReminderItem } from '@shared/lib/prayer/reminders'

export type Lang = 'en' | 'bn' | 'ar'
export type Sound = 'azan' | 'chime' | 'silent'

/** iOS keeps only the soonest 64 pending local notifications; stay a little under it. */
export const MAX_PENDING = 60
export const CHANNEL_PREFIX = 'prayer-'
/** Android channel sounds are immutable once created, so bump this when a channel's sound changes */
export const CHANNEL_VERSION = 'v2'
/** channels whose sound changed in v2 — the un-versioned ones are deleted on Android */
export const LEGACY_CHANNELS = [`${CHANNEL_PREFIX}azan`, `${CHANNEL_PREFIX}chime`]
export const channelFor = (s: Sound) => (s === 'silent' ? `${CHANNEL_PREFIX}${s}` : `${CHANNEL_PREFIX}${s}-${CHANNEL_VERSION}`)

export interface PlannedNotification {
  id: string
  key: string
  fireAt: number
  title: string
  body: string
  sound: Sound
  channelId: string
}

export function planNotifications(items: Pick<ReminderItem, 'id' | 'key' | 'fireAt' | 'sound' | 'text'>[], opts: { now: number; lang: Lang; limit?: number }): PlannedNotification[] {
  const limit = opts.limit ?? MAX_PENDING
  return items
    .filter((i) => i.fireAt > opts.now + 2000)
    .sort((a, b) => a.fireAt - b.fireAt)
    .slice(0, limit)
    .map((i) => {
      const [title, body] = i.text[opts.lang] ?? i.text.en
      return { id: `noor-${i.id}`, key: i.key, fireAt: i.fireAt, title, body, sound: i.sound, channelId: channelFor(i.sound) }
    })
}

/** cheap fingerprint so an unchanged plan is not re-scheduled on every foreground */
export function planSignature(plan: PlannedNotification[]) {
  let h = 5381
  const s = plan.map((p) => `${p.id}|${p.fireAt}|${p.sound}|${p.title}|${p.body}`).join('\n')
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0
  return `${plan.length}:${h}`
}
