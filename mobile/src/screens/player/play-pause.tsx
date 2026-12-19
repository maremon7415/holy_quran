/**
 * Play ⇄ pause morph: the triangle splits into two quads that spring into the two bars (UI
 * thread, interruptible). While loading/buffering a gold arc orbits the button.
 */
import { useEffect } from 'react'
import { View } from 'react-native'
import Svg, { Circle, Path } from 'react-native-svg'
import Animated, { Easing, cancelAnimation, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSpring, withTiming, type SharedValue } from 'react-native-reanimated'
import { spring } from '@/theme/tokens'

const APath = Animated.createAnimatedComponent(Path)

// [play, pause] points for the two halves (24×24 box)
const L = [
  [7, 4, 6, 4],
  [13, 7.6, 10, 4],
  [13, 16.4, 10, 20],
  [7, 20, 6, 20],
]
const R = [
  [13, 7.6, 14, 4],
  [19.5, 12, 18, 4],
  [19.5, 12, 18, 20],
  [13, 16.4, 14, 20],
]

function shape(pts: number[][], p: number) {
  'worklet'
  let d = ''
  for (let i = 0; i < pts.length; i++) {
    const x = pts[i][0] + (pts[i][2] - pts[i][0]) * p
    const y = pts[i][1] + (pts[i][3] - pts[i][1]) * p
    d += `${i ? 'L' : 'M'}${x.toFixed(2)} ${y.toFixed(2)}`
  }
  return d + 'Z'
}

export function PlayPauseIcon({ playing, size = 24, color }: { playing: boolean; size?: number; color: string }) {
  const p = useSharedValue(playing ? 1 : 0)
  const reduced = useReducedMotion()
  useEffect(() => {
    p.value = reduced ? withTiming(playing ? 1 : 0, { duration: 120 }) : withSpring(playing ? 1 : 0, spring.snappy)
  }, [playing, p, reduced])
  const left = useAnimatedProps(() => ({ d: shape(L, p.value) }))
  const right = useAnimatedProps(() => ({ d: shape(R, p.value) }))
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <APath animatedProps={left} fill={color} strokeLinejoin="round" stroke={color} strokeWidth={1.2} />
      <APath animatedProps={right} fill={color} strokeLinejoin="round" stroke={color} strokeWidth={1.2} />
    </Svg>
  )
}

/** Orbiting arc shown while loading/buffering. */
export function BusyRing({ busy, size, color }: { busy: boolean; size: number; color: string }) {
  const r = useSharedValue(0)
  const o = useSharedValue(0)
  useEffect(() => {
    o.value = withTiming(busy ? 1 : 0, { duration: busy ? 260 : 180 })
    if (busy) r.value = withRepeat(withTiming(r.value + 1, { duration: 1100, easing: Easing.linear }), -1, false)
    else cancelAnimation(r)
  }, [busy, r, o])
  const st = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ rotate: `${r.value * 360}deg` }] }))
  const sw = Math.max(2, size * 0.035)
  const rad = size / 2 - sw
  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size }, st]}>
      <Svg width={size} height={size}>
        <Circle cx={size / 2} cy={size / 2} r={rad} stroke={color} strokeWidth={sw} strokeLinecap="round" fill="none" strokeDasharray={`${rad * 1.6} ${rad * 10}`} />
      </Svg>
    </Animated.View>
  )
}

const ACircle = Animated.createAnimatedComponent(Circle)

/**
 * The web mini player's RingButton track: the surah's progress drawn around the play button.
 * Reads the UI-thread `progress` mutable directly — no React render while audio plays.
 */
export function ProgressRing({ value, size, color, track, width = 2.5 }: { value: SharedValue<number>; size: number; color: string; track: string; width?: number }) {
  const r = size / 2 - width
  const C = 2 * Math.PI * r
  const props = useAnimatedProps(() => ({ strokeDashoffset: C * (1 - Math.max(0, Math.min(1, value.value))) }))
  return (
    <Svg pointerEvents="none" width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
      <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={width} fill="none" />
      <ACircle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={width} strokeLinecap="round" fill="none" strokeDasharray={`${C} ${C}`} animatedProps={props} />
    </Svg>
  )
}

/**
 * A soft halo that breathes out of the big play button while reciting (the web's `pulse-ring`:
 * 0 → 18px glow, 1.6 s ease-out, infinite). UI thread; reduced motion → none.
 */
export function PulseRing({ on, size, color }: { on: boolean; size: number; color: string }) {
  const reduced = useReducedMotion()
  const p = useSharedValue(0)
  useEffect(() => {
    if (on && !reduced) p.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.out(Easing.quad) }), -1, false)
    else {
      cancelAnimation(p)
      p.value = withTiming(0, { duration: 200 })
    }
  }, [on, reduced, p])
  const st = useAnimatedStyle(() => ({ opacity: p.value === 0 ? 0 : 0.9 * (1 - p.value), transform: [{ scale: 1 + p.value * (36 / size) }] }))
  return <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size, borderRadius: size / 2, backgroundColor: color }, st]} />
}

export function Spacer({ w }: { w: number }) {
  return <View style={{ width: w }} />
}
