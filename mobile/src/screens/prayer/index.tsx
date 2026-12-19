import { useMemo, useState } from 'react'
import { View } from 'react-native'
import Animated, { FadeIn } from 'react-native-reanimated'
import { useAppStore } from '@shared/lib/store'
import { Segmented } from '@/components/segmented'
import { Skeleton } from '@/components/ui'
import { useTheme } from '@/theme/theme'
import { gutter, space } from '@/theme/tokens'
import { useI18n } from '@/hooks/use-i18n'
import { useNow } from '@/hooks/use-now'
import { usePrayerTimeline, useScheduleRange, todayYmd } from '@/features/prayer/use-prayer'
import { useReminders } from '@/features/prayer/use-reminders'
import { isRamadan } from '@/features/prayer/ramadan'
import { PrayerHero } from './prayer-hero'
import { TodayList } from './today-list'
import { ScheduleTable } from './schedule-table'
import { RamadanCard } from './ramadan-card'
import { NotifyCard } from './notify-card'
import { LinkCards } from './link-cards'
import { LocationOnboarding } from './location-onboarding'

type Tab = 'today' | 'week' | 'month'

function TableTab({ days, tz, todayKey }: { days: number; tz: string | null; todayKey: string }) {
  const range = useScheduleRange(days)
  if (!range) return <Skeleton h={320} r={24} style={{ marginHorizontal: gutter }} />
  return <ScheduleTable days={range} tz={tz} todayKey={todayKey} />
}

export function PrayerScreen() {
  const { t } = useI18n()
  const { c } = useTheme()
  const { latitude, city } = useAppStore((s) => s.location)
  const tl = usePrayerTimeline(2)
  const now = useNow(20_000)
  const { reminders, toggle } = useReminders()
  const [tab, setTab] = useState<Tab>('today')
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
    <Animated.ScrollView style={{ flex: 1, backgroundColor: c.background }} contentInsetAdjustmentBehavior="never" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 140 }}>
      <PrayerHero days={tl.days} tz={tl.tz} city={city} />
      <NotifyCard />
      {ramadan ? <RamadanCard day={tl.today} tz={tl.tz} now={now} /> : null}
      <View style={{ paddingHorizontal: gutter, marginTop: space.xl, marginBottom: space.md }}>
        <Segmented value={tab} options={options} onChange={setTab} />
      </View>
      <Animated.View key={tab} entering={FadeIn.duration(200)}>
        {tab === 'today' ? <TodayList day={tl.today} tz={tl.tz} now={now} reminders={reminders} onToggle={toggle} /> : null}
        {tab === 'week' ? <TableTab days={7} tz={tl.tz} todayKey={tl.today.date} /> : null}
        {tab === 'month' ? <TableTab days={30} tz={tl.tz} todayKey={tl.today.date} /> : null}
      </Animated.View>
      <LinkCards />
    </Animated.ScrollView>
  )
}

