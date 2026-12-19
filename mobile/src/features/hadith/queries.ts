import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { CollectionSlug, HadithLang } from '@shared/lib/hadith/collections'
import { normalizeArabic } from '@shared/lib/quran/normalize'
import { getBook, getEditionTexts, getHadith, type EditionHit } from './model'

const HOUR = 3_600_000
const keep = { staleTime: 24 * HOUR, gcTime: 6 * HOUR, retry: false } as const

export const useHadith = (collection: string, number: number) => useQuery({ queryKey: ['hadith', collection, number], queryFn: () => getHadith(collection, number), ...keep })
export const useBook = (collection: string, book: number) => useQuery({ queryKey: ['hadith-book', collection, book], queryFn: () => getBook(collection, book), ...keep })

/** Downloads one language edition on demand; the parsed texts stay in the query cache for the session. */
export function useEditionSearch(collection: CollectionSlug, lang: HadithLang) {
  const qc = useQueryClient()
  const key = ['hadith-edition', collection, lang]
  const cached = qc.getQueryData<EditionHit[]>(key)
  const load = useMutation({
    mutationFn: async () => {
      const rows = await getEditionTexts(collection, lang)
      qc.setQueryData(key, rows, { updatedAt: Date.now() })
      return rows
    },
  })
  return { rows: cached ?? load.data, load: load.mutate, loading: load.isPending, error: load.isError }
}

const norm = (s: string, lang: HadithLang) => (lang === 'ar' ? normalizeArabic(s) : s.toLowerCase())

/** AND-match every word; rank by where the first word appears and how short the text is. */
export function searchTexts(rows: EditionHit[], q: string, lang: HadithLang, limit = 60) {
  const words = norm(q, lang).split(/[\s,.;:!?()"“”'‘’]+/).filter((w) => w.length > 1)
  if (!words.length) return []
  const out: { number: number; text: string; score: number }[] = []
  for (const r of rows) {
    const low = norm(r.text, lang)
    let first = Infinity
    let ok = true
    for (const w of words) {
      const i = low.indexOf(w)
      if (i < 0) {
        ok = false
        break
      }
      first = Math.min(first, i)
    }
    if (ok) out.push({ number: r.number, text: r.text, score: first + r.text.length / 20 })
  }
  return out.sort((a, b) => a.score - b.score).slice(0, limit)
}
