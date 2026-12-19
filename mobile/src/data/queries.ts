/** React Query wrappers for the bundled database — cached, deduped, never refetched (the data is static). */
import { useQuery } from '@tanstack/react-query'
import { quran } from './quran-db'
import { useQuranDb } from './quran-db'

const forever = { staleTime: Infinity, gcTime: 30 * 60_000 } as const

export function useVerse(s: number, a: number) {
  const db = useQuranDb()
  return useQuery({ queryKey: ['verse', s, a], queryFn: () => quran.verse(db, s, a), ...forever })
}
export function useSurahVerses(s: number) {
  const db = useQuranDb()
  return useQuery({ queryKey: ['surah', s], queryFn: () => quran.surah(db, s), ...forever })
}
export function useChapter(s: number) {
  const db = useQuranDb()
  return useQuery({ queryKey: ['chapter', s], queryFn: () => quran.chapter(db, s), ...forever })
}
export function useJuzs() {
  const db = useQuranDb()
  return useQuery({ queryKey: ['juzs'], queryFn: () => quran.juzs(db), ...forever })
}
export function useChapterInfo(s: number) {
  const db = useQuranDb()
  return useQuery({ queryKey: ['info', s], queryFn: () => quran.info(db, s), ...forever })
}
