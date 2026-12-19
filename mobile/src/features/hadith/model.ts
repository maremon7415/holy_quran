/** Building hadith entries from corpus editions — mobile twin of the web's lib/hadith/hadith.ts. */
import { collectionMeta, resolveCollectionSlug, type CollectionSlug, type HadithLang } from '@shared/lib/hadith/collections'
import { featured } from '@shared/lib/hadith/featured'
import { normalizeGrades, type Grade } from '@shared/lib/hadith/grades'
import { subLetter, urlNumberOf } from '@shared/lib/hadith/numbering'
import { cleanArabic, cleanBangla, cleanEnglish, deriveTitle, extractNarrator } from '@shared/lib/hadith/text'
import { fetchApi, HadithFetchError, type ApiHadith, type ApiSection } from './api'
import { bookOfNumber, bookRow, corpusNumbers, isServable, neighbours } from './index-data'

export const ALL_LANGS: HadithLang[] = ['ar', 'en', 'bn']
const EDITION: Record<HadithLang, string> = { ar: 'ara', en: 'eng', bn: 'ben' }
export const BOOK_PAGE_SIZE = 25

export interface HadithEntry {
  sub: string
  id: number
  ar?: string
  en?: string
  bn?: string
  narrator?: string
  grades: Grade[]
  ref: { book: number; hadith: number | null }
}
export interface Hadith {
  collection: CollectionSlug
  number: number
  book: { n: number; name: string } | null
  entries: HadithEntry[]
  prev: number | null
  next: number | null
  title: string
  titleBn: string
  failed: HadithLang[]
}

const featuredMap = new Map(featured.map((f) => [`${f.c}:${f.n}`, f]))
export const featuredFor = (c: string, n: number) => featuredMap.get(`${c}:${n}`)

export function buildEntries(data: Partial<Record<HadithLang, ApiHadith[]>>): HadithEntry[] {
  const byId = new Map<number, HadithEntry>()
  for (const l of ALL_LANGS) {
    for (const h of data[l] ?? []) {
      let e = byId.get(h.hadithnumber)
      if (!e) byId.set(h.hadithnumber, (e = { sub: '', id: h.hadithnumber, grades: [], ref: { book: h.reference?.book ?? 0, hadith: h.reference?.hadith > 0 ? h.reference.hadith : null } }))
      const text = (h.text ?? '').trim()
      if (text) e[l] = l === 'ar' ? cleanArabic(text) : l === 'en' ? cleanEnglish(text) : cleanBangla(text)
      if (!e.grades.length && h.grades?.length) e.grades = normalizeGrades(h.grades)
    }
  }
  const live = [...byId.values()].sort((a, b) => a.id - b.id).filter((e) => e.ar || e.en || e.bn)
  live.forEach((e, i) => {
    e.sub = live.length > 1 ? subLetter(i) : ''
    if (e.en) e.narrator = extractNarrator(e.en)
  })
  return live
}

async function loadLang(slug: CollectionSlug, n: number, lang: HadithLang): Promise<ApiHadith[]> {
  const meta = collectionMeta(slug)!
  const ed = `${EDITION[lang]}-${meta.api}`
  if (slug !== 'muslim') {
    const r = await fetchApi<ApiSection>(`editions/${ed}/${n}`)
    return r.hadiths.filter((h) => Math.floor(h.hadithnumber) === n)
  }
  const ids = corpusNumbers(slug, n)
  const rs = await Promise.all(ids.map((id) => fetchApi<ApiSection>(`editions/${ed}/${id}`)))
  return rs.flatMap((r, i) => r.hadiths.filter((h) => h.hadithnumber === ids[i] && urlNumberOf(slug, h) === n))
}

/** One hadith (every narration sharing the number). null = no such hadith; throws HadithFetchError when unreachable. */
export async function getHadith(collection: string, number: number): Promise<Hadith | null> {
  const slug = resolveCollectionSlug(collection)?.slug
  if (!slug || !isServable(slug, number)) return null
  const meta = collectionMeta(slug)!
  const want = ALL_LANGS.filter((l) => meta.langs[l])
  const settled = await Promise.allSettled(want.map((l) => loadLang(slug, number, l)))
  const data: Partial<Record<HadithLang, ApiHadith[]>> = {}
  const failed: HadithLang[] = []
  let offline = false
  settled.forEach((r, i) => {
    if (r.status === 'fulfilled') data[want[i]] = r.value
    else {
      failed.push(want[i])
      offline ||= r.reason instanceof HadithFetchError && r.reason.offline
    }
  })
  if (failed.length === want.length && want.length) throw new HadithFetchError(`${slug}/${number}`, offline)
  const entries = buildEntries(data)
  if (!entries.length) {
    if (failed.length) throw new HadithFetchError(`${slug}/${number}`, offline)
    return null
  }
  const row = slug === 'muslim' ? bookRow(slug, entries[0].ref.book) : bookOfNumber(slug, number)
  for (const e of entries) if (row && e.ref.book <= 0) e.ref = { book: row[0], hadith: null }
  const f = featuredFor(slug, number)
  const { prev, next } = neighbours(slug, number)
  return { collection: slug, number, book: row ? { n: row[0], name: row[1] } : null, entries, prev, next, title: f?.en ?? deriveTitle(entries.find((e) => e.en)?.en), titleBn: f?.bn ?? '', failed }
}

export interface BookItem {
  number: number
  entries: HadithEntry[]
  title: string
}
export interface BookData {
  collection: CollectionSlug
  book: { n: number; name: string; first: number; last: number; count: number }
  items: BookItem[]
  failed: HadithLang[]
}

/** Every hadith of one book (section). The list screen virtualises and reveals it in pages of BOOK_PAGE_SIZE. */
export async function getBook(collection: string, bookNo: number): Promise<BookData | null> {
  const slug = resolveCollectionSlug(collection)?.slug
  if (!slug || !Number.isInteger(bookNo)) return null
  const row = bookRow(slug, bookNo)
  if (!row) return null
  const meta = collectionMeta(slug)!
  const want = ALL_LANGS.filter((l) => meta.langs[l])
  const settled = await Promise.allSettled(want.map((l) => fetchApi<ApiSection>(`editions/${EDITION[l]}-${meta.api}/sections/${bookNo}`)))
  const failed: HadithLang[] = []
  const secs: Partial<Record<HadithLang, ApiHadith[]>> = {}
  let offline = false
  settled.forEach((r, i) => {
    if (r.status === 'fulfilled') secs[want[i]] = r.value.hadiths
    else {
      failed.push(want[i])
      offline ||= r.reason instanceof HadithFetchError && r.reason.offline
    }
  })
  if (failed.length === want.length) throw new HadithFetchError(`${slug}/book/${bookNo}`, offline)
  const groups = new Map<number, Partial<Record<HadithLang, ApiHadith[]>>>()
  for (const l of want)
    for (const h of secs[l] ?? []) {
      const n = urlNumberOf(slug, h)
      if (n == null) continue
      const g = groups.get(n) ?? {}
      ;(g[l] ??= []).push(h)
      groups.set(n, g)
    }
  const all = [...groups.keys()].filter((n) => isServable(slug, n)).sort((a, b) => a - b)
  const items = all
    .map((n) => {
      const entries = buildEntries(groups.get(n)!)
      return { number: n, entries, title: featuredFor(slug, n)?.en ?? deriveTitle(entries.find((e) => e.en)?.en) }
    })
    .filter((i) => i.entries.length)
  return { collection: slug, book: { n: row[0], name: row[1], first: row[2], last: row[3], count: row[4] }, items, failed }
}

export interface EditionHit {
  number: number
  text: string
}
/** The whole edition of one language, as [{ number, text }] in URL numbering — used for in-collection search. */
export async function getEditionTexts(collection: CollectionSlug, lang: HadithLang): Promise<EditionHit[]> {
  const meta = collectionMeta(collection)!
  const r = await fetchApi<{ hadiths: ApiHadith[] }>(`editions/${EDITION[lang]}-${meta.api}`, { mirror: false, timeoutMs: 60000, retries: 1 })
  const seen = new Map<number, string>()
  for (const h of r.hadiths) {
    const n = urlNumberOf(collection, h)
    if (n == null || !h.text?.trim()) continue
    seen.set(n, (seen.get(n) ?? '') + (seen.has(n) ? ' ' : '') + h.text.trim())
  }
  return [...seen.entries()].map(([number, text]) => ({ number, text }))
}
