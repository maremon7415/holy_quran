// Builds assets/db/quran-v<N>.db — the offline Quran shipped inside the app.
// Source of truth is the web app's committed corpus (../data/quran, Quran.com API v4),
// so the app and noorquran.io show identical text. Run: npm run build:db
//
// Tables
//   meta(key, value)                    schema/version + juz map
//   chapters(id, json)                  full chapter records (summaries included)
//   info(id, en, bn)                    long chapter introductions (HTML)
//   verses(...)                         one row per ayah, rowid = mushaf order (1..6236)
//   fts_en  (FTS5, porter)              English (Saheeh + Abdel Haleem) + transliteration
//   fts_x   (FTS5, unicode61)           normalised Arabic, Bangla, Bangla uccharon
import { DatabaseSync } from 'node:sqlite'
import { readFileSync, existsSync, rmSync, readdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { normalizeArabic } from '../../lib/quran/normalize.ts'
import { normalizeBangla, normalizeLatin, DB_VERSION } from '../src/data/search-normalize.ts'

const here = path.dirname(fileURLToPath(import.meta.url))
const data = path.resolve(here, '../../data/quran')
const outDir = path.resolve(here, '../assets/db')
const out = path.join(outDir, `quran-v${DB_VERSION}.db`)

for (const f of readdirSync(outDir)) if (/^quran-v\d+\.db/.test(f)) rmSync(path.join(outDir, f))
const read = (p) => JSON.parse(readFileSync(path.join(data, p), 'utf8'))

const db = new DatabaseSync(out)
db.exec(`
PRAGMA journal_mode = DELETE;
PRAGMA page_size = 4096;
CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE chapters (id INTEGER PRIMARY KEY, json TEXT NOT NULL);
CREATE TABLE info (id INTEGER PRIMARY KEY, en TEXT, bn TEXT);
CREATE TABLE verses (
  id INTEGER PRIMARY KEY,          -- mushaf order 1..6236
  s INTEGER NOT NULL, a INTEGER NOT NULL,
  ar TEXT NOT NULL, sim TEXT NOT NULL,
  en TEXT NOT NULL, enH TEXT, bn TEXT, tl TEXT, bt TEXT,
  j INTEGER NOT NULL, p INTEGER NOT NULL, h INTEGER NOT NULL, r INTEGER NOT NULL, sj INTEGER NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX verses_sa ON verses(s, a);
CREATE INDEX verses_p ON verses(p);
CREATE INDEX verses_j ON verses(j);
CREATE VIRTUAL TABLE fts_en USING fts5(en, enh, tl, content='', tokenize='porter unicode61 remove_diacritics 2');
CREATE VIRTUAL TABLE fts_x USING fts5(ar, bn, bt, content='', tokenize='unicode61 remove_diacritics 0');
`)

const chapters = read('chapters.json')
const insCh = db.prepare('INSERT INTO chapters (id, json) VALUES (?, ?)')
const insInfo = db.prepare('INSERT INTO info (id, en, bn) VALUES (?, ?, ?)')
const insV = db.prepare('INSERT INTO verses VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
const insEn = db.prepare('INSERT INTO fts_en (rowid, en, enh, tl) VALUES (?, ?, ?, ?)')
const insX = db.prepare('INSERT INTO fts_x (rowid, ar, bn, bt) VALUES (?, ?, ?, ?)')

db.exec('BEGIN')
let id = 0
for (const ch of chapters) {
  insCh.run(ch.id, JSON.stringify(ch))
  const infoPath = path.join(data, 'info', `${ch.id}.json`)
  if (existsSync(infoPath)) {
    const info = JSON.parse(readFileSync(infoPath, 'utf8'))
    insInfo.run(ch.id, info.en ?? null, info.bn ?? null)
  }
  const verses = read(`surah/${ch.id}.json`)
  const btPath = path.join(data, 'uccharon', `${ch.id}.json`)
  const bt = existsSync(btPath) ? JSON.parse(readFileSync(btPath, 'utf8')) : []
  if (verses.length !== ch.versesCount) throw new Error(`surah ${ch.id}: ${verses.length} verses, expected ${ch.versesCount}`)
  for (const v of verses) {
    id++
    const b = bt[v.n - 1] ?? null
    insV.run(id, ch.id, v.n, v.ar, v.sim, v.en, v.enH ?? null, v.bn ?? null, v.tl ?? null, b, v.j, v.p, v.h, v.r, v.s ? 1 : 0)
    insEn.run(id, normalizeLatin(v.en), normalizeLatin(v.enH ?? ''), normalizeLatin(v.tl ?? ''))
    insX.run(id, normalizeArabic(v.sim), normalizeBangla(v.bn ?? ''), normalizeBangla(b ?? ''))
  }
}
const setMeta = db.prepare('INSERT INTO meta (key, value) VALUES (?, ?)')
setMeta.run('version', String(DB_VERSION))
setMeta.run('verses', String(id))
setMeta.run('juzs', JSON.stringify(read('juzs.json')))
setMeta.run('source', 'Quran.com API v4 via noorquran.io data/quran')
db.exec('COMMIT')
if (id !== 6236) throw new Error(`expected 6236 verses, got ${id}`)
db.exec("INSERT INTO fts_en(fts_en) VALUES('optimize'); INSERT INTO fts_x(fts_x) VALUES('optimize'); VACUUM;")
db.close()
console.log(`wrote ${path.relative(process.cwd(), out)} (${id} verses)`)
