import 'server-only'
import { getUccharon, getVerses } from '@/lib/quran/data'
import type { MushafVerse } from './types'
import { pageAyahs } from './layout'

/** Text and translations of the ayahs printed on a page. */
export async function getPageVerses(page: number): Promise<MushafVerse[]> {
  return Promise.all(pageAyahs(page).map(async ({ surah, ayah }) => {
    const [vs, bt] = await Promise.all([getVerses(surah), getUccharon(surah)])
    const { sim: _sim, ...v } = vs[ayah - 1]
    void _sim
    return { ...v, surah, bt: bt[ayah - 1] ?? '' }
  }))
}
