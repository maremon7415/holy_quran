/**
 * Deep links shared by widgets, the Live Activity, Siri / App Intents and home-screen quick actions.
 * Pure (no expo imports) — unit-tested from the repo root (tests/unit/mobile-native-links.test.ts).
 *
 * Outside entry points only ever open a small allow-list of screens, and every number is range-checked
 * against the Quran's real shape, so a malformed link from a widget or a stale shortcut can never push
 * the router somewhere broken.
 */
import { chapters } from '@shared/lib/quran/chapters'

export const SCHEME = 'noorquran'

export const ayahUrl = (surah: number, ayah?: number) => `${SCHEME}://surah/${surah}${ayah ? `?ayah=${ayah}` : ''}`
export const prayerUrl = () => `${SCHEME}://prayer`
export const qiblaUrl = () => `${SCHEME}://qibla`
export const planUrl = () => `${SCHEME}://plan`

/** in-app href the router understands for an outside link, or null when the link is not one we open */
export type AppHref = '/prayer' | '/plan' | '/qibla' | '/tasbih' | '/player' | '/listen' | '/ramadan' | '/adhkar' | `/adhkar?set=${'morning' | 'evening'}` | `/surah/${number}` | `/surah/${number}?ayah=${number}`

const SIMPLE: Record<string, AppHref> = { prayer: '/prayer', plan: '/plan', qibla: '/qibla', tasbih: '/tasbih', player: '/player', listen: '/listen', ramadan: '/ramadan', adhkar: '/adhkar' }

export function surahValid(s: number) {
  return Number.isInteger(s) && s >= 1 && s <= 114
}

export function ayahValid(s: number, a: number) {
  return surahValid(s) && Number.isInteger(a) && a >= 1 && a <= (chapters[s - 1]?.versesCount ?? 0)
}

/**
 * Accepts `noorquran://surah/2?ayah=255`, `noorquran:///surah/2`, `/surah/2?ayah=255`, `surah/2`…
 * Returns the normalised in-app href, or null.
 */
export function parseAppHref(input: string | null | undefined): AppHref | null {
  if (typeof input !== 'string') return null
  let s = input.trim()
  if (!s) return null
  const scheme = `${SCHEME}:`
  if (s.toLowerCase().startsWith(scheme)) s = s.slice(scheme.length)
  else if (/^[a-z][a-z0-9+.-]*:/i.test(s)) return null // some other scheme (https:, mailto:…) — never followed
  s = s.replace(/^\/+/, '')
  const [pathPart, query = ''] = s.split('?', 2)
  const parts = pathPart.split('/').filter(Boolean)
  if (parts.length === 1 && parts[0].toLowerCase() === 'adhkar') {
    const set = new URLSearchParamsLite(query).get('set')
    return set === 'morning' || set === 'evening' ? `/adhkar?set=${set}` : '/adhkar'
  }
  if (parts.length === 1 && SIMPLE[parts[0].toLowerCase()]) return SIMPLE[parts[0].toLowerCase()]
  if (parts.length >= 2 && parts[0].toLowerCase() === 'surah') {
    const surah = Number(parts[1])
    if (!surahValid(surah)) return null
    const fromPath = parts[2] != null ? Number(parts[2]) : NaN
    const fromQuery = Number(new URLSearchParamsLite(query).get('ayah'))
    const ayah = Number.isFinite(fromPath) ? fromPath : fromQuery
    if (Number.isFinite(ayah) && ayah !== 0) return ayahValid(surah, ayah) ? `/surah/${surah}?ayah=${ayah}` : `/surah/${surah}`
    return `/surah/${surah}`
  }
  return null
}

/** split an AppHref into the router's { pathname, params } form */
export function hrefToRoute(href: AppHref): { pathname: string; params: Record<string, string> } {
  const [path, q = ''] = href.split('?', 2)
  const m = /^\/surah\/(\d+)$/.exec(path)
  if (m) {
    const ayah = new URLSearchParamsLite(q).get('ayah')
    return { pathname: '/surah/[id]', params: ayah ? { id: m[1], ayah } : { id: m[1] } }
  }
  if (path === '/adhkar' && q) return { pathname: path, params: { set: new URLSearchParamsLite(q).get('set') ?? '' } }
  return { pathname: path, params: {} }
}

/** tiny query parser (Hermes has URLSearchParams, Node too — but keep this dependency-free and predictable) */
class URLSearchParamsLite {
  private map = new Map<string, string>()
  constructor(q: string) {
    for (const pair of q.split('&')) {
      if (!pair) continue
      const [k, v = ''] = pair.split('=', 2)
      try {
        this.map.set(decodeURIComponent(k), decodeURIComponent(v.replace(/\+/g, ' ')))
      } catch {
        // malformed escape: ignore the pair
      }
    }
  }
  get(k: string) {
    return this.map.get(k) ?? null
  }
}
