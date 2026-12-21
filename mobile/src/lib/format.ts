/**
 * Digits, clock times and calendar days in the UI language, shared by the screens, the widgets, the live countdown and
 * the notifications. Pure (no React / expo), unit-tested from the repo root (tests/unit/mobile-format.test.ts).
 *
 * Intl only supplies words here, never digits: Hermes on iOS prints Latin digits for `bn-BD` ("22 ডিসেম্বর") while
 * Android prints Bangla ones, so every number goes through `digits()`.
 */
import { bnPeriod } from '@shared/lib/places/dates'

export type Lang = 'en' | 'bn' | 'ar'

const BN = '০১২৩৪৫৬৭৮৯'
const AR = '٠١٢٣٤٥٦٧٨٩'
export const digits = (s: string | number, lang: Lang) => (lang === 'bn' ? String(s).replace(/\d/g, (d) => BN[+d]) : lang === 'ar' ? String(s).replace(/\d/g, (d) => AR[+d]) : String(s))

/** "5:16 AM" / "ভোর ৫:১৬" / "٥:١٦ ص" in the location's time zone; without the suffix just "৫:১৬" */
export function clock(ms: number, tz: string | null | undefined, lang: Lang, withSuffix = true) {
  const s = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: tz ?? undefined }).format(ms)
  const m = /(\d{1,2}):(\d{2})\s*([AP])/i.exec(s)
  if (!m) return digits(s, lang)
  const pm = m[3].toUpperCase() === 'P'
  const time = digits(`${m[1]}:${m[2]}`, lang)
  if (!withSuffix) return time
  // Bangla names the part of the day before the time; there is no AM/PM
  if (lang === 'bn') return `${bnPeriod((+m[1] % 12) + (pm ? 12 : 0))} ${time}`
  if (lang === 'ar') return `${time} ${pm ? 'م' : 'ص'}`
  return `${time} ${pm ? 'PM' : 'AM'}`
}

const LOCALE: Record<Lang, string> = { en: 'en-GB', bn: 'bn-BD', ar: 'ar' }

/** A calendar day in the UI language ("মঙ্গলবার, ২২ ডিসেম্বর"), digits included. */
export function dateText(ms: number | Date, lang: Lang, o: Intl.DateTimeFormatOptions) {
  return digits(new Intl.DateTimeFormat(LOCALE[lang], o).format(ms), lang)
}
