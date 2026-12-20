/**
 * Pure Quran search logic shared by the website and the mobile app: query intent parsing
 * ("2:255", "baqarah 255", "juz 30", "পারা ৩০", "page 50"), typo-tolerant surah-name matching,
 * safe highlighting segments and topic matching. No I/O, no React, no server-only imports.
 */
import { chapters } from './chapters'
import { surahNamesBn } from './surah-names-bn'
import { detectScript, foldWithMap, normalizeArabic, normalizeBangla, normalizeLatin, toAsciiDigits, type SearchScript } from './normalize'

export { detectScript } from './normalize'
export type { SearchScript } from './normalize'

export const MAX_PAGE = 604
export const MAX_JUZ = 30

/* ------------------------------------------------------------------ edit distance */

/** Damerau-Levenshtein (optimal string alignment) with an early exit above `max`. */
export function editDistance(a: string, b: string, max = 3): number {
  if (a === b) return 0
  if (Math.abs(a.length - b.length) > max) return max + 1
  const al = a.length
  const bl = b.length
  let prev2: number[] = []
  let prev: number[] = Array.from({ length: bl + 1 }, (_, j) => j)
  for (let i = 1; i <= al; i++) {
    const cur: number[] = [i]
    let rowMin = i
    for (let j = 1; j <= bl; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, prev2[j - 2] + 1)
      cur[j] = v
      if (v < rowMin) rowMin = v
    }
    if (rowMin > max) return max + 1
    prev2 = prev
    prev = cur
  }
  return prev[bl]
}

/* ------------------------------------------------------------------ surah-name matching */

const ARTICLE = /^(?:al|an|ar|as|at|ad|az|ash|adh|ath|ah)(?=[a-z]{3,})/
/** Phonetic key for Latin transliterations: yaseen / ya-sin / Yasin all become "yasin". */
export function translitKey(input: string): string {
  let s = normalizeLatin(input).replace(/\s+/g, '')
  s = s
    .replace(/ou|oo|uu/g, 'u')
    .replace(/ee|ii|ei|ey|ie/g, 'i')
    .replace(/aa/g, 'a')
    .replace(/aw/g, 'au')
    .replace(/ph/g, 'f')
    .replace(/ck/g, 'k')
    .replace(/q/g, 'k')
    .replace(/dh|zh/g, 'z')
    .replace(/th/g, 's')
    .replace(/(.)\1+/g, '$1')
    .replace(/(?<=a)h$/, '')
  return s
}
const stripArticle = (k: string) => {
  const r = k.replace(ARTICLE, '')
  return r.length >= 3 ? r : k
}

/** Phonetic key for Bangla names (ছ/স/শ/ষ, ন/ণ, জ/য merged; conjunct markers dropped). */
export function banglaKey(input: string): string {
  return normalizeBangla(input)
    .replace(/[\s()]/g, '')
    .replace(/ক্ব/g, 'ক')
    .replace(/ত্ব/g, 'ত')
    .replace(/[ছশষ]/g, 'স')
    .replace(/ণ/g, 'ন')
    .replace(/য/g, 'জ')
    .replace(/\u09CD/g, '')
    .replace(/(.)\1+/g, '$1')
}
const stripBnArticle = (k: string) => {
  const r = k.replace(/^(?:আল|আন|আর|আস|আত|আদ|আয|আশ|আছ)/, '')
  return r.length >= 3 ? r : k
}
function arabicKey(s: string): string {
  return normalizeArabic(s).replace(/\s+/g, '')
}
const stripArArticle = (k: string) => (k.startsWith('ال') && k.length > 4 ? k.slice(2) : k)

/** Extra, commonly typed names. Keyed by surah id; any script. */
const EXTRA_NAMES: Record<number, string[]> = {
  1: ['fatiha', 'fateha', 'fatihah', 'opening', 'ফাতিহা', 'ফাতেহা', 'الفاتحه'],
  2: ['bakara', 'baqara', 'bakarah', 'cow', 'বাকারা', 'বাকারাহ', 'বাকারাহ্'],
  3: ['imran', 'al imran', 'ale imran', 'aal imran', 'ইমরান', 'আলে ইমরান'],
  17: ['isra', 'bani israil', 'bani israel', 'ইসরা'],
  18: ['kahf', 'kahaf', 'cave', 'কাহফ'],
  20: ['taha', 'ta ha', 'tahaa', 'তা-হা', 'তোয়াহা', 'তোয়া-হা'],
  36: ['yasin', 'ya sin', 'yaseen', 'yaaseen', 'ya seen', 'ইয়াসিন', 'ইয়াছিন', 'ইয়াসীন'],
  55: ['rahman', 'rehman', 'রহমান', 'রাহমান'],
  67: ['mulk', 'tabarak', 'tabarakallazi', 'মুলক', 'তাবারাকা'],
  112: ['ikhlas', 'ikhlaas', 'tawhid', 'tauhid', 'ইখলাস', 'এখলাস'],
  113: ['falaq', 'falak', 'ফালাক'],
  114: ['nas', 'naas', 'নাস'],
  109: ['kafirun', 'kafiroon', 'কাফিরুন'],
  108: ['kawthar', 'kausar', 'kauthar', 'কাউসার'],
  56: ['waqia', 'waqiah', 'waqi\'a', 'ওয়াকিয়া'],
  32: ['sajda', 'sajdah', 'সিজদা', 'সাজদা'],
  93: ['duha', 'zuha', 'dhuha', 'দোহা', 'যোহা'],
}

interface Alias { key: string; bare: string; bonus: number }
type AliasIndex = Record<SearchScript, Alias[][]> // [script][surahId-1]

let aliasIndex: AliasIndex | null = null
function buildAliasIndex(): AliasIndex {
  const en: Alias[][] = []
  const bn: Alias[][] = []
  const ar: Alias[][] = []
  const addEn = (list: Alias[], s: string, bonus = 0) => {
    const key = translitKey(s)
    if (key.length >= 2 && !list.some((a) => a.key === key)) list.push({ key, bare: stripArticle(key), bonus })
  }
  const addBn = (list: Alias[], s: string, bonus = 0) => {
    const key = banglaKey(s)
    if (key.length >= 2 && !list.some((a) => a.key === key)) list.push({ key, bare: stripBnArticle(key), bonus })
  }
  const addAr = (list: Alias[], s: string, bonus = 0) => {
    const key = arabicKey(s)
    if (key.length >= 2 && !list.some((a) => a.key === key)) list.push({ key, bare: stripArArticle(key), bonus })
  }
  for (const c of chapters) {
    const e: Alias[] = []
    const b: Alias[] = []
    const a: Alias[] = []
    addEn(e, c.nameSimple)
    addEn(e, c.slug)
    addEn(e, c.meaning.replace(/^the\s+/i, ''), -12)
    addBn(b, surahNamesBn[c.id - 1] ?? '')
    addBn(b, (surahNamesBn[c.id - 1] ?? '').replace(/\(.*?\)/g, ''))
    for (const m of (surahNamesBn[c.id - 1] ?? '').matchAll(/\(([^)]+)\)/g)) addBn(b, m[1])
    if (c.nameBn) addBn(b, c.nameBn, -12)
    addAr(a, c.nameArabic)
    for (const x of EXTRA_NAMES[c.id] ?? []) {
      if (/[\u0980-\u09FF]/.test(x)) addBn(b, x)
      else if (/[\u0600-\u06FF]/.test(x)) addAr(a, x)
      else addEn(e, x)
    }
    en.push(e)
    bn.push(b)
    ar.push(a)
  }
  return { en, bn, ar }
}

/** Allowed typos for a key of this length. Short names must match exactly. */
const maxTypos = (len: number) => (len <= 4 ? 0 : len <= 8 ? 1 : 2)

function scoreAlias(q: string, qBare: string, al: Alias): number {
  let best = 0
  for (const [a, b] of [
    [q, al.key],
    [qBare, al.bare],
    [q, al.bare],
    [qBare, al.key],
  ] as const) {
    if (!a || !b) continue
    let s = 0
    if (a === b) s = 100
    else if (a.length >= 3 && b.startsWith(a)) s = 86 - Math.min(14, b.length - a.length)
    else if (a.length >= 5 && b.includes(a)) s = 56
    else {
      const m = maxTypos(Math.min(a.length, b.length))
      if (m > 0) {
        const d = editDistance(a, b, m)
        if (d <= m) s = 76 - 12 * d
      }
    }
    if (s > best) best = s
  }
  return best ? best + al.bonus : 0
}

export interface SurahMatch { id: number; score: number }

/**
 * Surahs whose name resembles `query` (Latin, Bangla or Arabic script), best first.
 * Tolerates transliteration variants (yasin / ya-sin / yaseen), a missing "al-" article and small typos.
 */
export function matchSurahNames(query: string, limit = 3, minScore = 50): SurahMatch[] {
  const q = query.trim()
  if (!q || /^\d+$/.test(toAsciiDigits(q))) return []
  aliasIndex ??= buildAliasIndex()
  const script = detectScript(q)
  let key: string
  let bare: string
  if (script === 'ar') {
    key = arabicKey(q)
    bare = stripArArticle(key)
  } else if (script === 'bn') {
    key = banglaKey(q)
    bare = stripBnArticle(key)
  } else {
    key = translitKey(q)
    bare = stripArticle(key)
  }
  if (key.length < 2) return []
  const idx = aliasIndex[script]
  const out: SurahMatch[] = []
  for (let i = 0; i < idx.length; i++) {
    let best = 0
    for (const al of idx[i]) {
      const s = scoreAlias(key, bare, al)
      if (s > best) best = s
    }
    if (best >= minScore) out.push({ id: i + 1, score: best })
  }
  out.sort((a, b) => b.score - a.score || a.id - b.id)
  return out.slice(0, limit)
}

/* ------------------------------------------------------------------ intents ("Go to") */

export type SearchIntent =
  | { kind: 'verse'; surah: number; from: number; to: number }
  | { kind: 'surah'; surah: number; score: number }
  | { kind: 'juz'; juz: number }
  | { kind: 'page'; page: number; surah: number }

/** Surah that holds mushaf page `page` (the last surah starting on or before it). */
export function surahOfPage(page: number): number {
  const hit = chapters.find((c) => c.pages[0] <= page && page <= c.pages[1])
  if (hit) return hit.id
  let id = 1
  for (const c of chapters) if (c.pages[0] <= page) id = c.id
  return id
}

const SURAH_KW = '(?:surah|sura|surat|soorah|সূরা|সুরা|سورة|سوره)'
const AYAH_KW = '(?:ayah|ayat|aya|verse|আয়াত|আয়াতে|آية|اية|آيه|ايه)'
const JUZ_KW = '(?:juz|juzz|jus|jozz|para|paara|parah|পারা|জুয|জুয়|জুজ|جزء|الجزء|جز)'
const PAGE_KW = '(?:page|pg|p|পৃষ্ঠা|পৃষ্ঠা|পাতা|صفحة|صفحه|ص)'

const reJuzPre = new RegExp(`^${JUZ_KW}\\s*[:.\\-]?\\s*(\\d{1,2})$`, 'i')
const reJuzPost = new RegExp(`^(\\d{1,2})\\s*${JUZ_KW}$`, 'i')
const rePagePre = new RegExp(`^${PAGE_KW}\\s*[:.\\-]?\\s*(\\d{1,3})$`, 'i')
const rePagePost = new RegExp(`^(\\d{1,3})\\s*${PAGE_KW}$`, 'i')
const reNumRef = new RegExp(`^(?:${SURAH_KW}\\s*)?(\\d{1,3})\\s*(?:[:.,/]|\\s)\\s*(?:${AYAH_KW}\\s*)?(\\d{1,3})(?:\\s*[-–—]\\s*(\\d{1,3}))?$`, 'i')
const reNameRef = new RegExp(`^(?:${SURAH_KW}\\s*)?([^\\d:.,/]+?)\\s*(?:[:.,/]|\\s)?\\s*(?:${AYAH_KW}\\s*)?(\\d{1,3})(?:\\s*[-–—]\\s*(\\d{1,3}))?$`, 'i')
const reSurahOnly = new RegExp(`^${SURAH_KW}\\s*(\\d{1,3})$`, 'i')

function verseIntent(surah: number, a: string, b?: string): SearchIntent | null {
  const ch = chapters[surah - 1]
  if (!ch) return null
  const from = +a
  if (from < 1 || from > ch.versesCount) return null
  let to = b ? +b : from
  if (to < from || to > ch.versesCount) to = from
  return { kind: 'verse', surah, from, to }
}

/**
 * Everything the query could mean as a direct jump, best first. Digits may be Western, Bangla or Arabic-Indic.
 * Only unambiguous patterns return verse / juz / page; surah names return up to three fuzzy matches.
 */
export function parseSearchIntents(raw: string): SearchIntent[] {
  const trimmed = raw.trim().replace(/\s+/g, ' ')
  if (!trimmed) return []
  const q = toAsciiDigits(trimmed)
  const out: SearchIntent[] = []

  let m = q.match(reJuzPre) ?? q.match(reJuzPost)
  if (m) {
    const juz = +m[1]
    if (juz >= 1 && juz <= MAX_JUZ) out.push({ kind: 'juz', juz })
    return out
  }
  m = q.match(rePagePre) ?? q.match(rePagePost)
  if (m) {
    const page = +m[1]
    if (page >= 1 && page <= MAX_PAGE) out.push({ kind: 'page', page, surah: surahOfPage(page) })
    return out
  }
  m = q.match(reSurahOnly)
  if (m) {
    const id = +m[1]
    if (id >= 1 && id <= 114) out.push({ kind: 'surah', surah: id, score: 100 })
    return out
  }
  m = q.match(reNumRef)
  if (m) {
    const v = +m[1] >= 1 && +m[1] <= 114 ? verseIntent(+m[1], m[2], m[3]) : null
    if (v) out.push(v)
    if (+m[1] >= 1 && +m[1] <= 114 && !v) out.push({ kind: 'surah', surah: +m[1], score: 60 })
    return out
  }
  if (/^\d{1,3}$/.test(q)) {
    const n = +q
    if (n >= 1 && n <= 114) out.push({ kind: 'surah', surah: n, score: 100 })
    else if (n >= 115 && n <= MAX_PAGE) out.push({ kind: 'page', page: n, surah: surahOfPage(n) })
    return out
  }
  m = q.match(reNameRef)
  if (m) {
    const [best] = matchSurahNames(m[1], 1, 70)
    if (best) {
      const v = verseIntent(best.id, m[2], m[3])
      if (v) {
        out.push(v)
        return out
      }
    }
  }
  if (!/\d/.test(q)) {
    for (const s of matchSurahNames(q, 3)) out.push({ kind: 'surah', surah: s.id, score: s.score })
  }
  return out
}

/* ------------------------------------------------------------------ highlighting */

export interface Seg { text: string; hit: boolean }

/** Folded search terms of a query. */
export function queryTerms(query: string, exact = false, dbCompat = false): { script: SearchScript; terms: string[] } {
  const script = detectScript(query)
  const folded = script === 'bn' && dbCompat ? foldWithMap(query, 'bn', false, true).folded.replace(/\s+/g, ' ').trim() : script === 'ar' ? normalizeArabic(query, exact) : script === 'bn' ? normalizeBangla(query) : normalizeLatin(query)
  const terms = folded.split(' ').filter(Boolean)
  return { script, terms: [...new Set(terms)].sort((a, b) => b.length - a.length).slice(0, 8) }
}

/**
 * Split `text` into plain and matched segments for the given query. Matching happens on the folded
 * text (diacritics and letter variants ignored) but segments are slices of the ORIGINAL text, so
 * it is safe to render them as React children / text nodes: never as HTML.
 * `dbCompat` folds Bangla hyphens the way the mobile FTS index does, so highlights match what was found.
 */
export function highlightSegments(text: string, query: string, exact = false, dbCompat = false): Seg[] {
  if (!text) return []
  const { script, terms } = queryTerms(query, exact, dbCompat)
  const usable = terms.filter((t) => t.length > 1 || script !== 'en')
  if (!usable.length) return [{ text, hit: false }]
  const { folded, map } = foldWithMap(text, script, exact, dbCompat)
  const ranges: [number, number][] = []
  for (const t of usable) {
    let from = 0
    for (;;) {
      const i = folded.indexOf(t, from)
      if (i < 0) break
      const end = i + t.length
      const bounded = !exact || ((i === 0 || folded[i - 1] === ' ') && (end === folded.length || folded[end] === ' '))
      if (bounded) ranges.push([i, end])
      from = i + 1
    }
  }
  if (!ranges.length) return [{ text, hit: false }]
  ranges.sort((a, b) => a[0] - b[0] || b[1] - a[1])
  const merged: [number, number][] = []
  for (const r of ranges) {
    const last = merged[merged.length - 1]
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1])
    else merged.push([r[0], r[1]])
  }
  const out: Seg[] = []
  let cursor = 0
  for (const [s, e] of merged) {
    const os = map[s]
    const oe = e < map.length ? map[e] : text.length
    if (os > cursor) out.push({ text: text.slice(cursor, os), hit: false })
    if (oe > os) out.push({ text: text.slice(os, oe), hit: true })
    cursor = Math.max(cursor, oe)
  }
  if (cursor < text.length) out.push({ text: text.slice(cursor), hit: false })
  return out
}

/* ------------------------------------------------------------------ topics */

export interface TopicLike { slug: string; en: string; bn: string; ar?: string; keywords?: string[] }

interface TopicIdx<T> { topic: T; words: string[]; phrase: string }
const topicCache = new WeakMap<object, TopicIdx<TopicLike>[]>()

function indexTopics<T extends TopicLike>(topics: readonly T[]): TopicIdx<T>[] {
  let idx = topicCache.get(topics) as TopicIdx<T>[] | undefined
  if (idx) return idx
  idx = topics.map((topic) => {
    const parts = [normalizeLatin(topic.en), normalizeBangla(topic.bn), topic.ar ? normalizeArabic(topic.ar) : '', ...(topic.keywords ?? []).map((k) => (detectScript(k) === 'bn' ? normalizeBangla(k) : detectScript(k) === 'ar' ? normalizeArabic(k) : normalizeLatin(k)))]
    const words = [...new Set(parts.flatMap((p) => p.split(' ')).filter(Boolean))]
    return { topic, words, phrase: parts.filter(Boolean).join(' | ') }
  })
  topicCache.set(topics, idx)
  return idx
}

/** Topics whose title or keywords match the query (every query word must hit; one typo allowed on longer words). */
export function matchTopics<T extends TopicLike>(query: string, topics: readonly T[], limit = 6): T[] {
  const { terms } = queryTerms(query)
  if (!terms.length || terms.every((t) => t.length < 2)) return []
  const scored: { t: T; s: number }[] = []
  for (const e of indexTopics(topics)) {
    let total = 0
    let ok = true
    for (const t of terms) {
      let best = 0
      for (const w of e.words) {
        if (w === t) best = Math.max(best, 10)
        else if (t.length >= 3 && w.startsWith(t)) best = Math.max(best, 7)
        else if (t.length >= 4 && w.length - t.length < 4 && t.startsWith(w) && w.length >= 4) best = Math.max(best, 5) // plural/suffix: "anxieties" → anxiety
        else if (t.length >= 5 && editDistance(t, w, 1) <= 1) best = Math.max(best, 4)
        if (best === 10) break
      }
      if (!best && t.length >= 4 && e.phrase.includes(t)) best = 3
      if (!best) {
        ok = false
        break
      }
      total += best
    }
    if (ok) scored.push({ t: e.topic, s: total })
  }
  scored.sort((a, b) => b.s - a.s)
  return scored.slice(0, limit).map((x) => x.t)
}

/* ------------------------------------------------------------------ recent searches */

export const MAX_RECENT_SEARCHES = 8

/** Add `q` to the front of a recents list: de-duplicated (script-folded), capped, junk ignored. */
export function pushRecentSearch(list: readonly string[], q: string, max = MAX_RECENT_SEARCHES): string[] {
  const clean = q.trim().replace(/\s+/g, ' ').slice(0, 80)
  if (clean.length < 2) return [...list]
  const key = (s: string) => {
    const sc = detectScript(s)
    return sc === 'ar' ? normalizeArabic(s) : sc === 'bn' ? normalizeBangla(s) : normalizeLatin(s)
  }
  const k = key(clean)
  if (!k) return [...list]
  return [clean, ...list.filter((x) => key(x) !== k)].slice(0, max)
}
