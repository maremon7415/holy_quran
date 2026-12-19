import { describe, expect, it } from 'vitest'
import { delta180, headingFromMagnetometer, isAligned, norm360, qiblaBearing, qiblaDistanceKm, qiblaOffset, smoothAngle, unwrapAngle } from '../../mobile/src/features/prayer/qibla'
import { qiblaFor } from '../../lib/places/cities'

describe('qibla bearing', () => {
  it('matches known directions', () => {
    expect(qiblaBearing(23.8103, 90.4125)).toBeCloseTo(277.2, 0) // Dhaka ≈ 277°
    expect(qiblaBearing(51.5074, -0.1278)).toBeCloseTo(118.9, 0) // London ≈ 119°
    expect(qiblaBearing(40.7128, -74.006)).toBeCloseTo(58.5, 0) // New York ≈ 58.5°
  })
  it('agrees with the web (adhan) implementation', () => {
    for (const [lat, lng] of [[23.81, 90.41], [-33.87, 151.21], [35.68, 139.69], [-1.29, 36.82]]) {
      const web = qiblaFor({ lat, lng }).bearing
      expect(Math.abs(delta180(qiblaBearing(lat, lng), web))).toBeLessThan(0.1)
    }
  })
  it('distance to Makkah', () => {
    expect(qiblaDistanceKm(23.8103, 90.4125)).toBeGreaterThan(4800)
    expect(qiblaDistanceKm(23.8103, 90.4125)).toBeLessThan(5200)
    expect(qiblaDistanceKm(21.4225, 39.8262)).toBeCloseTo(0, 3)
  })
})

describe('angle helpers', () => {
  it('norm360 / delta180', () => {
    expect(norm360(-10)).toBe(350)
    expect(norm360(725)).toBe(5)
    expect(delta180(350, 10)).toBe(20)
    expect(delta180(10, 350)).toBe(-20)
    expect(delta180(0, 180)).toBe(180)
  })
  it('unwrapAngle never jumps across 359 → 0', () => {
    let cont = 350
    const seq = [352, 355, 358, 1, 4, 7, 3, 359, 355]
    const out = seq.map((h) => (cont = unwrapAngle(cont, h)))
    for (let i = 1; i < out.length; i++) expect(Math.abs(out[i] - out[i - 1])).toBeLessThan(10)
    expect(out[3]).toBeCloseTo(361, 5)
    expect(norm360(out[out.length - 1])).toBeCloseTo(355, 5)
  })
  it('smoothAngle goes the short way round', () => {
    expect(smoothAngle(350, 10, 0.5)).toBeCloseTo(360, 5)
  })
  it('alignment', () => {
    expect(isAligned(275, 277.2)).toBe(true)
    expect(isAligned(270, 277.2)).toBe(false)
    expect(isAligned(359, 2)).toBe(true) // wraps
    expect(qiblaOffset(350, 20)).toBe(30) // turn right 30°
  })
  it('magnetometer heading (phone flat, y toward top edge)', () => {
    expect(headingFromMagnetometer(0, 40)).toBeCloseTo(0, 5) // top edge → north
    expect(headingFromMagnetometer(-40, 0)).toBeCloseTo(90, 5) // field toward the left → facing east
    expect(headingFromMagnetometer(0, -40)).toBeCloseTo(180, 5)
    expect(headingFromMagnetometer(40, 0)).toBeCloseTo(270, 5)
  })
})
