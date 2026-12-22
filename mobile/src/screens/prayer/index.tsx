import { useMemo, useState } from 'react'
import { Platform, View } from 'react-native'
import Animated, { FadeIn, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useAppStore } from '@shared/lib/store'
import { Segmented } from '../_shared/segmented'
import { WorshipTodayCard } from '../worship/today-card'
import { Skeleton, TopEdge } from '@/components/ui'
import { useTheme } from '@/theme/theme'
import { gutter, space } from '@/theme/tokens'
import { useI18n } from '@/hooks/use-i18n'
import { useCityName } from '@/hooks/use-city-name'
import { useNow } from '@/hooks/use-now'
import { usePrayerTimeline, useScheduleRange, todayYmd, nextPrayer } from '@/features/prayer/use-prayer'
import { useReminders } from '@/features/prayer/use-reminders'
import { useMoonShift } from '@shared/lib/stores/moon'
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
  const latitude = useAppStore((s) => s.location.latitude)
  const city = useCityName()
  const insets = useSafeAreaInsets()
  const [heroH, setHeroH] = useState(0)
  const tl = usePrayerTimeline(2)
  const now = useNow(20_000)
  const shift = useMoonShift()
  const { reminders, toggle } = useReminders()
  const [tab, setTab] = useState<Tab>('today')
  const y = useSharedValue(0)
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y
  })
  // The Today / Week / Month control pins right under the status bar. `stickyHeaderIndices` would pin it to the top of
  // the scroll view, which on this header-less screen is behind the clock.
  const tabsY = useSharedValue(Number.MAX_SAFE_INTEGER)
  const pin = useAnimatedStyle(() => ({ transform: [{ translateY: Math.max(0, y.value + insets.top - tabsY.value) }] }))
  const pinnedFill = useAnimatedStyle(() => ({ opacity: y.value + insets.top > tabsY.value ? 1 : 0 }))
  const options = useMemo(
    () => [
      { value: 'today' as const, label: t({ en: 'Today', bn: 'আজ', ar: 'اليوم' }) },
      { value: 'week' as const, label: t({ en: 'Week', bn: 'সপ্তাহ', ar: 'الأسبوع' }) },
      { value: 'month' as const, label: t({ en: 'Month', bn: 'মাস', ar: 'الشهر' }) },
    ],
    [t],
  )

  if (latitude == null || !tl) return <LocationOnboarding />

  const ramadan = isRamadan(todayYmd(now, tl.tz), shift)
  return (
    <>
    <Animated.ScrollView style={{ flex: 1, backgroundColor: c.background }} contentInsetAdjustmentBehavior="never" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: tabInset }} onScroll={onScroll} scrollEventThrottle={16}>
      <View onLayout={(e) => setHeroH(e.nativeEvent.layout.height)}>
        <PrayerHero days={tl.days} tz={tl.tz} city={city} scrollY={y} />
      </View>
      <NotifyCard />
      <LiveCountdownCard days={tl.days} tz={tl.tz} />
      {ramadan ? <RamadanCard day={tl.today} tz={tl.tz} now={now} /> : null}
      {/* pinned: the control stays reachable while the schedule scrolls under it (native SwiftUI glass on iOS) */}
      <Animated.View onLayout={(e) => tabsY.set(e.nativeEvent.layout.y)} style={[{ paddingHorizontal: gutter, paddingTop: space.md, paddingBottom: space.md, marginTop: space.md, zIndex: 2 }, pin]}>
        {Platform.OS === 'ios' ? null : <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: -insets.top, left: 0, right: 0, bottom: 0, backgroundColor: c.background }, pinnedFill]} />}
        <Segmented value={tab} options={options} onChange={setTab} />
      </Animated.View>
      <Animated.View key={tab} entering={FadeIn.duration(200)}>
        {tab === 'today' ? <SunArc day={tl.today} now={now} nextKey={nextPrayer(tl.days, now)?.key ?? null} /> : null}
        {tab === 'today' ? <TodayList day={tl.today} tz={tl.tz} now={now} reminders={reminders} onToggle={toggle} /> : null}
        {tab === 'today' ? <View style={{ marginTop: space.xl }}><WorshipTodayCard plain /></View> : null}
        {tab === 'week' ? <TableTab days={7} tz={tl.tz} todayKey={tl.today.date} /> : null}
        {tab === 'month' ? <TableTab days={30} tz={tl.tz} todayKey={tl.today.date} /> : null}
      </Animated.View>
      <LinkCards />
    </Animated.ScrollView>
    <TopEdge scrollY={y} hero={heroH} />
    </>
  )
}

