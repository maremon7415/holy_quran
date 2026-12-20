/**
 * Morning / evening adhkar reminders — the exact local notifications to schedule. Pure (no expo imports),
 * unit-tested from the repo root (tests/unit/mobile-adhkar.test.ts).
 *
 * Budget: iOS keeps only 64 pending notifications and the scheduler caps everything at MAX_PENDING (plan.ts). The
 * reminders are a rolling window of `ADHKAR_DAYS` days × 2 slots (≤ 8) that the sync tops up on every launch / foreground,
 * and they are reserved before the prayer reminders are trimmed (scheduler.ts → currentPlan(reserve)).
 */
import { dailyTimes } from './daily-ayah'
import { ymdCompact, type PlannedExtra } from './extra'
import type { Lang } from './plan'

export const ADHKAR_CHANNEL = 'adhkar-v1'
export const ADHKAR_DAYS = 4
export const ADHKAR_ID_PREFIX = 'noor-adhkar-'

export interface AdhkarSlot {
  on: boolean
  hour: number
  minute: number
}
export interface AdhkarReminderPrefs {
  morning: AdhkarSlot
  evening: AdhkarSlot
}
export const DEFAULT_ADHKAR_PREFS: AdhkarReminderPrefs = {
  morning: { on: false, hour: 6, minute: 30 },
  evening: { on: false, hour: 17, minute: 30 },
}

const TEXT: Record<'morning' | 'evening', Record<Lang, [string, string]>> = {
  morning: {
    en: ['Morning adhkar', 'Begin the day with remembrance of Allah. Tap to open.'],
    bn: ['সকালের যিকির', 'আল্লাহর স্মরণ দিয়ে দিন শুরু করুন। খুলতে ট্যাপ করুন।'],
    ar: ['أذكار الصباح', 'ابدأ يومك بذكر الله. اضغط للفتح.'],
  },
  evening: {
    en: ['Evening adhkar', 'Close the day with remembrance of Allah. Tap to open.'],
    bn: ['সন্ধ্যার যিকির', 'আল্লাহর স্মরণ দিয়ে দিন শেষ করুন। খুলতে ট্যাপ করুন।'],
    ar: ['أذكار المساء', 'اختم يومك بذكر الله. اضغط للفتح.'],
  },
}

export const adhkarUrl = (set: 'morning' | 'evening') => `noorquran://adhkar?set=${set}`

export function planAdhkarReminders(opts: { now: number; prefs: AdhkarReminderPrefs; lang: Lang; days?: number }): PlannedExtra[] {
  const out: PlannedExtra[] = []
  for (const set of ['morning', 'evening'] as const) {
    const slot = opts.prefs[set]
    if (!slot.on) continue
    const [title, body] = TEXT[set][opts.lang] ?? TEXT[set].en
    for (const fireAt of dailyTimes(opts.now, slot.hour, slot.minute, opts.days ?? ADHKAR_DAYS)) {
      out.push({ id: `${ADHKAR_ID_PREFIX}${set}-${ymdCompact(fireAt)}`, key: `adhkar:${set}`, fireAt, title, body, url: adhkarUrl(set), channelId: ADHKAR_CHANNEL })
    }
  }
  return out.sort((a, b) => a.fireAt - b.fireAt)
}
