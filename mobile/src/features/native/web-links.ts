/**
 * Maps noorquran.io web paths (universal / app links) to the app's routes.
 * Pure (no expo imports) — unit-tested from the repo root (tests/unit/mobile-web-links.test.ts).
 *
 * The web and the app name some routes differently (/names-of-allah vs /names, /dua vs /duas, /zakat-calculator vs /zakat,
 * /dhikr vs /tasbih, surah slugs vs numeric ids), and the web has locale prefixes (/bn/…). Anything we cannot map returns null.
 */
import { chapters } from '@shared/lib/quran/chapters'

export const WEB_HOSTS = ['noorquran.io', 'www.noorquran.io']

const LOCALES = new Set(['bn', 'ar'])

/** web top-level pages that exist unchanged in the app */
const SAME = new Set(['quran', 'journey', 'hifz', 'listen', 'ask', 'qibla', 'settings', 'topics', 'learn', 'hadith', 'masayel', 'events', 'ramadan', 'adhkar', 'plan', 'worship'])

const slugToId = new Map(chapters.map((c) => [c.slug, c.id]))

function surahId(seg: string): number | null {
  if (/^\d{1,3}$/.test(seg)) {
    const n = Number(seg)
    return n >= 1 && n <= 114 ? n : null
  }
  return slugToId.get(seg.toLowerCase()) ?? null
}

function ayahOk(id: number, a: string) {
  const n = Number(a)
  return /^\d{1,3}$/.test(a) && n >= 1 && n <= (chapters[id - 1]?.versesCount ?? 0)
}

function surahRoute(id: number, ayah?: string) {
  return ayah && ayahOk(id, ayah) ? `/surah/${id}?ayah=${Number(ayah)}` : `/surah/${id}`
}

/** `/bn/surah/al-baqarah/255?x=1` → `/surah/2?ayah=255`; null when the path is not one the app opens */
export function mapWebPath(input: string): string | null {
  if (typeof input !== 'string') return null
  const [beforeHash, hash = ''] = input.trim().split('#', 2)
  let path = beforeHash.split('?')[0]
  if (!path.startsWith('/')) return null
  try {
    path = decodeURIComponent(path)
  } catch {
    return null
  }
  let parts = path.split('/').filter(Boolean)
  if (parts.length && LOCALES.has(parts[0])) parts = parts.slice(1)
  if (parts.length === 0) return '/'
  const [head, a, b, c] = parts
  // short citations: /2:255, /2.255 (the web also takes /2/255)
  const short = /^(\d{1,3})[:.](\d{1,3})(?:-\d{1,3})?$/.exec(head)
  if (short && parts.length === 1) {
    const id = Number(short[1])
    return surahId(String(id)) ? surahRoute(id, short[2]) : null
  }
  switch (head) {
    case 'surah': {
      if (!a) return '/quran'
      const id = surahId(a)
      return id ? surahRoute(id, b) : null
    }
    case 'juz':
      return a && /^\d{1,2}$/.test(a) && Number(a) >= 1 && Number(a) <= 30 ? `/juz/${Number(a)}` : null
    case 'mushaf':
      return a && /^\d{1,3}$/.test(a) && Number(a) >= 1 && Number(a) <= 604 ? `/mushaf/${Number(a)}` : '/mushaf'
    case 'dua':
      return a ? `/duas/${a}` : '/duas'
    case 'names-of-allah':
      return a ? `/names/${a}` : '/names'
    case 'zakat-calculator':
      return '/zakat'
    case 'dhikr':
      return '/tasbih'
    case 'prayer-times':
      return '/prayer'
    case 'hadith': {
      if (!a) return '/hadith'
      if (a === 'search') return '/hadith'
      if (b === 'book' && c && /^\d+$/.test(c)) return `/hadith/${a}/book/${c}`
      if (b && /^\d+$/.test(b)) return `/hadith/${a}/${b}`
      return `/hadith/${a}`
    }
    case 'topics':
      return a ? `/topics/${a}` : '/topics'
    case 'hijri-date':
      return parts.length === 1 ? '/hijri' : null
    case 'guide': {
      const slug = a === 'prophets' ? b : a
      if (slug && !/^[a-z0-9-]+$/.test(slug)) return null
      const base = a === 'prophets' ? '/guide/prophets' : '/guide'
      if (!slug) return base
      // the web's anchors: a section or story part, `step-<id>` or `tick-<id>`
      const at = /^[a-z0-9.-]+$/.test(hash) ? hash.replace(/^(step|tick)-/, '') : ''
      return `${base}/${slug}${at ? `?at=${at}` : ''}`
    }
    case 'learn': {
      if (!a) return '/learn'
      if (a === 'tajweed') return b ? `/learn/tajweed/${b}` : '/learn/tajweed'
      if (a === 'arabic-alphabet') return b ? `/learn/arabic-alphabet/${b}` : '/learn/arabic-alphabet'
      return ['kalima', 'salah', 'wudu'].includes(a) ? `/learn/${a}` : '/learn'
    }
    default:
      return SAME.has(head) && parts.length === 1 ? `/${head}` : null
  }
}

/**
 * What the router should open for an incoming system URL.
 * - https://noorquran.io/… (universal / app link) → mapped route, or home when the web page has no app screen
 * - noorquran://… (widgets, Siri, shortcuts) and relative paths → unchanged, the existing handlers own them
 */
export function resolveIncomingPath(url: string): string {
  const m = /^https?:\/\/([^/?#]+)([^?#]*)(?:\?[^#]*)?(#.*)?$/i.exec(url)
  if (!m) return url
  if (!WEB_HOSTS.includes(m[1].toLowerCase())) return '/'
  return mapWebPath((m[2] || '/') + (m[3] ?? '')) ?? '/'
}
