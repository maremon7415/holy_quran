import { memo } from 'react'
import { View } from 'react-native'
import Animated, { FadeIn } from 'react-native-reanimated'
import { Txt } from '@/components/ui'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { useI18n } from '@/hooks/use-i18n'
import { DAILY, fmtClock } from '@/features/prayer/use-prayer'
import { REMINDER_NAMES, type DayTimes } from '@shared/lib/prayer/times'
import { parseYmd } from '@shared/lib/places/dates'
import { fmtYmd } from './format'

const Row = memo(function Row({ day, tz, today, head }: { day: DayTimes; tz: string | null; today: boolean; head?: boolean }) {
  const { c } = useTheme()
  const { lang, n, t } = useI18n()
  const ymd = parseYmd(day.date)!
  return (
    <View
      accessible
      accessibilityLabel={`${fmtYmd(ymd, lang, { weekday: 'long', day: 'numeric', month: 'long' })}: ${DAILY.map((k) => `${t(REMINDER_NAMES[k])} ${fmtClock(day.times[k], tz, lang)}`).join(', ')}`}
      style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 9, paddingHorizontal: space.sm, borderRadius: radius.md, backgroundColor: today ? c.accent : day.friday ? c.goldSoft : 'transparent' }}>
      <View style={{ width: 52 }}>
        <Txt variant="caption" weight="bold" tone={today ? 'primary' : 'fg'}>
          {n(ymd.d)}
        </Txt>
        <Txt variant="micro" tone="muted" numberOfLines={1}>
          {fmtYmd(ymd, lang, ymd.d === 1 ? { weekday: 'short', month: 'short' } : { weekday: 'short' })}
        </Txt>
      </View>
      {DAILY.map((k) => (
        <Txt key={k} variant="caption" weight={today ? 'bold' : 'medium'} style={{ flex: 1, textAlign: 'center', fontVariant: ['tabular-nums'], fontSize: 12 }} tone={k === 'sunrise' ? 'muted' : 'fg'}>
          {fmtClock(day.times[k], tz, lang, false)}
        </Txt>
      ))}
    </View>
  )
})

/** Week / month table: one row per day, six time columns (AM/PM suffix dropped to fit — the header shows the prayer). */
export function ScheduleTable({ days, tz, todayKey }: { days: DayTimes[]; tz: string | null; todayKey: string }) {
  const { c, shadow } = useTheme()
  const { t } = useI18n()
  return (
    <Animated.View entering={FadeIn.duration(220)} style={[{ marginHorizontal: gutter, padding: space.sm, borderRadius: radius.xl, borderCurve: 'continuous', backgroundColor: c.card, borderWidth: 1, borderColor: c.border }, shadow(1)]}>
      <View style={{ flexDirection: 'row', paddingHorizontal: space.sm, paddingBottom: space.sm, borderBottomWidth: 1, borderBottomColor: c.border, marginBottom: space.xs }}>
        <View style={{ width: 52 }} />
        {DAILY.map((k) => (
          <Txt key={k} variant="micro" weight="bold" tone="muted" numberOfLines={1} style={{ flex: 1, textAlign: 'center', letterSpacing: 0 }}>
            {t(REMINDER_NAMES[k])}
          </Txt>
        ))}
      </View>
      {days.map((d) => (
        <Row key={d.date} day={d} tz={tz} today={d.date === todayKey} />
      ))}
    </Animated.View>
  )
}
