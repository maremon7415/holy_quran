import 'server-only'
import { getChapters, getVerses } from './data'
import { detectScript, normalizeArabic, normalizeBangla, normalizeFor, normalizeLatin, type SearchScript } from './normalize'

interface Row {
  s: number; n: number; j: number; p: number
  /** loose Arabic (variants unified) */ ar: string
  /** exact Arabic (marks stripped only) */ arX: string
  en: string; bn: string
  text: { ar: string; en: string; bn: string }
}

/** Built once per server instance: every verse is normalised a single time, never per query. */
let index: Promise<Row[]> | null = null

function build(): Promise<Row[]> {
  return (async () => {
    const rows: Row[] = []
    for (let s = 1; s <= 114; s++) {
      for (const v of await getVerses(s)) {
        rows.push({
          s, n: v.n, j: v.j, p: v.p,
          ar: normalizeArabic(v.sim), arX: normalizeArabic(v.sim, true),
          en: normalizeLatin(`${v.en} ${v.enH} ${v.tl}`), bn: normalizeBangla(v.bn),
          text: { ar: v.ar, en: v.en, bn: v.bn },
        })
      }
    }
    return rows
  })()
}

export type SearchLang = 'auto' | SearchScript
export interface SearchOptions {
  /** only this surah */ surah?: number
  /** only this juz */ juz?: number
  /** which language to search ('auto' follows the script of the query) */ lang?: SearchLang
  /** exact: whole words, Arabic letter variants kept distinct */ exact?: boolean
}

export interface SearchHit { key: string; surah: number; ayah: number; juz: number; page: number; surahName: string; ar: string; en: string; bn: string; score: number }
export interface SearchFacets { surahs: { id: number; n: number }[]; juzs: { juz: number; n: number }[] }

export async function searchQuran(q: string, limit = 30, opts: SearchOptions = {}): Promise<{ total: number; hits: SearchHit[]; facets?: SearchFacets }> {
  const query = q.trim().slice(0, 200)
  if (query.length < 2) return { total: 0, hits: [] }
  index ??= build().catch((e) => { index = null; throw e })
  const rows = await index
  const chapters = await getChapters()
  const exact = !!opts.exact
  const qScript = detectScript(query)
  const field: SearchScript = opts.lang && opts.lang !== 'auto' ? opts.lang : qScript
  // Fold the query the way the chosen field was folded; a query in another script just finds nothing.
  const nq = field === 'ar' ? normalizeArabic(query, exact) : normalizeFor(query, field)
  const terms = nq.split(' ').filter(Boolean).slice(0, 8)
  if (!terms.length) return { total: 0, hits: [] } // punctuation-only queries normalise to nothing
  const key: 'ar' | 'arX' | 'en' | 'bn' = field === 'ar' ? (exact ? 'arX' : 'ar') : field
  const surahCount = new Map<number, number>()
  const juzCount = new Map<number, number>()
  const scored: SearchHit[] = []
  let total = 0
  for (const r of rows) {
    const hay = r[key]
    if (exact) {
      const padded = ` ${hay} `
      if (!terms.every((t) => padded.includes(` ${t} `))) continue
    } else if (!terms.every((t) => hay.includes(t))) continue
    const okSurah = !opts.surah || r.s === opts.surah
    const okJuz = !opts.juz || r.j === opts.juz
    if (okJuz) surahCount.set(r.s, (surahCount.get(r.s) ?? 0) + 1)
    if (okSurah) juzCount.set(r.j, (juzCount.get(r.j) ?? 0) + 1)
    if (!okSurah || !okJuz) continue
    total++
    let score = 1
    if (hay.includes(nq)) score += 5
    if (field !== 'ar' && terms.every((t) => ` ${hay} `.includes(` ${t} `))) score += 3
    score -= hay.length / 2000
    scored.push({ key: `${r.s}:${r.n}`, surah: r.s, ayah: r.n, juz: r.j, page: r.p, surahName: chapters[r.s - 1].nameSimple, ...r.text, score })
  }
  scored.sort((a, b) => b.score - a.score || a.surah - b.surah || a.ayah - b.ayah)
  const facets: SearchFacets = {
    surahs: [...surahCount].map(([id, n]) => ({ id, n })).sort((a, b) => b.n - a.n || a.id - b.id),
    juzs: [...juzCount].map(([juz, n]) => ({ juz, n })).sort((a, b) => a.juz - b.juz),
  }
  return { total, hits: scored.slice(0, limit), facets }
}

/** First verse on mushaf page `page` (Madani 604-page layout), for the "page 50" jump. */
export async function pageToRef(page: number): Promise<{ surah: number; ayah: number } | null> {
  index ??= build().catch((e) => { index = null; throw e })
  const r = (await index).find((x) => x.p === page)
  return r ? { surah: r.s, ayah: r.n } : null
}
