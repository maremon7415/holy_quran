import type { ReactNode } from 'react'
import { Pressable, View } from 'react-native'
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated'
import { Host, Slider, Switch } from '@expo/ui'
import { Card, Glyph, Txt, type GlyphName } from '@/components/ui'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space, stagger } from '@/theme/tokens'
import { haptic } from '@/lib/haptics'

export function Group({ title, footer, children, index = 0 }: { title: string; footer?: string; children: ReactNode; index?: number }) {
  return (
    <Animated.View entering={FadeInDown.springify().damping(22).delay(stagger(index, 45, 6))} layout={LinearTransition.springify().damping(24)} style={{ marginTop: space.xxl }}>
      <Txt variant="caption" weight="bold" tone="muted" accessibilityRole="header" style={{ marginHorizontal: gutter + 4, marginBottom: space.sm, textTransform: 'uppercase', letterSpacing: 0.8 }}>
        {title}
      </Txt>
      <Card pad={0} style={{ marginHorizontal: gutter, overflow: 'hidden' }}>
        {children}
      </Card>
      {footer ? (
        <Txt variant="caption" tone="muted" style={{ marginHorizontal: gutter + 4, marginTop: space.sm }}>
          {footer}
        </Txt>
      ) : null}
    </Animated.View>
  )
}

export const Divider = () => {
  const { c } = useTheme()
  return <View style={{ height: 1, backgroundColor: c.border, marginStart: space.lg }} />
}

export function Pad({ children, gap = space.md }: { children: ReactNode; gap?: number }) {
  return <View style={{ padding: space.lg, gap }}>{children}</View>
}

/** A settings row: leading glyph tile, label (+ optional sub), trailing node or chevron. */
export function Row({ icon, label, sub, trailing, onPress, disabled, tint, last }: { icon?: GlyphName; label: string; sub?: string; trailing?: ReactNode; onPress?: () => void; disabled?: boolean; tint?: string; last?: boolean }) {
  const { c } = useTheme()
  const body = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, minHeight: 56, paddingVertical: space.sm }}>
      {icon ? (
        <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Glyph name={icon} size={16} color={tint ?? c.primary} weight="semibold" />
        </View>
      ) : null}
      <View style={{ flex: 1 }}>
        <Txt variant="body" weight="semi" tone={disabled ? 'muted' : 'fg'}>
          {label}
        </Txt>
        {sub ? (
          <Txt variant="caption" tone="muted">
            {sub}
          </Txt>
        ) : null}
      </View>
      {trailing ?? (onPress ? <Glyph name="chevron.right" size={13} color={c.mutedForeground} /> : null)}
    </View>
  )
  return (
    <>
      {onPress ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            haptic.select()
            onPress()
          }}
          disabled={disabled}
          accessibilityLabel={label}
          style={({ pressed }) => ({ backgroundColor: pressed ? c.secondary : 'transparent' })}>
          {body}
        </Pressable>
      ) : (
        <View accessible accessibilityLabel={sub ? `${label}. ${sub}` : label} accessibilityState={{ disabled }} style={disabled ? { opacity: 0.6 } : undefined}>
          {body}
        </View>
      )}
      {last ? null : <Divider />}
    </>
  )
}

/** native switch (SwiftUI / Material) inside a themed row */
export function SwitchRow({ icon, label, sub, value, onChange, last }: { icon?: GlyphName; label: string; sub?: string; value: boolean; onChange: (v: boolean) => void; last?: boolean }) {
  const { c } = useTheme()
  return (
    <Row
      icon={icon}
      label={label}
      sub={sub}
      last={last}
      trailing={
        <Host matchContents colorScheme={c.dark ? 'dark' : 'light'} seedColor={c.primary}>
          <Switch
            value={value}
            onValueChange={(v) => {
              haptic.select()
              onChange(v)
            }}
          />
        </Host>
      }
    />
  )
}

export function SliderRow({ label, value, min, max, step = 1, display, onChange, last }: { label: string; value: number; min: number; max: number; step?: number; display: string; onChange: (v: number) => void; last?: boolean }) {
  const { c } = useTheme()
  return (
    <>
      <View style={{ paddingHorizontal: space.lg, paddingVertical: space.md, gap: 2 }} accessible accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ min, max, now: value, text: display }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          <Txt variant="body" weight="semi">
            {label}
          </Txt>
          <Txt variant="callout" weight="bold" tone="primary" style={{ fontVariant: ['tabular-nums'] }}>
            {display}
          </Txt>
        </View>
        <Host matchContents={{ vertical: true }} colorScheme={c.dark ? 'dark' : 'light'} seedColor={c.primary} style={{ width: '100%' }}>
          <Slider value={value} min={min} max={max} step={step} onValueChange={onChange} />
        </Host>
      </View>
      {last ? null : <Divider />}
    </>
  )
}

export const pill = (bg: string) => ({ paddingHorizontal: 10, height: 24, borderRadius: radius.pill, backgroundColor: bg, justifyContent: 'center' as const })
