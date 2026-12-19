import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { Pressable, ScrollView, View, useWindowDimensions } from 'react-native'
import { router } from 'expo-router'
import { LinearGradient } from 'expo-linear-gradient'
import { useKeepAwake } from 'expo-keep-awake'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Circle } from 'react-native-svg'
import Animated, { Easing, FadeIn, FadeInDown, FadeOut, useAnimatedProps, useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated'
import { useAppStore } from '@shared/lib/store'
import { GirihPattern, Glyph, PressableScale, Txt } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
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
  const ringStyle = useAnimatedStyle(() => ({ transform: [{ scale: squish.value }] }))
  const numStyle = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }))
  const rippleStyle = useAnimatedStyle(() => ({ opacity: (1 - ripple.value) * 0.45, transform: [{ scale: 0.86 + ripple.value * 0.42 }] }))
  const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value * 0.16 }))

  const onPressIn = () => {
    squish.value = withSpring(0.975, spring.snappy)
    const r = T.tap()
    ripple.value = 0
    ripple.value = withTiming(1, { duration: 520, easing: Easing.out(Easing.cubic) })
    if (r === 'tick') pop.value = withSequence(withSpring(1.09, spring.snappy), withSpring(1, spring.soft))
    else {
      pop.value = withSequence(withSpring(1.3, spring.bouncy), withSpring(1, spring.bouncy))
      flash.value = withSequence(withTiming(1, { duration: 120 }), withTiming(0, { duration: 700 }))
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
  const lit = target > 0 ? Math.floor(frac * dots + (prog.count >= target && target > 0 ? 0.0001 : 0)) : prog.count % 33
  const WHITE = 'rgba(255,255,255,'

  return (
    <View style={{ flex: 1, backgroundColor: c.hero[2] }}>
      <LinearGradient colors={c.hero} start={{ x: 0.2, y: 0 }} end={{ x: 0.8, y: 1 }} style={{ position: 'absolute', inset: 0 }} />
      <GirihPattern color={GOLD} opacity={0.08} size={110} />
      <Animated.View pointerEvents="none" style={[{ position: 'absolute', inset: 0, backgroundColor: GOLD }, flashStyle]} />

      {/* top bar */}
      <View style={{ paddingTop: insets.top + space.sm, paddingHorizontal: gutter, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <GlassButton icon="close" label={t({ en: 'Close', bn: 'বন্ধ করুন', ar: 'إغلاق' })} onPress={() => router.back()} />
        <Txt variant="subheading" script="display" weight="bold" color="#ffffff" accessibilityRole="header">
          {t({ en: 'Tasbih', bn: 'তাসবিহ', ar: 'التسبيح' })}
        </Txt>
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <GlassButton icon="undo" label={t({ en: 'Undo', bn: 'পূর্বাবস্থা', ar: 'تراجع' })} onPress={T.undo} />
          {armed ? (
            <Animated.View entering={FadeIn.duration(140)} exiting={FadeOut.duration(120)}>
              <PressableScale haptics={false} onPress={onReset} accessibilityLabel={t({ en: 'Confirm reset', bn: 'রিসেট নিশ্চিত করুন', ar: 'تأكيد' })} style={{ height: 40, paddingHorizontal: space.md, borderRadius: 20, backgroundColor: '#f6dc90', alignItems: 'center', justifyContent: 'center' }}>
                <Txt variant="caption" weight="bold" color="#2a2108">
                  {t({ en: 'Reset?', bn: 'রিসেট?', ar: 'تصفير؟' })}
                </Txt>
              </PressableScale>
            </Animated.View>
          ) : (
            <GlassButton icon="reset" label={t({ en: 'Reset counter', bn: 'কাউন্টার রিসেট', ar: 'تصفير' })} onPress={onReset} />
          )}
        </View>
      </View>

      {/* presets */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginTop: space.md }} contentContainerStyle={{ paddingHorizontal: gutter, gap: space.sm }}>
        {PRESETS.map((p) => {
          const on = p.id === preset.id
          return (
            <PressableScale key={p.id} haptics="select" scaleTo={0.94} accessibilityState={{ selected: on }} accessibilityLabel={t(p.name)} onPress={() => T.choosePreset(p.id)} style={{ height: 36, paddingHorizontal: space.md + 2, borderRadius: radius.pill, justifyContent: 'center', backgroundColor: on ? GOLD : `${WHITE}0.12)`, borderWidth: 1, borderColor: on ? GOLD : `${WHITE}0.18)` }}>
              <Txt variant="caption" weight="bold" color={on ? '#2a2108' : '#ffffff'}>
                {t(p.name)}
              </Txt>
            </PressableScale>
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
              <View key={i} style={{ width: i === prog.step ? 28 : 8, height: 8, borderRadius: 4, backgroundColor: i <= prog.step ? GOLD : `${WHITE}0.25)` }} />
            ))}
          </View>
        ) : null}
      </Pressable>

      {/* targets + stats */}
      <View style={{ paddingBottom: insets.bottom + space.md, paddingHorizontal: gutter, gap: space.md }}>
        {!multi ? (
          <View style={{ flexDirection: 'row', justifyContent: 'center', gap: space.sm }}>
            {TARGETS.map((x) => {
              const on = x === (target || 0)
              return (
                <PressableScale key={x} haptics={false} scaleTo={0.92} accessibilityState={{ selected: on }} accessibilityLabel={x ? t({ en: `Target ${x}`, bn: `লক্ষ্য ${n(x)}`, ar: `الهدف ${x}` }) : t({ en: 'No target', bn: 'লক্ষ্য ছাড়া', ar: 'بدون هدف' })} onPress={() => T.setTarget(x)} style={{ minWidth: 58, height: 38, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.md, backgroundColor: on ? '#ffffff' : `${WHITE}0.12)` }}>
                  <Txt variant="callout" weight="bold" color={on ? '#0b3d30' : '#ffffff'}>
                    {x ? n(x) : '∞'}
                  </Txt>
                </PressableScale>
              )
            })}
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', padding: space.md, borderRadius: radius.xl, backgroundColor: `${WHITE}0.1)`, borderWidth: 1, borderColor: `${WHITE}0.14)` }}>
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
              <View key={i} style={{ width: 12, height: Math.max(4, (v / max) * 40), borderRadius: 4, backgroundColor: i === 6 ? GOLD : `${WHITE}0.3)` }} />
            ))}
          </View>
        </View>
      </View>
    </View>
  )
}

const GlassButton = memo(function GlassButton({ icon, label, onPress }: { icon: Parameters<typeof Glyph>[0]['name']; label: string; onPress: () => void }) {
  return (
    <PressableScale onPress={onPress} accessibilityLabel={label} scaleTo={0.88} hitSlop={6} style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.14)' }}>
      <Glyph name={icon} size={16} color="#ffffff" weight="bold" />
    </PressableScale>
  )
})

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
