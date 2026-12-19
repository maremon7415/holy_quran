import { memo, useEffect } from 'react'
import { View } from 'react-native'
import Svg, { Polygon } from 'react-native-svg'
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated'

const STAR = '50,2 63.6,17.2 84,16 82.8,36.4 98,50 82.8,63.6 84,84 63.6,82.8 50,98 36.4,82.8 16,84 17.2,63.6 2,50 17.2,36.4 16,16 36.4,17.2'
const N = 14

function Particle({ i, color, radius }: { i: number; color: string; radius: number }) {
  const p = useSharedValue(0)
  const angle = (i / N) * Math.PI * 2 + (i % 2) * 0.2
  const dist = radius * (0.7 + (i % 3) * 0.22)
  const size = 10 + (i % 4) * 5
  useEffect(() => {
    p.value = withDelay((i % 5) * 40, withTiming(1, { duration: 1100, easing: Easing.out(Easing.cubic) }))
  }, [i, p])
  const s = useAnimatedStyle(() => ({
    opacity: p.value < 0.6 ? 1 : 1 - (p.value - 0.6) / 0.4,
    transform: [{ translateX: Math.cos(angle) * dist * p.value }, { translateY: Math.sin(angle) * dist * p.value }, { rotate: `${p.value * 140}deg` }, { scale: 0.4 + Math.sin(p.value * Math.PI) * 0.9 }],
  }))
  return (
    <Animated.View style={[{ position: 'absolute', width: size, height: size }, s]}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Polygon points={STAR} fill={color} />
      </Svg>
    </Animated.View>
  )
}

/** One-shot radial burst of 8-point stars. `trigger` change replays it. */
export const StarBurst = memo(function StarBurst({ trigger, color, radius = 130 }: { trigger: string | number; color: string; radius?: number }) {
  const reduced = useReducedMotion()
  if (reduced) return null
  return (
    <View key={trigger} pointerEvents="none" style={{ position: 'absolute', width: 1, height: 1, alignItems: 'center', justifyContent: 'center' }}>
      {Array.from({ length: N }, (_, i) => (
        <Particle key={i} i={i} color={i % 3 === 0 ? '#ffffff' : color} radius={radius} />
      ))}
    </View>
  )
})
