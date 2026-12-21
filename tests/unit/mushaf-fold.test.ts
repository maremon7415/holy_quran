import { describe, expect, it } from 'vitest'
import { autoTurn, constrainFinger, foldPage, followFinger, restingSide, springStep, type Fold, type Poly } from '@/lib/mushaf/fold'

const W = 400
const H = 640
const area = (p: Poly) => {
  let s = 0
  for (let i = 0; i < p.length; i += 2) { const j = (i + 2) % p.length; s += p[i] * p[j + 1] - p[j] * p[i + 1] }
  return Math.abs(s) / 2
}
const apply = (m: Fold['matrix'], x: number, y: number) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]
const fingers: [number, number][] = []
for (let x = -500; x <= 1300; x += 90) for (let y = -300; y <= 940; y += 90) fingers.push([x, y])

describe.each([['left edge', 0], ['right edge', W]])('page fold, %s', (_n, gx) => {
  const far = gx === 0 ? 2 * W : -W
  const spine = W - gx

  it('never tears the page off its spine', () => {
    for (const gy of [0, 200, H / 2, H]) for (const [x, y] of fingers) {
      const p = constrainFinger(W, H, gx, gy, x, y)
      expect(Math.hypot(p.x - spine, p.y)).toBeLessThanOrEqual(Math.hypot(W, gy) + 1e-3)
      expect(Math.hypot(p.x - spine, p.y - H)).toBeLessThanOrEqual(Math.hypot(W, H - gy) + 1e-3)
      // both ends of the spine stay on the flat side of the fold
      const f = foldPage(W, H, gx, gy, p.x, p.y)
      for (const sy of [0, H]) expect((spine - f.mx) * f.nx + (sy - f.my) * f.ny).toBeGreaterThanOrEqual(-1e-2)
    }
  })

  it('leaves a reachable finger alone and is idempotent', () => {
    const p = constrainFinger(W, H, gx, 300, spine, 310)
    expect(p).toEqual({ x: spine, y: 310 })
    for (const [x, y] of fingers) {
      const a = constrainFinger(W, H, gx, 100, x, y)
      const b = constrainFinger(W, H, gx, 100, a.x, a.y)
      expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeLessThan(1e-3)
    }
  })

  it('splits the page into flat + flap without losing paper, and keeps the grabbed point under the finger', () => {
    for (const gy of [0, 320, H]) for (const [x, y] of fingers) {
      const p = constrainFinger(W, H, gx, gy, x, y)
      const f = foldPage(W, H, gx, gy, p.x, p.y)
      if (f.reach < 1) continue
      expect(area(f.flat) + area(f.flap)).toBeCloseTo(W * H, 0)
      // the back is mirrored: the grabbed edge x = gx is x = W - gx on the back page
      const [bx, by] = apply(f.matrix, W - gx, gy)
      expect(bx).toBeCloseTo(p.x, 3)
      expect(by).toBeCloseTo(p.y, 3)
      // rigid paper: a rotation, never a mirror image of the text
      expect(f.matrix[0] * f.matrix[3] - f.matrix[1] * f.matrix[2]).toBeCloseTo(1, 6)
    }
  })

  it('starts flat and ends with the back page exactly on the other side', () => {
    const a = foldPage(W, H, gx, 320, gx, 320)
    expect(area(a.flat)).toBeCloseTo(W * H, 0)
    expect(a.flap).toEqual([])
    expect(a.progress).toBe(0)
    expect(a.underShadow + a.castShadow + a.backShade + a.highlight).toBeLessThan(0.01)
    const b = foldPage(W, H, gx, 320, far, 320)
    expect(b.progress).toBe(1)
    expect(area(b.flap)).toBeCloseTo(W * H, 0)
    expect(apply(b.matrix, 0, 0)[0]).toBeCloseTo(gx === 0 ? W : -W)
    expect(apply(b.matrix, W, H)).toEqual([expect.closeTo(gx === 0 ? 2 * W : 0), expect.closeTo(H)])
    expect(b.castShadow).toBe(0)
  })

  it('keeps every strength within 0..1 and every number finite', () => {
    for (const [x, y] of fingers) {
      const p = constrainFinger(W, H, gx, 500, x, y)
      const f = foldPage(W, H, gx, 500, p.x, p.y)
      for (const v of [f.lift, f.progress, f.underShadow, f.castShadow, f.backShade, f.highlight]) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1) }
      for (const v of [...f.flat, ...f.flap, ...f.matrix, f.angle, f.curl]) expect(Number.isFinite(v)).toBe(true)
    }
  })

  it('follows the finger 1:1 from the edge and catches up from the middle', () => {
    const inward = gx === 0 ? 1 : -1
    expect(followFinger(W, gx, 0, gx, 300, gx + inward * 50, 300).x).toBeCloseTo(gx + inward * 50)
    const mid = followFinger(W, gx, 0, 200, 300, 200, 300)
    expect(mid.x).toBeCloseTo(gx) // no jump on touch down
    expect(followFinger(W, gx, 0, 200, 300, 200 + inward * 150, 330)).toEqual({ x: 200 + inward * 150, y: 330 })
    // turning back starts from the turned side
    expect(followFinger(W, gx, 1, 200, 300, 200, 300).x).toBeCloseTo(far)
  })

  it('finishes on distance or on a flick, and springs back otherwise', () => {
    const d = gx === 0 ? 1 : -1
    expect(restingSide(W, gx, 0, gx + d * 60, 0)).toBe(0)
    expect(restingSide(W, gx, 0, gx + d * 60, d * 1)).toBe(1)
    expect(restingSide(W, gx, 0, gx + d * 300, 0)).toBe(1)
    expect(restingSide(W, gx, 0, gx + d * 300, d * -1.2)).toBe(0)
    expect(restingSide(W, gx, 1, far - d * 60, 0)).toBe(1)
    expect(restingSide(W, gx, 0.5, gx + d * 300, 0)).toBe(0)
    expect(restingSide(W, gx, 1, far - d * 300, 0)).toBe(0)
  })

  it('auto turn runs from one side to the other within reach', () => {
    expect(autoTurn(W, H, gx, 600, 0)).toEqual({ x: gx, y: 600 })
    expect(autoTurn(W, H, gx, 600, 1).x).toBeCloseTo(far)
  })
})

it('spring settles', () => {
  let s = { x: 0, v: 0 }
  for (let i = 0; i < 90; i++) s = springStep(s.x, s.v, 100, 16.7, 0.00016, 0.024)
  expect(s.x).toBeCloseTo(100, 0)
  expect(Math.abs(s.v)).toBeLessThan(0.01)
})

it('is cheap', () => {
  const t = performance.now()
  for (let i = 0; i < 20000; i++) { const p = constrainFinger(W, H, 0, 500, i % 800, 300); foldPage(W, H, 0, 500, p.x, p.y) }
  expect((performance.now() - t) / 20000).toBeLessThan(0.1)
})
