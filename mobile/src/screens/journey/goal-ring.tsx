import { useEffect, useRef } from 'react'
import { View } from 'react-native'
import Svg, { Circle, Defs, LinearGradient as SvgGradient, Stop } from 'react-native-svg'
import Animated, { useAnimatedProps, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated'
import { haptic } from '@/lib/haptics'
import { spring } from '@/theme/tokens'
import type { ReactNode } from 'react'

const ACircle = Animated.createAnimatedComponent(Circle)

/** Progress ring whose stroke springs to its value (UI thread, animatedProps). Goal reached → success haptic. */
export function GoalRing({ pct, size = 132, stroke = 11, track, from, to, children }: { pct: number; size?: number; stroke?: number; track: string; from: string; to: string; children?: ReactNode }) {
  const reduced = useReducedMotion()
  const p = useSharedValue(0)
  const prev = useRef<number | null>(null)
  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r
  useEffect(() => {
    const v = Math.max(0, Math.min(1, pct))
    p.value = reduced ? withTiming(v, { duration: 200 }) : withSpring(v, spring.gentle)
    if (prev.current != null && prev.current < 1 && v >= 1) haptic.success()
    prev.current = v
  }, [pct, p, reduced])
  const props = useAnimatedProps(() => ({ strokeDashoffset: circ * (1 - p.value) }))
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Defs>
          <SvgGradient id="ring" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={from} />
            <Stop offset="1" stopColor={to} />
          </SvgGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <ACircle cx={size / 2} cy={size / 2} r={r} stroke="url(#ring)" strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={`${circ} ${circ}`} animatedProps={props} />
      </Svg>
      {children}
    </View>
  )
}
