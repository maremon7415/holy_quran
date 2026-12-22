import { useCallback, memo, useEffect, type ReactNode } from 'react'
import { View } from 'react-native'
import { useFocusEffect } from 'expo-router'
import Svg, { Circle, Line } from 'react-native-svg'
import Animated, { cancelAnimation, useAnimatedProps, useAnimatedStyle, useSharedValue, withTiming, withRepeat, withSequence, useReducedMotion, Easing } from 'react-native-reanimated'
import { timing } from '@/theme/tokens'

const ACircle = Animated.createAnimatedComponent(Circle)
const GOLD = '#f6dc90'
const TICKS = 60

/**
 * Progress ring toward the next prayer. The arc (strokeDashoffset) and the glowing end-dot both read the
 * same shared value, so progress animates entirely on the UI thread. Sits on the green hero (white/gold).
 */
export const PrayerArc = memo(function PrayerArc({ progress, size = 244, children }: { progress: number; size?: number; children?: ReactNode }) {
  const reduced = useReducedMotion()
  const stroke = 8
  const r = (size - stroke) / 2 - 14
  const c = 2 * Math.PI * r
  const p = useSharedValue(0)
  const breathe = useSharedValue(0)
  useEffect(() => {
    p.value = reduced ? progress : withTiming(progress, { ...timing.slow, duration: 900 })
  }, [progress, p, reduced])
  // loops only while the screen is focused: tabs stay mounted behind other screens
  useFocusEffect(
    useCallback(() => {
      if (reduced) return
      breathe.set(0) // withRepeat rewinds to where it started
      breathe.set(withRepeat(withSequence(withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.quad) }), withTiming(0, { duration: 1400, easing: Easing.inOut(Easing.quad) })), -1, false))
      return () => cancelAnimation(breathe)
    }, [breathe, reduced]),
  )

  const arc = useAnimatedProps(() => ({ strokeDashoffset: c * (1 - p.value) }))
  const dot = useAnimatedStyle(() => ({ transform: [{ rotate: `${p.value * 360}deg` }] }))
  const glow = useAnimatedStyle(() => ({ opacity: 0.35 + breathe.value * 0.4, transform: [{ scale: 1 + breathe.value * 0.35 }] }))
  const mid = size / 2

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute' }}>
        {Array.from({ length: TICKS }, (_, i) => {
          const a = (i / TICKS) * Math.PI * 2
          const major = i % 5 === 0
          const r1 = size / 2 - 3
          const r2 = r1 - (major ? 7 : 3.5)
          return <Line key={i} x1={mid + Math.sin(a) * r1} y1={mid - Math.cos(a) * r1} x2={mid + Math.sin(a) * r2} y2={mid - Math.cos(a) * r2} stroke="#ffffff" strokeOpacity={major ? 0.5 : 0.22} strokeWidth={major ? 1.6 : 1} strokeLinecap="round" />
        })}
        <Circle cx={mid} cy={mid} r={r} stroke="#ffffff" strokeOpacity={0.14} strokeWidth={stroke} fill="none" />
      </Svg>
      {/* the arc starts at 12 o'clock: rotate the whole layer instead of using SVG `origin` (not valid DOM on web) */}
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <ACircle cx={mid} cy={mid} r={r} stroke={GOLD} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={c} animatedProps={arc} />
      </Svg>
      {/* end-of-arc dot: a full-size layer rotated by the progress, dot parked at 12 o'clock */}
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size, alignItems: 'center' }, dot]}>
        <View style={{ marginTop: mid - r - 9, width: 18, height: 18, alignItems: 'center', justifyContent: 'center' }}>
          <Animated.View style={[{ position: 'absolute', width: 18, height: 18, borderRadius: 9, backgroundColor: GOLD }, glow]} />
          <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: '#ffffff' }} />
        </View>
      </Animated.View>
      <View style={{ alignItems: 'center', justifyContent: 'center', width: r * 1.7 }}>{children}</View>
    </View>
  )
})
