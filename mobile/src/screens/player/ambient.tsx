/**
 * The player's living backdrop — the web's `Ambient` (components/player/expanded-player.tsx):
 * a primary glow and a gold glow drifting on 32 s / 38 s loops and a girih disc turning once
 * every 7 minutes, masked to a soft circle. Pure transforms on the UI thread; reduced motion →
 * the same composition, still.
 */
import { memo, useEffect } from 'react'
import { StyleSheet, View, useWindowDimensions } from 'react-native'
import Svg, { Circle, Defs, G, Mask, Path, Pattern, RadialGradient, Rect, Stop } from 'react-native-svg'
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated'
import { useTheme } from '@/theme/theme'

function Glow({ id, color, size, strength }: { id: string; color: string; size: number; strength: number }) {
  return (
    <Svg width={size} height={size}>
      <Defs>
        <RadialGradient id={id} cx="50%" cy="50%" r="50%">
          <Stop offset="0" stopColor={color} stopOpacity={strength} />
          <Stop offset="0.55" stopColor={color} stopOpacity={strength * 0.4} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Circle cx={size / 2} cy={size / 2} r={size / 2} fill={`url(#${id})`} />
    </Svg>
  )
}

/**
 * The girih tile faded toward the rim by a real luminance mask (web: mask-image radial-gradient), so the
 * glows underneath show through — no background-coloured disc painted over them.
 */
function MaskedGirih({ d, color, opacity }: { d: number; color: string; opacity: number }) {
  return (
    <Svg width={d} height={d}>
      <Defs>
        <Pattern id="amb-girih" patternUnits="userSpaceOnUse" width={110} height={110} viewBox="0 0 120 120">
          <G stroke={color} strokeWidth={1.2} fill="none" opacity={opacity}>
            <Path d="M60 18 72 48 102 60 72 72 60 102 48 72 18 60 48 48Z" />
            <Path d="M30.3 30.3 60 42.6 89.7 30.3 77.4 60 89.7 89.7 60 77.4 30.3 89.7 42.6 60Z" />
            <Circle cx={60} cy={60} r={10} />
            <Path d="M0 0 18 0 30.3 30.3 0 18ZM120 0 102 0 89.7 30.3 120 18ZM0 120 18 120 30.3 89.7 0 102ZM120 120 102 120 89.7 89.7 120 102Z" />
            <Path d="M60 0V18M60 102V120M0 60H18M102 60H120" />
          </G>
        </Pattern>
        <RadialGradient id="amb-fade" cx="50%" cy="50%" r="50%">
          <Stop offset="0.15" stopColor="#ffffff" stopOpacity={1} />
          <Stop offset="1" stopColor="#ffffff" stopOpacity={0} />
        </RadialGradient>
        <Mask id="amb-mask" maskUnits="userSpaceOnUse" x={0} y={0} width={d} height={d}>
          <Rect x={0} y={0} width={d} height={d} fill="url(#amb-fade)" />
        </Mask>
      </Defs>
      <Rect x={0} y={0} width={d} height={d} fill="url(#amb-girih)" mask="url(#amb-mask)" />
    </Svg>
  )
}

export const Ambient = memo(function Ambient() {
  const { c } = useTheme()
  const { width, height } = useWindowDimensions()
  const reduced = useReducedMotion()
  const vmax = Math.max(width, height)
  const a = useSharedValue(0)
  const b = useSharedValue(0)
  const r = useSharedValue(0)
  useEffect(() => {
    if (reduced) return
    a.value = withRepeat(withTiming(1, { duration: 32_000, easing: Easing.linear }), -1, false)
    b.value = withRepeat(withTiming(1, { duration: 38_000, easing: Easing.linear }), -1, false)
    r.value = withRepeat(withTiming(1, { duration: 420_000, easing: Easing.linear }), -1, false)
    return () => {
      cancelAnimation(a)
      cancelAnimation(b)
      cancelAnimation(r)
    }
  }, [reduced, a, b, r])

  // keyframes [0, 80, -30, 0] / [0, 50, 110, 0] / scale [1, 1.12, .95, 1] sampled smoothly
  const k = (t: number, v: number[]) => {
    'worklet'
    const seg = t * (v.length - 1)
    const i = Math.min(v.length - 2, Math.floor(seg))
    const f = 0.5 - 0.5 * Math.cos(Math.PI * (seg - i)) // ease-in-out (sine)
    return v[i] + (v[i + 1] - v[i]) * f
  }
  const s1 = 0.8 * vmax
  const s2 = 0.7 * vmax
  const g1 = useAnimatedStyle(() => ({ transform: [{ translateX: k(a.value, [0, 80, -30, 0]) }, { translateY: k(a.value, [0, 50, 110, 0]) }, { scale: k(a.value, [1, 1.12, 0.95, 1]) }] }))
  const g2 = useAnimatedStyle(() => ({ transform: [{ translateX: k(b.value, [0, -70, 20, 0]) }, { translateY: k(b.value, [0, -60, -20, 0]) }, { scale: k(b.value, [1, 0.92, 1.1, 1]) }] }))
  const disc = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.value * 360}deg` }] }))
  const d = Math.min(width, height) * 1.25

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      <Animated.View style={[{ position: 'absolute', left: -s1 * 0.25 - width * 0.1, top: -height / 3 }, g1]}>
        <Glow id="amb-p" color={c.primary} size={s1} strength={c.dark ? 0.42 : 0.26} />
      </Animated.View>
      <Animated.View style={[{ position: 'absolute', right: -s2 * 0.3, bottom: -height / 3 }, g2]}>
        <Glow id="amb-g" color={c.gold} size={s2} strength={c.dark ? 0.32 : 0.24} />
      </Animated.View>
      <Animated.View style={[{ position: 'absolute', width: d, height: d, left: (width - d) / 2, top: height * 0.3 - d / 2, opacity: 0.9 }, disc]}>
        <MaskedGirih d={d} color={c.gold} opacity={Math.min(0.5, c.patternOpacity * 3)} />
      </Animated.View>
    </View>
  )
})
