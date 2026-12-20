/**
 * Pure decision logic for memorisation-grade playback: A–B range, per-ayah repeat, range loop
 * count, the pause gap between repeats, sleep-timer fade and auto-next. No state, no I/O — the web
 * and mobile engines both call these, and tests/unit/audio-playback-logic.test.ts pins them.
 */

/** Loop count 0 means "forever". */
export const LOOP_COUNTS = [0, 2, 3, 5, 10] as const
export const MAX_LOOP_COUNT = 99
/** Pause between repeats, whole seconds, 0..5. */
export const MAX_GAP_SEC = 5
export const SLEEP_MINUTES = [5, 10, 15, 30, 45, 60] as const
export const SLEEP_FADE_MS = 10_000

const int = (v: number, fallback: number) => (Number.isFinite(v) ? Math.trunc(v) : fallback)

/** Clamp a range to 1..count. `to` may be MAX_SAFE_INTEGER ("to the end"); from never exceeds to. */
export function clampRange(from: number, to: number, count: number): { from: number; to: number } {
  const max = Math.max(1, int(count, 1))
  const a = Math.min(max, Math.max(1, int(from, 1)))
  const b = Math.min(max, Math.max(a, to >= max ? max : int(to, a)))
  return { from: a, to: b }
}

/** The ayah that follows `ayah` inside the range, or null when `ayah` is the last one. */
export function nextAyahInRange(ayah: number, from: number, to: number, count: number): number | null {
  const r = clampRange(from, to, count)
  const cur = Math.min(r.to, Math.max(r.from, ayah))
  return cur < r.to ? cur + 1 : null
}

/** True when the queue is a strict sub-range of the surah (an A–B range). */
export const isPartialRange = (from: number, to: number, count: number) => {
  const r = clampRange(from, to, count)
  return r.from > 1 || r.to < Math.max(1, count)
}

export const sanitizeLoopCount = (n: number) => Math.min(MAX_LOOP_COUNT, Math.max(0, int(n, 0)))
export const sanitizeGap = (s: number) => Math.min(MAX_GAP_SEC, Math.max(0, int(s, 0)))

export type AyahEnd =
  | { type: 'repeat'; repeatLeft: number } // play the same ayah again
  | { type: 'advance'; ayah: number } // continue with the next ayah of the range
  | { type: 'range-end' } // the range is finished (loop / next surah / stop is decided by rangeEnd)

/** What to do when ayah `ayah` has just finished. `repeatLeft` counts plays remaining incl. the one that ended. */
export function afterAyah(i: { ayah: number; from: number; to: number; count: number; repeatLeft: number }): AyahEnd {
  if (i.repeatLeft > 1) return { type: 'repeat', repeatLeft: i.repeatLeft - 1 }
  const n = nextAyahInRange(i.ayah, i.from, i.to, i.count)
  return n == null ? { type: 'range-end' } : { type: 'advance', ayah: n }
}

export type RangeEnd = { type: 'loop'; pass: number } | { type: 'stop' }

/**
 * The range just finished pass `pass` (1-based). With loop on: go again until `loopCount` passes
 * are done (0 = forever). Otherwise stop (the caller may still auto-continue to the next surah).
 */
export function afterRange(i: { loop: boolean; loopCount: number; pass: number }): RangeEnd {
  if (!i.loop) return { type: 'stop' }
  const total = sanitizeLoopCount(i.loopCount)
  if (total === 0 || i.pass < total) return { type: 'loop', pass: Math.max(1, i.pass) + 1 }
  return { type: 'stop' }
}

/** Auto-next never fires while a range loop is active, nor for partial ranges, nor past surah 114. */
export function shouldAutoNext(i: { autoNext: boolean; loop: boolean; surah: number; to: number; count: number }): boolean {
  return i.autoNext && !i.loop && i.to >= i.count && i.surah < 114
}

/** Output volume 0.05..1 during the last `fadeMs` of a timed sleep (1 when no timer / far away). */
export function sleepFadeVolume(leftMs: number | null, fadeMs = SLEEP_FADE_MS): number {
  if (leftMs == null || !Number.isFinite(leftMs) || leftMs >= fadeMs) return 1
  return Math.max(0.05, Math.min(1, leftMs / fadeMs))
}

/** "m:ss" for a remaining time in ms (rounded up so it never shows 0:00 while still running). */
export function formatRemaining(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
