/**
 * Page-fold geometry for a paper page turn. Pure functions of plain numbers, cheap enough for every frame (well under 0.01 ms), and each
 * starts with a `'worklet'` directive so Reanimated can run them on the UI thread. On the web the directive is a no-op string.
 *
 * Coordinates: the turning page lies on [0, w] x [0, h], y down, before it is lifted. `gx` is the x of its free edge and is either 0
 * (free edge on the left, spine at x = w: the normal case of an Arabic book turned forwards) or `w` (free edge on the right, spine at
 * x = 0). `(gx, gy)` is the point of the free edge that was grabbed and `(px, py)` is where that point is now, normally under the finger.
 * The grabbed point starts at (gx, gy) and lands on the mirror point across the spine: (2w, gy) for gx = 0, (-w, gy) for gx = w.
 *
 * The paper is folded along the perpendicular bisector of those two points. Everything on the grabbed side of that line is reflected
 * over it and shows the page's back. Turning a page back is the same motion played from the far end.
 *
 * Per frame:
 *   const p = constrainFinger(w, h, gx, gy, fingerX, fingerY)
 *   const f = foldPage(w, h, gx, gy, p.x, p.y)
 *   front:  clip to f.flat               (polygon in page coordinates)
 *   back:   clip to f.flap, transform by f.matrix   (polygon in the back page's own upright coordinates)
 */

/** Flat list of polygon points: [x0, y0, x1, y1, ...]. Empty when nothing is left. */
export type Poly = number[]

export interface Fold {
  /** the part of the front that still lies flat, in page coordinates */
  flat: Poly
  /** the turned-over part, in the local coordinates of the back page (its own top-left origin, content upright, x to the right) */
  flap: Poly
  /** 2D affine [a, b, c, d, e, f] (CSS / canvas order) from the back page's local coordinates to page coordinates, about origin 0,0 */
  matrix: [number, number, number, number, number, number]
  /** a point on the fold line, page coordinates (the middle of the grab-to-finger segment) */
  mx: number
  my: number
  /** unit normal of the fold line, pointing from the lifted side to the flat side */
  nx: number
  ny: number
  /** angle in radians that turns a vertical strip onto the fold line (0 = straight fold) */
  angle: number
  /** distance between the grabbed point and the finger; the flap is this wide / 2 at the grabbed height */
  reach: number
  /** 0 = flat, 1 = fully turned */
  progress: number
  /** how far the paper is off the table, 0..1, highest half way */
  lift: number
  /** 0..1 darkness of the shadow in the gutter the page has just left (on the page underneath, beside the fold) */
  underShadow: number
  /** 0..1 darkness of the shadow the flap throws past its free edge */
  castShadow: number
  /** 0..1 darkness of the shading on the back beside the fold, where the paper bends away from the light */
  backShade: number
  /** 0..1 brightness of the band of light on top of the bend */
  highlight: number
  /** width in px of the bend; use it for the gradients of the shades above */
  curl: number
}

export function clamp(v: number, lo: number, hi: number): number {
  'worklet'
  return v < lo ? lo : v > hi ? hi : v
}

/**
 * Nearest point to the finger that the grabbed point can reach without tearing the page off its spine: its distance to each end of the
 * spine can never exceed what it was on the flat page, so it stays inside two discs.
 */
export function constrainFinger(w: number, h: number, gx: number, gy: number, px: number, py: number): { x: number; y: number } {
  'worklet'
  const sx = w - gx // spine
  const rt = Math.hypot(w, gy) // reach from the top of the spine
  const rb = Math.hypot(w, h - gy) // and from the bottom
  const eps = 1e-6
  const dt = Math.hypot(px - sx, py)
  const db = Math.hypot(px - sx, py - h)
  if (dt <= rt + eps && db <= rb + eps) return { x: px, y: py }
  if (dt > rt) {
    const x = sx + ((px - sx) * rt) / dt
    const y = (py * rt) / dt
    if (Math.hypot(x - sx, y - h) <= rb + eps) return { x, y }
  }
  if (db > rb) {
    const x = sx + ((px - sx) * rb) / db
    const y = h + ((py - h) * rb) / db
    if (Math.hypot(x - sx, y) <= rt + eps) return { x, y }
  }
  // outside both: the discs meet at the grabbed point and at its mirror image across the spine
  const far = 2 * sx - gx
  return { x: Math.abs(px - gx) <= Math.abs(px - far) ? gx : far, y: gy }
}

/** The part of the page rectangle on one side of a line: keep = 1 for the side the normal points to, -1 for the other. */
export function halfPage(w: number, h: number, mx: number, my: number, nx: number, ny: number, keep: number): Poly {
  'worklet'
  const xs = [0, w, w, 0]
  const ys = [0, 0, h, h]
  const out: number[] = []
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4
    const a = keep * ((xs[i] - mx) * nx + (ys[i] - my) * ny)
    const b = keep * ((xs[j] - mx) * nx + (ys[j] - my) * ny)
    if (a >= 0) out.push(xs[i], ys[i])
    if ((a > 0 && b < 0) || (a < 0 && b > 0)) {
      const t = a / (a - b)
      out.push(xs[i] + (xs[j] - xs[i]) * t, ys[i] + (ys[j] - ys[i]) * t)
    }
  }
  return out.length >= 6 ? out : []
}

/** Fold a page. `px, py` must come from constrainFinger (or be known to be reachable). */
export function foldPage(w: number, h: number, gx: number, gy: number, px: number, py: number): Fold {
  'worklet'
  const dir = gx === 0 ? 1 : -1
  let dx = px - gx
  let dy = py - gy
  let reach = Math.hypot(dx, dy)
  if (reach < 0.01) { dx = dir * 0.01; dy = 0; reach = 0.01 }
  const nx = dx / reach
  const ny = dy / reach
  const mx = gx + dx / 2
  const my = gy + dy / 2
  const resting = reach < 0.5
  const flat = resting ? [0, 0, w, 0, w, h, 0, h] : halfPage(w, h, mx, my, nx, ny, 1)
  const lifted = resting ? [] : halfPage(w, h, mx, my, nx, ny, -1)
  const flap: number[] = []
  for (let i = 0; i < lifted.length; i += 2) flap.push(w - lifted[i], lifted[i + 1])
  // reflection over the fold, composed with the mirror x -> w - x that puts the back's own content upright
  const k = 2 * ((w - mx) * nx - my * ny)
  const cos = 2 * nx * nx - 1
  const sin = 2 * nx * ny
  const progress = resting ? 0 : clamp((dir * dx) / (2 * w), 0, 1)
  const lift = Math.sin(Math.PI * progress)
  // shades fade in over the first few pixels so a page at rest carries none
  const start = clamp(reach / (w * 0.12), 0, 1)
  const end = clamp((1 - progress) / 0.12, 0, 1)
  return {
    flat,
    flap,
    matrix: [cos, sin, -sin, cos, w - k * nx, -k * ny],
    mx, my, nx, ny,
    angle: Math.atan2(ny * dir, nx * dir),
    reach,
    progress,
    lift,
    underShadow: start * end * (0.35 + 0.65 * (1 - progress)),
    castShadow: start * end * (0.4 + 0.6 * lift),
    backShade: start * (0.35 + 0.65 * lift) * end,
    highlight: start * end * (0.45 + 0.55 * lift),
    curl: clamp(reach * 0.32, 1, w * (0.1 + 0.14 * lift)),
  }
}

/**
 * Where the grabbed point goes for a finger that started at (sx, sy) and is now at (x, y), both in page coordinates.
 * `from` is 0 when the page starts flat (turning forwards) and 1 when it starts fully turned (turning back).
 * The point moves 1:1 with the finger. If the finger came down away from the edge, the edge closes that gap over the first part of the
 * drag, so the paper ends up exactly under the finger instead of jumping there.
 */
export function followFinger(w: number, gx: number, from: number, sx: number, sy: number, x: number, y: number): { x: number; y: number } {
  'worklet'
  const far = gx === 0 ? 2 * w : -w
  const rest = from === 0 ? gx : far
  const t = clamp(Math.abs(x - sx) / (w * 0.3), 0, 1)
  const catchUp = t * t * (3 - 2 * t)
  return { x: rest + (x - sx) + (sx - rest) * catchUp, y: sy + (y - sy) * catchUp }
}

/**
 * Should a released page finish turning? Position and velocity are along x, measured on the grabbed point; vx is in px per ms.
 * `from` is where the turn started: 0 flat, 1 turned, 0.5 for a page caught in flight (it then falls to the nearer side).
 * Returns the resting progress: 0 = lies back on its own side, 1 = turned.
 */
export function restingSide(w: number, gx: number, from: number, px: number, vx: number): 0 | 1 {
  'worklet'
  const dir = gx === 0 ? 1 : -1
  const done = (dir * (px + vx * 180 - gx)) / (2 * w)
  // a page needs about a quarter of the way, or a flick, to go over from either side
  return done > (from === 0 ? 0.22 : from === 1 ? 0.78 : 0.5) ? 1 : 0
}

/** One step of a damped spring (semi-implicit Euler, safe up to about 32 ms). Units: px, ms, px/ms. */
export function springStep(x: number, v: number, target: number, dt: number, stiffness: number, damping: number): { x: number; v: number } {
  'worklet'
  const n = Math.max(1, Math.ceil(dt / 4))
  const s = dt / n
  for (let i = 0; i < n; i++) {
    v += (-stiffness * (x - target) - damping * v) * s
    x += v * s
  }
  return { x, v }
}

/** Path of the grabbed point for a turn without a finger (tap, arrow key). t = 0..1 eased time; lifts the grabbed corner on the way. */
export function autoTurn(w: number, h: number, gx: number, gy: number, t: number): { x: number; y: number } {
  'worklet'
  const far = gx === 0 ? 2 * w : -w
  const side = gy > h / 2 ? -1 : 1
  return { x: gx + (far - gx) * t, y: gy + side * h * 0.09 * Math.sin(Math.PI * t) }
}
