import { useEffect } from 'react'
import type { DimensionValue, StyleProp, ViewStyle } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withRepeat, withTiming, useReducedMotion, Easing } from 'react-native-reanimated'
import { useTheme } from '@/theme/theme'
import { radius } from '@/theme/tokens'

/** loading placeholder with a soft breathing pulse (UI thread) */
export function Skeleton({ w = '100%', h = 16, r = radius.sm, style }: { w?: DimensionValue; h?: number; r?: number; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme()
  const reduced = useReducedMotion()
  const o = useSharedValue(0.55)
  useEffect(() => {
    if (!reduced) o.value = withRepeat(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) }), -1, true)
  }, [o, reduced])
  const a = useAnimatedStyle(() => ({ opacity: o.value }))
  return <Animated.View style={[{ width: w, height: h, borderRadius: r, backgroundColor: c.muted }, a, style]} />
}
