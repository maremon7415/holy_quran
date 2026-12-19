/**
 * Offline full-text search over the bundled Quran (FTS5). Typed text is folded the same way
 * as the index (search-normalize.ts) and every word is matched as a prefix, so results appear
 * while typing. "2:255", "255" within a surah, and surah names are handled by the caller.
 */
import type { SQLiteDatabase } from 'expo-sqlite'
import { normalizeArabic, isArabic, isBangla } from '@shared/lib/quran/normalize'
import { normalizeBangla, normalizeLatin } from './search-normalize'
import type { VerseRow } from './quran-db'

export type SearchScript = 'en' | 'bn' | 'ar'
export interface SearchHit extends VerseRow {
  script: SearchScript
}

export function detectScript(q: string): SearchScript {
  return isArabic(q) ? 'ar' : isBangla(q) ? 'bn' : 'en'
}

/** words → FTS5 query: every word must match, as a prefix; quotes stop operators leaking in */
export function ftsQuery(words: string[]) {
  return words
    .filter(Boolean)
    .slice(0, 8)
    .map((w) => `"${w.replace(/"/g, '')}"*`)
    .join(' ')
}

export function foldQuery(q: string, script: SearchScript) {
  if (script === 'ar') return normalizeArabic(q)
  if (script === 'bn') return normalizeBangla(q)
  return normalizeLatin(q)
}

export async function searchQuran(db: SQLiteDatabase, q: string, limit = 50): Promise<SearchHit[]> {
  const script = detectScript(q)
  const folded = foldQuery(q, script)
  const words = folded.split(' ').filter((w) => w.length > 0)
  if (!words.length) return []
  const match = ftsQuery(words)
  const table = script === 'en' ? 'fts_en' : 'fts_x'
  // Arabic searches the `ar` column only, Bangla searches translation + uccharon
  const scoped = script === 'ar' ? `{ar} : (${match})` : script === 'bn' ? `{bn bt} : (${match})` : match
  const rows = await db.getAllAsync<VerseRow>(
    `SELECT v.id, v.s, v.a, v.ar, v.sim, v.en, v.enH, v.bn, v.tl, v.bt, v.j, v.p, v.h, v.r, v.sj
       FROM ${table} f JOIN verses v ON v.id = f.rowid
      WHERE ${table} MATCH ? ORDER BY bm25(${table}) LIMIT ?`,
    scoped,
    limit,
  )
  return rows.map((r) => ({ ...r, script }))
}

/** "2:255", "2 255", "২:২৫৫" → [2, 255] */
export function parseVerseRef(q: string): [number, number] | null {
  const ascii = q.replace(/[০-৯]/g, (d) => String('০১২৩৪৫৬৭৮৯'.indexOf(d))).replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
  const m = ascii.trim().match(/^(\d{1,3})\s*[:.\s]\s*(\d{1,3})$/)
  if (!m) return null
  const s = +m[1]
  const a = +m[2]
  return s >= 1 && s <= 114 && a >= 1 ? [s, a] : null
}
