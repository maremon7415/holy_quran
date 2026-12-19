/** Network enrichments for the reader (Quran.com API v4, same endpoints as the web), cached by React Query. */
import { useQuery } from '@tanstack/react-query'
import { fetchTajweed, fetchWbw, fetchTafsir } from '@shared/lib/reader/quran-api'
import { parseTajweed, type TajweedSeg } from './tajweed'
import { parseHtml } from './html'

const day = 24 * 60 * 60_000
const cache = { staleTime: Infinity, gcTime: 2 * day, retry: 1 } as const

/** verse key → tajweed segments for a chapter */
export function useTajweed(chapter: number, enabled: boolean) {
  return useQuery({
    queryKey: ['tajweed', chapter],
    queryFn: async () => {
      const map = await fetchTajweed(chapter)
      const out: Record<string, TajweedSeg[]> = {}
      for (const k in map) out[k] = parseTajweed(map[k])
      return out
    },
    enabled,
    ...cache,
  })
}

/** verse key → words (Arabic, translation, transliteration, audio path) */
export function useWbw(chapter: number, lang: 'en' | 'bn', enabled: boolean) {
  return useQuery({ queryKey: ['wbw', chapter, lang], queryFn: () => fetchWbw(chapter, lang), enabled, ...cache })
}

export function useTafsir(id: number, key: string) {
  return useQuery({
    queryKey: ['tafsir', id, key],
    queryFn: async () => {
      const t = await fetchTafsir(id, key)
      return { ...t, blocks: parseHtml(t.text) }
    },
    ...cache,
  })
}
