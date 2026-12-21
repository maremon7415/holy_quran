/**
 * The page turn, entirely on the UI thread: gestures, springs and the fold of the moving leaf. React only hears about it when a page has
 * landed (`onTurned`), so nothing re-renders while paper moves.
 *
 * Every turn is one leaf with its free edge on the left (x = 0) and its spine on the right (x = W) of the left page box:
 *   two-page spread   leaf front = left page, back = the next right page
 *   single page       leaf front = the page, back = blank paper
 * Turning forwards pulls the edge from 0 to 2W, turning back plays the previous leaf from 2W to 0. Same model, spring and timing as
 * components/mushaf/turn-engine.ts on the website.
 */
import { useMemo } from 'react'
import { Gesture } from 'react-native-gesture-handler'
import { cancelAnimation, Easing, useAnimatedReaction, useDerivedValue, useReducedMotion, useSharedValue, withSpring, withTiming, type DerivedValue, type SharedValue } from 'react-native-reanimated'
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets'
import { autoTurn, clamp, constrainFinger, followFinger, restingSide } from '@shared/lib/mushaf/fold'
import { leafFrame, softLimit, turnEase, type BookBox } from '@/features/mushaf/leaf'
import { haptic } from '@/lib/haptics'

interface Turn {
  dir: 1 | -1
  /** front page of the moving leaf */
  leaf: number
  /** progress the turn started from, and the side it is going to */
  from: 0 | 1
  target: 0 | 1
  /** height at which the paper is held */
  gy: number
  /** auto: driven by `k` along autoTurn(); fade: reduced motion */
  mode: 'hand' | 'auto' | 'fade'
  /** false at the covers, where there is no page on the far side */
  allowed: boolean
}

export interface BookFrame {
  /** front page of the first leaf that is not turned over (while moving: of the moving leaf) */
  lo: number
  moving: boolean
  /** reduced motion: how far the crossfade is, else -1 */
  fade: number
  a: number
  nx: number
  ny: number
  s: number
  k: number
  fk: number
  progress: number
  under: number
  cast: number
  shade: number
  lift: number
  curl: number
}

export interface TurnApi {
  frame: DerivedValue<BookFrame>
  gesture: ReturnType<typeof Gesture.Race>
  /** turn one leaf without a finger */
  flip: (dir: 1 | -1) => void
  /** open the book at a page at once (the caller hides the change) */
  openAt: (page: number) => void
}

const SPRING = { stiffness: 110, damping: 19.5, mass: 1, overshootClamping: true } as const

export function useTurn({ box, open, chrome, onTurned, onTap, onLongPress }: {
  box: BookBox
  /** the open page; in a spread the right (odd) one. Written on the UI thread */
  open: SharedValue<number>
  /** 0 = controls shown, 1 = hidden */
  chrome: SharedValue<number>
  onTurned: (page: number) => void
  onTap: () => void
  onLongPress: (x: number, y: number) => void
}): TurnApi {
  const reduced = useReducedMotion()
  const { w: W, h: H, d: D, spread, x: bx, y: by } = box
  const turn = useSharedValue<Turn | null>(null)
  // where the paper is pulled to
  const x = useSharedValue(0)
  const y = useSharedValue(0)
  /** clock of turns without a finger, 0..1 */
  const k = useSharedValue(0)
  /** 0 = no finger, 1 = finger down on a moving leaf, 2 = dragging */
  const hand = useSharedValue(0)
  /** where the finger touched down: translationX starts at 0 when the pan activates, so it cannot tell the direction */
  const down = useSharedValue(0)
  /** this touch opened an ayah: moving on must not turn the page as well */
  const pressed = useSharedValue(false)
  const grab = useSharedValue({ sx: 0, sy: 0, dx: 0, dy: 0, caught: false })

  const frame = useDerivedValue<BookFrame>(() => {
    const t = turn.get()
    const rest = spread ? open.get() + 1 : open.get()
    if (!t || t.mode === 'fade') return { lo: t ? t.leaf : rest, moving: false, fade: t ? (t.target ? k.get() : 1 - k.get()) : -1, a: 0, nx: 1, ny: 0, s: 0, k: 0, fk: 0, progress: 0, under: 0, cast: 0, shade: 0, lift: 0, curl: 1 }
    let px = x.get()
    let py = y.get()
    if (t.mode === 'auto') {
      const e = turnEase(k.get())
      const p = autoTurn(W, H, 0, t.gy, t.target ? e : 1 - e)
      px = p.x
      py = p.y
    }
    return { lo: t.leaf, moving: true, fade: -1, ...leafFrame(W, H, D, t.gy, px, py) }
  }, [spread, W, H, D])

  // one soft tick when the leaf passes the spine, in either direction
  useAnimatedReaction(
    () => (frame.get().moving ? (frame.get().progress > 0.5 ? 1 : 0) : -1),
    (now, before) => {
      if (before != null && now >= 0 && before >= 0 && now !== before) scheduleOnRN(haptic.select)
    },
  )

  const api = useMemo(() => {
    const step = spread ? 2 : 1

    const finish = () => {
      'worklet'
      const t = turn.get()
      if (!t) return
      cancelAnimation(x)
      cancelAnimation(y)
      cancelAnimation(k)
      turn.set(null)
      if (t.target !== t.from && t.allowed) {
        const page = open.get() + t.dir * step
        open.set(page)
        scheduleOnRN(onTurned, page)
      }
    }

    const begin = (dir: 1 | -1, gy: number, mode: Turn['mode']) => {
      'worklet'
      const p = open.get()
      const from = dir === 1 ? 0 : 1
      cancelAnimation(x)
      cancelAnimation(y)
      cancelAnimation(k)
      x.set(from ? 2 * W : 0)
      y.set(gy)
      k.set(0)
      turn.set({
        dir,
        leaf: spread ? (dir === 1 ? p + 1 : p - 1) : dir === 1 ? p : p - 1,
        from,
        target: from ? 0 : 1,
        gy,
        mode,
        allowed: dir === 1 ? p + step <= 604 : p - step >= 1,
      })
      if (chrome.get() < 1) chrome.set(withTiming(1, { duration: 220 }))
    }

    /** let the paper fall to the side it is going to, starting from where it really is */
    const settle = (vx: number) => {
      'worklet'
      const t = turn.get()
      if (!t) return
      const q = constrainFinger(W, H, 0, t.gy, x.get(), y.get())
      x.set(q.x)
      y.set(q.y)
      x.set(
        withSpring(t.target ? 2 * W : 0, { ...SPRING, velocity: clamp(vx, -4, 4) * 1000 }, (done) => {
          'worklet'
          if (done) finish()
        }),
      )
      y.set(withSpring(t.gy, SPRING))
    }

    const release = (vx: number) => {
      'worklet'
      const t = turn.get()
      hand.set(0)
      if (!t) return
      const q = constrainFinger(W, H, 0, t.gy, x.get(), y.get())
      const target = t.allowed ? restingSide(W, 0, grab.get().caught ? 0.5 : t.from, q.x, vx) : t.from
      turn.set({ ...t, target })
      settle(vx)
    }

    /** Turn one leaf without a finger. A turn already under way lands first, so rapid taps never get lost. */
    const flipUI = (dir: 1 | -1) => {
      'worklet'
      hand.set(0)
      if (turn.get()) finish()
      const p = open.get()
      if (dir === 1 ? p + step > 604 : p - step < 1) return
      begin(dir, H * 0.84, reduced ? 'fade' : 'auto')
      if (reduced) scheduleOnRN(haptic.select)
      k.set(
        withTiming(1, { duration: reduced ? 200 : spread ? 820 : 640, easing: Easing.linear }, (done) => {
          'worklet'
          if (done) finish()
        }),
      )
    }

    const pan = Gesture.Pan()
      .maxPointers(1)
      .activeOffsetX([-7, 7])
      .failOffsetY([-26, 26])
      .onBegin((e) => {
        'worklet'
        down.set(e.x)
        pressed.set(false)
        const t = turn.get()
        if (!t || t.mode === 'fade') return
        // catch the page in flight: it stays exactly where it is
        let p = { x: x.get(), y: y.get() }
        if (t.mode === 'auto') {
          const e = turnEase(k.get())
          p = autoTurn(W, H, 0, t.gy, t.target ? e : 1 - e)
        }
        p = constrainFinger(W, H, 0, t.gy, p.x, p.y)
        cancelAnimation(x)
        cancelAnimation(y)
        cancelAnimation(k)
        x.set(p.x)
        y.set(p.y)
        turn.set({ ...t, mode: 'hand' })
        hand.set(1)
      })
      .onStart((e) => {
        'worklet'
        const ex = e.x - bx
        const ey = e.y - by
        if (hand.get() === 1 && turn.get()) {
          grab.set({ sx: ex, sy: ey, dx: x.get() - ex, dy: y.get() - ey, caught: true })
          hand.set(2)
          return
        }
        if (reduced || pressed.get()) return
        if (turn.get()) finish()
        // the measurement starts here, so the slop is not added to the paper
        const sy = clamp(ey, 0, H)
        grab.set({ sx: ex, sy, dx: 0, dy: 0, caught: false })
        hand.set(2)
        begin(e.x > down.get() ? 1 : -1, sy, 'hand')
      })
      .onUpdate((e) => {
        'worklet'
        const t = turn.get()
        if (hand.get() !== 2 || !t) return
        const g = grab.get()
        const ex = e.x - bx
        const ey = e.y - by
        let nx: number
        let ny: number
        if (g.caught) {
          nx = ex + g.dx
          ny = ey + g.dy
        } else {
          const q = followFinger(W, 0, t.from, g.sx, g.sy, ex, ey)
          // past the other side of the start the page stays flat
          nx = t.from === 0 ? Math.max(0, q.x) : q.x
          ny = q.y
        }
        if (!t.allowed) {
          const soft = softLimit(t.from ? 2 * W - nx : nx, W)
          nx = t.from ? 2 * W - soft : soft
        }
        x.set(nx)
        y.set(ny)
      })
      .onEnd((e, ok) => {
        'worklet'
        if (hand.get() === 2) release(ok ? e.velocityX / 1000 : 0)
        else if (reduced && ok && !pressed.get() && Math.abs(e.x - down.get()) > 40) flipUI(e.x > down.get() ? 1 : -1)
      })
      .onFinalize(() => {
        'worklet'
        // the finger only rested on the moving page (or the system took the touch away): it carries on
        const was = hand.get()
        hand.set(0)
        if (was === 1) settle(0)
        else if (was === 2) release(0)
      })

    const tap = Gesture.Tap()
      .maxDuration(320)
      .maxDistance(10)
      .onEnd((e, ok) => {
        'worklet'
        if (!ok) return
        const f = (e.x - bx) / (W * (spread ? 2 : 1))
        if (f < 0.09) flipUI(1)
        else if (f > 0.91) flipUI(-1)
        else if (!turn.get()) scheduleOnRN(onTap)
      })

    const press = Gesture.LongPress()
      .minDuration(360)
      .maxDistance(10)
      .onStart((e) => {
        'worklet'
        if (turn.get()) return
        pressed.set(true)
        scheduleOnRN(onLongPress, e.x, e.y)
      })

    return {
      // together, not in a race: a caught page may be held still for as long as one likes
      gesture: Gesture.Race(Gesture.Simultaneous(pan, press), tap),
      flip: (dir: 1 | -1) => scheduleOnUI(flipUI, dir),
      openAt: (page: number) =>
        scheduleOnUI(() => {
          'worklet'
          cancelAnimation(x)
          cancelAnimation(y)
          cancelAnimation(k)
          hand.set(0)
          turn.set(null)
          open.set(spread && page % 2 === 0 ? page - 1 : page)
        }),
    }
  }, [W, H, bx, by, spread, reduced, turn, x, y, k, hand, down, pressed, grab, open, chrome, onTurned, onTap, onLongPress])

  return { frame, ...api }
}
