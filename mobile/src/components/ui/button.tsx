import { View } from 'react-native'
import { useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'
import { Glyph, type GlyphName } from './glyph'
import { PressableScale, type PressableScaleProps } from './pressable-scale'
import { Txt } from './text'
import { InlineLoader } from './loader'

type Kind = 'primary' | 'secondary' | 'ghost' | 'gold'

export function Button({ label, icon, kind = 'primary', size = 'md', loading, style, ...rest }: PressableScaleProps & { label: string; icon?: GlyphName; kind?: Kind; size?: 'sm' | 'md' | 'lg'; loading?: boolean }) {
  const { c } = useTheme()
  const bg = { primary: c.primary, secondary: c.secondary, ghost: 'transparent', gold: c.goldSoft }[kind]
  const fg = { primary: c.primaryForeground, secondary: c.foreground, ghost: c.primary, gold: c.gold }[kind]
  const h = { sm: 36, md: 46, lg: 54 }[size]
  return (
    <PressableScale
      accessibilityLabel={label}
      hitSlop={size === 'sm' ? { top: 4, bottom: 4, left: 2, right: 2 } : undefined}
      accessibilityState={{ busy: !!loading, disabled: !!rest.disabled || !!loading }}
      {...rest}
      disabled={rest.disabled || loading}
      style={[{ minHeight: h, paddingVertical: space.xs, paddingHorizontal: size === 'sm' ? space.md : space.xl, borderRadius: radius.pill, backgroundColor: bg, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: space.sm }, style]}>
      {loading ? <InlineLoader size={size === 'sm' ? 14 : 17} color={fg} /> : icon ? <Glyph name={icon} size={size === 'sm' ? 14 : 17} color={fg} weight="semibold" /> : null}
      <Txt variant={size === 'sm' ? 'caption' : 'callout'} weight="bold" color={fg} center style={{ flexShrink: 1 }}>
        {label}
      </Txt>
    </PressableScale>
  )
}

/** round icon-only button (toolbars, player) */
export function IconButton({ icon, label, size = 40, tone = 'soft', iconSize, style, ...rest }: PressableScaleProps & { icon: GlyphName; label: string; size?: number; tone?: 'soft' | 'primary' | 'clear'; iconSize?: number }) {
  const { c } = useTheme()
  const bg = { soft: c.secondary, primary: c.primary, clear: 'transparent' }[tone]
  const fg = tone === 'primary' ? c.primaryForeground : c.foreground
  return (
    <PressableScale accessibilityLabel={label} hitSlop={Math.max(6, Math.ceil((44 - size) / 2))} scaleTo={0.9} {...rest} style={[{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }, style]}>
      <View>
        <Glyph name={icon} size={iconSize ?? size * 0.42} color={fg} weight="semibold" />
      </View>
    </PressableScale>
  )
}
