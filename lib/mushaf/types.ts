import type { Verse } from '@/lib/quran/types'

/** One ayah as served by /mushaf/data/[page]. */
export type MushafVerse = Omit<Verse, 'sim'> & { surah: number; /** Bangla uccharon */ bt: string }
