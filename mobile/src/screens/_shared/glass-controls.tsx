import { useEffect, useState, type ReactNode } from 'react'
import { View, type StyleProp, type ViewStyle } from 'react-native'
import Animated, { runOnJS, useAnimatedReaction, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSpring, withTiming } from 'react-native-reanimated'
import { Glass, Glyph, PressableScale, Txt, type GlyphName } from '@/components/ui'
import { liquidGlass } from '@/components/ui/glass'
import { InlineLoader } from '@/components/ui/loader'
import { useTheme } from '@/theme/theme'
import { space, spring } from '@/theme/tokens'

/** translucent white fill used by the non-Liquid-Glass fallbacks when the control floats over a green hero / dark scene */
const HERO_FILL = 'rgba(255,255,255,0.16)'

/** translucent white fill for glass-on-hero fallbacks; undefined on iOS 26 so the native material shows through */
export const heroFill = (a: number) => (liquidGlass ? undefined : `rgba(255,255,255,${a})`)

type Haptics = 'tap' | 'select' | 'firm' | false

/**
 * Round icon button that floats over a gradient/hero. iOS 26: native interactive Liquid Glass (the OS animates
 * the press itself, so we only add a light scale). Elsewhere: blur/tonal fill, or a translucent white disc when `onHero`.
 */
export function GlassIconButton({ icon, label, onPress, size = 42, iconSize, color, tint, onHero = true, variant = 'clear', haptics = 'tap', disabled, style }: { variant?: 'regular' | 'clear'; icon: GlyphName; label: string; onPress?: () => void; size?: number; iconSize?: number; color?: string; tint?: string; onHero?: boolean; haptics?: Haptics; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme()
  const fg = color ?? (onHero ? '#ffffff' : c.foreground)
  return (
    <PressableScale accessibilityLabel={label} onPress={onPress} disabled={disabled} haptics={haptics} hitSlop={Math.max(6, Math.ceil((44 - size) / 2))} scaleTo={liquidGlass ? 0.94 : 0.9} style={[{ width: size, height: size, borderRadius: size / 2 }, style]}>
      <Glass variant={variant} interactive tint={tint} pointerEvents="none" style={[{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }, !liquidGlass && onHero && { backgroundColor: HERO_FILL }]}>
        <Glyph name={icon} size={iconSize ?? size * 0.42} color={fg} weight="semibold" />
      </Glass>
    </PressableScale>
  )
}

/** Pill (location chip, toggle chip, small action) on glass. Pass `children` for custom content, or `label` (+`icon`). */
export function GlassPill({ label, icon, trailing, children, onPress, accessibilityLabel, accessibilityState, color, tint, onHero = true, variant = 'clear', haptics = 'select', height = 34, selected, style }: { variant?: 'regular' | 'clear'; label?: string; icon?: GlyphName; trailing?: ReactNode; children?: ReactNode; onPress?: () => void; accessibilityLabel?: string; accessibilityState?: { selected?: boolean; checked?: boolean }; color?: string; tint?: string; onHero?: boolean; haptics?: Haptics; height?: number; selected?: boolean; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme()
  const fg = color ?? (onHero ? '#ffffff' : c.foreground)
  const inner = (
    <Glass variant={variant} interactive tint={tint} pointerEvents={onPress ? 'none' : 'auto'} style={[{ height, borderRadius: height / 2, paddingHorizontal: space.md, flexDirection: 'row', alignItems: 'center', gap: 6 }, !liquidGlass && onHero && { backgroundColor: selected ? 'rgba(255,255,255,0.3)' : HERO_FILL }]}>
      {children ?? (
        <>
          {icon ? <Glyph name={icon} size={13} color={fg} weight="semibold" /> : null}
          {label ? (
            <Txt variant="caption" weight="bold" color={fg} numberOfLines={1}>
              {label}
            </Txt>
          ) : null}
          {trailing}
        </>
      )}
    </Glass>
  )
  if (!onPress) return <View style={style}>{inner}</View>
  return (
    <PressableScale accessibilityLabel={accessibilityLabel ?? label} accessibilityState={accessibilityState ?? (selected !== undefined ? { selected } : undefined)} onPress={onPress} haptics={haptics} scaleTo={liquidGlass ? 0.97 : 0.94} hitSlop={Math.max(6, Math.ceil((44 - height) / 2))} style={[{ alignSelf: 'flex-start', borderRadius: height / 2 }, style]}>
      {inner}
    </PressableScale>
  )
}

/**
 * Prominent button. iOS 26: tinted interactive Liquid Glass capsule. Elsewhere: the solid brand button (a washed-out
 * translucent CTA would lose contrast, so the fallback keeps the solid fill).
 */
export function GlassButton({ label, icon, onPress, tint, textColor, solid, size = 'lg', loading, disabled, haptics = 'tap', style }: { label: string; icon?: GlyphName; onPress?: () => void; tint?: string; textColor?: string; solid?: string; size?: 'md' | 'lg'; loading?: boolean; disabled?: boolean; haptics?: Haptics; style?: StyleProp<ViewStyle> }) {
  const { c } = useTheme()
  const h = size === 'lg' ? 54 : 46
  const fg = liquidGlass ? (textColor ?? '#ffffff') : (textColor ?? c.primaryForeground)
  const body = (
    <>
      {loading ? <InlineLoader size={17} color={fg} /> : icon ? <Glyph name={icon} size={17} color={fg} weight="semibold" /> : null}
      <Txt variant="callout" weight="bold" color={fg}>
        {label}
      </Txt>
    </>
  )
  return (
    <PressableScale accessibilityLabel={label} accessibilityState={{ busy: !!loading, disabled: !!disabled || !!loading }} onPress={onPress} disabled={disabled || loading} haptics={haptics} scaleTo={liquidGlass ? 0.98 : 0.97} style={[{ height: h, borderRadius: h / 2 }, style]}>
      {liquidGlass ? (
        <Glass interactive tint={tint ?? c.primary} pointerEvents="none" style={{ height: h, borderRadius: h / 2, paddingHorizontal: space.xl, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm }}>
          {body}
        </Glass>
      ) : (
        <View style={{ height: h, borderRadius: h / 2, paddingHorizontal: space.xl, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm, backgroundColor: solid ?? c.primary }}>{body}</View>
      )}
    </PressableScale>
  )
}

/** Progress bar that springs to its value on the UI thread (transform only, grows from the leading edge). */
export function AnimatedBar({ value, height = 6, color, track, delay = 0, style }: { value: number; height?: number; color: string; track: string; delay?: number; style?: StyleProp<ViewStyle> }) {
  const reduced = useReducedMotion()
  const p = useSharedValue(0)
  useEffect(() => {
    const v = Math.max(0, Math.min(1, value))
    p.value = reduced ? withTiming(v, { duration: 160 }) : withDelay(delay, withSpring(v, spring.soft))
  }, [value, p, reduced, delay])
  const a = useAnimatedStyle(() => ({ transform: [{ translateX: `${-(1 - p.value) * 50}%` as never }, { scaleX: Math.max(0.001, p.value) }] }))
  return (
    <View style={[{ height, borderRadius: height / 2, backgroundColor: track, overflow: 'hidden' }, style]}>
      <Animated.View style={[{ height, borderRadius: height / 2, backgroundColor: color }, a]} />
    </View>
  )
}


/**
 * Number that rolls to its value (spring on the UI thread, committed to JS only when the rounded integer changes).
 * Pass the already-localised formatter (`n`). Reduced motion: snaps.
 */
export function useCountUp(target: number, delay = 120) {
  const reduced = useReducedMotion()
  const v = useSharedValue(0)
  const [shown, setShown] = useState(reduced ? target : 0)
  useEffect(() => {
    v.value = reduced ? target : withDelay(delay, withSpring(target, spring.gentle))
  }, [target, v, reduced, delay])
  useAnimatedReaction(
    () => Math.max(0, Math.round(v.value)),
    (cur, prev) => {
      if (cur !== prev) runOnJS(setShown)(cur)
    },
  )
  return reduced ? target : shown
}
