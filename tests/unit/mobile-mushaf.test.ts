import { describe, expect, it } from 'vitest'
import { constrainFinger, foldPage } from '@/lib/mushaf/fold'
import { getMushafPage, MUSHAF_PAGES } from '@/lib/mushaf/layout'
import { bookBox, GLYPH_LINE, leafFrame, lineFont, pageMetrics, pageRole, pageWindow, softLimit, turnEase } from '@/mobile/src/features/mushaf/leaf'
import { mix, paperOf } from '@/mobile/src/features/mushaf/paper'
import { palettes } from '@/mobile/src/theme/palettes'

const W = 390
const H = 844
const box = bookBox(W, H, { top: 59, right: 0, bottom: 34, left: 0 })

/** a point given in page coordinates, drawn by the box and child transforms of leaf-view.tsx, in screen (page) coordinates and in the box */
function draw(p: [number, number], a: number, nx: number, ny: number, k: number, childX: number, childA: number) {
  const x = p[0] - W / 2
  const y = p[1] - H / 2
  const bx = Math.cos(childA) * x - Math.sin(childA) * y + childX
  const by = Math.sin(childA) * x + Math.cos(childA) * y
  return { x: Math.cos(a) * bx - Math.sin(a) * by + nx * k + W / 2, y: Math.sin(a) * bx + Math.cos(a) * by + ny * k + H / 2, bx, by }
}

describe('the clip boxes draw the fold of lib/mushaf/fold', () => {
  const grabs = [0, 200, 422, 700, H]
  const pulls = [[40, 600], [195, 500], [390, 300], [600, 700], [775, 420], [300, 40], [120, 830]]
  const points: [number, number][] = [[0, 0], [W, 0], [W, H], [0, H], [100, 333], [300, 700]]
  for (const gy of grabs)
    for (const [px, py] of pulls)
      it(`grab ${gy}, pull to ${px},${py}`, () => {
        const f = leafFrame(W, H, box.d, gy, px, py)
        const q = constrainFinger(W, H, 0, gy, px, py)
        const o = foldPage(W, H, 0, gy, q.x, q.y)
        for (const p of points) {
          // the part that still lies flat does not move, and is cut at the fold line
          const front = draw(p, f.a, f.nx, f.ny, f.k, -f.k, -f.a)
          expect(front.x).toBeCloseTo(p[0], 6)
          expect(front.y).toBeCloseTo(p[1], 6)
          const side = (p[0] - o.mx) * o.nx + (p[1] - o.my) * o.ny
          expect(front.bx + box.d / 2).toBeCloseTo(side, 6)
          expect(Math.abs(front.by)).toBeLessThanOrEqual(box.dt / 2)
          expect(front.bx).toBeLessThanOrEqual(box.d / 2 + Math.max(0, -f.s) + 1e-6)
          // the back lies where foldPage() puts it
          const back = draw(p, f.a, f.nx, f.ny, f.k, f.fk, f.a)
          const [a, b, c, d, e, g] = o.matrix
          expect(back.x).toBeCloseTo(a * p[0] + c * p[1] + e, 6)
          expect(back.y).toBeCloseTo(b * p[0] + d * p[1] + g, 6)
        }
      })

  it('nothing of a page is lost at the far end of the box', () => {
    // visible part = between the fold and the far corner; that is never longer than the diagonal
    for (let x = 0; x <= 2 * W; x += 13) {
      const f = leafFrame(W, H, box.d, 700, x, 600)
      const far = Math.max(...points.map(([px, py]) => (px - W / 2) * f.nx + (py - H / 2) * f.ny))
      if (f.s > -box.d / 2) expect(far - f.s).toBeLessThanOrEqual(box.d + (f.s < 0 ? -f.s : 0))
    }
  })
})

describe('which pages show', () => {
  it('single page', () => {
    expect([1, 2, 3, 4, 5].map((p) => pageRole(p, 3, false, false))).toEqual(['hidden', 'hidden', 'flat', 'flat', 'hidden'])
    expect([2, 3, 4].map((p) => pageRole(p, 3, true, false))).toEqual(['hidden', 'fold', 'flat'])
  })
  it('spread: the back of the leaf is the next right page', () => {
    // pages 49 | 50 open
    expect(pageRole(49, 50, false, true)).toBe('flat')
    expect(pageRole(50, 50, false, true)).toBe('flat')
    expect(pageRole(51, 50, false, true)).toBe('hidden')
    expect([49, 50, 51, 52].map((p) => pageRole(p, 50, true, true))).toEqual(['flat', 'fold', 'flap', 'flat'])
  })
  it('mounts the open page and its neighbours, in slots that survive a turn', () => {
    for (const spread of [false, true])
      for (let page = 1; page <= MUSHAF_PAGES; page += spread ? 2 : 1) {
        const win = pageWindow(page, spread)
        const pages = win.map((s) => s.page)
        expect(new Set(win.map((s) => s.slot)).size).toBe(win.length)
        for (const p of spread ? [page, page + 1, page + 2, page + 3, page - 1, page - 2] : [page - 1, page, page + 1]) if (p >= 1 && p <= MUSHAF_PAGES) expect(pages).toContain(p)
        const next = new Map(pageWindow(Math.min(MUSHAF_PAGES, page + (spread ? 2 : 1)), spread).map((s) => [s.page, s.slot]))
        for (const s of win) if (next.has(s.page)) expect(next.get(s.page)).toBe(s.slot)
      }
  })
})

describe('layout', () => {
  const none = { top: 0, right: 0, bottom: 0, left: 0 }
  const screens: [number, number, typeof none][] = [[320, 568, none], [360, 740, { ...none, top: 30, bottom: 24 }], [390, 844, { ...none, top: 59, bottom: 34 }], [430, 932, { ...none, top: 59, bottom: 34 }], [844, 390, { top: 0, bottom: 21, left: 59, right: 59 }], [820, 1180, { ...none, top: 24, bottom: 20 }], [1366, 1024, { ...none, top: 24, bottom: 20 }]]
  it('one page upright, two pages in landscape, always on the screen', () => {
    for (const [w, h, i] of screens) {
      const b = bookBox(w, h, i)
      expect(b.spread).toBe(w > h)
      expect(b.x).toBeGreaterThanOrEqual(0)
      expect(b.x + b.w * (b.spread ? 2 : 1)).toBeLessThanOrEqual(w)
      expect(b.y + b.h).toBeLessThanOrEqual(h)
      // whole-pixel offsets: the resting page stays sharp
      expect(Number.isInteger((b.d - b.w) / 2) && Number.isInteger((b.dt - b.h) / 2)).toBe(true)
    }
  })
  it('every line of every page fits its frame', () => {
    for (const [w, h, i] of screens) {
      const b = bookBox(w, h, i)
      for (let page = 1; page <= MUSHAF_PAGES; page++) {
        const m = pageMetrics(b, page)
        const { em, lines } = getMushafPage(page)
        const fs = lineFont(m, em)
        expect(fs * em).toBeLessThan(m.lw)
        expect(lines.length).toBeLessThanOrEqual(m.rows)
        // neighbouring lines overlap by less than the empty part of the font's box
        expect(fs * GLYPH_LINE).toBeLessThan(m.rowH * 1.28)
      }
    }
  })
})

describe('motion and colour', () => {
  it('eases from 0 to 1 and resists at the covers', () => {
    expect([turnEase(0), turnEase(1)]).toEqual([0, 1])
    for (let t = 0; t < 1; t += 0.05) expect(turnEase(t + 0.05)).toBeGreaterThan(turnEase(t))
    expect(softLimit(0, W)).toBe(0)
    expect(softLimit(5000, W)).toBeLessThanOrEqual(W * 0.22)
  })
  it('ink stays readable on the paper of every theme', () => {
    expect(mix('#ffffff', 100, '#000000')).toBe('#ffffff')
    expect(mix('#ffffff', 0, '#000000')).toBe('#000000')
    const lum = (h: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    const contrast = (a: string, b: string) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05)
    for (const c of Object.values(palettes)) {
      const p = paperOf(c)
      expect(contrast(p.ink, p.paper), c.name).toBeGreaterThan(7)
      expect(contrast(p.word, p.paper), c.name).toBeGreaterThan(3)
      expect(contrast(p.gilt, p.paper), c.name).toBeGreaterThan(3)
    }
  })
})
