import { chapters, surahNamesBn, toArabicDigits } from '@shared/lib/quran/chapters'
import type { Lang } from '@shared/lib/i18n/t'

export const SITE = 'https://noorquran.io'

/** Surah display name for the UI language (Arabic UI → Arabic name). */
export function surahName(id: number, lang: Lang) {
  const c = chapters[id - 1]
  if (!c) return ''
  return lang === 'ar' ? c.nameArabic : lang === 'bn' ? surahNamesBn[id - 1] || c.nameSimple : c.nameSimple
}

/** Meaning of the name for the UI language. */
export function surahMeaning(id: number, lang: Lang) {
  const c = chapters[id - 1]
  if (!c) return ''
  return lang === 'bn' ? c.nameBn || c.meaning : c.meaning
}

/** End-of-ayah marker: ornate parentheses around Arabic-Indic digits (renders in every Quran face). */
export const ayahMarker = (n: number) => `\u00A0\uFD3F${toArabicDigits(n)}\uFD3E`

export const ayahUrl = (s: number, a: number) => `${SITE}/surah/${chapters[s - 1]?.slug}/${a}`

export const place = {
  makkah: { en: 'Meccan', bn: 'মাক্কী', ar: 'مكية' },
  madinah: { en: 'Medinan', bn: 'মাদানী', ar: 'مدنية' },
} as const

export const BISMILLAH = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ'

export function formatTime(sec: number) {
  if (!isFinite(sec) || sec < 0) sec = 0
  const s = Math.floor(sec % 60)
  const m = Math.floor(sec / 60) % 60
  const h = Math.floor(sec / 3600)
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`
}
