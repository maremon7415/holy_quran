/**
 * The player's living backdrop — the web's `Ambient` (components/player/expanded-player.tsx):
 * a primary glow and a gold glow drifting on 32 s / 38 s loops and a girih disc turning once
 * every 7 minutes, masked to a soft circle. Pure transforms on the UI thread; reduced motion →
 * the same composition, still.
 */
import { memo, useEffect } from 'react'
import { StyleSheet, View, useWindowDimensions } from 'react-native'
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg'
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated'
import { GirihPattern } from '@/components/ui'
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
      <Animated.View style={[{ position: 'absolute', width: d, height: d, left: (width - d) / 2, top: height * 0.3 - d / 2, borderRadius: d / 2, overflow: 'hidden', opacity: 0.9 }, disc]}>
        <GirihPattern color={c.gold} opacity={Math.min(0.5, c.patternOpacity * 3)} size={110} />
        {/* radial mask: fade the tile out toward the rim */}
        <Svg style={StyleSheet.absoluteFill} width={d} height={d}>
          <Defs>
            <RadialGradient id="amb-mask" cx="50%" cy="50%" r="50%">
              <Stop offset="0.15" stopColor={c.background} stopOpacity={0} />
              <Stop offset="1" stopColor={c.background} stopOpacity={1} />
            </RadialGradient>
          </Defs>
          <Circle cx={d / 2} cy={d / 2} r={d / 2} fill="url(#amb-mask)" />
        </Svg>
      </Animated.View>
    </View>
  )
})
