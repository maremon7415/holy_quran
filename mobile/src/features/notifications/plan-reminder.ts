/**
 * "Today's reading" reminder for the active reading plan — the exact local notifications to schedule. Pure (no expo
 * imports), unit-tested from the repo root (tests/unit/mobile-plan-reminder.test.ts).
 *
 * Like the daily ayah, a local notification's text is fixed when scheduled, so a rolling window of the next
 * `PLAN_REMINDER_DAYS` days is scheduled and topped up on every launch / foreground / plan change. Days the reader
 * has already finished (or that fall outside the plan) get no notification. The text names the day's portion, not the
 * reader's exact position, so it stays the same while they read and the scheduler is not re-run for every ayah.
 */
import { getChapterLite } from '@shared/lib/quran/chapters'
import { dateStr } from '@shared/lib/hifz/srs'
import { dayDiff, juzSpan, minutesFor, portionEnds, reminderForDay, type Plan } from '@shared/lib/plans'
import { digits, type Lang } from '../native/model'
import { planUrl } from '../native/links'
import { dailyTimes } from './daily-ayah'

/** Android channel — its own id so its settings are independent of prayer and ayah alerts */
export const PLAN_REMINDER_CHANNEL = 'plan-reminder-v1'
export const PLAN_REMINDER_DAYS = 7
export const PLAN_REMINDER_ID_PREFIX = 'noor-plan-'
export const DEFAULT_PLAN_TIME = { hour: 20, minute: 0 }

export interface PlannedPlanReminder {
  id: string
  key: string
  fireAt: number
  title: string
  body: string
  url: string
  channelId: string
}

const pad = (n: number) => String(n).padStart(2, '0')
const surahName = (s: number, lang: Lang) => {
  const ch = getChapterLite(s)
  return lang === 'bn' ? (ch.nameBn ?? ch.nameSimple) : lang === 'ar' ? ch.nameArabic : ch.nameSimple
}

export function planReminderContent(r: { portion: { from: number; to: number; ayahs: number }; behindDays: number }, lang: Lang) {
  const { start, end } = portionEnds(r.portion)
  const [j1, j2] = juzSpan(r.portion)
  const juzWord = { en: 'Juz', bn: 'পারা', ar: 'الجزء' }[lang]
  const juz = `${juzWord} ${digits(String(j1), lang)}${j2 !== j1 ? `–${digits(String(j2), lang)}` : ''}`
  const range = `${surahName(start[0], lang)} ${digits(String(start[1]), lang)} → ${surahName(end[0], lang)} ${digits(String(end[1]), lang)}`
  const mins = digits(String(minutesFor(r.portion)), lang)
  const title = { en: "Today's Quran reading", bn: 'আজকের কুরআন পাঠ', ar: 'ورد القرآن اليوم' }[lang]
  const behind =
    r.behindDays > 0
      ? { en: ` · ${r.behindDays} day${r.behindDays === 1 ? '' : 's'} behind`, bn: ` · ${digits(String(r.behindDays), lang)} দিন পিছিয়ে`, ar: ` · متأخر ${digits(String(r.behindDays), lang)} يومًا` }[lang]
      : ''
  const approx = { en: `about ${mins} min`, bn: `প্রায় ${mins} মিনিট`, ar: `نحو ${mins} دقيقة` }[lang]
  return { title, body: `${juz} · ${range} · ${approx}${behind}` }
}

export function planPlanReminders(opts: {
  now: number
  hour: number
  minute: number
  lang: Lang
  plan: Pick<Plan, 'start' | 'days' | 'doneOrd' | 'finishedAt' | 'archived'> | null | undefined
  days?: number
}): PlannedPlanReminder[] {
  const { plan } = opts
  if (!plan || plan.finishedAt || plan.archived) return []
  const today = dateStr(opts.now)
  const out: PlannedPlanReminder[] = []
  for (const fireAt of dailyTimes(opts.now, opts.hour, opts.minute, opts.days ?? PLAN_REMINDER_DAYS)) {
    const day = dateStr(fireAt)
    const r = reminderForDay(plan, today, dayDiff(today, day))
    if (!r) continue
    const d = new Date(fireAt)
    const { title, body } = planReminderContent(r, opts.lang)
    out.push({ id: `${PLAN_REMINDER_ID_PREFIX}${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`, key: `plan:${day}`, fireAt, title, body, url: planUrl(), channelId: PLAN_REMINDER_CHANNEL })
  }
  return out
}
