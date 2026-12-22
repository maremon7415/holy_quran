/**
 * The saved city's name in the UI language. The store keeps one string: the geocoder's (often English whatever the UI
 * language) or the name picked while the app was in another language. When that place is in the bundled city list, its
 * own Bangla / English name is shown. The list has no Arabic names, so Arabic gets the English one.
 */
import { cities, distanceKm } from '@shared/lib/places/cities'
import type { Lang } from './format'

const norm = (s: string) => s.trim().toLowerCase().replace(/[\s-]+/g, ' ')
const NEAR_KM = 120 // same name, other country (Birmingham, London…): only a match close to the saved point counts

export function cityLabel(name: string | null | undefined, lang: Lang, at?: { latitude: number | null; longitude: number | null }): string | null {
  if (!name) return null
  const k = norm(name)
  const hit = cities.find(
    (c) =>
      (norm(c.name.en) === k || norm(c.name.bn) === k || c.slug === k.replace(/ /g, '-') || c.aliases?.some((a) => norm(a) === k)) &&
      (at?.latitude == null || at.longitude == null || distanceKm({ lat: at.latitude, lng: at.longitude }, c) <= NEAR_KM),
  )
  return hit ? (lang === 'bn' ? hit.name.bn : hit.name.en) : name
}
