/**
 * Compact hadith metadata (data/hadith/index.json) + number validation. Mobile twin of the web's lib/hadith/data.ts
 * (which is server-only): same functions, same numbering.
 */
import raw from '@shared/data/hadith/index.json'
import { COLLECTIONS, collectionMeta, type CollectionMeta, type CollectionSlug } from '@shared/lib/hadith/collections'

/** [book, name, first number, last number, count, runs?] */
export type BookRow = [n: number, name: string, first: number, last: number, count: number, runs?: number[]]
export interface CollectionIndex {
  first: number
  last: number
  count: number
  langs: { ar: number; en: number; bn: number }
  books: BookRow[]
  dead: number[]
  map?: Record<string, number[]>
  grades?: { by: string; sahih: number; hasan: number; daif: number; other: number; ungraded: number }
}
const index = raw as unknown as { collections: Record<string, CollectionIndex> }

export const collectionIndex = (slug: CollectionSlug): CollectionIndex => index.collections[slug]
export const allCollections = (): { slug: CollectionSlug; meta: CollectionMeta; index: CollectionIndex }[] => COLLECTIONS.map((m) => ({ slug: m.slug, meta: m, index: index.collections[m.slug] }))

const deadSets = new Map<string, Set<number>>()
const deadOf = (slug: CollectionSlug) => deadSets.get(slug) ?? (deadSets.set(slug, new Set(index.collections[slug].dead)), deadSets.get(slug)!)
const sortedNums = new Map<string, number[]>()
function numbersOf(slug: CollectionSlug): number[] | null {
  const c = index.collections[slug]
  if (!c.map) return null
  let a = sortedNums.get(slug)
  if (!a) {
    a = Object.keys(c.map).map(Number).filter((n) => !deadOf(slug).has(n)).sort((x, y) => x - y)
    sortedNums.set(slug, a)
  }
  return a
}

export function isServable(slug: CollectionSlug, n: number): boolean {
  const c = index.collections[slug]
  if (!c || !Number.isInteger(n) || n < c.first || n > c.last || deadOf(slug).has(n)) return false
  return c.map ? Object.prototype.hasOwnProperty.call(c.map, String(n)) : true
}

export function neighbours(slug: CollectionSlug, n: number): { prev: number | null; next: number | null } {
  const c = index.collections[slug]
  const nums = numbersOf(slug)
  if (nums) {
    let lo = 0
    let hi = nums.length
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (nums[mid] < n) lo = mid + 1
      else hi = mid
    }
    return { prev: lo > 0 ? nums[lo - 1] : null, next: nums[lo] === n ? nums[lo + 1] ?? null : nums[lo] ?? null }
  }
  let prev: number | null = n - 1
  while (prev !== null && prev >= c.first && !isServable(slug, prev)) prev--
  if (prev !== null && prev < c.first) prev = null
  let next: number | null = n + 1
  while (next !== null && next <= c.last && !isServable(slug, next)) next++
  if (next !== null && next > c.last) next = null
  return { prev, next }
}

export function corpusNumbers(slug: CollectionSlug, n: number): number[] {
  const c = index.collections[slug]
  if (!c.map) return [n]
  const runs = c.map[String(n)] ?? []
  const out: number[] = []
  for (let i = 0; i < runs.length; i += 2) for (let k = 0; k < runs[i + 1]; k++) out.push(runs[i] + k)
  return out
}

export const bookRow = (slug: CollectionSlug, n: number): BookRow | undefined => index.collections[slug].books.find((b) => b[0] === n)

export function bookOfNumber(slug: CollectionSlug, n: number): BookRow | undefined {
  const rows = index.collections[slug].books
  return rows.find((b) => (b[5] ? b[5].some((_, i) => i % 2 === 0 && n >= b[5]![i] && n <= b[5]![i + 1]) : n >= b[2] && n <= b[3]))
}

export { collectionMeta }
