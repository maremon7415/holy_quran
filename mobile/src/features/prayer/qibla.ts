/** Pure compass maths for the Qibla screen (no React Native imports → unit-testable). */
export const KAABA = { lat: 21.4225, lon: 39.8262 } as const

const rad = (d: number) => (d * Math.PI) / 180
const deg = (r: number) => (r * 180) / Math.PI

/** wrap into [0, 360) */
export const norm360 = (a: number) => ((a % 360) + 360) % 360

/** shortest signed rotation from `from` to `to`, in (-180, 180] */
export function delta180(from: number, to: number) {
  const d = norm360(to - from)
  return d > 180 ? d - 360 : d
}

/** Initial great-circle bearing (degrees clockwise from true north) from a point to the Kaaba. */
export function qiblaBearing(lat: number, lon: number) {
  const φ1 = rad(lat)
  const φ2 = rad(KAABA.lat)
  const Δλ = rad(KAABA.lon - lon)
  const y = Math.sin(Δλ) * Math.cos(φ2)
  const x = Math.cos(φ1) * Math.sin(φ2) - Math.sin(φ1) * Math.cos(φ2) * Math.cos(Δλ)
  return norm360(deg(Math.atan2(y, x)))
}

/** Great-circle distance to the Kaaba in km (haversine). */
export function qiblaDistanceKm(lat: number, lon: number) {
  const dLat = rad(KAABA.lat - lat)
  const dLon = rad(KAABA.lon - lon)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat)) * Math.cos(rad(KAABA.lat)) * Math.sin(dLon / 2) ** 2
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)))
}

/**
 * Continuous angle: the value equivalent to `next` (mod 360) that is closest to `prev`.
 * Feeding this to an animation avoids the 359° → 0° full spin.
 */
export function unwrapAngle(prev: number, next: number) {
  return prev + delta180(prev, next)
}

/** Low-pass filter on a circular quantity (alpha 0..1, higher = snappier). Returns an unwrapped angle. */
export function smoothAngle(prev: number, next: number, alpha: number) {
  return prev + delta180(prev, next) * alpha
}

/** heading (° clockwise from magnetic north) of a phone held flat, from magnetometer x/y */
export function headingFromMagnetometer(x: number, y: number) {
  return norm360(deg(Math.atan2(-x, y)))
}

/** how far (signed °) the phone's top edge is from the Qibla; 0 = facing it */
export const qiblaOffset = (heading: number, bearing: number) => delta180(heading, bearing)

export const isAligned = (heading: number, bearing: number, tolerance = 3) => Math.abs(qiblaOffset(heading, bearing)) <= tolerance
