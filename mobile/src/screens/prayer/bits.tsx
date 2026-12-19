import { useEffect, type ReactNode } from 'react'
import { View } from 'react-native'
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming, withSpring, useReducedMotion } from 'react-native-reanimated'
import { Glyph, PressableScale, Txt } from '@/components/ui'
import { useTheme } from '@/theme/theme'
import { radius, space, spring } from '@/theme/tokens'
import { haptic } from '@/lib/haptics'

/** Bell toggle: fills + rings (a quick pendulum swing) when switched on. */
export function BellButton({ on, label, onToggle, size = 40 }: { on: boolean; label: string; onToggle: () => void; size?: number }) {
  const { c } = useTheme()
  const reduced = useReducedMotion()
  const swing = useSharedValue(0)
  const bg = useSharedValue(on ? 1 : 0)
  useEffect(() => {
    bg.value = withSpring(on ? 1 : 0, spring.snappy)
    if (on && !reduced) swing.value = withSequence(withTiming(-18, { duration: 70 }), withTiming(16, { duration: 110 }), withTiming(-10, { duration: 100 }), withTiming(6, { duration: 90 }), withSpring(0, spring.soft))
  }, [on, bg, swing, reduced])
  const bell = useAnimatedStyle(() => ({ transform: [{ rotate: `${swing.value}deg` }] }))
  const fill = useAnimatedStyle(() => ({ opacity: bg.value, transform: [{ scale: 0.6 + bg.value * 0.4 }] }))
  return (
    <PressableScale haptics={false} onPress={() => { haptic[on ? 'tap' : 'firm'](); onToggle() }} accessibilityRole="switch" accessibilityState={{ checked: on }} accessibilityLabel={label} hitSlop={6} scaleTo={0.88} style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={[{ position: 'absolute', width: size, height: size, borderRadius: size / 2, backgroundColor: c.accent }, fill]} />
      <Animated.View style={bell}>
        <Glyph name={on ? 'bell.fill' : 'bell'} size={size * 0.46} color={on ? c.primary : c.mutedForeground} weight="semibold" />
      </Animated.View>
    </PressableScale>
  )
}

/** small rounded label */
export function Badge({ label, tone = 'primary' }: { label: string; tone?: 'primary' | 'gold' | 'muted' }) {
  const { c } = useTheme()
  const bg = { primary: c.primary, gold: c.goldSoft, muted: c.secondary }[tone]
  const fg = { primary: c.primaryForeground, gold: c.gold, muted: c.mutedForeground }[tone]
  return (
    <View style={{ backgroundColor: bg, borderRadius: radius.pill, paddingHorizontal: space.sm, paddingVertical: 2 }}>
      <Txt variant="micro" weight="bold" color={fg}>
        {label}
      </Txt>
    </View>
  )
}

/** icon tile used on link cards */
export function Tile({ children }: { children: ReactNode }) {
  const { c } = useTheme()
  return <View style={{ width: 44, height: 44, borderRadius: radius.md, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}>{children}</View>
}
