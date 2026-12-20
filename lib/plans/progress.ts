/**
 * Moves a plan forward from what the reader has recorded. Pure.
 *
 * Two kinds of evidence, both only counted when they happened on/after the plan's start date:
 *  1. `readVerses` — ayahs that stayed on screen long enough to count as read (each ayah is recorded once, ever).
 *  2. the reader's resume point (`readingProgress[surah].lastAyahRead` + `updatedAt`) — this is what moves when
 *     someone re-reads a surah they finished before (readVerses never records an ayah twice). A resume point only
 *     counts when it is within RESUME_SLACK ayahs of where the plan stands, i.e. natural continuation: opening
 *     a surah at ayah 200 does not tick off everything before it.
 * Manual check-off covers everything else.
 */
import { TOTAL_AYAHS, ayahOrdinal } from './quran'
import { chapters } from '@/lib/quran/chapters'

export const RESUME_SLACK = 40

export interface ReadingSnapshot {
  readVerses: { surahNumber: number; ayahNumber: number; timestamp: string | Date }[]
  readingProgress: Record<string | number, { lastAyahRead?: number; updatedAt?: string; completed?: boolean; completedAt?: string | null } | undefined>
}

const ms = (v: unknown) => {
  const n = v instanceof Date ? v.getTime() : Date.parse(String(v ?? ''))
  return Number.isFinite(n) ? n : 0
}

/** the new doneOrd after counting reading done since `sinceMs` (never lower than `doneOrd`) */
export function advanceFromReading(doneOrd: number, sinceMs: number, snap: ReadingSnapshot): number {
  let cur = Math.max(0, Math.min(TOTAL_AYAHS, Math.floor(doneOrd)))
  if (cur >= TOTAL_AYAHS) return TOTAL_AYAHS

  const read = new Set<number>()
  for (const v of snap.readVerses ?? []) {
    if (ms(v.timestamp) < sinceMs) continue
    const c = chapters[v.surahNumber - 1]
    if (!c || v.ayahNumber < 1 || v.ayahNumber > c.versesCount) continue
    read.add(ayahOrdinal(v.surahNumber, v.ayahNumber))
  }
  // surahs explicitly completed since the start count in full
  const full: [number, number][] = []
  for (const [k, p] of Object.entries(snap.readingProgress ?? {})) {
    const c = chapters[Number(k) - 1]
    if (!c || !p?.completed || ms(p.completedAt) < sinceMs) continue
    const s = ayahOrdinal(Number(k), 1)
    full.push([s, s + c.versesCount])
  }
  const isRead = (o: number) => read.has(o) || full.some(([a, b]) => o >= a && o < b)

  const walk = () => {
    while (cur < TOTAL_AYAHS && isRead(cur)) cur++
  }
  walk()

  // resume points: the furthest one that continues where the plan stands
  let best = cur
  for (const [k, p] of Object.entries(snap.readingProgress ?? {})) {
    const c = chapters[Number(k) - 1]
    if (!c || !p || typeof p.lastAyahRead !== 'number' || p.lastAyahRead < 1 || p.lastAyahRead > c.versesCount) continue
    if (ms(p.updatedAt) < sinceMs) continue
    const o = ayahOrdinal(Number(k), p.lastAyahRead)
    if (o > best && o <= cur + RESUME_SLACK) best = o
  }
  if (best > cur) {
    cur = best
    walk()
  }
  return cur
}
