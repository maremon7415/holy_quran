import { useQuery } from '@tanstack/react-query'
import { cities, countryName, type City } from '@shared/lib/places/cities'

export interface OnlinePlace {
  id: number
  name: string
  admin1?: string
  country?: string
  latitude: number
  longitude: number
  timezone?: string
}

const norm = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').trim()

const index = cities.map((c) => ({ c, hay: norm([c.name.en, c.name.bn, c.slug, ...(c.aliases ?? []), countryName(c.country, 'en'), countryName(c.country, 'bn')].join(' | ')), start: norm(c.name.en) }))

/** offline search over the bundled cities (prefix matches rank first) */
export function searchCities(q: string, limit = 40): City[] {
  const s = norm(q)
  if (!s) return []
  return index
    .filter((x) => x.hay.includes(s))
    .sort((a, b) => Number(b.start.startsWith(s)) - Number(a.start.startsWith(s)) || a.start.localeCompare(b.start))
    .slice(0, limit)
    .map((x) => x.c)
}

/** any place in the world (Open-Meteo geocoding, the same service the web uses) — only when online */
export function useOnlinePlaces(q: string) {
  const term = q.trim()
  return useQuery({
    queryKey: ['places', term],
    enabled: term.length >= 3,
    staleTime: 10 * 60_000,
    retry: false,
    queryFn: async ({ signal }): Promise<OnlinePlace[]> => {
      const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(term)}&count=8&language=en&format=json`, { signal })
      if (!r.ok) throw new Error('search failed')
      return ((await r.json()).results ?? []) as OnlinePlace[]
    },
  })
}

/** every bundled city, A→Z (English name) */
export const allCitiesSorted: City[] = [...cities].sort((a, b) => a.name.en.localeCompare(b.name.en))
