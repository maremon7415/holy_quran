/**
 * Lightweight toasts for the reader & player (copy confirmations, audio fallbacks, offline…).
 * `toast(...)` can be called from anywhere (engine, actions); every screen that may show one mounts
 * a <ToastHost /> — only the one on the visible screen is seen.
 */
import { useEffect } from 'react'
import { View } from 'react-native'
import { create } from 'zustand'
import Animated, { FadeInUp, FadeOutUp, LinearTransition, useReducedMotion } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Glyph, PressableScale, Txt, type GlyphName } from '@/components/ui'
import { useTheme } from '@/theme/theme'
import { radius, space, spring } from '@/theme/tokens'
import { haptic } from '@/lib/haptics'

type Kind = 'info' | 'success' | 'error'
interface Toast {
  id: number
  text: string
  kind: Kind
  icon?: GlyphName
}
interface ToastState {
  items: Toast[]
  push: (t: Omit<Toast, 'id'>) => void
  dismiss: (id: number) => void
}

let seq = 0
export const useToasts = create<ToastState>((set) => ({
  items: [],
  push: (t) => set((s) => ({ items: [...s.items.filter((x) => x.text !== t.text), { ...t, id: ++seq }].slice(-2) })),
  dismiss: (id) => set((s) => ({ items: s.items.filter((x) => x.id !== id) })),
}))

export function toast(text: string, opts: { kind?: Kind; icon?: GlyphName } = {}) {
  const kind = opts.kind ?? 'info'
  if (kind === 'success') haptic.success()
  else if (kind === 'error') haptic.warn()
  useToasts.getState().push({ text, kind, icon: opts.icon })
}

function Item({ t }: { t: Toast }) {
  const { c, shadow } = useTheme()
  const dismiss = useToasts((s) => s.dismiss)
  const reduced = useReducedMotion()
  useEffect(() => {
    const id = setTimeout(() => dismiss(t.id), t.kind === 'error' ? 4200 : 2600)
    return () => clearTimeout(id)
  }, [t.id, t.kind, dismiss])
  const icon: GlyphName = t.icon ?? (t.kind === 'success' ? 'check' : t.kind === 'error' ? 'info' : 'sparkles')
  const tint = t.kind === 'error' ? c.destructive : t.kind === 'success' ? c.primary : c.gold
  return (
    <Animated.View
      entering={reduced ? undefined : FadeInUp.springify().damping(spring.soft.damping).stiffness(spring.soft.stiffness)}
      exiting={FadeOutUp.duration(180)}
      layout={LinearTransition.springify().damping(spring.soft.damping)}>
      <PressableScale
        haptics={false}
        onPress={() => dismiss(t.id)}
        accessibilityRole="alert"
        accessibilityLabel={t.text}
        style={[{ flexDirection: 'row', alignItems: 'center', gap: space.sm, alignSelf: 'center', maxWidth: 420, paddingVertical: space.sm + 2, paddingLeft: space.sm + 2, paddingRight: space.lg, borderRadius: radius.pill, backgroundColor: c.popover, borderWidth: 1, borderColor: c.border }, shadow(3)]}>
        <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: c.secondary, alignItems: 'center', justifyContent: 'center' }}>
          <Glyph name={icon} size={13} color={tint} weight="bold" />
        </View>
        <Txt variant="caption" weight="semi" style={{ flexShrink: 1 }} numberOfLines={3}>
          {t.text}
        </Txt>
      </PressableScale>
    </Animated.View>
  )
}

/** Mount once per screen (top of the screen, under the status bar). */
export function ToastHost({ top }: { top?: number }) {
  const items = useToasts((s) => s.items)
  const insets = useSafeAreaInsets()
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: space.lg, right: space.lg, top: top ?? insets.top + space.sm, gap: space.sm, zIndex: 100 }}>
      {items.map((t) => (
        <Item key={t.id} t={t} />
      ))}
    </View>
  )
}
