/**
 * QCF page fonts (King Fahd Glorious Quran Printing Complex, 1405H print). Every page has its own font; `item.glyph` in layout.ts is
 * only correct in the font of that page. The fonts are the Complex's property and are loaded from Quran Foundation's CDN on demand,
 * never copied into the repo. The CDN sends `Access-Control-Allow-Origin: *` and `Cache-Control: immutable`.
 * Sizes: woff2 15-75 KB (web), ttf 27-147 KB (React Native / expo-font).
 */
import { clampPage } from './layout'

export type FontFormat = 'woff2' | 'ttf'
export const MUSHAF_FONT_BASE = 'https://verses.quran.foundation/fonts/quran/hafs/v1'

export const pageFontUrl = (page: number, format: FontFormat = 'woff2') => `${MUSHAF_FONT_BASE}/${format}/p${clampPage(page)}.${format}`
export const pageFontFamily = (page: number) => `qcf-p${clampPage(page)}`

/** The basmala as printed on page 1 (the four words of 1:1), for the basmala lines of every other surah. Needs the page 1 font. */
export const BASMALA_GLYPHS = '\ufb51\ufb52\ufb53\ufb54'
/** natural width of BASMALA_GLYPHS in em */
export const BASMALA_EM = 4.52

/** 1:1 in Unicode, copied from data/quran/surah/1.json by script (tests/unit/mushaf-layout.test.ts compares them) */
export const BASMALA_TEXT = '\u0628\u0650\u0633\u0652\u0645\u0650 \u0671\u0644\u0644\u0651\u064e\u0647\u0650 \u0671\u0644\u0631\u0651\u064e\u062d\u0652\u0645\u064e\u0640\u0670\u0646\u0650 \u0671\u0644\u0631\u0651\u064e\u062d\u0650\u064a\u0645\u0650'

/** Pages whose fonts should be ready while `page` is open: itself, its neighbours nearest first, and page 1 for the basmala. */
export function fontsAround(page: number, radius = 2): number[] {
  const out = [clampPage(page)]
  for (let d = 1; d <= radius; d++) for (const p of [page + d, page - d]) if (p >= 1 && p <= 604) out.push(p)
  if (!out.includes(1)) out.push(1)
  return out
}

/** Ordinal juz names as printed in the page header. */
const JUZ_UNITS = ['', 'الأَوَّلُ', 'الثَّانِي', 'الثَّالِثُ', 'الرَّابِعُ', 'الخَامِسُ', 'السَّادِسُ', 'السَّابِعُ', 'الثَّامِنُ', 'التَّاسِعُ', 'العَاشِرُ']
const JUZ_TEENS = ['الحَادِي', 'الثَّانِي', 'الثَّالِثَ', 'الرَّابِعَ', 'الخَامِسَ', 'السَّادِسَ', 'السَّابِعَ', 'الثَّامِنَ', 'التَّاسِعَ']
export function juzNameAr(juz: number): string {
  if (juz <= 10) return `الجُزْءُ ${JUZ_UNITS[juz]}`
  if (juz < 20) return `الجُزْءُ ${JUZ_TEENS[juz - 11]} عَشَرَ`
  if (juz === 20) return 'الجُزْءُ العِشْرُونَ'
  if (juz === 30) return 'الجُزْءُ الثَّلَاثُونَ'
  return `الجُزْءُ ${juz === 21 ? 'الحَادِي' : JUZ_UNITS[juz - 20]} وَالعِشْرُونَ`
}
