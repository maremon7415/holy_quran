import { useEffect } from 'react'
import { I18nManager, View, type StyleProp, type ViewStyle } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated'
import { useTheme } from '@/theme/theme'

/**
 * The web's reading-progress bar (`bg-gradient-to-r from-primary to-gold`, framer spring 80/20, delay .2 s):
 * a primary → gold gradient that grows from the leading edge on the UI thread (scaleX, never width).
 */
export function GradientBar({ value, height = 6, delay = 200, min = 0.03, style }: { value: number; height?: number; delay?: number; min?: number; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme()
  const reduced = useReducedMotion()
  const p = useSharedValue(0)
  useEffect(() => {
    const v = Math.max(min, Math.min(1, value))
    p.value = reduced ? withTiming(v, { duration: 160 }) : withDelay(delay, withSpring(v, { stiffness: 80, damping: 20 }))
  }, [value, p, reduced, delay, min])
  const a = useAnimatedStyle(() => ({ transform: [{ scaleX: Math.max(0.001, p.value) }] }))
  return (
    <View style={[{ height, borderRadius: height / 2, backgroundColor: c.muted, overflow: 'hidden' }, style]}>
      <Animated.View style={[{ height, width: '100%', borderRadius: height / 2, overflow: 'hidden', transformOrigin: I18nManager.isRTL ? 'right' : 'left' }, a]}>
        <LinearGradient colors={[c.primary, c.gold]} start={{ x: I18nManager.isRTL ? 1 : 0, y: 0.5 }} end={{ x: I18nManager.isRTL ? 0 : 1, y: 0.5 }} style={{ flex: 1 }} />
      </Animated.View>
    </View>
  )
}
