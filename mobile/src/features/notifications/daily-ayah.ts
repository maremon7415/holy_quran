/**
 * "Ayah of the day" reminder — the exact local notifications to schedule. Pure (no expo imports),
 * unit-tested from the repo root (tests/unit/mobile-daily-ayah.test.ts).
 *
 * The ayah for each day is the same curated pick the Home card and the home-screen widget show
 * (features/native/model.ts ayahKeyFor), so the notification, the widget and the app agree. A local
 * notification's text is fixed when scheduled, so we schedule a rolling window of the next
 * `DAILY_AYAH_DAYS` days — each with its own ayah — and top it up on every launch / foreground.
 */
import { getChapterLite } from '@shared/lib/quran/chapters'
import { getFamousAyah } from '@shared/lib/reader/famous'
import { ayahKeyFor, digits, type Lang, type VerseText } from '../native/model'
import { ayahUrl } from '../native/links'

/** Android channel — its own id so its settings (and default sound) are independent of prayer alerts */
export const DAILY_AYAH_CHANNEL = 'daily-ayah-v1'
export const DAILY_AYAH_DAYS = 7
export const DAILY_AYAH_ID_PREFIX = 'noor-ayah-'
export const DEFAULT_TIME = { hour: 8, minute: 0 }
const BODY_MAX = 180

export interface PlannedDailyAyah {
  id: string
  key: string
  fireAt: number
  title: string
  body: string
  url: string
  channelId: string
}

const pad = (n: number) => String(n).padStart(2, '0')

/** the next `days` occurrences of hh:mm in device-local time, strictly after `now` (+2 s of slack) */
export function dailyTimes(now: number, hour: number, minute: number, days = DAILY_AYAH_DAYS): number[] {
  const h = Math.max(0, Math.min(23, Math.floor(hour)))
  const m = Math.max(0, Math.min(59, Math.floor(minute)))
  const d = new Date(now)
  const out: number[] = []
  for (let i = 0; out.length < days && i < days + 2; i++) {
    const t = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i, h, m, 0, 0).getTime()
    if (t > now + 2000) out.push(t)
  }
  return out
}

function clip(s: string, max = BODY_MAX) {
  const x = s.replace(/\s+/g, ' ').trim()
  if (x.length <= max) return x
  const cut = x.slice(0, max)
  const sp = cut.lastIndexOf(' ')
  return `${(sp > max * 0.6 ? cut.slice(0, sp) : cut).replace(/[\s,.;:،]+$/, '')}…`
}

/** title / body for one ayah in the user's language */
export function dailyAyahContent(key: string, verse: VerseText | null, lang: Lang) {
  const [s, a] = key.split(':').map(Number)
  const ch = getChapterLite(s)
  const name = lang === 'bn' ? (ch.nameBn ?? ch.nameSimple) : lang === 'ar' ? ch.nameArabic : ch.nameSimple
  const ref = `${name} ${digits(`${s}:${a}`, lang)}`
  const fam = getFamousAyah(key)
  const famous = fam ? ((fam as unknown as Record<Lang, string | undefined>)[lang] ?? fam.en) : ''
  const label = { en: 'Ayah of the day', bn: 'আজকের আয়াত', ar: 'آية اليوم' }[lang]
  const title = `${label} · ${famous || ref}`
  let body: string
  if (verse) {
    const text = lang === 'ar' ? verse.ar : lang === 'bn' ? (verse.bn ?? verse.en) : verse.en
    body = `${clip(text)}${famous ? ` — ${ref}` : ''}`
  } else {
    body = { en: `Tap to read ${ref}`, bn: `${ref} পড়তে ট্যাপ করুন`, ar: `اضغط لقراءة ${ref}` }[lang]
  }
  return { title, body }
}

export function planDailyAyah(opts: { now: number; hour: number; minute: number; lang: Lang; days?: number; text?: (key: string) => VerseText | null }): PlannedDailyAyah[] {
  return dailyTimes(opts.now, opts.hour, opts.minute, opts.days ?? DAILY_AYAH_DAYS).map((fireAt) => {
    const key = ayahKeyFor(fireAt)
    const [s, a] = key.split(':').map(Number)
    const d = new Date(fireAt)
    const { title, body } = dailyAyahContent(key, opts.text?.(key) ?? null, opts.lang)
    return { id: `${DAILY_AYAH_ID_PREFIX}${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`, key, fireAt, title, body, url: ayahUrl(s, a), channelId: DAILY_AYAH_CHANNEL }
  })
}

/** "8:00 AM" / "২০:৩০" style label for the settings row */
export function formatTime(hour: number, minute: number, lang: Lang) {
  if (lang === 'en') {
    const h12 = hour % 12 === 0 ? 12 : hour % 12
    return `${h12}:${pad(minute)} ${hour < 12 ? 'AM' : 'PM'}`
  }
  return digits(`${pad(hour)}:${pad(minute)}`, lang)
}

/** step a time by ±minutes, wrapping around midnight */
export function stepTime(hour: number, minute: number, delta: number) {
  const t = (((hour * 60 + minute + delta) % 1440) + 1440) % 1440
  return { hour: Math.floor(t / 60), minute: t % 60 }
}
