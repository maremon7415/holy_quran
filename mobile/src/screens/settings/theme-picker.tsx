import { memo } from 'react'
import { View, useWindowDimensions } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated'
import { useEffect } from 'react'
import { Glyph, PressableScale, Txt } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { useAppSettings } from '@/stores/app-settings'
import { palettes, themeLabels, type Palette, type ThemePref } from '@/theme/palettes'
import { useTheme } from '@/theme/theme'
import { radius, space, spring } from '@/theme/tokens'

const ORDER: ThemePref[] = ['system', 'light', 'sand', 'dusk', 'dark', 'black']

/** A tiny app screen painted in a palette: hero strip, card with text lines, primary pill. */
function Mini({ p, w, h }: { p: Palette; w: number; h: number }) {
  return (
    <View style={{ width: w, height: h, backgroundColor: p.background }}>
      <LinearGradient colors={p.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ height: h * 0.34, justifyContent: 'flex-end', padding: 7 }}>
        <View style={{ width: w * 0.42, height: 5, borderRadius: 3, backgroundColor: '#f6dc90' }} />
        <View style={{ width: w * 0.28, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.7)', marginTop: 4 }} />
      </LinearGradient>
      <View style={{ margin: 7, marginTop: 8, padding: 7, borderRadius: 9, backgroundColor: p.card, borderWidth: 1, borderColor: p.border, gap: 4 }}>
        <View style={{ width: '78%', height: 5, borderRadius: 3, backgroundColor: p.foreground, opacity: 0.8 }} />
        <View style={{ width: '55%', height: 4, borderRadius: 2, backgroundColor: p.mutedForeground, opacity: 0.55 }} />
        <View style={{ width: '38%', height: 11, borderRadius: 6, backgroundColor: p.primary, marginTop: 3 }} />
      </View>
    </View>
  )
}

const ThemeCard = memo(function ThemeCard({ value, selected, w, onPick, label, ratio }: { value: ThemePref; selected: boolean; w: number; onPick: (v: ThemePref) => void; label: string; ratio: number }) {
  const { c } = useTheme()
  const reduced = useReducedMotion()
  const k = useSharedValue(selected ? 1 : 0)
  useEffect(() => {
    k.value = reduced ? (selected ? 1 : 0) : withSpring(selected ? 1 : 0, spring.bouncy)
  }, [selected, k, reduced])
  const badge = useAnimatedStyle(() => ({ transform: [{ scale: k.value }], opacity: Math.min(1, k.value) }))
  const h = Math.round(w * ratio)
  const iw = w - 6
  const ih = h - 6
  return (
    <PressableScale haptics="select" scaleTo={0.95} onPress={() => onPick(value)} accessibilityLabel={label} accessibilityState={{ selected }} style={{ width: w, alignItems: 'center', gap: space.sm }}>
      <View style={{ width: w, height: h, borderRadius: radius.lg, borderWidth: selected ? 3 : 1.5, borderColor: selected ? c.primary : c.border, overflow: 'hidden', borderCurve: 'continuous' }}>
        {value === 'system' ? (
          <View style={{ width: iw, height: ih }}>
            <Mini p={palettes.light} w={iw} h={ih} />
            <View style={{ position: 'absolute', top: 0, bottom: 0, right: 0, width: iw / 2, overflow: 'hidden' }}>
              <View style={{ position: 'absolute', right: 0, width: iw }}>
                <Mini p={palettes.dark} w={iw} h={ih} />
              </View>
            </View>
          </View>
        ) : (
          <Mini p={palettes[value]} w={iw} h={ih} />
        )}
        <Animated.View style={[{ position: 'absolute', top: 6, right: 6, width: 22, height: 22, borderRadius: 11, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' }, badge]}>
          <Glyph name="check" size={12} color={c.primaryForeground} weight="bold" />
        </Animated.View>
      </View>
      <Txt variant="caption" weight={selected ? 'bold' : 'semi'} tone={selected ? 'fg' : 'muted'} center numberOfLines={1}>
        {label}
      </Txt>
    </PressableScale>
  )
})

/** 6 live theme previews. Picking one recolours the whole app immediately. */
export function ThemePicker({ maxWidth, inset = 40, compact }: { maxWidth?: number; inset?: number; compact?: boolean }) {
  const { t } = useI18n()
  const { width } = useWindowDimensions()
  const theme = useAppSettings((s) => s.theme)
  const set = useAppSettings((s) => s.set)
  const gap = compact ? space.sm : space.md
  const total = Math.min(maxWidth ?? 520, width - inset)
  const w = Math.floor((total - 2 * gap) / 3)
  return (
    <View accessibilityRole="radiogroup" style={{ flexDirection: 'row', flexWrap: 'wrap', gap, justifyContent: 'center' }}>
      {ORDER.map((v) => (
        <ThemeCard key={v} value={v} w={w} ratio={compact ? 0.82 : 1.12} selected={theme === v} label={t(themeLabels[v])} onPick={(x) => set({ theme: x })} />
      ))}
    </View>
  )
}

const LIGHTS = ['light', 'sand'] as const
const DARKS = ['dusk', 'dark', 'black'] as const

/** Which light and dark palette "Automatic" switches between. */
export function SystemPair() {
  const { t } = useI18n()
  const { c } = useTheme()
  const { systemLight, systemDark } = useAppSettings()
  const set = useAppSettings((s) => s.set)
  const chip = (label: string, sel: boolean, onPress: () => void, key: string) => (
    <PressableScale key={key} haptics="select" onPress={onPress} accessibilityState={{ selected: sel }} style={{ paddingHorizontal: space.md, height: 34, borderRadius: radius.pill, justifyContent: 'center', backgroundColor: sel ? c.primary : c.secondary, borderWidth: 1, borderColor: sel ? c.primary : c.border }}>
      <Txt variant="caption" weight="semi" color={sel ? c.primaryForeground : c.foreground}>
        {label}
      </Txt>
    </PressableScale>
  )
  return (
    <View style={{ gap: space.md }}>
      <View style={{ gap: space.sm }}>
        <Txt variant="micro" tone="muted">
          {t({ en: 'WHEN THE PHONE IS LIGHT', bn: 'ফোন লাইট মোডে', ar: 'عند الوضع الفاتح' })}
        </Txt>
        <View style={{ flexDirection: 'row', gap: space.sm }}>{LIGHTS.map((k) => chip(t(themeLabels[k]), systemLight === k, () => set({ systemLight: k }), k))}</View>
      </View>
      <View style={{ gap: space.sm }}>
        <Txt variant="micro" tone="muted">
          {t({ en: 'WHEN THE PHONE IS DARK', bn: 'ফোন ডার্ক মোডে', ar: 'عند الوضع الداكن' })}
        </Txt>
        <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>{DARKS.map((k) => chip(t(themeLabels[k]), systemDark === k, () => set({ systemDark: k }), k))}</View>
      </View>
    </View>
  )
}
