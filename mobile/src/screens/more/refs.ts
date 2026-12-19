import { useQuery } from '@tanstack/react-query'
import { quran, useQuranDb } from '@/data/quran-db'

/** "94:5-6" → ["94:5", "94:6"]; plain refs pass through. */
export function expandRefs(refs: string[] | undefined): string[] {
  const out: string[] = []
  for (const r of refs ?? []) {
    const m = r.match(/^(\d+):(\d+)(?:-(\d+))?$/)
    if (!m) continue
    const [, s, a, b] = m
    const to = b ? Number(b) : Number(a)
    for (let i = Number(a); i <= Math.min(to, Number(a) + 60); i++) out.push(`${s}:${i}`)
  }
  return out
}

/** Ayah rows for a list of refs from the bundled database (cached; the data is static). */
export function useRefVerses(refs: string[] | undefined) {
  const db = useQuranDb()
  const keys = expandRefs(refs)
  return useQuery({ queryKey: ['refs', keys.join(',')], queryFn: () => quran.refs(db, keys), enabled: keys.length > 0, staleTime: Infinity, gcTime: 30 * 60_000 })
}
