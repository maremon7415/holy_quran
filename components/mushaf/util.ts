import { num } from '@/lib/i18n/t'
import { pageAyahs } from '@/lib/mushaf/layout'
import { surahNameFor } from '@/lib/i18n/surah-name'

/** "2:255" with localised digits. */
export const refNum = (lang: string, key: string) => num(lang, key)

/** What a page holds: "Al-Baqarah 6–16" or "Al-Ikhlas – An-Nas". */
export function pageContents(lang: string, page: number): string {
  const a = pageAyahs(page)
  const f = a[0]
  const l = a[a.length - 1]
  if (f.surah !== l.surah) return `${surahNameFor(lang, f.surah)} – ${surahNameFor(lang, l.surah)}`
  return `${surahNameFor(lang, f.surah)} ${num(lang, f.ayah)}${l.ayah !== f.ayah ? `–${num(lang, l.ayah)}` : ''}`
}
