/**
 * Offline audio — pure bookkeeping (no expo imports), unit-tested from the repo root
 * (tests/unit/mobile-downloads-model.test.ts).
 *
 * A download is one surah's chapter mp3 for one reciter plus its verse/word timings, stored as
 * `<documents>/audio/<reciterId>/<surah>.mp3` and `<surah>.json`. The persisted index (./store.ts)
 * records what finished; anything else on disk (a `.part` left by a crash) is swept on start.
 */
export interface DownloadItem {
  reciterId: number
  surah: number
  /** bytes of the mp3 + timings JSON */
  bytes: number
  /** finished at (ms) */
  at: number
}

export type DownloadIndex = Record<string, DownloadItem>

export const dlKey = (reciterId: number, surah: number) => `${reciterId}:${surah}`

export function parseDlKey(key: string): { reciterId: number; surah: number } | null {
  const m = /^(\d+):(\d+)$/.exec(key)
  if (!m) return null
  const reciterId = Number(m[1])
  const surah = Number(m[2])
  return surah >= 1 && surah <= 114 ? { reciterId, surah } : null
}

/** keep at least this much free space after a download (the OS needs room too) */
export const MIN_FREE_BYTES = 200 * 1024 * 1024
/** rough size of one surah when the server does not say (≈ 128 kbps · avg surah) */
export const TYPICAL_SURAH_BYTES = 8 * 1024 * 1024
/** how many downloads run at once */
export const CONCURRENCY = 2

/** Is there room for `needed` more bytes? Unknown free space (≤ 0 / NaN) never blocks. */
export function hasRoom(freeBytes: number, needed: number) {
  if (!Number.isFinite(freeBytes) || freeBytes <= 0) return true
  return freeBytes - Math.max(0, needed) >= MIN_FREE_BYTES
}

export interface ReciterTotal {
  reciterId: number
  count: number
  bytes: number
  /** surah numbers, ascending */
  surahs: number[]
}

/** per-reciter totals, biggest collections first (ties: lower reciter id) */
export function totalsByReciter(index: DownloadIndex): ReciterTotal[] {
  const map = new Map<number, ReciterTotal>()
  for (const it of Object.values(index)) {
    const t = map.get(it.reciterId) ?? { reciterId: it.reciterId, count: 0, bytes: 0, surahs: [] }
    t.count++
    t.bytes += it.bytes
    t.surahs.push(it.surah)
    map.set(it.reciterId, t)
  }
  return [...map.values()].map((t) => ({ ...t, surahs: t.surahs.sort((a, b) => a - b) })).sort((a, b) => b.count - a.count || a.reciterId - b.reciterId)
}

export const totalBytes = (index: DownloadIndex) => Object.values(index).reduce((s, it) => s + it.bytes, 0)

/** surahs (1…114) of a reciter that are neither downloaded nor in flight, in order */
export function missingSurahs(index: DownloadIndex, reciterId: number, busy: Iterable<string> = []): number[] {
  const skip = new Set(busy)
  const out: number[] = []
  for (let s = 1; s <= 114; s++) {
    const k = dlKey(reciterId, s)
    if (!index[k] && !skip.has(k)) out.push(s)
  }
  return out
}

/** "12.4 MB", "980 KB", "1.2 GB" — digits localised by the caller's `n` when given */
export function formatBytes(bytes: number, n: (x: number | string) => string = (x) => String(x)) {
  const b = Math.max(0, bytes || 0)
  if (b < 1024 * 1024) return `${n(Math.max(1, Math.round(b / 1024)))} KB`
  if (b < 1024 * 1024 * 1024) {
    const mb = b / (1024 * 1024)
    return `${n(mb >= 100 ? Math.round(mb) : (Math.round(mb * 10) / 10).toFixed(1))} MB`
  }
  return `${n((Math.round((b / (1024 * 1024 * 1024)) * 100) / 100).toFixed(2))} GB`
}

/** progress 0…1 from a download's byte counts (unknown total → null: indeterminate) */
export function fraction(written: number, total: number): number | null {
  if (!(total > 0)) return null
  return Math.max(0, Math.min(1, written / total))
}
