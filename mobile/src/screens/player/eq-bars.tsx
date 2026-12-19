/**
 * Live equaliser — the web's `EqBars` (components/player/eq-bars.tsx): four bars that loop through
 * their own height keyframes while reciting and spring down to resting bars when paused.
 * Runs entirely on the UI thread; reduced motion → still bars.
 */
import { memo, useEffect } from 'react'
import { View } from 'react-native'
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated'

const BARS = [
  { d: 900, h: [0.35, 1, 0.5, 0.85, 0.35] },
  { d: 700, h: [0.8, 0.3, 1, 0.45, 0.8] },
  { d: 1100, h: [0.5, 0.9, 0.3, 1, 0.5] },
  { d: 800, h: [1, 0.45, 0.75, 0.3, 1] },
]
const io = Easing.inOut(Easing.ease)

export const EqBars = memo(function EqBars({ playing = true, size = 16, color, bars = 4 }: { playing?: boolean; size?: number; color: string; bars?: 3 | 4 }) {
  const w = Math.max(2, Math.round(size / 5.3))
  return (
    <View style={{ width: size, height: size, flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'center', gap: Math.max(1.5, w * 0.66) }} accessible={false} pointerEvents="none">
      {BARS.slice(0, bars).map((b, i) => (
        <Bar key={i} d={b.d} h={b.h} on={playing} w={w} size={size} color={color} />
      ))}
    </View>
  )
})

function Bar({ d, h, on, w, size, color }: { d: number; h: number[]; on: boolean; w: number; size: number; color: string }) {
  const reduced = useReducedMotion()
  const v = useSharedValue(on ? h[0] : 0.3)
  useEffect(() => {
    if (on && !reduced) {
      const step = d / (h.length - 1)
      v.value = h[0]
      v.value = withRepeat(withSequence(...h.slice(1).map((x) => withTiming(x, { duration: step, easing: io }))), -1, false)
    } else {
      cancelAnimation(v)
      v.value = reduced ? 0.45 : withSpring(0.3, { stiffness: 300, damping: 24 })
    }
  }, [on, reduced, d, h, v])
  const st = useAnimatedStyle(() => ({ transform: [{ scaleY: v.value }] }))
  return <Animated.View style={[{ width: w, height: size, borderRadius: w / 2, backgroundColor: color, transformOrigin: 'bottom' }, st]} />
}
