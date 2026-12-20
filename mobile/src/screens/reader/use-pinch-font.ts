/**
 * Pinch-to-zoom the reading text. The pinch scales the Arabic and the translation together, snaps to
 * whole steps inside the same min/max the settings sliders use, ticks lightly on every step and writes
 * the result through the shared `useReader` store (so it persists and syncs like the slider does).
 * A two-finger gesture, so one-finger scrolling, taps and long-presses on ayahs are untouched.
 */
import { useEffect, useMemo } from 'react'
import { Gesture } from 'react-native-gesture-handler'
import { useSharedValue } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { useReader } from '@shared/lib/stores/reader'
import { ARABIC_SIZE_MAX, ARABIC_SIZE_MIN, TRANS_SIZE_MAX, TRANS_SIZE_MIN, snapFontSize } from '@shared/lib/reader/comfort'
import { haptic } from '@/lib/haptics'

/** Arabic snaps to 2 px so a pinch makes ~15 commits across the whole range, not 35 list re-layouts. */
const ARABIC_STEP = 2

function commit(arabicSize: number, transSize: number, tick: 'step' | 'edge' | null) {
  const s = useReader.getState()
  if (s.arabicSize === arabicSize && s.transSize === transSize) return
  s.set({ arabicSize, transSize })
  if (tick === 'edge') haptic.firm()
  else if (tick === 'step') haptic.tap()
}

export function usePinchFont() {
  const arabic = useReader((s) => s.arabicSize)
  const trans = useReader((s) => s.transSize)
  const baseA = useSharedValue(arabic)
  const baseT = useSharedValue(trans)
  const lastA = useSharedValue(arabic)
  const wantA = useSharedValue(arabic)
  const active = useSharedValue(false)

  // keep the worklet's copy in sync with slider / reset changes (but never mid-pinch)
  useEffect(() => {
    if (active.get()) return
    baseA.set(arabic)
    baseT.set(trans)
    lastA.set(arabic)
    wantA.set(arabic)
  }, [arabic, trans, active, baseA, baseT, lastA, wantA])

  return useMemo(
    () =>
      Gesture.Pinch()
        .onBegin(() => {
          active.set(true)
        })
        .onUpdate((e) => {
          // snap relative to the starting size so an odd stored size (slider step 1) doesn't jump on a light touch
          const b = baseA.get()
          const a = Math.min(ARABIC_SIZE_MAX, Math.max(ARABIC_SIZE_MIN, b + Math.round((b * e.scale - b) / ARABIC_STEP) * ARABIC_STEP))
          wantA.set(a)
          if (a === lastA.get()) return
          lastA.set(a)
          // translation follows the same ratio, rounded to whole px
          const t = snapFontSize(baseT.get() * (a / baseA.get()), TRANS_SIZE_MIN, TRANS_SIZE_MAX)
          const edge = a === ARABIC_SIZE_MIN || a === ARABIC_SIZE_MAX
          scheduleOnRN(commit, a, t, edge ? 'edge' : 'step')
        })
        .onFinalize(() => {
          // land the final snapped value
          const a = wantA.get()
          lastA.set(a)
          const t = snapFontSize(baseT.get() * (a / baseA.get()), TRANS_SIZE_MIN, TRANS_SIZE_MAX)
          baseA.set(a)
          baseT.set(t)
          active.set(false)
          scheduleOnRN(commit, a, t, null)
        }),
    [active, baseA, baseT, lastA, wantA],
  )
}
