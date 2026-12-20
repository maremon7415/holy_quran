import { describe, it, expect } from 'vitest'
import {
  clampRange, nextAyahInRange, isPartialRange, afterAyah, afterRange, shouldAutoNext,
  sanitizeLoopCount, sanitizeGap, sleepFadeVolume, formatRemaining, MAX_GAP_SEC, MAX_LOOP_COUNT,
} from '@/lib/audio/playback-logic'

describe('clampRange', () => {
  it('keeps a valid range', () => expect(clampRange(3, 7, 286)).toEqual({ from: 3, to: 7 }))
  it('treats MAX_SAFE_INTEGER as "to the end"', () => expect(clampRange(1, Number.MAX_SAFE_INTEGER, 7)).toEqual({ from: 1, to: 7 }))
  it('clamps below 1 and above count', () => expect(clampRange(-4, 999, 7)).toEqual({ from: 1, to: 7 }))
  it('never lets to fall below from', () => expect(clampRange(5, 2, 7)).toEqual({ from: 5, to: 5 }))
  it('pins from to the last ayah', () => expect(clampRange(50, 60, 7)).toEqual({ from: 7, to: 7 }))
  it('survives NaN', () => expect(clampRange(NaN, NaN, 7)).toEqual({ from: 1, to: 1 }))
})

describe('nextAyahInRange', () => {
  it('advances inside the range', () => expect(nextAyahInRange(3, 3, 6, 286)).toBe(4))
  it('returns null on the last ayah', () => expect(nextAyahInRange(6, 3, 6, 286)).toBeNull())
  it('clamps an out-of-range ayah to the range first', () => {
    expect(nextAyahInRange(1, 3, 6, 286)).toBe(4)
    expect(nextAyahInRange(99, 3, 6, 286)).toBeNull()
  })
  it('honours the surah end for "to the end" queues', () => {
    expect(nextAyahInRange(6, 1, Number.MAX_SAFE_INTEGER, 7)).toBe(7)
    expect(nextAyahInRange(7, 1, Number.MAX_SAFE_INTEGER, 7)).toBeNull()
  })
})

describe('isPartialRange', () => {
  it('detects A–B ranges', () => {
    expect(isPartialRange(2, 5, 7)).toBe(true)
    expect(isPartialRange(1, 5, 7)).toBe(true)
    expect(isPartialRange(1, Number.MAX_SAFE_INTEGER, 7)).toBe(false)
  })
})

describe('afterAyah (per-ayah repeat inside the range)', () => {
  const base = { from: 2, to: 4, count: 286 }
  it('repeats while plays remain', () => expect(afterAyah({ ...base, ayah: 2, repeatLeft: 3 })).toEqual({ type: 'repeat', repeatLeft: 2 }))
  it('advances once repeats are used up', () => expect(afterAyah({ ...base, ayah: 2, repeatLeft: 1 })).toEqual({ type: 'advance', ayah: 3 }))
  it('ends the range after the last ayah is repeated', () => {
    expect(afterAyah({ ...base, ayah: 4, repeatLeft: 2 })).toEqual({ type: 'repeat', repeatLeft: 1 })
    expect(afterAyah({ ...base, ayah: 4, repeatLeft: 1 })).toEqual({ type: 'range-end' })
  })
  it('walks a 3-ayah range with 2 repeats as 1 1 2 2 3 3', () => {
    const played: number[] = []
    let ayah = 2, left = 2
    for (let guard = 0; guard < 20; guard++) {
      played.push(ayah)
      const d = afterAyah({ ...base, ayah, repeatLeft: left })
      if (d.type === 'repeat') left = d.repeatLeft
      else if (d.type === 'advance') { ayah = d.ayah; left = 2 }
      else break
    }
    expect(played).toEqual([2, 2, 3, 3, 4, 4])
  })
})

describe('afterRange (loop count)', () => {
  it('stops when loop is off', () => expect(afterRange({ loop: false, loopCount: 0, pass: 1 })).toEqual({ type: 'stop' }))
  it('loops forever when count is 0', () => {
    expect(afterRange({ loop: true, loopCount: 0, pass: 1 })).toEqual({ type: 'loop', pass: 2 })
    expect(afterRange({ loop: true, loopCount: 0, pass: 500 })).toEqual({ type: 'loop', pass: 501 })
  })
  it('plays exactly N passes', () => {
    let pass = 1, passes = 1
    for (let guard = 0; guard < 20; guard++) {
      const r = afterRange({ loop: true, loopCount: 3, pass })
      if (r.type === 'stop') break
      pass = r.pass; passes++
    }
    expect(passes).toBe(3)
  })
  it('a count of 1 plays the range once', () => expect(afterRange({ loop: true, loopCount: 1, pass: 1 })).toEqual({ type: 'stop' }))
})

describe('shouldAutoNext', () => {
  const on = { autoNext: true, loop: false, surah: 2, to: 286, count: 286 }
  it('fires at the end of a whole surah', () => expect(shouldAutoNext(on)).toBe(true))
  it('never fires while a range loop is active', () => expect(shouldAutoNext({ ...on, loop: true })).toBe(false))
  it('not for partial ranges, the last surah, or when disabled', () => {
    expect(shouldAutoNext({ ...on, to: 10 })).toBe(false)
    expect(shouldAutoNext({ ...on, surah: 114 })).toBe(false)
    expect(shouldAutoNext({ ...on, autoNext: false })).toBe(false)
  })
})

describe('sanitizers', () => {
  it('clamps the gap to 0..5 whole seconds', () => {
    expect(sanitizeGap(-2)).toBe(0)
    expect(sanitizeGap(2.7)).toBe(2)
    expect(sanitizeGap(60)).toBe(MAX_GAP_SEC)
    expect(sanitizeGap(NaN)).toBe(0)
  })
  it('clamps the loop count', () => {
    expect(sanitizeLoopCount(-1)).toBe(0)
    expect(sanitizeLoopCount(1000)).toBe(MAX_LOOP_COUNT)
  })
})

describe('sleep fade + countdown', () => {
  it('is full volume until the last 10 s', () => {
    expect(sleepFadeVolume(null)).toBe(1)
    expect(sleepFadeVolume(10_000)).toBe(1)
    expect(sleepFadeVolume(60_000)).toBe(1)
  })
  it('ramps down linearly and never reaches silence', () => {
    expect(sleepFadeVolume(5_000)).toBeCloseTo(0.5)
    expect(sleepFadeVolume(0)).toBe(0.05)
    expect(sleepFadeVolume(-100)).toBe(0.05)
  })
  it('formats m:ss rounding up', () => {
    expect(formatRemaining(0)).toBe('0:00')
    expect(formatRemaining(61_000)).toBe('1:01')
    expect(formatRemaining(59_001)).toBe('1:00')
  })
})
