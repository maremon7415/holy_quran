import { useEffect } from 'react'
import { View } from 'react-native'
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated'
import { useAppStore } from '@shared/lib/store'
import { Card, PressableScale, Txt } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { haptic } from '@/lib/haptics'
import { useTheme } from '@/theme/theme'
import { ease, gutter, radius, space } from '@/theme/tokens'
import type { WeekSummary } from '@/features/journey/stats'

const CHART_H = 96
const WEEKDAYS = {
  en: ['S', 'M', 'T', 'W', 'T', 'F', 'S'],
  bn: ['র', 'সো', 'ম', 'বু', 'বৃ', 'শু', 'শ'],
  ar: ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'],
}
const PRESETS = [5, 10, 20, 50]

function Bar({ h, color, i, label, today, tint }: { h: number; color: string; i: number; label: string; today: boolean; tint: string }) {
  const reduced = useReducedMotion()
  const p = useSharedValue(reduced ? h : 0)
  useEffect(() => {
    p.value = reduced ? h : withDelay(80 + i * 40, withTiming(h, { duration: 380, easing: ease }))
  }, [h, i, p, reduced])
  const style = useAnimatedStyle(() => ({ height: Math.max(4, p.value * CHART_H) }))
  const { c } = useTheme()
  return (
    <View style={{ flex: 1, alignItems: 'center', gap: space.xs }}>
      <View style={{ height: CHART_H, justifyContent: 'flex-end', width: '100%', alignItems: 'center' }}>
        <Animated.View style={[{ width: '62%', maxWidth: 28, borderRadius: radius.sm / 2, backgroundColor: h > 0 ? color : tint, borderCurve: 'continuous' }, style]} />
      </View>
      <Txt variant="micro" weight={today ? 'bold' : 'regular'} color={today ? c.foreground : c.mutedForeground}>
        {label}
      </Txt>
    </View>
  )
}

/** Last 7 days as a bar chart against the daily goal, with a goal line, a short summary and goal presets. */
export function WeekCard({ week, goal, graceUsed }: { week: WeekSummary; goal: number; graceUsed: boolean }) {
  const { c } = useTheme()
  const { t, n, lang } = useI18n()
  const setGoal = useAppStore((s) => s.setDailyGoal)
  const labels = WEEKDAYS[lang] ?? WEEKDAYS.en
  const goalY = (goal / week.max) * CHART_H
  const presets = PRESETS.includes(goal) ? PRESETS : [...PRESETS, goal].sort((a, b) => a - b)
  return (
    <Card style={{ marginHorizontal: gutter }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <Txt variant="title" script="display" weight="bold" style={{ fontVariant: ['tabular-nums'] }}>
          {n(week.total)}
          <Txt variant="callout" tone="muted"> {t({ en: 'ayahs this week', bn: 'আয়াত এই সপ্তাহে', ar: 'آية هذا الأسبوع' })}</Txt>
        </Txt>
      </View>
      <Txt variant="caption" tone="muted" style={{ marginTop: 2 }}>
        {t({
          en: `${week.goalDays} of 7 days at goal · ${week.activeDays} active · avg ${week.average}/day`,
          bn: `৭ দিনের মধ্যে ${n(week.goalDays)} দিন লক্ষ্য পূরণ · ${n(week.activeDays)} দিন সক্রিয় · গড় ${n(week.average)}/দিন`,
          ar: `${n(week.goalDays)} من 7 أيام حققت الهدف · ${n(week.activeDays)} نشطة · المتوسط ${n(week.average)}/يوم`,
        })}
      </Txt>
      <View style={{ marginTop: space.lg }} accessible accessibilityLabel={t({ en: `Last 7 days: ${week.days.map((d) => d.n).join(', ')} ayahs`, bn: `গত ৭ দিন: ${week.days.map((d) => n(d.n)).join(', ')} আয়াত`, ar: `آخر 7 أيام: ${week.days.map((d) => n(d.n)).join('، ')} آية` })}>
        <View>
          <View pointerEvents="none" style={{ position: 'absolute', start: 0, end: 0, bottom: 18 + goalY, height: 1, backgroundColor: c.gold, opacity: 0.55 }} />
          <View style={{ flexDirection: 'row', gap: space.xs }}>
            {week.days.map((d, i) => (
              <Bar key={d.date} i={i} h={d.n / week.max} color={d.met ? c.primary : c.accent} tint={c.muted} today={d.today} label={labels[d.weekday]} />
            ))}
          </View>
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: space.sm, marginTop: space.lg }}>
        <Txt variant="caption" tone="muted">
          {t({ en: 'Daily goal', bn: 'দৈনিক লক্ষ্য', ar: 'الهدف اليومي' })}
        </Txt>
        {presets.map((p) => {
          const on = p === goal
          return (
            <PressableScale
              key={p}
              onPress={() => {
                haptic.select()
                setGoal(p)
              }}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              accessibilityLabel={t({ en: `Set daily goal to ${p} ayahs`, bn: `দৈনিক লক্ষ্য ${n(p)} আয়াত করুন`, ar: `اجعل الهدف اليومي ${n(p)} آية` })}
              style={{ minWidth: 44, height: 34, paddingHorizontal: space.md, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.primary : c.muted }}
            >
              <Txt variant="caption" weight="bold" color={on ? c.primaryForeground : c.foreground} style={{ fontVariant: ['tabular-nums'] }}>
                {n(p)}
              </Txt>
            </PressableScale>
          )
        })}
      </View>
      <Txt variant="micro" tone="muted" style={{ marginTop: space.md }}>
        {graceUsed
          ? t({ en: 'A grace day kept your streak this week. One missed day is forgiven every 7 days.', bn: 'এই সপ্তাহে একটি ছাড়ের দিন আপনার ধারা বাঁচিয়েছে। প্রতি ৭ দিনে একটি মিস করা দিন মাফ।', ar: 'يوم سماح حافظ على مواظبتك هذا الأسبوع. يُغفر يوم واحد كل 7 أيام.' })
          : t({ en: 'One missed day is forgiven every 7 days, so a single slip never ends your streak.', bn: 'প্রতি ৭ দিনে একটি মিস করা দিন মাফ, তাই একদিনের ভুলে ধারা ভাঙে না।', ar: 'يُغفر يوم واحد كل 7 أيام، فلا تنقطع مواظبتك بزلة واحدة.' })}
      </Txt>
    </Card>
  )
}
