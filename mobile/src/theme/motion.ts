/**
 * Calm entrance motion. Opacity + a few px of travel, ease-out, no overshoot.
 * Bouncy springs stay reserved for direct manipulation (press, counters).
 * Reanimated honours the OS reduce-motion setting for these builders by default.
 *
 * Web (the preview only): Reanimated's web build pins an element with `position: absolute` once its Keyframe entrance has
 * ended (layoutReanimation/web/componentUtils.ts, setElementAnimation), so the cards of a screen end up on top of each
 * other. iOS and Android never run that code. The preview therefore shows content at once.
 */
import { Platform } from 'react-native'
import { Easing, Keyframe, LinearTransition } from 'react-native-reanimated'

const out = Easing.bezier(0.22, 1, 0.36, 1)
const WEB = Platform.OS === 'web'

/** fade + tiny rise; stagger is tiny and capped so lists never drag */
export const calmIn = (i = 0, { step = 22, max = 6, base = 0, dy = 5, duration = 200 } = {}) =>
  WEB
    ? undefined
    : new Keyframe({
        0: { opacity: 0, transform: [{ translateY: dy }] },
        100: { opacity: 1, transform: [{ translateY: 0 }], easing: out },
      })
        .duration(duration)
        .delay(base + Math.min(i, max) * step)

/** fade + very slight scale (for icons / badges that used to zoom-bounce) */
export const calmPop = (i = 0, { step = 20, max = 6, base = 0, duration = 220 } = {}) =>
  WEB
    ? undefined
    : new Keyframe({
        0: { opacity: 0, transform: [{ scale: 0.96 }] },
        100: { opacity: 1, transform: [{ scale: 1 }], easing: out },
      })
        .duration(duration)
        .delay(base + Math.min(i, max) * step)

/** layout changes: a short linear slide, no spring wobble */
export const calmLayout = LinearTransition.duration(200).easing(out)
