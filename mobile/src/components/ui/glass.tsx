import type { ReactNode } from 'react'
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import { BlurView } from 'expo-blur'
import { GlassContainer as NativeGlassContainer, GlassView, isLiquidGlassAvailable } from 'expo-glass-effect'
import { useTheme } from '@/theme/theme'

/** true on iOS 26+ (real Liquid Glass); evaluated once */
export const liquidGlass = Platform.OS === 'ios' && (() => {
  try {
    return isLiquidGlassAvailable()
  } catch {
    return false
  }
})()

/** #rrggbb + alpha → #rrggbbaa */
export const alpha = (hex: string, a: number) => {
  const h = hex.replace('#', '')
  if (h.length !== 6) return hex
  return `#${h}${Math.round(a * 255).toString(16).padStart(2, '0')}`
}

export type GlassProps = {
  children?: ReactNode
  style?: StyleProp<ViewStyle>
  /** 'regular' = frosted material (bars, sheets, players); 'clear' = see-through over imagery/hero gradients */
  variant?: 'regular' | 'clear'
  /** iOS 26: the glass reacts to touch (buttons, toggles, chips) */
  interactive?: boolean
  /** subtle brand tint (e.g. the primary or gold of the current palette) */
  tint?: string
  pointerEvents?: 'auto' | 'none' | 'box-none' | 'box-only'
}

/**
 * The app's one glass material — every floating surface uses this (mini player, reader bars, floating
 * buttons, chips over imagery, sheets). iOS 26+: native Liquid Glass (refraction, specular edge, touch
 * response). Older iOS / Android: system blur + palette-tinted fill + hairline edge (same look as the
 * website's `.glass` utility: card @ 72% + blur 18 + saturate). Web preview: CSS backdrop-filter.
 */
export function Glass({ children, style, variant = 'regular', interactive, tint, pointerEvents }: GlassProps) {
  const { c, dark } = useTheme()
  const flat = StyleSheet.flatten(style) ?? {}
  const radius = flat.borderRadius ?? 0
  if (liquidGlass) {
    return (
      <GlassView glassEffectStyle={variant} isInteractive={interactive} tintColor={tint ? alpha(tint, 0.18) : undefined} colorScheme={dark ? 'dark' : 'light'} pointerEvents={pointerEvents} style={[{ borderRadius: radius, borderCurve: 'continuous', overflow: 'hidden' }, style]}>
        {children}
      </GlassView>
    )
  }
  const fill = variant === 'clear' ? alpha(c.card, dark ? 0.22 : 0.28) : alpha(c.card, dark ? 0.66 : 0.72)
  const edge = alpha(dark ? '#ffffff' : '#000000', dark ? 0.12 : 0.07)
  if (Platform.OS === 'web') {
    return (
      <View
        pointerEvents={pointerEvents}
        style={[
          { backgroundColor: fill, borderWidth: StyleSheet.hairlineWidth, borderColor: edge, overflow: 'hidden', borderRadius: radius },
          // @ts-expect-error web-only style keys
          { backdropFilter: 'blur(18px) saturate(1.4)', WebkitBackdropFilter: 'blur(18px) saturate(1.4)' },
          style,
        ]}>
        {tint ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: alpha(tint, 0.08) }]} /> : null}
        {children}
      </View>
    )
  }
  if (Platform.OS === 'android') {
    // Material 3: tonal surface (real-time blur on Android needs a BlurTargetView per screen and costs frames).
    // Elevation only under an opaque fill: a shadow under a translucent fill shows through as a grey smudge and
    // forces an extra offscreen pass.
    const clear = variant === 'clear'
    return (
      <View pointerEvents={pointerEvents} style={[{ overflow: 'hidden', borderRadius: radius, backgroundColor: clear ? alpha(c.card, 0.55) : c.card, borderWidth: StyleSheet.hairlineWidth, borderColor: edge, elevation: clear ? 0 : 3 }, style]}>
        {tint ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: alpha(tint, 0.08) }]} /> : null}
        {children}
      </View>
    )
  }
  return (
    <View pointerEvents={pointerEvents} style={[{ overflow: 'hidden', borderRadius: radius, borderCurve: 'continuous', borderWidth: StyleSheet.hairlineWidth, borderColor: edge }, style]}>
      <BlurView pointerEvents="none" tint={dark ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight'} intensity={variant === 'clear' ? 40 : 80} style={StyleSheet.absoluteFill} />
      <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: variant === 'clear' ? fill : alpha(c.card, dark ? 0.4 : 0.45) }]} />
      {tint ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: alpha(tint, 0.08) }]} /> : null}
      {children}
    </View>
  )
}

/** groups adjacent glass pieces so they merge/morph together on iOS 26 (e.g. a row of player controls) */
export function GlassGroup({ children, spacing = 12, style }: { children: ReactNode; spacing?: number; style?: StyleProp<ViewStyle> }) {
  if (liquidGlass) return <NativeGlassContainer spacing={spacing} style={style}>{children}</NativeGlassContainer>
  return <View style={style}>{children}</View>
}
