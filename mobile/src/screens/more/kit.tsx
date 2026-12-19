/** Shared building blocks for the content features (duas, names, hadith, learn, topics, zakat, ask). */
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Platform, Share, TextInput, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import * as Clipboard from 'expo-clipboard'
import Animated, { FadeInDown, FadeIn, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'
import { useReader } from '@shared/lib/stores/reader'
import { GirihPattern, Glyph, Icon, PressableScale, Skeleton, Txt, type IconName } from '@/components/ui'
import { useI18n, uiFont } from '@/hooks/use-i18n'
import { haptic } from '@/lib/haptics'
import { useTheme } from '@/theme/theme'
import { gutter, quranFonts, radius, space, spring, stagger } from '@/theme/tokens'

/** staggered list/section entrance (spring from tokens) */
export const enter = (i: number, step = 38) => FadeInDown.springify().damping(spring.soft.damping).stiffness(spring.soft.stiffness).delay(stagger(i, step))

/** Copy to clipboard with a success haptic; `copied` flips back after 1.6 s. */
export function useCopy() {
  const [copied, setCopied] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), [])
  const copy = useCallback(async (text: string) => {
    try {
      await Clipboard.setStringAsync(text)
      haptic.success()
      setCopied(true)
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => setCopied(false), 1600)
    } catch {
      haptic.warn()
    }
  }, [])
  return { copied, copy }
}

export async function shareText(message: string) {
  try {
    if (Platform.OS === 'web') {
      const nav = globalThis.navigator as Navigator | undefined
      if (nav?.share) await nav.share({ text: message })
      else await Clipboard.setStringAsync(message)
      return
    }
    await Share.share({ message })
  } catch {
    /* user dismissed */
  }
}

/** Quran-script text in the reader's chosen Quran face, with generous line height so marks never clip. */
export function ArabicText({ children, size = 26, color, center, style, selectable, numberOfLines }: { children: ReactNode; size?: number; color?: string; center?: boolean; style?: StyleProp<TextStyle>; selectable?: boolean; numberOfLines?: number }) {
  const { c } = useTheme()
  const font = useReader((s) => s.arabicFont)
  const f = quranFonts[font] ?? quranFonts['amiri-quran']
  return (
    <Txt script="ar" selectable={selectable} numberOfLines={numberOfLines} style={[{ fontFamily: f.family, fontSize: size, lineHeight: Math.round(size * f.lineHeight * 1.04), color: color ?? c.arabic, textAlign: center ? 'center' : 'right', writingDirection: 'rtl' }, style]}>
      {children}
    </Txt>
  )
}

/** Kufi-style display Arabic for names and titles (Amiri bold). */
export function DisplayArabic({ children, size = 32, color, center = true, style }: { children: ReactNode; size?: number; color?: string; center?: boolean; style?: StyleProp<TextStyle> }) {
  const { c } = useTheme()
  return (
    <Txt script="ar" style={[{ fontFamily: 'Amiri_700Bold', fontSize: size, lineHeight: Math.round(size * 1.7), color: color ?? c.arabic, textAlign: center ? 'center' : 'right', writingDirection: 'rtl' }, style]}>
      {children}
    </Txt>
  )
}

/** Themed search field that behaves the same on iOS, Android and web. */
export function SearchField({ value, onChangeText, placeholder, autoFocus, style, onSubmit }: { value: string; onChangeText: (s: string) => void; placeholder: string; autoFocus?: boolean; style?: StyleProp<ViewStyle>; onSubmit?: () => void }) {
  const { c } = useTheme()
  const { lang, t } = useI18n()
  const focus = useSharedValue(0)
  const ring = useAnimatedStyle(() => ({ borderColor: focus.value ? c.primary : c.border, transform: [{ scale: 1 + focus.value * 0.006 }] }))
  return (
    <Animated.View style={[{ flexDirection: 'row', alignItems: 'center', height: 48, borderRadius: radius.pill, backgroundColor: c.card, borderWidth: 1.5, paddingHorizontal: space.md + 2, gap: space.sm }, ring, style]}>
      <Glyph name="search" size={17} color={c.mutedForeground} weight="semibold" />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={c.mutedForeground}
        autoFocus={autoFocus}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        onSubmitEditing={onSubmit}
        onFocus={() => (focus.value = withSpring(1, spring.snappy))}
        onBlur={() => (focus.value = withSpring(0, spring.snappy))}
        accessibilityLabel={placeholder}
        selectionColor={c.primary}
        style={[{ flex: 1, height: 48, fontFamily: uiFont(lang, 'medium'), fontSize: 16, color: c.foreground, paddingVertical: 0 }, Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null]}
      />
      {value ? (
        <Animated.View entering={FadeIn.duration(120)}>
          <PressableScale haptics="select" hitSlop={10} accessibilityLabel={t({ en: 'Clear', bn: 'মুছুন', ar: 'مسح' })} onPress={() => onChangeText('')}>
            <Glyph name="clear" size={18} color={c.mutedForeground} />
          </PressableScale>
        </Animated.View>
      ) : null}
    </Animated.View>
  )
}

/** Green hero banner (same visual language as the Today hero) for a feature's landing screen. */
export function FeatureHero({ icon, eyebrow, title, subtitle, children }: { icon: IconName; eyebrow?: string; title: string; subtitle?: string; children?: ReactNode }) {
  const { c } = useTheme()
  return (
    <Animated.View entering={enter(0)} style={{ marginHorizontal: gutter, marginTop: space.sm, borderRadius: radius.xxl, overflow: 'hidden', borderCurve: 'continuous' }}>
      <LinearGradient colors={c.hero} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={{ position: 'absolute', inset: 0 }} />
      <GirihPattern color="#f6dc90" opacity={0.14} size={92} />
      <View style={{ padding: space.xl, gap: space.xs }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <View style={{ width: 54, height: 54, borderRadius: radius.lg, backgroundColor: 'rgba(255,255,255,0.14)', alignItems: 'center', justifyContent: 'center', borderCurve: 'continuous' }}>
            <Icon name={icon} size={36} />
          </View>
          <View style={{ flex: 1 }}>
            {eyebrow ? (
              <Txt variant="micro" weight="bold" color="#f6dc90" style={{ textTransform: 'uppercase', letterSpacing: 1.2 }}>
                {eyebrow}
              </Txt>
            ) : null}
            <Txt variant="heading" script="display" weight="bold" color="#ffffff" accessibilityRole="header">
              {title}
            </Txt>
          </View>
        </View>
        {subtitle ? (
          <Txt variant="callout" color="rgba(255,255,255,0.82)" style={{ marginTop: space.xs }}>
            {subtitle}
          </Txt>
        ) : null}
        {children}
      </View>
    </Animated.View>
  )
}

/** Skeleton rows shaped like a card list. */
export function ListSkeleton({ rows = 6, h = 84 }: { rows?: number; h?: number }) {
  return (
    <View style={{ paddingHorizontal: gutter, gap: space.md, paddingTop: space.md }}>
      {Array.from({ length: rows }, (_, i) => (
        <Skeleton key={i} h={h} r={radius.xl} />
      ))}
    </View>
  )
}

/** Small tinted label (grade, count, kind). */
export function Pill({ label, tone = 'accent', icon }: { label: string; tone?: 'accent' | 'gold' | 'muted' | 'danger' | 'primary'; icon?: IconName }) {
  const { c } = useTheme()
  const bg = { accent: c.accent, gold: c.goldSoft, muted: c.secondary, danger: c.goldSoft, primary: c.primary }[tone]
  const fg = { accent: c.accentForeground, gold: c.gold, muted: c.mutedForeground, danger: c.destructive, primary: c.primaryForeground }[tone]
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, alignSelf: 'flex-start', paddingHorizontal: space.sm + 2, paddingVertical: 3, borderRadius: radius.pill, backgroundColor: bg }}>
      {icon ? <Icon name={icon} size={14} /> : null}
      <Txt variant="micro" weight="bold" color={fg} style={{ letterSpacing: 0.2 }}>
        {label}
      </Txt>
    </View>
  )
}

/** Section title inside scrolled content (uses the display face like SectionHeader but tighter). */
export function Label({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return (
    <Txt variant="micro" weight="bold" tone="muted" style={[{ textTransform: 'uppercase', letterSpacing: 1, marginBottom: space.xs }, style]}>
      {children}
    </Txt>
  )
}

/** Round icon action used in detail footers (copy / share / bookmark). */
export function ActionPill({ glyph, label, onPress, active }: { glyph: Parameters<typeof Glyph>[0]['name']; label: string; onPress: () => void; active?: boolean }) {
  const { c } = useTheme()
  return (
    <PressableScale haptics="tap" scaleTo={0.94} accessibilityLabel={label} onPress={onPress} style={{ flex: 1, height: 46, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm, backgroundColor: active ? c.accent : c.secondary, borderWidth: 1, borderColor: active ? c.primary : c.border }}>
      <Glyph name={glyph} size={16} color={active ? c.primary : c.foreground} weight="semibold" />
      <Txt variant="caption" weight="bold" color={active ? c.primary : c.foreground} numberOfLines={1}>
        {label}
      </Txt>
    </PressableScale>
  )
}
