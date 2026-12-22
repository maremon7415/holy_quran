/**
 * The bundled offline Quran (assets/db/quran-v<N>.db, built by scripts/build-quran-db.mjs from
 * the same corpus as noorquran.io). Read-only; user data never goes in here.
 */
import { SQLiteProvider, useSQLiteContext, defaultDatabaseDirectory, deleteDatabaseAsync, type SQLiteDatabase, type SQLiteProviderAssetSource } from 'expo-sqlite'
import { File } from 'expo-file-system'
import { Platform } from 'react-native'
import { Suspense, type PropsWithChildren, type ReactNode } from 'react'
import { DB_VERSION } from './search-normalize'

export const QURAN_DB = `quran-v${DB_VERSION}.db`

/** names the database whose copy out of the app bundle finished and opened */
const READY_KEY = 'noor-quran-db'
const TOTAL_AYAHS = 6236

/**
 * The bundled file is only needed until it has been copied once. Passing it on every launch makes Android read and hash
 * all 15 MB of it before the database opens (expo-asset compares its cached copy with the md5). Until a copy is known to
 * be good it is overwritten, so a first launch that was killed half-way can't leave a cut-off database behind.
 */
function assetSource(): SQLiteProviderAssetSource | undefined {
  const assetId = require('@/assets/db/quran-v1.db')
  if (Platform.OS === 'web') return { assetId }
  try {
    if (localStorage.getItem(READY_KEY) === QURAN_DB && new File(`file://${defaultDatabaseDirectory}/${QURAN_DB}`).exists) return undefined
  } catch {}
  return { assetId, forceOverwrite: true }
}
// one object for the whole run: the provider reuses the open database only while this is identical
let source: { asset: SQLiteProviderAssetSource | undefined } | null = null

async function onInit(db: SQLiteDatabase) {
  await db.execAsync('PRAGMA query_only = 1;')
  // counts over the index at the end of the file: the copy is whole
  if (Platform.OS !== 'web' && localStorage.getItem(READY_KEY) !== QURAN_DB) {
    const row = await db.getFirstAsync<{ n: number }>('SELECT COUNT(*) AS n FROM verses')
    if (row?.n === TOTAL_AYAHS) localStorage.setItem(READY_KEY, QURAN_DB)
  }
  // drop databases shipped by older app versions (fire-and-forget; never blocks startup)
  for (let v = 1; v < DB_VERSION; v++) deleteDatabaseAsync(`quran-v${v}.db`).catch(() => {})
}

export function QuranDbProvider({ children, fallback }: PropsWithChildren<{ fallback: ReactNode }>) {
  source ??= { asset: assetSource() }
  return (
    <Suspense fallback={fallback}>
      <SQLiteProvider databaseName={QURAN_DB} assetSource={source.asset} onInit={onInit} useSuspense>
        {children}
      </SQLiteProvider>
    </Suspense>
  )
}

export const useQuranDb = useSQLiteContext

export interface VerseRow {
  id: number
  s: number
  a: number
  ar: string
  sim: string
  en: string
  enH: string | null
  bn: string | null
  tl: string | null
  bt: string | null
  j: number
  p: number
  h: number
  r: number
  sj: number
}

export interface ChapterFull {
  id: number
  slug: string
  nameSimple: string
  nameComplex: string
  nameArabic: string
  nameBn: string
  meaning: string
  revelationPlace: 'makkah' | 'madinah'
  revelationOrder: number
  bismillahPre: boolean
  versesCount: number
  pages: [number, number]
  summaryEn: string | null
  summaryBn: string | null
}

export interface JuzRow {
  juz: number
  map: Record<string, string>
  first: number
  last: number
  count: number
}

/** corrupt rows must never crash a screen: null instead of a throw */
function parseJson<T>(raw: string): T | null {
  try {
    return JSON.parse(raw) as T
  } catch {
    return null
  }
}

const COLS = 'id, s, a, ar, sim, en, enH, bn, tl, bt, j, p, h, r, sj'

export const quran = {
  surah: (db: SQLiteDatabase, s: number) => db.getAllAsync<VerseRow>(`SELECT ${COLS} FROM verses WHERE s = ? ORDER BY a`, s),
  page: (db: SQLiteDatabase, p: number) => db.getAllAsync<VerseRow>(`SELECT ${COLS} FROM verses WHERE p = ? ORDER BY id`, p),
  juz: (db: SQLiteDatabase, j: number) => db.getAllAsync<VerseRow>(`SELECT ${COLS} FROM verses WHERE j = ? ORDER BY id`, j),
  verse: (db: SQLiteDatabase, s: number, a: number) => db.getFirstAsync<VerseRow>(`SELECT ${COLS} FROM verses WHERE s = ? AND a = ?`, s, a),
  byId: (db: SQLiteDatabase, id: number) => db.getFirstAsync<VerseRow>(`SELECT ${COLS} FROM verses WHERE id = ?`, id),
  /** several "s:a" refs, kept in the given order */
  refs: async (db: SQLiteDatabase, refs: string[]) => {
    const pairs = refs.map((r) => r.split(':').map(Number)).filter(([s, a]) => s > 0 && a > 0)
    if (!pairs.length) return []
    const rows = await db.getAllAsync<VerseRow>(`SELECT ${COLS} FROM verses WHERE ${pairs.map(() => '(s = ? AND a = ?)').join(' OR ')}`, ...pairs.flat())
    const key = (s: number, a: number) => `${s}:${a}`
    const map = new Map(rows.map((r) => [key(r.s, r.a), r]))
    return pairs.map(([s, a]) => map.get(key(s, a))).filter((r): r is VerseRow => !!r)
  },
  chapter: async (db: SQLiteDatabase, id: number) => {
    const row = await db.getFirstAsync<{ json: string }>('SELECT json FROM chapters WHERE id = ?', id)
    return row ? parseJson<ChapterFull>(row.json) : null
  },
  info: (db: SQLiteDatabase, id: number) => db.getFirstAsync<{ en: string | null; bn: string | null }>('SELECT en, bn FROM info WHERE id = ?', id),
  juzs: async (db: SQLiteDatabase) => {
    const row = await db.getFirstAsync<{ value: string }>("SELECT value FROM meta WHERE key = 'juzs'")
    return (row ? parseJson<JuzRow[]>(row.value) : null) ?? []
  },
  /** first page of each surah etc. are in chapters; this maps page → first verse for page navigation */
  pageStart: (db: SQLiteDatabase, p: number) => db.getFirstAsync<{ s: number; a: number }>('SELECT s, a FROM verses WHERE p = ? ORDER BY id LIMIT 1', p),
}
