/**
 * Layout and turn geometry of the paper book. Pure functions of plain numbers (no React Native imports), unit-tested from the repo root
 * (tests/unit/mobile-mushaf.test.ts).
 *
 * React Native cannot clip a view to a polygon, but every shape of a page fold is "a rectangle cut by one straight line", so one rotated
 * `overflow: hidden` box is enough. The box is as large as the page's diagonal and is centred on the page. Per frame it slides along the
 * fold's normal until its near edge lies on the fold line; its child slides and rotates back by the same amount, so the page inside
 * stays where it was. The flap (the turned-over paper, a mirror image across the fold) lies on the same side of the line, so it uses the
 * same box and only its child differs:
 *
 *   box     translate(nx * k, ny * k) rotate(a)         k = s + D / 2
 *   front   translateX(-k)            rotate(-a)
 *   flap    translateX(s - D / 2)     rotate(a)         = the matrix of foldPage()
 *
 * `a` is the angle of the fold's normal and `s` the distance from the page's centre to the fold along it. All boxes share the page's
 * centre, so the default transform origin is the right one.
 */
import { constrainFinger, foldPage } from '../../../../lib/mushaf/fold'

// ---------------------------------------------------------------- turn

export interface LeafFrame {
  /** angle of the fold line's normal, radians */
  a: number
  nx: number
  ny: number
  /** signed distance from the page's centre to the fold, along the normal */
  s: number
  /** how far the clip box is moved along the normal */
  k: number
  /** extra shift of the flap inside the clip box */
  fk: number
  progress: number
  under: number
  cast: number
  shade: number
  lift: number
  curl: number
}

/** One frame of a turning leaf. `d` = length of the clip box along the normal, `(x, y)` = where the paper is pulled to. */
export function leafFrame(w: number, h: number, d: number, gy: number, x: number, y: number): LeafFrame {
  'worklet'
  const p = constrainFinger(w, h, 0, gy, x, y)
  const f = foldPage(w, h, 0, gy, p.x, p.y)
  const s = (f.mx - w / 2) * f.nx + (f.my - h / 2) * f.ny
  return { a: f.angle, nx: f.nx, ny: f.ny, s, k: s + d / 2, fk: s - d / 2, progress: f.progress, under: f.underShadow, cast: f.castShadow, shade: f.backShade, lift: f.lift, curl: f.curl }
}

/** ease in-out with a longer tail, like a hand that lets the page fall (same curve as the web book) */
export function turnEase(t: number): number {
  'worklet'
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

/** At the covers the paper gives a little and no more. */
export function softLimit(r: number, w: number): number {
  'worklet'
  const lim = w * 0.22
  return lim * (1 - Math.exp(-Math.max(0, r) / lim))
}

export type Role = 'hidden' | 'flat' | 'fold' | 'flap'

/**
 * What a mounted page does right now. `lo` is the front page of the first leaf that is not turned over yet (while a leaf is moving: of
 * that leaf). Single pages, and the left (even) pages of a spread, lie under the leaves before them; the right (odd) pages of a spread
 * are the backs of the leaves already turned.
 */
export function pageRole(page: number, lo: number, moving: boolean, spread: boolean): Role {
  'worklet'
  if (spread && page % 2 === 1) {
    const leaf = page - 1
    if (leaf === lo) return moving ? 'flap' : 'hidden'
    return leaf < lo && leaf >= lo - 4 ? 'flat' : 'hidden'
  }
  if (page === lo) return moving ? 'fold' : 'flat'
  return page > lo && page <= lo + (spread ? 2 : 1) ? 'flat' : 'hidden'
}

/** Pages kept mounted around the open one, each with a stable slot, so a page that leaves the window is reused for the one entering it. */
export function pageWindow(page: number, spread: boolean): { slot: number; page: number }[] {
  const right = page % 2 ? page : page - 1
  const from = spread ? right - 2 : page - 1
  const n = spread ? 6 : 4
  const out: { slot: number; page: number }[] = []
  for (let p = from; p < from + n; p++) if (p >= 1 && p <= 604) out.push({ slot: ((p % n) + n) % n, page: p })
  return out.sort((a, b) => a.slot - b.slot)
}

// ---------------------------------------------------------------- the open book on the screen

export interface Insets { top: number; right: number; bottom: number; left: number }

export interface BookBox {
  spread: boolean
  /** the page covers the whole screen (phones held upright) */
  bleed: boolean
  /** one page */
  w: number
  h: number
  /** position of the left page box on the stage */
  x: number
  y: number
  /** clip box around the page: length along the fold's normal, and across it */
  d: number
  dt: number
  /** space inside the page kept clear of the notch and the home indicator */
  padT: number
  padB: number
}

export function bookBox(sw: number, sh: number, i: Insets): BookBox {
  const phone = Math.min(sw, sh) < 600
  const spread = sw / Math.max(1, sh) >= 1.1
  const bleed = phone && !spread
  let w: number
  let h: number
  let x = 0
  let y = 0
  if (bleed) {
    w = sw
    h = sh
  } else {
    const mt = Math.max(i.top, phone ? 10 : 22)
    const mb = Math.max(i.bottom, phone ? 12 : 26)
    const mx = phone ? 14 : 40
    const ah = sh - mt - mb
    const aw = sw - i.left - i.right - mx * 2
    w = Math.floor(spread ? Math.min(aw / 2, ah / (phone ? 1.2 : 1.42)) : Math.min(aw, ah / 1.42))
    h = Math.floor(Math.min(ah, w * 1.62))
    x = Math.round(i.left + mx + (aw - w * (spread ? 2 : 1)) / 2)
    y = Math.round(mt + (ah - h) / 2)
  }
  // whole-pixel margins keep the resting page on the pixel grid
  const diag = Math.hypot(w, h) + 4
  return { spread, bleed, w, h, x, y, d: w + 2 * Math.ceil((diag - w) / 2), dt: h + 2 * Math.ceil((diag - h) / 2), padT: bleed ? i.top : 0, padB: bleed ? Math.max(6, i.bottom * 0.62) : 0 }
}

// ---------------------------------------------------------------- one printed page

export interface PageMetrics {
  w: number
  h: number
  padT: number
  padB: number
  /** 1 % of the page's width and of its height between the insets */
  cw: number
  ch: number
  /** height of the header and footer */
  head: number
  /** outer edge of the frame */
  fx: number
  fy: number
  fw: number
  fh: number
  /** width of the ornamental band */
  b: number
  /** the 15 lines */
  lx: number
  ly: number
  lw: number
  lh: number
  opening: boolean
  rows: number
  rowH: number
  /** height of a surah banner */
  banner: number
}

export function pageMetrics(b: Pick<BookBox, 'w' | 'h' | 'padT' | 'padB'>, page: number): PageMetrics {
  const { w, h, padT, padB } = b
  const cw = w / 100
  const ch = (h - padT - padB) / 100
  const head = 5.4 * ch
  const fx = 4 * cw
  const fy = padT + head
  const fw = w - 2 * fx
  const fh = 100 * ch - 2 * head
  const band = Math.min(3.2 * cw, 2.1 * ch)
  const opening = page <= 2
  const ix = opening ? band + 3.5 * cw : band + 2.4 * cw
  const iy = opening ? fh * 0.185 : band + ch
  const rows = opening ? 8 : 15
  const lw = fw - 3 - 2 * ix
  const lh = fh - 3 - 2 * iy
  const rowH = lh / rows
  return { w, h, padT, padB, cw, ch, head, fx, fy, fw, fh, b: band, lx: fx + 1.5 + ix, ly: fy + 1.5 + iy, lw, lh, opening, rows, rowH, banner: Math.min(rowH * 0.86, lw * 0.134) }
}

/**
 * Natural line height of the QCF fonts (ascent 1.2407 + descent 0.6729 em). Text boxes are never made smaller than this, so no mark
 * above or below a word can be clipped.
 */
export const GLYPH_LINE = 1.914

/** Font size of the page's lines: its widest line fills the measure, and 15 lines fit the height. `em` comes from the page layout. */
export function lineFont(m: PageMetrics, em: number): number {
  // 1 % less than the print: React Native rounds every word up to a whole pixel
  return m.opening ? Math.min((0.96 * m.lw) / em, m.lh / 8 / 1.5) : Math.min((0.984 * m.lw) / em, m.lh / 15 / 1.5)
}
