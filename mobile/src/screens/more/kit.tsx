/** Shared building blocks for the content features (duas, names, hadith, learn, topics, zakat, ask). */
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { Platform, Share, TextInput, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native'
import { useFocusEffect } from 'expo-router'
import { LinearGradient } from 'expo-linear-gradient'
import * as Clipboard from 'expo-clipboard'
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Animated, { Easing, FadeIn, cancelAnimation, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated'
import { useReader } from '@shared/lib/stores/reader'
import { GirihPattern, Glass, Glyph, Icon, PressableScale, Skeleton, Txt, inputText, type IconName } from '@/components/ui'
import { liquidGlass } from '@/components/ui/glass'
import { useI18n, uiFont } from '@/hooks/use-i18n'
import { haptic } from '@/lib/haptics'
import { calmIn } from '@/theme/motion'
import { useTheme } from '@/theme/theme'
import { gutter, quranFonts, radius, space, spring } from '@/theme/tokens'

/** staggered list/section entrance: short fade + tiny rise, no bounce */
export const enter = (i: number, step = 25) => calmIn(i, { step })

/**
 * entrance for a row of a virtualized list: only the first screenful animates. Rows mounted later while scrolling
 * appear at once (a layout animation per row mid-fling drops frames, notably on Android).
 */
export const enterItem = (i: number, step = 25) => (i < 8 ? calmIn(i, { step }) : undefined)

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
export function SearchField({ value, onChangeText, placeholder, autoFocus, style, onSubmit, bare }: { value: string; onChangeText: (s: string) => void; placeholder: string; autoFocus?: boolean; style?: StyleProp<ViewStyle>; onSubmit?: () => void; /** sits on a glass bar: translucent fill, no solid card */ bare?: boolean }) {
  const { c, dark } = useTheme()
  const { lang, t } = useI18n()
  const focus = useSharedValue(0)
  const ring = useAnimatedStyle(() => ({ borderColor: focus.value ? c.primary : bare ? 'transparent' : c.border, transform: [{ scale: 1 + focus.value * 0.006 }] }))
  return (
    <Animated.View style={[{ flexDirection: 'row', alignItems: 'center', height: 48, borderRadius: radius.pill, backgroundColor: bare ? (dark ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.05)') : c.card, borderWidth: 1.5, paddingHorizontal: space.md + 2, gap: space.sm }, ring, style]}>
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
        style={[{ flex: 1, height: 48, fontFamily: uiFont(lang, 'medium'), fontSize: 16, color: c.foreground, paddingVertical: 0 }, inputText, Platform.OS === 'web' ? ({ outlineStyle: 'none' } as object) : null]}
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

/** Soft radial light (SVG radial gradient): the website's blurred hero orbs, without a blur filter. */
export function Glow({ color, size, opacity = 0.5, style }: { color: string; size: number; opacity?: number; style?: StyleProp<ViewStyle> }) {
  return (
    <Svg width={size} height={size} pointerEvents="none" style={[{ position: 'absolute' }, style]}>
      <Defs>
        <RadialGradient id="g" cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor={color} stopOpacity={opacity} />
          <Stop offset="100%" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect width={size} height={size} fill="url(#g)" />
    </Svg>
  )
}

/**
 * Green hero banner (same visual language as the Today hero and the website's PageHero) for a feature's landing
 * screen: gradient, a girih pattern that drifts slowly on the UI thread, a gold light orb that breathes, the icon
 * on interactive glass (iOS 26) that springs in, and an optional gold Arabic calligraphy line like the web's `arabic`.
 */
export function FeatureHero({ icon, eyebrow, title, subtitle, arabic, children }: { icon: IconName; eyebrow?: string; title: string; subtitle?: string; arabic?: string; children?: ReactNode }) {
  const { c } = useTheme()
  const reduced = useReducedMotion()
  const drift = useSharedValue(0)
  const breathe = useSharedValue(0)
  const pop = useSharedValue(reduced ? 1 : 0)
  useEffect(() => {
    if (reduced) return
    pop.value = withDelay(120, withSpring(1, spring.bouncy))
  }, [reduced, pop])
  // loops only while the screen is focused: tabs stay mounted behind other screens
  useFocusEffect(
    useCallback(() => {
      if (reduced) return
      drift.set(0) // withRepeat rewinds to where it started
      drift.set(withRepeat(withTiming(1, { duration: 60_000, easing: Easing.linear }), -1, false))
      breathe.set(0) // withRepeat rewinds to where it started
      breathe.set(withRepeat(withSequence(withTiming(1, { duration: 3600, easing: Easing.inOut(Easing.sin) }), withTiming(0, { duration: 3600, easing: Easing.inOut(Easing.sin) })), -1, false))
      return () => {
        cancelAnimation(drift)
        cancelAnimation(breathe)
      }
    }, [reduced, drift, breathe]),
  )
  const PATTERN = 92
  const patternStyle = useAnimatedStyle(() => ({ transform: [{ translateX: drift.value * PATTERN }, { translateY: drift.value * PATTERN * 0.5 }] }))
  const orbStyle = useAnimatedStyle(() => ({ opacity: 0.55 + breathe.value * 0.45, transform: [{ scale: 0.94 + breathe.value * 0.1 }] }))
  const iconStyle = useAnimatedStyle(() => ({ opacity: pop.value, transform: [{ scale: 0.55 + pop.value * 0.45 }, { rotate: `${(1 - pop.value) * -14}deg` }] }))
  return (
    <Animated.View entering={enter(0)} style={{ marginHorizontal: gutter, marginTop: space.sm, borderRadius: radius.xxl, overflow: 'hidden', borderCurve: 'continuous' }}>
      <LinearGradient colors={c.hero} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={{ position: 'absolute', inset: 0 }} />
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: -PATTERN, left: -PATTERN, right: 0, bottom: 0 }, patternStyle]}>
        <GirihPattern color="#f6dc90" opacity={0.14} size={PATTERN} />
      </Animated.View>
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', right: -70, top: -80 }, orbStyle]}>
        <Glow color="#f6dc90" size={260} opacity={0.32} />
      </Animated.View>
      <View style={{ padding: space.xl, gap: space.xs }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Animated.View style={iconStyle}>
            <Glass variant="clear" tint="#f6dc90" pointerEvents="none" style={[{ width: 54, height: 54, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center' }, !liquidGlass && { backgroundColor: 'rgba(255,255,255,0.14)' }]}>
              <Icon name={icon} size={36} />
            </Glass>
          </Animated.View>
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
        {arabic ? (
          <Animated.View entering={FadeIn.delay(260).duration(500)}>
            <DisplayArabic size={34} color="#f6dc90" center={false} style={{ marginTop: space.sm, marginBottom: -space.sm }}>
              {arabic}
            </DisplayArabic>
          </Animated.View>
        ) : null}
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

/** screen-space y where a sticky list header should dock: under the (transparent) native nav bar on iOS, 0 elsewhere */
export function useStickyOffset() {
  const insets = useSafeAreaInsets()
  return Platform.OS === 'ios' ? insets.top + 44 : 0
}

/**
 * Sticky search / segmented / chip bar. A floating Liquid Glass capsule (iOS 26) — blur + tonal fill elsewhere —
 * that docks under the nav bar while the list scrolls behind it. Render it as a FlashList item that is listed in
 * `stickyHeaderIndices`.
 */
export function StickyBar({ children, gap = space.sm }: { children: ReactNode; gap?: number }) {
  return (
    <View style={{ paddingHorizontal: gutter - 8, paddingVertical: space.sm }}>
      <Glass variant="regular" style={{ borderRadius: radius.xl + 4, padding: space.sm, gap }}>
        {children}
      </Glass>
    </View>
  )
}

/** Horizontal chip row (filters): selected chip fills with the brand colour; haptic + spring press. */
export function ChipRow<T extends string>({ items, value, onChange }: { items: { id: T; label: string; icon?: IconName; glyph?: Parameters<typeof Glyph>[0]['name'] }[]; value: T; onChange: (id: T) => void }) {
  const { c } = useTheme()
  return (
    <Animated.ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: space.sm, paddingHorizontal: 2, paddingVertical: 4 }} style={{ flexGrow: 0, marginVertical: -4 }}>
      {items.map((x) => {
        const on = value === x.id
        return (
          <PressableScale key={x.id} haptics="select" scaleTo={0.94} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={x.label} hitSlop={{ top: 4, bottom: 4 }} onPress={() => onChange(x.id)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingHorizontal: space.md, borderRadius: radius.pill, backgroundColor: on ? c.primary : 'transparent', borderWidth: 1, borderColor: on ? c.primary : c.border }}>
            {x.icon ? <Icon name={x.icon} size={20} /> : x.glyph ? <Glyph name={x.glyph} size={13} color={on ? c.primaryForeground : c.gold} /> : null}
            <Txt variant="caption" weight="bold" color={on ? c.primaryForeground : c.foreground}>
              {x.label}
            </Txt>
          </PressableScale>
        )
      })}
    </Animated.ScrollView>
  )
}

const ATextInput = Animated.createAnimatedComponent(TextInput)
const BN_DIGITS = '০১২৩৪৫৬৭৮৯'
/** 1234.5 → "৳1,234.5" (worklet: runs on the UI thread while counting) */
export function formatMoney(v: number, prefix: string, bn: boolean) {
  'worklet'
  const r = Math.round(v * 100) / 100
  const [i, d] = r.toFixed(2).split('.')
  let out = prefix + i.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  if (d !== '00') out += '.' + (d[1] === '0' ? d[0] : d)
  if (bn) out = out.replace(/\d/g, (x) => BN_DIGITS[+x])
  return out
}

/**
 * A number that counts to `value` on the UI thread (no React renders while it runs): Reanimated drives the text of a
 * read-only TextInput through animatedProps. Web has no native text prop, so it falls back to a plain Text.
 */
export function AnimatedNumber(props: { value: number; prefix?: string; bn?: boolean; duration?: number; style?: StyleProp<TextStyle>; label?: string }) {
  return Platform.OS === 'web' ? <WebNumber {...props} /> : <NativeNumber {...props} />
}

function NativeNumber({ value, prefix = '', bn, duration = 700, style, label }: { value: number; prefix?: string; bn?: boolean; duration?: number; style?: StyleProp<TextStyle>; label?: string }) {
  const reduced = useReducedMotion()
  const v = useSharedValue(value)
  useEffect(() => {
    v.value = reduced ? value : withTiming(value, { duration, easing: Easing.out(Easing.cubic) })
  }, [value, v, reduced, duration])
  const props = useAnimatedProps(() => ({ text: formatMoney(v.value, prefix, !!bn), defaultValue: formatMoney(v.value, prefix, !!bn) }) as never)
  return <ATextInput editable={false} pointerEvents="none" underlineColorAndroid="transparent" accessibilityLabel={label ?? formatMoney(value, prefix, !!bn)} accessibilityLiveRegion="polite" defaultValue={formatMoney(value, prefix, !!bn)} animatedProps={props} style={[{ padding: 0, margin: 0 }, inputText, style]} />
}

/** web preview only: rAF count-up */
function WebNumber({ value, prefix = '', bn, duration = 700, style }: { value: number; prefix?: string; bn?: boolean; duration?: number; style?: StyleProp<TextStyle> }) {
  const [shown, setShown] = useState(value)
  const from = useRef(value)
  useEffect(() => {
    const start = from.current
    const t0 = Date.now()
    let raf = 0
    const tick = () => {
      const p = Math.min(1, (Date.now() - t0) / duration)
      setShown(start + (value - start) * (1 - Math.pow(1 - p, 3)))
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => {
      cancelAnimationFrame(raf)
      from.current = value
    }
  }, [value, duration])
  return <Txt style={style}>{formatMoney(shown, prefix, !!bn)}</Txt>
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

/**
 * Pill action used in detail footers (copy / share / bookmark). iOS 26: interactive Liquid Glass (the OS animates the
 * press; `active` tints it with the brand colour). Elsewhere: tonal fill. The icon springs when it flips (copied ✓).
 */
export function ActionPill({ glyph, label, onPress, active }: { glyph: Parameters<typeof Glyph>[0]['name']; label: string; onPress: () => void; active?: boolean }) {
  const { c } = useTheme()
  const pop = useSharedValue(1)
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    pop.value = withSequence(withSpring(1.35, spring.bouncy), withSpring(1, spring.bouncy))
  }, [glyph, pop])
  const iconStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }))
  const body = (
    <>
      <Animated.View style={iconStyle}>
        <Glyph name={glyph} size={16} color={active ? c.primary : c.foreground} weight="semibold" />
      </Animated.View>
      <Txt variant="caption" weight="bold" color={active ? c.primary : c.foreground} numberOfLines={1}>
        {label}
      </Txt>
    </>
  )
  return (
    <PressableScale haptics="tap" scaleTo={liquidGlass ? 0.97 : 0.94} accessibilityLabel={label} onPress={onPress} style={{ flex: 1, height: 46, borderRadius: radius.pill }}>
      {liquidGlass ? (
        <Glass interactive tint={active ? c.primary : undefined} pointerEvents="none" style={{ flex: 1, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm }}>
          {body}
        </Glass>
      ) : (
        <View style={{ flex: 1, borderRadius: radius.pill, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: space.sm, backgroundColor: active ? c.accent : c.secondary, borderWidth: 1, borderColor: active ? c.primary : c.border }}>{body}</View>
      )}
    </PressableScale>
  )
}
