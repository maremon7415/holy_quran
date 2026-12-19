/** Ask the Quran: the site's public API (`/api/v1/ask`). Never throws a raw error: callers get a typed failure. */
export const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'https://noorquran.io'

export interface AskAyah {
  key: string
  arabic: string
  saheeh?: string
  bangla?: string
  uccharon?: string
}
export interface AskHit {
  reference: string
  surah: { id: number; name: string; nameArabic: string; nameBangla: string }
  score: number
  similarity: number
  matched: { words: string[]; topics: string[] }
  ayahs: AskAyah[]
  url: string
  citation: string
}
export interface AskResponse {
  query: string
  mode: 'semantic' | 'lexical'
  note?: string
  fallback?: 'model_loading' | 'model_unavailable'
  results: AskHit[]
}

export class AskError extends Error {
  constructor(public kind: 'offline' | 'rate' | 'server' | 'bad', message?: string) {
    super(message ?? kind)
    this.name = 'AskError'
  }
}

export async function askQuran(q: string, lang: 'en' | 'bn' | 'ar', signal?: AbortSignal): Promise<AskResponse> {
  const params = new URLSearchParams({ q: q.slice(0, 300), limit: '10' })
  if (lang === 'bn') params.set('lang', 'bn')
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), 40000)
  signal?.addEventListener('abort', () => ctl.abort())
  let res: Response
  try {
    res = await fetch(`${API_URL}/api/v1/ask?${params}`, { signal: ctl.signal, headers: { accept: 'application/json' } })
  } catch {
    throw new AskError('offline')
  } finally {
    clearTimeout(timer)
  }
  if (res.status === 429) throw new AskError('rate')
  if (res.status === 400) throw new AskError('bad')
  if (!res.ok) throw new AskError('server')
  try {
    return (await res.json()) as AskResponse
  } catch {
    throw new AskError('server')
  }
}
