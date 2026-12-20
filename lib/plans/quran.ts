/**
 * Position helpers for reading plans. A position is an "ayah ordinal": the 0-based index of an ayah in the whole
 * Quran (1:1 = 0 … 114:6 = 6235); `TOTAL_AYAHS` means "everything read". Pure, client + server + mobile safe.
 */
import { chapters } from '@/lib/quran/chapters'
import { TOTAL_AYAHS, TOTAL_PAGES, ayahOrdinal, pageStart } from '@/lib/hifz/pages'

export { TOTAL_AYAHS, TOTAL_PAGES, ayahOrdinal }

/** ordinal of the first ayah of each juz (data/quran/juzs.json `first - 1`), plus the end sentinel */
export const JUZ_START_ORD: readonly number[] = [
  0, 148, 259, 385, 516, 640, 750, 899, 1041, 1200, 1327, 1478, 1648, 1802, 2029, 2214, 2483, 2673, 2875, 3214, 3385, 3563, 3732, 4089, 4264, 4510, 4705,
  5104, 5241, 5672, TOTAL_AYAHS,
]

let surahStarts: number[] | null = null
const surahStartOrds = () => {
  if (!surahStarts) {
    surahStarts = []
    let n = 0
    for (const c of chapters) {
      surahStarts.push(n)
      n += c.versesCount
    }
  }
  return surahStarts
}

/** ordinal → [surah, ayah]. Clamps into the Quran. */
export function ordToAyah(ord: number): [number, number] {
  const o = Math.max(0, Math.min(TOTAL_AYAHS - 1, Math.floor(ord)))
  const starts = surahStartOrds()
  let lo = 0
  let hi = starts.length - 1
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if (starts[mid] <= o) lo = mid
    else hi = mid - 1
  }
  return [lo + 1, o - starts[lo] + 1]
}

let pageOrds: number[] | null = null
/** ordinal of the first ayah of every mushaf page (index 0 = page 1), plus TOTAL_AYAHS at index 604 */
export function pageStartOrds(): number[] {
  if (!pageOrds) {
    pageOrds = []
    for (let p = 1; p <= TOTAL_PAGES; p++) pageOrds.push(ayahOrdinal(...pageStart(p)))
    pageOrds.push(TOTAL_AYAHS)
  }
  return pageOrds
}

/** 0-based page index (0..603) containing an ordinal */
export function pageIndexOf(ord: number): number {
  const ps = pageStartOrds()
  const o = Math.max(0, Math.min(TOTAL_AYAHS - 1, Math.floor(ord)))
  let lo = 0
  let hi = TOTAL_PAGES - 1
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if (ps[mid] <= o) lo = mid
    else hi = mid - 1
  }
  return lo
}

/** nearest page-start ordinal to `ord` (0..TOTAL_AYAHS) */
export function snapToPage(ord: number): number {
  const ps = pageStartOrds()
  const o = Math.max(0, Math.min(TOTAL_AYAHS, ord))
  if (o >= TOTAL_AYAHS) return TOTAL_AYAHS
  const i = pageIndexOf(o)
  return o - ps[i] <= ps[i + 1] - o ? ps[i] : ps[i + 1]
}

/** juz (1..30) of an ordinal */
export function juzOfOrd(ord: number): number {
  const o = Math.max(0, Math.min(TOTAL_AYAHS - 1, Math.floor(ord)))
  let j = 0
  while (j < 29 && JUZ_START_ORD[j + 1] <= o) j++
  return j + 1
}

/** 0-based page index where each juz begins (the page that contains its first ayah); index 30 = TOTAL_PAGES */
export function juzStartPages(): number[] {
  return [...JUZ_START_ORD.slice(0, 30).map(pageIndexOf), TOTAL_PAGES]
}
