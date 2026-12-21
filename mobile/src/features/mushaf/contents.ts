import { pageAyahs } from '@shared/lib/mushaf/layout'
import { surahName } from '@/features/reader/format'
import { digits, type Lang } from '@/lib/format'

/** What a page holds: "Al-Baqarah 6–16" or "Al-Ikhlas – An-Nas". */
export function pageContents(lang: Lang, page: number): string {
  const a = pageAyahs(page)
  const f = a[0]
  const l = a[a.length - 1]
  if (f.surah !== l.surah) return `${surahName(f.surah, lang)} – ${surahName(l.surah, lang)}`
  return `${surahName(f.surah, lang)} ${digits(f.ayah, lang)}${l.ayah !== f.ayah ? `–${digits(l.ayah, lang)}` : ''}`
}
