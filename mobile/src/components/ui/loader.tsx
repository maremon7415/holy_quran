import { useEffect } from 'react'
import { View, type ViewStyle, type StyleProp } from 'react-native'
import Svg, { Polygon, Circle } from 'react-native-svg'
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withTiming, withSequence, useReducedMotion, FadeIn, FadeOut } from 'react-native-reanimated'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { space } from '@/theme/tokens'
import { Txt } from './text'

const STAR = '50,2 63.6,17.2 84,16 82.8,36.4 98,50 82.8,63.6 84,84 63.6,82.8 50,98 36.4,82.8 16,84 17.2,63.6 2,50 17.2,36.4 16,16 36.4,17.2'

/**
 * The app's loading mark — never a stock spinner. Two 8-point stars (the logo motif) turn in
 * opposite directions while the inner one breathes. Reduced motion: a slow opacity pulse.
 * Appears after a short delay so fast loads never flash it.
 */
export function NoorLoader({ size = 44, label, delay = 120, style }: { size?: number; label?: string; delay?: number; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme()
  const { t } = useI18n()
  const reduced = useReducedMotion()
  const r = useSharedValue(0)
  const b = useSharedValue(0)
  useEffect(() => {
    if (reduced) {
      b.value = withRepeat(withTiming(1, { duration: 900 }), -1, true)
      return
    }
    r.value = withRepeat(withTiming(1, { duration: 2400, easing: Easing.linear }), -1, false)
    b.value = withRepeat(withSequence(withTiming(1, { duration: 700, easing: Easing.inOut(Easing.quad) }), withTiming(0, { duration: 700, easing: Easing.inOut(Easing.quad) })), -1, false)
  }, [r, b, reduced])
  const outer = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.value * 90}deg` }] }))
  const inner = useAnimatedStyle(() => ({ transform: [{ rotate: `${-r.value * 180}deg` }, { scale: 0.52 + b.value * 0.1 }], opacity: reduced ? 0.4 + b.value * 0.6 : 1 }))
  return (
    <Animated.View entering={FadeIn.delay(delay).duration(220)} exiting={FadeOut.duration(160)} style={[{ alignItems: 'center', justifyContent: 'center', gap: space.md }, style]} accessibilityRole="progressbar" accessibilityLabel={label ?? t({ en: 'Loading', bn: 'লোড হচ্ছে', ar: 'جارٍ التحميل' })}>
      <View style={{ width: size, height: size }}>
        <Animated.View style={[{ position: 'absolute', inset: 0 }, outer]}>
          <Svg width={size} height={size} viewBox="0 0 100 100">
            <Polygon points={STAR} fill="none" stroke={c.gold} strokeWidth={5} strokeLinejoin="round" />
          </Svg>
        </Animated.View>
        <Animated.View style={[{ position: 'absolute', inset: 0 }, inner]}>
          <Svg width={size} height={size} viewBox="0 0 100 100">
            <Polygon points={STAR} fill={c.primary} />
            <Circle cx={50} cy={50} r={14} fill={c.background} />
          </Svg>
        </Animated.View>
      </View>
      {label ? (
        <Txt variant="caption" tone="muted" center>
          {label}
        </Txt>
      ) : null}
    </Animated.View>
  )
}

/** full-area loading state */
export function LoadingView({ label }: { label?: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xxl }}>
      <NoorLoader size={52} label={label} />
    </View>
  )
}

/** compact inline mark for buttons and rows: one star turning in the caller's colour (never a stock spinner) */
export function InlineLoader({ size = 18, color }: { size?: number; color?: string }) {
  const { c } = useTheme()
  const { t } = useI18n()
  const reduced = useReducedMotion()
  const r = useSharedValue(0)
  useEffect(() => {
    r.value = reduced ? withRepeat(withTiming(1, { duration: 900 }), -1, true) : withRepeat(withTiming(1, { duration: 1100, easing: Easing.linear }), -1, false)
  }, [r, reduced])
  const st = useAnimatedStyle(() => (reduced ? { opacity: 0.4 + r.value * 0.6 } : { transform: [{ rotate: `${r.value * 90}deg` }] }))
  return (
    <Animated.View style={[{ width: size, height: size }, st]} accessibilityRole="progressbar" accessibilityLabel={t({ en: 'Loading', bn: 'লোড হচ্ছে', ar: 'جارٍ التحميل' })}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Polygon points={STAR} fill="none" stroke={color ?? c.primary} strokeWidth={9} strokeLinejoin="round" />
        <Circle cx={50} cy={50} r={11} fill={color ?? c.primary} />
      </Svg>
    </Animated.View>
  )
}
