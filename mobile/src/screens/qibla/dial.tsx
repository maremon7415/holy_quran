import { memo, useEffect } from 'react'
import { View } from 'react-native'
import Svg, { Circle, Line, Path, Text as SvgText, G } from 'react-native-svg'
import Animated, { useAnimatedStyle, useSharedValue, withSpring, withRepeat, withSequence, withTiming, useReducedMotion, Easing, type SharedValue } from 'react-native-reanimated'
import { Icon } from '@/components/ui'
import { spring } from '@/theme/tokens'

const GOLD = '#f6dc90'

/** the static (rotating-with-the-world) face: ring, 72 ticks, cardinal letters */
const Face = memo(function Face({ size, letters, font }: { size: number; letters: [string, string, string, string]; font: string }) {
  const mid = size / 2
  const rOuter = mid - 4
  return (
    <Svg width={size} height={size}>
      <Circle cx={mid} cy={mid} r={rOuter} fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.28)" strokeWidth={1.5} />
      <Circle cx={mid} cy={mid} r={rOuter - 46} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth={1} />
      {Array.from({ length: 72 }, (_, i) => {
        const deg = i * 5
        const a = (deg * Math.PI) / 180
        const card = deg % 90 === 0
        const major = deg % 30 === 0
        const len = card ? 0 : major ? 12 : 6
        if (card) return null
        const r1 = rOuter - 6
        const r2 = r1 - len
        return <Line key={i} x1={mid + Math.sin(a) * r1} y1={mid - Math.cos(a) * r1} x2={mid + Math.sin(a) * r2} y2={mid - Math.cos(a) * r2} stroke="#ffffff" strokeOpacity={major ? 0.7 : 0.3} strokeWidth={major ? 2 : 1} strokeLinecap="round" />
      })}
      {letters.map((l, i) => {
        const a = (i * 90 * Math.PI) / 180
        const r = rOuter - 24
        return (
          <G key={i}>
            <SvgText x={mid + Math.sin(a) * r} y={mid - Math.cos(a) * r + 6} fontSize={i === 0 ? 20 : 16} fontWeight="700" fontFamily={font} fill={i === 0 ? GOLD : 'rgba(255,255,255,0.85)'} textAnchor="middle">
              {l}
            </SvgText>
          </G>
        )
      })}
    </Svg>
  )
})

/**
 * Compass. `angle` is the device heading (continuous, shared value). The whole face rotates by -angle on the UI
 * thread; the Kaaba needle is a child of the face rotated by the Qibla bearing, so when the phone's top edge points
 * at the Qibla the needle sits under the fixed marker at 12 o'clock.
 */
export function QiblaDial({ angle, bearing, size, locked, letters, font }: { angle: SharedValue<number>; bearing: number; size: number; locked: boolean; letters: [string, string, string, string]; font: string }) {
  const reduced = useReducedMotion()
  const lock = useSharedValue(0)
  const pulse = useSharedValue(0)
  useEffect(() => {
    lock.value = withSpring(locked ? 1 : 0, spring.bouncy)
    if (locked && !reduced) pulse.value = withRepeat(withSequence(withTiming(1, { duration: 900, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 0 })), -1, false)
    else pulse.value = 0
  }, [locked, lock, pulse, reduced])

  const face = useAnimatedStyle(() => ({ transform: [{ rotate: `${-angle.value}deg` }] }))
  const glow = useAnimatedStyle(() => ({ opacity: lock.value * 0.9, transform: [{ scale: 0.92 + lock.value * 0.08 }] }))
  const ripple = useAnimatedStyle(() => ({ opacity: (1 - pulse.value) * 0.5 * lock.value, transform: [{ scale: 1 + pulse.value * 0.22 }] }))
  const needle = useAnimatedStyle(() => ({ transform: [{ scale: 1 + lock.value * 0.12 }] }))
  const mid = size / 2
  const kaaba = 46

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size, borderRadius: mid, borderWidth: 3, borderColor: GOLD, boxShadow: `0px 0px 36px rgba(246,220,144,0.65)` }, glow]} />
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size, borderRadius: mid, borderWidth: 2, borderColor: GOLD }, ripple]} />
      <Animated.View style={[{ width: size, height: size }, face]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <Face size={size} letters={letters} font={font} />
        {/* Qibla needle: a layer rotated by the bearing, drawn pointing up */}
        <View pointerEvents="none" style={{ position: 'absolute', width: size, height: size, transform: [{ rotate: `${bearing}deg` }], alignItems: 'center' }}>
          <Animated.View style={[{ alignItems: 'center', marginTop: 4 }, needle]}>
            <View style={{ width: kaaba, height: kaaba, borderRadius: kaaba / 2, backgroundColor: '#0b1f19', borderWidth: 2, borderColor: GOLD, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="kaaba" size={30} />
            </View>
            <Svg width={14} height={mid - kaaba - 14} viewBox="0 0 14 100" preserveAspectRatio="none">
              <Path d="M7 0 L14 100 L7 88 L0 100 Z" fill={GOLD} fillOpacity={0.95} />
            </Svg>
          </Animated.View>
        </View>
      </Animated.View>
      {/* hub */}
      <View pointerEvents="none" style={{ position: 'absolute', width: 18, height: 18, borderRadius: 9, backgroundColor: '#ffffff', borderWidth: 4, borderColor: GOLD }} />
      {/* fixed marker: where the top edge of the phone points */}
      <Svg pointerEvents="none" width={28} height={22} style={{ position: 'absolute', top: -14 }}>
        <Path d="M2 2 L26 2 L14 20 Z" fill="#ffffff" stroke="rgba(0,0,0,0.25)" strokeWidth={1} strokeLinejoin="round" />
      </Svg>
    </View>
  )
}
