import { useMemo, useState } from 'react'
import { Platform, View } from 'react-native'
import Animated, { Extrapolation, FadeIn, interpolate, useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue } from 'react-native-reanimated'
import { useAppStore } from '@shared/lib/store'
import { Segmented } from '../_shared/segmented'
import { Skeleton } from '@/components/ui'
import { useTheme } from '@/theme/theme'
import { gutter, space } from '@/theme/tokens'
import { useI18n } from '@/hooks/use-i18n'
import { useNow } from '@/hooks/use-now'
import { usePrayerTimeline, useScheduleRange, todayYmd, nextPrayer } from '@/features/prayer/use-prayer'
import { useReminders } from '@/features/prayer/use-reminders'
import { isRamadan } from '@/features/prayer/ramadan'
import { PrayerHero } from './prayer-hero'
import { TodayList } from './today-list'
import { ScheduleTable } from './schedule-table'
import { RamadanCard } from './ramadan-card'
import { NotifyCard } from './notify-card'
import { LiveCountdownCard } from './live-countdown-card'
import { LinkCards } from './link-cards'
import { SunArc } from './sun-arc'
import { LocationOnboarding } from './location-onboarding'
import { useTabBarInset } from '@/hooks/use-tab-bar-inset'

type Tab = 'today' | 'week' | 'month'

function TableTab({ days, tz, todayKey }: { days: number; tz: string | null; todayKey: string }) {
  const range = useScheduleRange(days)
  if (!range) return <Skeleton h={320} r={24} style={{ marginHorizontal: gutter }} />
  return <ScheduleTable days={range} tz={tz} todayKey={todayKey} />
}

export function PrayerScreen() {
  const tabInset = useTabBarInset(140)
  const { t } = useI18n()
  const { c } = useTheme()
  const { latitude, city } = useAppStore((s) => s.location)
  const tl = usePrayerTimeline(2)
  const now = useNow(20_000)
  const { reminders, toggle } = useReminders()
  const [tab, setTab] = useState<Tab>('today')
  const reduced = useReducedMotion()
  const y = useSharedValue(0)
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y
  })
  // pull-down stretch: the hero grows from its top edge and the content below drifts with the finger
  const stretch = useAnimatedStyle(() => ({
    transformOrigin: 'top',
    transform: reduced ? [] : [{ scale: interpolate(y.value, [-240, 0], [1.28, 1], Extrapolation.CLAMP) }],
  }))
  const options = useMemo(
    () => [
      { value: 'today' as const, label: t({ en: 'Today', bn: 'আজ', ar: 'اليوم' }) },
      { value: 'week' as const, label: t({ en: 'Week', bn: 'সপ্তাহ', ar: 'الأسبوع' }) },
      { value: 'month' as const, label: t({ en: 'Month', bn: 'মাস', ar: 'الشهر' }) },
    ],
    [t],
  )

  if (latitude == null || !tl) return <LocationOnboarding />

  const ramadan = isRamadan(todayYmd(now, tl.tz))
  return (
    <Animated.ScrollView style={{ flex: 1, backgroundColor: c.background }} contentInsetAdjustmentBehavior="never" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: tabInset }} onScroll={onScroll} scrollEventThrottle={16} stickyHeaderIndices={[ramadan ? 3 : 2]}>
      <Animated.View style={stretch}>
        <PrayerHero days={tl.days} tz={tl.tz} city={city} />
      </Animated.View>
      {/* one child, so the sticky index below stays put */}
      <>
        <NotifyCard />
        <LiveCountdownCard days={tl.days} tz={tl.tz} />
      </>
      {ramadan ? <RamadanCard day={tl.today} tz={tl.tz} now={now} /> : null}
      {/* sticky: the control stays reachable while the schedule scrolls under it (native SwiftUI glass on iOS) */}
      <View style={{ paddingHorizontal: gutter, paddingTop: space.md, paddingBottom: space.md, marginTop: space.md, backgroundColor: Platform.OS === 'ios' ? 'transparent' : c.background }}>
        <Segmented value={tab} options={options} onChange={setTab} />
      </View>
      <Animated.View key={tab} entering={FadeIn.duration(200)}>
        {tab === 'today' ? <SunArc day={tl.today} now={now} nextKey={nextPrayer(tl.days, now)?.key ?? null} /> : null}
        {tab === 'today' ? <TodayList day={tl.today} tz={tl.tz} now={now} reminders={reminders} onToggle={toggle} /> : null}
        {tab === 'week' ? <TableTab days={7} tz={tl.tz} todayKey={tl.today.date} /> : null}
        {tab === 'month' ? <TableTab days={30} tz={tl.tz} todayKey={tl.today.date} /> : null}
      </Animated.View>
      <LinkCards />
    </Animated.ScrollView>
  )
}

