/**
 * Audio sources — the same endpoints as the web player (lib/audio/api.ts), without the web's
 * IndexedDB offline cache. Chapter metadata is memoised per session and failures are evicted
 * so a retry after reconnecting works.
 */
export type WordSeg = [pos: number, from: number, to: number]
export interface AyahTiming {
  key: string
  n: number
  /** ms */ from: number
  /** ms */ to: number
  words: WordSeg[]
}
export interface ChapterAudio {
  url: string
  /** ms */ duration: number
  timings: AyahTiming[]
}

/** word timings of the last chapters used (a long surah holds thousands of segments, so hours of playback must not pile up) */
const chapterCache = new Map<string, Promise<ChapterAudio>>()
const KEEP_CHAPTERS = 12

function withTimeout<T>(p: Promise<T>, ms: number, ctl: AbortController): Promise<T> {
  const t = setTimeout(() => ctl.abort(), ms)
  return p.finally(() => clearTimeout(t))
}

export function fetchChapterAudio(reciterId: number, surah: number): Promise<ChapterAudio> {
  const ck = `${reciterId}:${surah}`
  const hit = chapterCache.get(ck)
  if (hit) {
    // most recently used goes last
    chapterCache.delete(ck)
    chapterCache.set(ck, hit)
    return hit
  }
  const p = (async () => {
    const ctl = new AbortController()
    const res = await withTimeout(fetch(`https://api.qurancdn.com/api/qdc/audio/reciters/${reciterId}/audio_files?chapter=${surah}&segments=true`, { signal: ctl.signal }), 15000, ctl)
    if (!res.ok) throw new Error(`audio ${res.status}`)
    const json = (await res.json()) as { audio_files?: { audio_url?: string; verse_timings?: unknown[]; duration?: number }[] }
    const f = json?.audio_files?.[0]
    if (!f?.audio_url || !Array.isArray(f.verse_timings) || !f.verse_timings.length) throw new Error('no audio')
    const timings: AyahTiming[] = (f.verse_timings as { verse_key: string; timestamp_from: number; timestamp_to: number; segments?: unknown[] }[]).map((v) => {
      const words = (v.segments ?? [])
        .filter((s): s is number[] => Array.isArray(s) && s.length >= 3 && s.every((x) => typeof x === 'number'))
        .map((s) => [s[0], s[1], s[2]] as WordSeg)
        .sort((a, b) => a[1] - b[1])
      return { key: v.verse_key, n: Number(v.verse_key.split(':')[1]), from: v.timestamp_from, to: v.timestamp_to, words }
    })
    return { url: String(f.audio_url), duration: Number(f.duration) || timings[timings.length - 1].to, timings }
  })()
  chapterCache.set(ck, p)
  for (const old of chapterCache.keys()) {
    if (chapterCache.size <= KEEP_CHAPTERS) break
    chapterCache.delete(old)
  }
  p.catch(() => chapterCache.get(ck) === p && chapterCache.delete(ck))
  return p
}

/** Fire-and-forget warm-up of a chapter's metadata (next surah, reciter preview). */
export const prefetchChapterAudio = (reciterId: number, surah: number) => {
  if (surah >= 1 && surah <= 114) fetchChapterAudio(reciterId, surah).catch(() => {})
}
