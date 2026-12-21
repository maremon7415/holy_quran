import { View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { Extrapolation, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, type SharedValue } from 'react-native-reanimated'
import { useTheme } from '@/theme/theme'
import { radius } from '@/theme/tokens'
import { GirihPattern } from './pattern'

/**
 * The green gradient + girih pattern behind a hero that starts at the physical top of a scrolling screen. Pulled down,
 * it grows to stay pinned to the top edge (no strip of page colour behind the clock); scrolled up, the pattern drifts
 * slower than the content unless Reduce Motion is on. Place it first inside the hero; the hero must not clip.
 */
export function HeroBackdrop({ scrollY, opacity = 0.13, size = 96 }: { scrollY: SharedValue<number>; opacity?: number; size?: number }) {
  const { c } = useTheme()
  const reduced = useReducedMotion()
  const h = useSharedValue(0)
  const pull = useAnimatedStyle(() => {
    const over = Math.max(0, -scrollY.value)
    // grows by `over` around its centre, then moves up by half of it: bottom edge stays, top edge follows the finger
    return { transform: [{ translateY: -over / 2 }, { scale: h.value > 0 ? 1 + over / h.value : 1 }] }
  })
  const drift = useAnimatedStyle(() => ({ transform: [{ translateY: reduced ? 0 : interpolate(scrollY.value, [0, 300], [0, 60], Extrapolation.CLAMP) }] }))
  return (
    <Animated.View pointerEvents="none" onLayout={(e) => h.set(e.nativeEvent.layout.height)} style={[{ position: 'absolute', inset: 0, overflow: 'hidden', borderBottomLeftRadius: radius.xxl, borderBottomRightRadius: radius.xxl, borderCurve: 'continuous' }, pull]}>
      <LinearGradient colors={c.hero} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={{ position: 'absolute', inset: 0 }} />
      {/* starts a drift's length above the hero, so the pattern never leaves a bare strip at the top */}
      <Animated.View style={[{ position: 'absolute', top: -size, left: 0, right: 0, bottom: 0 }, drift]}>
        <View style={{ flex: 1 }}>
          <GirihPattern color="#f6dc90" opacity={opacity} size={size} />
        </View>
      </Animated.View>
    </Animated.View>
  )
}
