/* eslint-disable react-hooks/immutability -- Reanimated shared values are written from handlers by design */
import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { Pressable, ScrollView, View, useWindowDimensions } from 'react-native'
import { router } from 'expo-router'
import { LinearGradient } from 'expo-linear-gradient'
import { useKeepAwake } from 'expo-keep-awake'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Circle } from 'react-native-svg'
import Animated, { Easing, FadeIn, FadeInDown, FadeOut, LinearTransition, useAnimatedProps, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withSpring, withTiming } from 'react-native-reanimated'
import { useAppStore } from '@shared/lib/store'
import { GirihPattern, Glass, GlassGroup, PressableScale, Txt, ScreenStatusBar } from '@/components/ui'
import { liquidGlass } from '@/components/ui/glass'
import { GlassIconButton, GlassPill } from '../_shared/glass-controls'
import { useI18n } from '@/hooks/use-i18n'
import { announceCount } from '@/lib/a11y'
import { haptic } from '@/lib/haptics'
import { PRESETS, TARGETS } from '@/features/tasbih/presets'
import { useTasbih } from '@/features/tasbih/use-tasbih'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space, spring } from '@/theme/tokens'

const ACircle = Animated.createAnimatedComponent(Circle)
const GOLD = '#f6dc90'

export function TasbihScreen() {
  useKeepAwake()
  const { c } = useTheme()
  const { t, n, lang } = useI18n()
  const insets = useSafeAreaInsets()
  const { width, height } = useWindowDimensions()
  const T = useTasbih()
  const { preset, step, prog, target, done, multi } = T

  const size = Math.min(width - 56, height * 0.4, 360)
  const R = size / 2 - 14
  const C = 2 * Math.PI * R
  const frac = target > 0 ? Math.min(1, prog.count / target) : (prog.count % 33) / 33

  // arc progress (UI thread spring)
  const arc = useSharedValue(frac)
  useEffect(() => {
    arc.value = withSpring(frac, spring.soft)
  }, [frac, arc])
  const arcProps = useAnimatedProps(() => ({ strokeDashoffset: C * (1 - arc.value) }))

  // tap feedback: ring squish, number pop, expanding ripple, milestone flash
  const squish = useSharedValue(1)
  const pop = useSharedValue(1)
  const ripple = useSharedValue(0)
  const flash = useSharedValue(0)
  const roll = useSharedValue(0)
  const burst = useSharedValue(1)
  const reduced = useReducedMotion()
  const ringStyle = useAnimatedStyle(() => ({ transform: [{ scale: squish.value }] }))
  const numStyle = useAnimatedStyle(() => ({ opacity: 1 - roll.value * 0.35, transform: [{ translateY: roll.value * 10 }, { scale: pop.value }] }))
  const burstStyle = useAnimatedStyle(() => ({ opacity: (1 - burst.value) * 0.7, transform: [{ scale: 0.9 + burst.value * 0.7 }] }))
  const rippleStyle = useAnimatedStyle(() => ({ opacity: (1 - ripple.value) * 0.45, transform: [{ scale: 0.86 + ripple.value * 0.42 }] }))
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value * 0.16 }))

  const onPressIn = () => {
    squish.value = withSpring(0.975, spring.snappy)
    const r = T.tap()
    if (reduced) return
    ripple.value = 0
    ripple.value = withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) })
    // the digit rolls in from below like the website's counter
    roll.value = 1
    roll.value = withSpring(0, spring.snappy)
    if (r === 'tick') pop.value = withSequence(withSpring(1.09, spring.snappy), withSpring(1, spring.soft))
    else {
      pop.value = withSequence(withSpring(1.3, spring.bouncy), withSpring(1, spring.bouncy))
      flash.value = withSequence(withTiming(1, { duration: 120 }), withTiming(0, { duration: 700 }))
      burst.value = 0
      burst.value = withTiming(1, { duration: 900, easing: Easing.out(Easing.cubic) })
    }
  }
  const onPressOut = () => {
    squish.value = withSpring(1, spring.soft)
  }

  // reset needs a confirming second tap
  const [armed, setArmed] = useState(false)
  const armTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => void (armTimer.current && clearTimeout(armTimer.current)), [])
  const onReset = () => {
    if (!armed) {
      setArmed(true)
      haptic.warn()
      armTimer.current = setTimeout(() => setArmed(false), 2600)
      return
    }
    if (armTimer.current) clearTimeout(armTimer.current)
    setArmed(false)
    T.reset()
  }

  const sessions = useAppStore((s) => s.dhikrSessions)
  const stats = useMemo(() => {
    const day = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    const today = day(new Date())
    const week = Array.from({ length: 7 }, (_, i) => {
      const d = new Date()
      d.setDate(d.getDate() - (6 - i))
      return Math.max(0, sessions.find((s) => s.date === day(d))?.total ?? 0)
    })
    return { today: Math.max(0, sessions.find((s) => s.date === today)?.total ?? 0), week }
  }, [sessions])
  const max = Math.max(1, ...stats.week)

  const dots = target > 0 && target <= 40 ? target : 33
  const seenCount = useRef(prog.count)
  useEffect(() => {
    if (seenCount.current === prog.count) return
    seenCount.current = prog.count
    if (prog.count > 0) announceCount(target > 0 ? `${n(prog.count)} / ${n(target)}` : n(prog.count))
  }, [prog.count, target, n])
  const lit = target > 0 ? Math.floor(frac * dots + (prog.count >= target && target > 0 ? 0.0001 : 0)) : prog.count % 33
  const WHITE = 'rgba(255,255,255,'

  return (
    <View style={{ flex: 1, backgroundColor: c.hero[2] }}>
      <ScreenStatusBar over="hero" />
      <LinearGradient colors={c.hero} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ position: 'absolute', inset: 0 }} />
      <GirihPattern color={GOLD} opacity={0.08} size={110} />
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', inset: 0, backgroundColor: GOLD }, flashStyle]} />

      {/* top bar: floating Liquid Glass buttons (iOS 26 merges the pair into one morphing capsule) */}
      <View style={{ paddingTop: insets.top + space.sm, paddingHorizontal: gutter, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <GlassIconButton icon="close" size={40} label={t({ en: 'Close', bn: 'বন্ধ করুন', ar: 'إغلاق' })} onPress={() => router.back()} />
        <Txt variant="subheading" script="display" weight="bold" color="#ffffff" accessibilityRole="header">
          {t({ en: 'Tasbih', bn: 'তাসবিহ', ar: 'التسبيح' })}
        </Txt>
        <GlassGroup spacing={10} style={{ flexDirection: 'row', gap: space.sm }}>
          <GlassIconButton icon="undo" size={40} label={t({ en: 'Undo', bn: 'পূর্বাবস্থা', ar: 'تراجع' })} onPress={T.undo} />
          {armed ? (
            <Animated.View entering={FadeIn.duration(140)} exiting={FadeOut.duration(120)}>
              <PressableScale haptics={false} onPress={onReset} accessibilityLabel={t({ en: 'Confirm reset', bn: 'রিসেট নিশ্চিত করুন', ar: 'تأكيد' })} style={{ height: 40, paddingHorizontal: space.md, borderRadius: 20, backgroundColor: '#f6dc90', alignItems: 'center', justifyContent: 'center' }}>
                <Txt variant="caption" weight="bold" color="#2a2108">
                  {t({ en: 'Reset?', bn: 'রিসেট?', ar: 'تصفير؟' })}
                </Txt>
              </PressableScale>
            </Animated.View>
          ) : (
            <GlassIconButton icon="reset" size={40} label={t({ en: 'Reset counter', bn: 'কাউন্টার রিসেট', ar: 'تصفير' })} onPress={onReset} />
          )}
        </GlassGroup>
      </View>

      {/* presets */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginTop: space.md }} contentContainerStyle={{ paddingHorizontal: gutter, gap: space.sm }}>
        {PRESETS.map((p) => {
          const on = p.id === preset.id
          return on ? (
            <Animated.View key={p.id} layout={LinearTransition.springify().damping(24)}>
              <PressableScale haptics="select" scaleTo={0.94} accessibilityState={{ selected: true }} accessibilityLabel={t(p.name)} onPress={() => T.choosePreset(p.id)} style={{ height: 36, paddingHorizontal: space.md + 2, borderRadius: radius.pill, justifyContent: 'center', backgroundColor: GOLD, borderWidth: 1, borderColor: GOLD }}>
                <Txt variant="caption" weight="bold" color="#2a2108">
                  {t(p.name)}
                </Txt>
              </PressableScale>
            </Animated.View>
          ) : (
            <GlassPill key={p.id} height={36} label={t(p.name)} onPress={() => T.choosePreset(p.id)} accessibilityLabel={t(p.name)} accessibilityState={{ selected: false }} />
          )
        })}
      </ScrollView>

      {/* dhikr text */}
      <View style={{ alignItems: 'center', paddingHorizontal: gutter, marginTop: space.lg, minHeight: 112 }}>
        <Animated.View key={`${preset.id}-${prog.step}`} entering={FadeInDown.springify().damping(22)} style={{ alignItems: 'center' }}>
          <Txt script="ar" style={{ fontFamily: 'Amiri_700Bold', fontSize: 40, lineHeight: 70, color: '#fff7dc', textAlign: 'center', writingDirection: 'rtl' }} accessibilityLabel={step.tr}>
            {step.ar}
          </Txt>
          <Txt variant="callout" weight="semi" color="rgba(255,255,255,0.9)" center>
            {step.tr}
          </Txt>
          <Txt variant="caption" color="rgba(255,255,255,0.65)" center script={lang === 'bn' ? 'bn' : 'en'}>
            {lang === 'bn' ? step.bn : step.en}
          </Txt>
        </Animated.View>
      </View>

      {/* the tap surface: the whole middle of the screen */}
      <Pressable
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        accessibilityRole="button"
        accessibilityLabel={t({ en: `Count. ${prog.count}${target ? ` of ${target}` : ''}. Double tap to count`, bn: `গণনা। ${n(prog.count)}${target ? `/${n(target)}` : ''}`, ar: `عدّ ${prog.count}` })}
        accessibilityHint={t({ en: 'Adds one to the count', bn: 'গণনায় এক যোগ করে', ar: 'يضيف واحدًا' })}
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View pointerEvents="none" style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, ringStyle]}>
          <Animated.View style={[{ position: 'absolute', width: size, height: size, borderRadius: size / 2, borderWidth: 2, borderColor: GOLD }, rippleStyle]} />
          <Animated.View style={[{ position: 'absolute', width: size, height: size, borderRadius: size / 2, borderWidth: 4, borderColor: '#fff7dc' }, burstStyle]} />
          <Svg width={size} height={size} style={{ position: 'absolute' }}>
            <Circle cx={size / 2} cy={size / 2} r={R - 16} fill={`${WHITE}0.07)`} />
            <Circle cx={size / 2} cy={size / 2} r={R} stroke={`${WHITE}0.14)`} strokeWidth={5} fill="none" />
            <ACircle cx={size / 2} cy={size / 2} r={R} stroke={GOLD} strokeWidth={5} fill="none" strokeLinecap="round" strokeDasharray={`${C} ${C}`} animatedProps={arcProps} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
            <Beads size={size} r={R + 11} count={dots} lit={lit} done={done} />
          </Svg>
          <Animated.View style={[{ alignItems: 'center' }, numStyle]}>
            <Txt style={{ fontFamily: lang === 'bn' ? 'HindSiliguri_700Bold' : 'Manrope_800ExtraBold', fontSize: size * 0.27, lineHeight: size * 0.33, color: '#ffffff', fontVariant: ['tabular-nums'], textAlign: 'center' }} accessibilityElementsHidden>
              {n(prog.count)}
            </Txt>
            <Txt variant="caption" weight="bold" color={done ? GOLD : 'rgba(255,255,255,0.7)'}>
              {done ? t({ en: 'Completed — tap to repeat', bn: 'সম্পন্ন — আবার চাপুন', ar: 'تمّ — اضغط للإعادة' }) : target > 0 ? `${t({ en: 'of', bn: 'এর মধ্যে', ar: 'من' })} ${n(target)}` : t({ en: 'Tap anywhere', bn: 'যেকোনো জায়গায় চাপুন', ar: 'اضغط في أي مكان' })}
            </Txt>
          </Animated.View>
        </Animated.View>
        {multi ? (
          <View style={{ flexDirection: 'row', gap: 8, marginTop: space.lg }} accessibilityLabel={`${prog.step + 1}/${preset.steps.length}`}>
            {preset.steps.map((s, i) => (
              <Animated.View key={i} layout={LinearTransition.springify().damping(22)} style={{ width: i === prog.step ? 28 : 8, height: 8, borderRadius: 4, backgroundColor: i <= prog.step ? GOLD : `${WHITE}0.25)` }} />
            ))}
          </View>
        ) : null}
      </Pressable>

      {/* targets + stats */}
      <View style={{ paddingBottom: insets.bottom + space.md, paddingHorizontal: gutter, gap: space.md }}>
        {!multi ? <TargetPicker value={target || 0} onChange={T.setTarget} /> : null}
        <Glass variant="clear" style={[{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', padding: space.md, borderRadius: radius.xl }, !liquidGlass && { backgroundColor: `${WHITE}0.1)`, borderWidth: 1, borderColor: `${WHITE}0.14)` }]}>
          <View>
            <Txt variant="micro" weight="bold" color="rgba(255,255,255,0.65)" style={{ textTransform: 'uppercase', letterSpacing: 1 }}>
              {t({ en: 'Today', bn: 'আজ', ar: 'اليوم' })}
            </Txt>
            <Txt variant="title" weight="heavy" color="#ffffff" style={{ fontVariant: ['tabular-nums'] }}>
              {n(stats.today)}
            </Txt>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, height: 40 }} accessibilityLabel={t({ en: 'Last 7 days', bn: 'গত ৭ দিন', ar: 'آخر 7 أيام' })}>
            {stats.week.map((v, i) => (
              <WeekBar key={i} v={v} max={max} i={i} today={i === 6} />
            ))}
          </View>
        </Glass>
      </View>
    </View>
  )
}

/** One bar of the 7-day chart: grows from the baseline with a staggered spring (transform only). */
const WeekBar = memo(function WeekBar({ v, max, i, today }: { v: number; max: number; i: number; today: boolean }) {
  const h = useSharedValue(0)
  useEffect(() => {
    h.value = withDelay(i * 40, withSpring(Math.max(4, (v / max) * 40) / 40, spring.soft))
  }, [v, max, i, h])
  const a = useAnimatedStyle(() => ({ transform: [{ scaleY: Math.max(0.01, h.value) }] }))
  return <Animated.View style={[{ width: 12, height: 40, borderRadius: 4, backgroundColor: today ? GOLD : 'rgba(255,255,255,0.3)', transformOrigin: 'bottom' }, a]} />
})

/** 33 / 99 / 100 / ∞ on a Liquid Glass capsule with a white thumb that slides under the active value. */
function TargetPicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const { t, n } = useI18n()
  const W = 62
  const idx = Math.max(0, TARGETS.findIndex((x) => x === value))
  const x = useSharedValue(idx * W)
  useEffect(() => {
    x.value = withSpring(idx * W, spring.snappy)
  }, [idx, x])
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }))
  return (
    <View style={{ alignItems: 'center' }}>
      <Glass variant="clear" style={[{ flexDirection: 'row', padding: 4, borderRadius: 24 }, !liquidGlass && { backgroundColor: 'rgba(255,255,255,0.12)' }]}>
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 4, left: 4, width: W, height: 38, borderRadius: 19, backgroundColor: '#ffffff' }, thumb]} />
        {TARGETS.map((v) => {
          const on = v === value
          return (
            <PressableScale key={v} haptics="select" scaleTo={0.94} accessibilityState={{ selected: on }} accessibilityLabel={v ? t({ en: `Target ${v}`, bn: `লক্ষ্য ${n(v)}`, ar: `الهدف ${v}` }) : t({ en: 'No target', bn: 'লক্ষ্য ছাড়া', ar: 'بدون هدف' })} onPress={() => onChange(v)} style={{ width: W, height: 38, alignItems: 'center', justifyContent: 'center' }}>
              <Txt variant="callout" weight="bold" color={on ? '#0b3d30' : '#ffffff'}>
                {v ? n(v) : '∞'}
              </Txt>
            </PressableScale>
          )
        })}
      </Glass>
    </View>
  )
}

/** The "beads" around the ring: lit ones are gold, the next one is brighter. */
const Beads = memo(function Beads({ size, r, count, lit, done }: { size: number; r: number; count: number; lit: number; done: boolean }) {
  const cx = size / 2
  return (
    <>
      {Array.from({ length: count }, (_, i) => {
        const a = (i / count) * Math.PI * 2 - Math.PI / 2
        const on = i < lit || done
        return <Circle key={i} cx={cx + r * Math.cos(a)} cy={cx + r * Math.sin(a)} r={on ? 3.6 : 2.6} fill={on ? '#f6dc90' : 'rgba(255,255,255,0.28)'} />
      })}
    </>
  )
})
