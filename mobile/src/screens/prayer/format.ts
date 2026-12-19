import { HIJRI_MONTHS, type Hijri } from '@shared/lib/places/hijri'
import type { Ymd } from '@shared/lib/places/dates'

type Lang = 'en' | 'bn' | 'ar'
const loc = (l: Lang) => (l === 'bn' ? 'bn-BD' : l === 'ar' ? 'ar' : 'en-GB')

/** Gregorian calendar day (no timezone shifts) formatted for the UI language. */
export function fmtYmd(v: Ymd, lang: Lang, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) {
  return new Intl.DateTimeFormat(loc(lang), { ...o, timeZone: 'UTC' }).format(Date.UTC(v.y, v.m - 1, v.d))
}

export const hijriMonthName = (lang: Lang, m: number) => HIJRI_MONTHS[lang][m - 1]

/** "12 Rajab 1448" in the UI language (digits localised by `n`) */
export function fmtHijriShort(h: Hijri, lang: Lang, n: (x: number | string) => string) {
  return `${n(h.d)} ${hijriMonthName(lang, h.m)} ${n(h.y)}`
}

/** whole days between two calendar days */
export const daysUntil = (a: Ymd, b: Ymd) => Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 864e5)
