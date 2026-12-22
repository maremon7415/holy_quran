import { useCallback } from 'react'
import { View } from 'react-native'
import Svg, { Circle } from 'react-native-svg'
import { LinearGradient } from 'expo-linear-gradient'
import { useFocusEffect, router } from 'expo-router'
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated'
import { useAppStore } from '@shared/lib/store'
import { GirihPattern, Glass, Icon, PressableScale, Txt } from '@/components/ui'
import { GlassGroup } from '@/components/ui/glass'
import { GlassIconButton, heroFill, useCountUp } from '../_shared/glass-controls'
import { useI18n } from '@/hooks/use-i18n'
import { useNarrow } from '@/hooks/use-narrow'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { haptic } from '@/lib/haptics'
import { GoalRing } from './goal-ring'

const GOLD = '#f6dc90'

function Flame({ streak }: { streak: number }) {
  const reduced = useReducedMotion()
  const b = useSharedValue(0)
  // loops only while the screen is focused: tabs stay mounted behind other screens
  useFocusEffect(
    useCallback(() => {
      if (streak <= 0 || reduced) return
      b.set(0) // withRepeat rewinds to where it started
      b.set(withRepeat(withSequence(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) }), withTiming(0, { duration: 1100, easing: Easing.inOut(Easing.quad) })), -1, false))
      return () => cancelAnimation(b)
    }, [streak, reduced, b]),
  )
  const flame = useAnimatedStyle(() => ({ transform: [{ scale: 1 + b.value * 0.09 }, { translateY: -b.value * 1.5 }] }))
  const glow = useAnimatedStyle(() => ({ opacity: 0.25 + b.value * 0.35, transform: [{ scale: 0.9 + b.value * 0.25 }] }))
  return (
    <View style={{ width: 76, height: 76, alignItems: 'center', justifyContent: 'center' }}>
      {streak > 0 ? (
        <Animated.View style={[{ position: 'absolute' }, glow]}>
          <Svg width={76} height={76}>
            <Circle cx={38} cy={38} r={38} fill={GOLD} fillOpacity={0.1} />
            <Circle cx={38} cy={38} r={30} fill={GOLD} fillOpacity={0.14} />
            <Circle cx={38} cy={38} r={22} fill={GOLD} fillOpacity={0.2} />
          </Svg>
        </Animated.View>
      ) : null}
      <Animated.View style={[flame, { opacity: streak > 0 ? 1 : 0.4 }]}>
        <Icon name="streak" size={56} />
      </Animated.View>
    </View>
  )
}

export function JourneyHero({ today, goal, streak, longest }: { today: number; goal: number; streak: number; longest: number }) {
  const { c } = useTheme()
  const { t, n } = useI18n()
  const narrow = useNarrow()
  const setGoal = useAppStore((s) => s.setDailyGoal)
  const shownToday = useCountUp(today)
  const shownStreak = useCountUp(streak, 260)
  const pct = Math.min(1, today / Math.max(1, goal))
  const reached = today >= goal
  const step = (d: 1 | -1) => {
    haptic.select()
    setGoal(Math.max(1, Math.min(500, goal + d * (goal >= 20 ? 5 : 1))))
  }
  return (
    <View style={{ marginHorizontal: gutter, borderRadius: radius.xxl, overflow: 'hidden', borderCurve: 'continuous' }}>
      <LinearGradient colors={c.hero} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={{ position: 'absolute', inset: 0 }} />
      <GirihPattern color={GOLD} opacity={0.13} size={96} />
      <View style={{ padding: space.xl, gap: space.lg }}>
        <View style={{ flexDirection: narrow ? 'column' : 'row', alignItems: 'center', gap: space.lg }}>
          <GoalRing pct={pct} track="rgba(255,255,255,0.16)" from={GOLD} to="#ffffff">
            <View accessible accessibilityLabel={t({ en: `${today} of ${goal} verses today`, bn: `আজ ${n(goal)} এর মধ্যে ${n(today)} আয়াত`, ar: `${today} من ${goal} آية اليوم` })} style={{ alignItems: 'center' }}>
              <Txt variant="title" script="display" weight="bold" color="#ffffff" style={{ fontVariant: ['tabular-nums'] }}>
                {n(shownToday)}
              </Txt>
              <Txt variant="micro" color="rgba(255,255,255,0.75)">
                / {n(goal)} {t({ en: 'VERSES', bn: 'আয়াত', ar: 'آية' })}
              </Txt>
            </View>
          </GoalRing>
          <View style={narrow ? { alignItems: 'center' } : { flex: 1 }}>
            <Txt variant="caption" weight="bold" color={GOLD} style={{ textTransform: 'uppercase', letterSpacing: 1.2 }}>
              {t({ en: "Today's goal", bn: 'আজকের লক্ষ্য', ar: 'هدف اليوم' })}
            </Txt>
            <Txt variant="callout" color="#ffffff" style={{ marginTop: 2 }}>
              {reached ? t({ en: 'Goal reached, mā shāʾ Allāh!', bn: 'লক্ষ্য পূরণ, মাশাআল্লাহ!', ar: 'تحقق الهدف، ما شاء الله!' }) : t({ en: `${goal - today} more to go`, bn: `আরও ${n(goal - today)}টি বাকি`, ar: `بقي ${n(goal - today)}` })}
            </Txt>
            <GlassGroup spacing={8} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.md }}>
              <GlassIconButton icon="minus" size={34} label={t({ en: 'Decrease goal', bn: 'লক্ষ্য কমান', ar: 'إنقاص الهدف' })} haptics={false} onPress={() => step(-1)} />
              <Txt variant="subheading" weight="bold" color="#ffffff" style={{ minWidth: 30, textAlign: 'center', fontVariant: ['tabular-nums'] }}>
                {n(goal)}
              </Txt>
              <GlassIconButton icon="plus" size={34} label={t({ en: 'Increase goal', bn: 'লক্ষ্য বাড়ান', ar: 'زيادة الهدف' })} haptics={false} onPress={() => step(1)} />
            </GlassGroup>
          </View>
        </View>
        <Glass variant="clear" style={{ flexDirection: 'row', flexWrap: narrow ? 'wrap' : 'nowrap', rowGap: space.sm, alignItems: 'center', backgroundColor: heroFill(0.1), borderRadius: radius.xl, padding: space.md, borderCurve: 'continuous' }}>
          <Flame streak={streak} />
          <View style={{ flex: 1, marginStart: space.sm }}>
            <Txt variant="title" script="display" weight="bold" color="#ffffff" style={{ fontVariant: ['tabular-nums'] }}>
              {n(shownStreak)} <Txt variant="callout" color="rgba(255,255,255,0.8)">{t({ en: 'day streak', bn: 'দিনের ধারা', ar: 'أيام متتالية' })}</Txt>
            </Txt>
            <Txt variant="caption" color="rgba(255,255,255,0.7)">
              {streak > 0 ? t({ en: `Best ${longest} days`, bn: `সর্বোচ্চ ${n(longest)} দিন`, ar: `الأفضل ${n(longest)} يومًا` }) : t({ en: 'Read one verse to light the flame', bn: 'শিখা জ্বালাতে একটি আয়াত পড়ুন', ar: 'اقرأ آية لتشعل الشعلة' })}
            </Txt>
          </View>
          <PressableScale onPress={() => router.navigate('/quran')} accessibilityLabel={t({ en: 'Continue reading', bn: 'পড়া চালিয়ে যান', ar: 'تابع القراءة' })} style={{ backgroundColor: GOLD, borderRadius: radius.pill, paddingHorizontal: space.lg, height: 44, justifyContent: 'center', alignItems: 'center', width: narrow ? '100%' : undefined }}>
            <Txt variant="caption" weight="bold" color="#2a2108">
              {t({ en: 'Read', bn: 'পড়ুন', ar: 'اقرأ' })}
            </Txt>
          </PressableScale>
        </Glass>
      </View>
    </View>
  )
}
