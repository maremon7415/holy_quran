/**
 * Drives the page turn: pointer handling, the fold geometry of lib/mushaf/fold.ts and the settling spring, written straight onto the page
 * elements. React renders the pages and the window around the open page; nothing here re-renders it while a page moves.
 *
 * Every turn is one leaf whose free edge is on the left and whose spine is at x = W of the left page box:
 *   two-page spread   leaf front = left page, back = the next right page
 *   single page       leaf front = the page, back = blank paper (the element [data-back])
 * Turning forwards plays progress 0 -> 1, turning back plays the previous leaf 1 -> 0.
 */
import { autoTurn, clamp, constrainFinger, foldPage, followFinger, restingSide, springStep, type Poly } from '@/lib/mushaf/fold'
import { MUSHAF_PAGES } from '@/lib/mushaf/layout'

export interface EngineHost {
  book: HTMLElement
  /** area that receives the gestures */
  stage: HTMLElement
  page: (n: number) => HTMLElement | null
  /** blank back of a single page */
  back: HTMLElement
  /** shading elements */
  bendBox: HTMLElement
  bend: HTMLElement
  under: HTMLElement
  cast: HTMLElement
  isSpread: () => boolean
  reducedMotion: () => boolean
  /** the book now lies open at this page (render the new neighbours) */
  onTurned: (page: number) => void
  onTurnStart: () => void
  /** a tap that was not a drag */
  onTap: (e: PointerEvent, fx: number) => void
}

interface Turn {
  dir: 1 | -1
  front: HTMLElement | null
  back: HTMLElement | null
  /** x of the back element's own box inside the book */
  backLeft: number
  below: HTMLElement[]
  /** progress the turn started from */
  from: 0 | 1
  gy: number
  x: number
  y: number
  vx: number
  vy: number
  mode: 'drag' | 'spring' | 'auto'
  target: 0 | 1
  /** auto turns: elapsed ms and duration */
  t: number
  dur: number
  t0: number
  /** pages exist on the far side (false at the covers) */
  allowed: boolean
}

const css = (p: Poly) => {
  if (!p.length) return 'polygon(0 0,0 0,0 0)'
  let s = 'polygon('
  for (let i = 0; i < p.length; i += 2) s += `${i ? ',' : ''}${p[i].toFixed(1)}px ${p[i + 1].toFixed(1)}px`
  return s + ')'
}
const FULL = 'none'
/** ease in-out with a longer tail, like a hand that lets the page fall */
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const STIFF = 0.00011
const DAMP = 0.0195

export class TurnEngine {
  private W = 0
  private H = 0
  private rect = { left: 0, top: 0 }
  private turn: Turn | null = null
  private raf = 0
  private last = 0
  private shown: HTMLElement[] = []
  private ptr: { id: number; sx: number; sy: number; x: number; y: number; t: number; vx: number; active: boolean; caught: { dx: number; dy: number } | null; touch: boolean } | null = null
  private ro: ResizeObserver

  constructor(private host: EngineHost, private pageNo: number) {
    this.measure()
    this.ro = new ResizeObserver(() => { this.measure(); if (!this.turn) this.rest(); else this.draw() })
    this.ro.observe(host.book)
    const s = host.stage
    s.addEventListener('pointerdown', this.down)
    s.addEventListener('pointermove', this.move)
    s.addEventListener('pointerup', this.up)
    s.addEventListener('pointercancel', this.cancel)
    // a drag must not end in a click on a link or a text selection
    s.addEventListener('dragstart', this.noDrag)
    this.rest()
  }

  destroy() {
    cancelAnimationFrame(this.raf)
    this.ro.disconnect()
    const s = this.host.stage
    s.removeEventListener('pointerdown', this.down)
    s.removeEventListener('pointermove', this.move)
    s.removeEventListener('pointerup', this.up)
    s.removeEventListener('pointercancel', this.cancel)
    s.removeEventListener('dragstart', this.noDrag)
  }

  get page() { return this.pageNo }
  get turning() { return !!this.turn }

  /** Called after React rendered a new window of pages. */
  sync(page: number) {
    if (this.turn) { cancelAnimationFrame(this.raf); this.raf = 0; this.turn = null }
    this.pageNo = page
    this.measure()
    this.rest()
  }

  private noDrag = (e: Event) => e.preventDefault()

  private measure() {
    const b = this.host.book
    this.W = this.host.isSpread() ? b.offsetWidth / 2 : b.offsetWidth
    this.H = b.offsetHeight
  }
  private locate() { const r = this.host.book.getBoundingClientRect(); this.rect = { left: r.left, top: r.top } }

  private right(p = this.pageNo) { return p % 2 ? p : p - 1 }
  private step() { return this.host.isSpread() ? 2 : 1 }
  canTurn(dir: 1 | -1) {
    const p = this.host.isSpread() ? this.right() : this.pageNo
    return dir === 1 ? p + this.step() <= MUSHAF_PAGES : p - this.step() >= 1
  }

  // ---- the open book at rest

  private show(el: HTMLElement | null, z: number) {
    if (!el) return
    el.style.visibility = 'visible'
    el.style.zIndex = String(z)
    this.shown.push(el)
  }
  private clear() {
    for (const el of this.shown) { el.style.visibility = ''; el.style.zIndex = ''; el.style.clipPath = ''; el.style.transform = ''; el.style.opacity = '' }
    this.shown = []
    const h = this.host
    for (const el of [h.back, h.bendBox, h.under, h.cast]) el.style.visibility = 'hidden'
  }
  private rest() {
    this.clear()
    const h = this.host
    if (h.isSpread()) {
      const r = this.right()
      this.show(h.page(r), 2)
      this.show(h.page(r + 1), 2)
      // neighbours stay painted underneath, so a turn starts without a hitch
      this.show(h.page(r + 3), 1)
      this.show(h.page(r - 2), 1)
    } else {
      this.show(h.page(this.pageNo), 2)
      this.show(h.page(this.pageNo + 1), 1)
    }
  }

  // ---- a turn

  private begin(dir: 1 | -1, gy: number): Turn {
    const h = this.host
    const from = dir === 1 ? 0 : 1
    this.clear()
    let front: HTMLElement | null
    let back: HTMLElement | null
    let backLeft = 0
    const below: HTMLElement[] = []
    const allowed = this.canTurn(dir)
    if (h.isSpread()) {
      const r = this.right()
      front = h.page(dir === 1 ? r + 1 : r - 1)
      back = h.page(dir === 1 ? r + 2 : r)
      if (!allowed && dir === 1) back = h.back
      backLeft = back === h.back ? 0 : this.W
      const left = h.page(dir === 1 ? r + 3 : r + 1)
      const right = h.page(dir === 1 ? r : r - 2)
      this.show(left, 1)
      this.show(right, 1)
      if (left) below.push(left)
      if (right) below.push(right)
    } else {
      front = h.page(dir === 1 ? this.pageNo : this.pageNo - 1)
      back = h.back
      const left = h.page(dir === 1 ? this.pageNo + 1 : this.pageNo)
      this.show(left, 1)
      if (left) below.push(left)
    }
    this.show(front, 3)
    this.show(back, 5)
    for (const el of [h.bendBox, h.under, h.cast]) el.style.visibility = 'visible'
    const x = from ? 2 * this.W : 0
    const t: Turn = { dir, front, back, backLeft, below, from, gy, x, y: gy, vx: 0, vy: 0, mode: 'drag', target: from ? 0 : 1, t: 0, dur: 0, t0: 0, allowed }
    this.turn = t
    h.onTurnStart()
    return t
  }

  private draw() {
    const t = this.turn
    if (!t) return
    const { W, H } = this
    const h = this.host
    const p = constrainFinger(W, H, 0, t.gy, t.x, t.y)
    const f = foldPage(W, H, 0, t.gy, p.x, p.y)
    const [a, b, c, d, e, g] = f.matrix
    if (t.front) { t.front.style.clipPath = css(f.flat); t.front.style.visibility = f.flat.length ? 'visible' : 'hidden' }
    const clip = css(f.flap)
    if (t.back) {
      t.back.style.clipPath = clip
      t.back.style.transform = `matrix(${a},${b},${c},${d},${(e - t.backLeft).toFixed(2)},${g.toFixed(2)})`
      // a single page has nowhere to land: it fades as it passes the spine
      if (!h.isSpread()) t.back.style.opacity = String(clamp((1 - f.progress) / 0.1, 0, 1))
    }
    h.bendBox.style.clipPath = clip
    h.bendBox.style.transform = `matrix(${a},${b},${c},${d},${e.toFixed(2)},${g.toFixed(2)})`
    h.bendBox.style.opacity = String(f.backShade)
    // fold line in the back's own coordinates: x mirrored, so the angle flips; the flap lies on its right
    h.bend.style.transform = `translate(${(W - f.mx).toFixed(2)}px,${f.my.toFixed(2)}px) rotate(${-f.angle}rad) translateX(-1.5px) scaleX(${(f.curl / 100).toFixed(4)})`
    h.under.style.transform = `translate(${f.mx.toFixed(2)}px,${f.my.toFixed(2)}px) rotate(${f.angle}rad) translateX(1.5px) scaleX(${((f.curl * 1.15 + 14) / 100).toFixed(4)})`
    h.under.style.opacity = String(f.underShadow)
    h.cast.style.transform = `matrix(${a},${b},${c},${d},${e.toFixed(2)},${g.toFixed(2)}) translate(${W}px,0) scaleX(${((14 + f.lift * W * 0.16) / 100).toFixed(4)})`
    h.cast.style.opacity = String(f.castShadow)
  }

  private loop = (now: number) => {
    this.raf = 0
    const t = this.turn
    if (!t) return
    const dt = clamp(now - this.last, 1, 40)
    this.last = now
    const { W } = this
    if (t.mode === 'auto') {
      t.t += dt
      const k = clamp(t.t / t.dur, 0, 1)
      const px = t.x
      const p = autoTurn(W, this.H, 0, t.gy, t.target ? ease(k) : 1 - ease(k))
      t.x = p.x
      t.y = p.y
      t.vx = (t.x - px) / dt
      if (k >= 1) return this.end()
    } else if (t.mode === 'spring') {
      const goal = t.target ? 2 * W : 0
      const a = springStep(t.x, t.vx, goal, dt, STIFF, DAMP)
      const b = springStep(t.y, t.vy, t.gy, dt, STIFF, DAMP)
      t.x = a.x; t.vx = a.v; t.y = b.x; t.vy = b.v
      const over = t.target ? t.x >= goal - 0.8 : t.x <= 0.8
      if (over) return this.end()
    }
    this.draw()
    if (t.mode !== 'drag') this.raf = requestAnimationFrame(this.loop)
  }
  private run() { if (!this.raf) { this.last = performance.now(); this.raf = requestAnimationFrame(this.loop) } }

  private end() {
    const t = this.turn
    if (!t) return
    cancelAnimationFrame(this.raf)
    this.raf = 0
    this.turn = null
    if (t.target !== t.from && t.allowed) {
      this.pageNo = (this.host.isSpread() ? this.right() : this.pageNo) + t.dir * this.step()
      this.rest()
      this.host.onTurned(this.pageNo)
    } else this.rest()
  }

  /** Turn one leaf without a finger. A turn already under way is completed first, so fast key presses never get lost. */
  flip(dir: 1 | -1) {
    if (this.ptr?.active) return
    if (this.turn) this.end()
    if (!this.canTurn(dir)) return
    this.measure()
    if (this.host.reducedMotion()) return this.fade(this.pageNo + dir * this.step())
    const t = this.begin(dir, this.H * 0.84)
    t.mode = 'auto'
    t.target = dir === 1 ? 1 : 0
    t.dur = this.host.isSpread() ? 820 : 640
    this.draw()
    this.run()
  }

  /** Short crossfade: reduced motion, and jumps to a distant page. */
  fade(page: number) {
    if (this.turn) this.end()
    const b = this.host.book
    this.pageNo = page
    this.host.onTurned(page)
    b.animate?.([{ opacity: 0.15 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' })
  }

  // ---- pointer

  private down = (e: PointerEvent) => {
    if (!e.isPrimary || e.button !== 0 || (e.target as Element).closest('button, a, input, [data-no-turn]')) return
    this.locate()
    const x = e.clientX - this.rect.left
    const y = e.clientY - this.rect.top
    const t = this.turn
    this.ptr = { id: e.pointerId, sx: x, sy: y, x, y, t: e.timeStamp, vx: 0, active: false, caught: null, touch: e.pointerType !== 'mouse' }
    if (t) {
      // catch the page in flight: it stays where it is and follows from there
      cancelAnimationFrame(this.raf)
      this.raf = 0
      t.mode = 'drag'
      const p = constrainFinger(this.W, this.H, 0, t.gy, t.x, t.y)
      this.ptr.caught = { dx: p.x - x, dy: p.y - y }
      this.ptr.active = true
      this.host.stage.setPointerCapture(e.pointerId)
    }
  }

  private move = (e: PointerEvent) => {
    const p = this.ptr
    if (!p || e.pointerId !== p.id) return
    const x = e.clientX - this.rect.left
    const y = e.clientY - this.rect.top
    const dt = e.timeStamp - p.t
    if (dt > 0) p.vx = p.vx * 0.6 + ((x - p.x) / dt) * 0.4
    p.x = x
    p.y = y
    p.t = e.timeStamp
    const dx = x - p.sx
    const dy = y - p.sy
    if (!p.active) {
      if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy) * 1.2) return
      if (this.host.reducedMotion()) return
      p.active = true
      this.host.stage.setPointerCapture(e.pointerId)
      this.measure()
      // restart the measurement here so the slop is not added to the paper
      p.sx = x
      p.sy = clamp(y, 0, this.H)
      this.begin(dx > 0 ? 1 : -1, p.sy)
    }
    const t = this.turn
    if (!t) return
    if (p.caught) { t.x = x + p.caught.dx; t.y = y + p.caught.dy } else {
      const q = followFinger(this.W, 0, t.from, p.sx, p.sy, x, y)
      t.x = q.x
      t.y = q.y
      // past the other side of the start: the page stays flat
      if (t.from === 0) t.x = Math.max(0, t.x)
    }
    // at the covers the paper gives a little and no more
    if (!t.allowed) { const lim = this.W * 0.22; const r = t.from ? 2 * this.W - t.x : t.x; const soft = lim * (1 - Math.exp(-Math.max(0, r) / lim)); t.x = t.from ? 2 * this.W - soft : soft }
    // coalesce to one draw per frame
    if (!this.raf) this.raf = requestAnimationFrame(() => { this.raf = 0; if (this.turn?.mode === 'drag') this.draw() })
  }

  private up = (e: PointerEvent) => {
    const p = this.ptr
    if (!p || e.pointerId !== p.id) return
    this.ptr = null
    if (!p.active) {
      const dx = e.clientX - this.rect.left - p.sx
      const dy = e.clientY - this.rect.top - p.sy
      if (this.host.reducedMotion() && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) return this.flip(dx > 0 ? 1 : -1)
      if (Math.hypot(dx, dy) < 8) this.host.onTap(e, p.sx / this.host.book.offsetWidth)
      return
    }
    this.release(e.timeStamp - p.t > 90 ? 0 : p.vx, !!p.caught)
  }
  private cancel = (e: PointerEvent) => {
    if (!this.ptr || e.pointerId !== this.ptr.id) return
    const was = this.ptr.active
    this.ptr = null
    if (was) this.release(0)
  }
  private release(vx: number, caught = false) {
    const t = this.turn
    if (!t) return
    cancelAnimationFrame(this.raf)
    this.raf = 0
    // continue from where the paper really is, not from an unreachable finger
    const q = constrainFinger(this.W, this.H, 0, t.gy, t.x, t.y)
    t.x = q.x
    t.y = q.y
    t.vx = clamp(vx, -4, 4)
    t.vy = 0
    t.mode = 'spring'
    t.target = t.allowed ? restingSide(this.W, 0, caught ? 0.5 : t.from, t.x, vx) : t.from
    this.run()
  }
}
