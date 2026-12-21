/** A dua named by a guide: one of the guide's own (data/guide/duas.ts) or an existing /dua/{slug} entry. Pure. */
import { duaBySlug } from '../../data/content/duas'
import { guideDuas, siteDuas } from '../../data/guide/duas'
import type { GuideDua, L } from '../../data/guide/types'

export interface ResolvedDua extends Omit<GuideDua, 'refs'> {
  refs: string[]
  /** every passage of a Quran dua that has more than one (the three Quls); `quran` is the first */
  passages?: string[]
  /** printed source of a /dua entry ("Sahih al-Bukhari 6312") */
  source?: string
}

export function resolveDua(id: string): ResolvedDua | null {
  const own = guideDuas.find((d) => d.id === id)
  if (own) return own
  const d = duaBySlug(id)
  if (!d) return null
  // Quran duas keep their text in data/quran
  const passages = d.ar ? undefined : d.refs
  const more = siteDuas[id]
  return { id, slug: d.slug, title: d.title as L, ar: d.ar, quran: passages?.[0], passages, tl: d.tl, tlBn: more?.tlBn, meaning: d.meaning as L | undefined, refs: more?.refs ?? [], source: d.source }
}
