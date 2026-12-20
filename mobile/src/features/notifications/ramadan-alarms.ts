/**
 * Suhoor / iftar alarms — the exact local notifications to schedule. Pure (no expo imports), unit-tested from the
 * repo root (tests/unit/mobile-ramadan.test.ts).
 *
 * Only days INSIDE Ramadan are ever planned (the timetable is the Ramadan span), and only the next
 * `RAMADAN_ALARM_HORIZON_DAYS` days of them, at most `RAMADAN_ALARM_MAX` notifications, so the alarms stay inside the
 * iOS 64-notification limit alongside prayer reminders, the daily ayah and the adhkar reminders (see scheduler.ts).
 */
import type { RamadanDay } from '../prayer/ramadan'
import { clockLabel, ymdCompact, type PlannedExtra } from './extra'
import type { Lang } from './plan'

export const RAMADAN_CHANNEL = 'ramadan-v1'
export const RAMADAN_ID_PREFIX = 'noor-ramadan-'
export const RAMADAN_ALARM_HORIZON_DAYS = 3
export const RAMADAN_ALARM_MAX = 8
/** minutes-before choices offered in the UI */
export const ALARM_LEADS = [0, 5, 10, 15, 20, 30, 45, 60] as const

export interface RamadanAlarm {
  on: boolean
  /** minutes before the moment */
  before: number
}
export interface RamadanAlarmPrefs {
  suhoor: RamadanAlarm
  iftar: RamadanAlarm
}
export const DEFAULT_RAMADAN_ALARMS: RamadanAlarmPrefs = { suhoor: { on: false, before: 30 }, iftar: { on: false, before: 10 } }

const bn = (s: string) => s.replace(/\d/g, (d) => '০১২৩৪৫৬৭৮৯'[+d])

function text(kind: 'suhoor' | 'iftar', before: number, at: string, lang: Lang, city?: string | null): [string, string] {
  const where = city ? ` · ${city}` : ''
  if (kind === 'suhoor') {
    if (lang === 'bn') return [before ? `সেহরির শেষ সময় ${bn(String(before))} মিনিট পর` : 'সেহরির সময় শেষ', `ফজর ${at}${where}`]
    if (lang === 'ar') return [before ? `ينتهي السحور بعد ${before} د` : 'انتهى وقت السحور', `الفجر ${at}${where}`]
    return [before ? `Suhoor ends in ${before} min` : 'Suhoor has ended', `Fajr at ${at}${where}`]
  }
  if (lang === 'bn') return [before ? `${bn(String(before))} মিনিট পর ইফতার` : 'ইফতারের সময় হয়েছে', `মাগরিব ${at}${where}`]
  if (lang === 'ar') return [before ? `الإفطار بعد ${before} د` : 'حان وقت الإفطار', `المغرب ${at}${where}`]
  return [before ? `Iftar in ${before} min` : 'Time to break your fast', `Maghrib at ${at}${where}`]
}

export function planRamadanAlarms(opts: { now: number; days: RamadanDay[]; prefs: RamadanAlarmPrefs; lang: Lang; tz?: string | null; city?: string | null; horizonDays?: number; max?: number }): PlannedExtra[] {
  const horizon = opts.now + (opts.horizonDays ?? RAMADAN_ALARM_HORIZON_DAYS) * 864e5
  const out: PlannedExtra[] = []
  for (const d of opts.days) {
    for (const kind of ['suhoor', 'iftar'] as const) {
      const cfg = opts.prefs[kind]
      if (!cfg.on) continue
      const at = kind === 'suhoor' ? d.fajr : d.maghrib
      const fireAt = at - cfg.before * 60_000
      if (fireAt <= opts.now + 2000 || fireAt > horizon) continue
      const [title, body] = text(kind, cfg.before, clockLabel(at, opts.lang, opts.tz), opts.lang, opts.city)
      out.push({ id: `${RAMADAN_ID_PREFIX}${kind}-${ymdCompact(at)}`, key: `ramadan:${kind}`, fireAt, title, body, url: 'noorquran://ramadan', channelId: RAMADAN_CHANNEL })
    }
  }
  return out.sort((a, b) => a.fireAt - b.fireAt).slice(0, opts.max ?? RAMADAN_ALARM_MAX)
}
