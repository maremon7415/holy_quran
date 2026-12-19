/**
 * Fetching the open hadith corpus (fawazahmed0/hadith-api via jsDelivr), same fallback chain as the web:
 * `{path}.min.json` → `{path}.json` → raw GitHub copy, with exponential-backoff retries on transient failures.
 * Small responses are mirrored into localStorage (SQLite-backed) so hadiths you opened keep working offline.
 */
export const HADITH_CDN = 'https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1'
const FALLBACK_CDN = 'https://raw.githubusercontent.com/fawazahmed0/hadith-api/1'

export class HadithFetchError extends Error {
  constructor(public path: string, public offline = false) {
    super(`Could not load hadith data (${path})`)
    this.name = 'HadithFetchError'
  }
}

export interface ApiHadith {
  hadithnumber: number
  arabicnumber?: number | string | null
  text: string
  grades: { name: string; grade: string }[]
  reference: { book: number; hadith: number }
}
export interface ApiSection {
  metadata: { name: string; section?: Record<string, string> }
  hadiths: ApiHadith[]
}

type Attempt = { ok: true; data: unknown } | { ok: false; transient: boolean }

async function tryUrl(url: string, timeoutMs: number): Promise<Attempt> {
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), timeoutMs)
  try {
    const res = await fetch(url, { signal: ctl.signal, headers: { accept: 'application/json' } })
    if (!res.ok) return { ok: false, transient: res.status === 408 || res.status === 429 || res.status >= 500 }
    const data = await res.json()
    return data ? { ok: true, data } : { ok: false, transient: true }
  } catch {
    return { ok: false, transient: true }
  } finally {
    clearTimeout(timer)
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

// ── tiny persistent mirror (LRU by insertion, capped) ──
const CK = 'noor-hadith-cache'
const MAX_ENTRIES = 40
const MAX_BYTES = 450_000
function readMirror(path: string): unknown | null {
  try {
    const s = globalThis.localStorage?.getItem(`${CK}:${path}`)
    return s ? JSON.parse(s) : null
  } catch {
    return null
  }
}
function writeMirror(path: string, data: unknown) {
  try {
    const ls = globalThis.localStorage
    if (!ls) return
    const s = JSON.stringify(data)
    if (s.length > MAX_BYTES) return
    const idx: string[] = JSON.parse(ls.getItem(`${CK}:idx`) ?? '[]')
    const next = [...idx.filter((k) => k !== path), path]
    while (next.length > MAX_ENTRIES) ls.removeItem(`${CK}:${next.shift()}`)
    ls.setItem(`${CK}:${path}`, s)
    ls.setItem(`${CK}:idx`, JSON.stringify(next))
  } catch {
    /* storage full or unavailable: the mirror is best-effort */
  }
}

export interface FetchOpts {
  retries?: number
  timeoutMs?: number
  /** keep a copy for offline use (small responses only) */
  mirror?: boolean
}

export async function fetchApi<T>(path: string, o: FetchOpts = {}): Promise<T> {
  const urls = [`${HADITH_CDN}/${path}.min.json`, `${HADITH_CDN}/${path}.json`, `${FALLBACK_CDN}/${path}.json`]
  const retries = o.retries ?? 2
  const mirror = o.mirror ?? true
  let transient = false
  for (let round = 0; round <= retries; round++) {
    if (round > 0) await sleep(450 * 3 ** (round - 1))
    transient = false
    for (const u of urls) {
      const r = await tryUrl(u, o.timeoutMs ?? 15000)
      if (r.ok) {
        if (mirror) writeMirror(path, r.data)
        return r.data as T
      }
      transient ||= r.transient
    }
    if (!transient) break
  }
  const cached = mirror ? readMirror(path) : null
  if (cached) return cached as T
  throw new HadithFetchError(path, transient)
}
