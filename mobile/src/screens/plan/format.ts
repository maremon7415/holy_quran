import { getChapterLite, surahNamesBn } from '@shared/lib/quran/chapters'
import { juzSpan, minutesFor, portionEnds, type Portion } from '@shared/lib/plans'
import type { Tr } from '@shared/lib/i18n/t'

type Lang = 'en' | 'bn' | 'ar'

export const surahName = (lang: Lang, s: number) => (lang === 'bn' ? surahNamesBn[s - 1] : lang === 'ar' ? getChapterLite(s).nameArabic : getChapterLite(s).nameSimple)

/** "Juz 5" / "Juz 5–6" */
export function juzLabel(t: (v: Tr) => string, n: (x: number | string) => string, p: Pick<Portion, 'from' | 'to'>) {
  const [a, b] = juzSpan(p)
  const w = t({ en: 'Juz', bn: 'পারা', ar: 'الجزء' })
  return a === b ? `${w} ${n(a)}` : `${w} ${n(a)}–${n(b)}`
}

/** "Al-Baqarah 142 → Al-Baqarah 252" */
export function rangeLabel(lang: Lang, n: (x: number | string) => string, p: Pick<Portion, 'from' | 'to'>) {
  const { start, end } = portionEnds(p)
  return `${surahName(lang, start[0])} ${n(start[1])} → ${surahName(lang, end[0])} ${n(end[1])}`
}

export const minutesLabel = (t: (v: Tr) => string, n: (x: number | string) => string, p: Pick<Portion, 'ayahs'>) => {
  const m = minutesFor(p)
  return t({ en: `about ${m} min`, bn: `প্রায় ${n(m)} মিনিট`, ar: `نحو ${n(m)} دقيقة` })
}

/** "Sun, 12 Jan" in the UI language */
export function dateLabel(iso: string, lang: Lang, withYear = false) {
  const [y, m, d] = iso.split('-').map(Number)
  const loc = lang === 'bn' ? 'bn-BD' : lang === 'ar' ? 'ar-EG' : 'en-GB'
  try {
    return new Date(y, m - 1, d).toLocaleDateString(loc, { weekday: 'short', day: 'numeric', month: 'short', ...(withYear ? { year: 'numeric' } : {}) })
  } catch {
    return iso
  }
}
