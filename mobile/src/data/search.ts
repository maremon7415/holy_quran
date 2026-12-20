/**
 * Offline full-text search over the bundled Quran (FTS5). Typed text is folded the same way
 * as the index (search-normalize.ts) and every word is matched as a prefix, so results appear
 * while typing. "2:255", "255" within a surah, and surah names are handled by the caller.
 */
import type { SQLiteDatabase } from 'expo-sqlite'
import { normalizeArabic, detectScript } from '@shared/lib/quran/normalize'
import { parseSearchIntents } from '@shared/lib/quran/search-core'
import { normalizeBangla, normalizeLatin } from './search-normalize'
import type { VerseRow } from './quran-db'

export type SearchScript = 'en' | 'bn' | 'ar'
export type SearchLang = 'auto' | SearchScript
export interface SearchHit extends VerseRow {
  script: SearchScript
}
export interface SearchOptions {
  /** language to search ('auto' follows the script of the query) */
  lang?: SearchLang
  /** whole words only (no prefix matching) */
  exact?: boolean
}

export { detectScript }

/** words → FTS5 query: every word must match, as a prefix unless `exact`; quotes stop operators leaking in */
export function ftsQuery(words: string[], exact = false) {
  return words
    .filter(Boolean)
    .slice(0, 8)
    .map((w) => `"${w.replace(/"/g, '')}"${exact ? '' : '*'}`)
    .join(' ')
}

export function foldQuery(q: string, script: SearchScript) {
  if (script === 'ar') return normalizeArabic(q)
  if (script === 'bn') return normalizeBangla(q)
  return normalizeLatin(q)
}

export interface SearchFilters {
  surah?: number
  juz?: number
}

function prepare(q: string, opts: SearchOptions) {
  const script: SearchScript = opts.lang && opts.lang !== 'auto' ? opts.lang : detectScript(q)
  const words = foldQuery(q.slice(0, 200), script).split(' ').filter((w) => w.length > 0)
  if (!words.length) return null
  const match = ftsQuery(words, !!opts.exact)
  const table = script === 'en' ? 'fts_en' : 'fts_x'
  // Arabic searches the `ar` column only, Bangla searches translation + uccharon
  const scoped = script === 'ar' ? `{ar} : (${match})` : script === 'bn' ? `{bn bt} : (${match})` : match
  return { script, table, scoped }
}

function filterSql(f: SearchFilters, skip?: 'surah' | 'juz') {
  const sql: string[] = []
  const args: number[] = []
  if (f.surah && skip !== 'surah') { sql.push('AND v.s = ?'); args.push(f.surah) }
  if (f.juz && skip !== 'juz') { sql.push('AND v.j = ?'); args.push(f.juz) }
  return { sql: sql.join(' '), args }
}

export async function searchQuran(db: SQLiteDatabase, q: string, limit = 50, opts: SearchOptions = {}, filters: SearchFilters = {}): Promise<SearchHit[]> {
  const p = prepare(q, opts)
  if (!p) return []
  const f = filterSql(filters)
  try {
    const rows = await db.getAllAsync<VerseRow>(
      `SELECT v.id, v.s, v.a, v.ar, v.sim, v.en, v.enH, v.bn, v.tl, v.bt, v.j, v.p, v.h, v.r, v.sj
         FROM ${p.table} f JOIN verses v ON v.id = f.rowid
        WHERE ${p.table} MATCH ? ${f.sql} ORDER BY bm25(${p.table}) LIMIT ?`,
      p.scoped,
      ...f.args,
      limit,
    )
    return rows.map((r) => ({ ...r, script: p.script }))
  } catch {
    return [] // a query FTS5 cannot parse is "no results", never a crash
  }
}

/** Match counts per surah (respecting the juz filter) and per juz (respecting the surah filter). */
export async function searchFacets(db: SQLiteDatabase, q: string, opts: SearchOptions = {}, filters: SearchFilters = {}) {
  const p = prepare(q, opts)
  if (!p) return { surahs: [] as [number, number][], juzs: [] as [number, number][] }
  const group = async (col: 's' | 'j', skip: 'surah' | 'juz') => {
    const f = filterSql(filters, skip)
    const rows = await db.getAllAsync<{ k: number; c: number }>(
      `SELECT v.${col} AS k, COUNT(*) AS c FROM ${p.table} f JOIN verses v ON v.id = f.rowid
        WHERE ${p.table} MATCH ? ${f.sql} GROUP BY v.${col}`,
      p.scoped,
      ...f.args,
    )
    return rows.map((r) => [r.k, r.c] as [number, number])
  }
  try {
    const [surahs, juzs] = await Promise.all([group('s', 'surah'), group('j', 'juz')])
    return { surahs, juzs }
  } catch {
    return { surahs: [], juzs: [] }
  }
}

/** First verse on mushaf page `page`, for the "page 50" jump. */
export async function pageToRef(db: SQLiteDatabase, page: number): Promise<{ s: number; a: number } | null> {
  return db.getFirstAsync<{ s: number; a: number }>('SELECT s, a FROM verses WHERE p = ? ORDER BY id LIMIT 1', page)
}

/** "2:255", "2 255", "baqarah 255", "২:২৫৫" → [2, 255] (kept for callers that only want a verse) */
export function parseVerseRef(q: string): [number, number] | null {
  const i = parseSearchIntents(q).find((x) => x.kind === 'verse')
  return i && i.kind === 'verse' ? [i.surah, i.from] : null
}
