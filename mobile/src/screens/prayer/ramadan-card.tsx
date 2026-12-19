import { View } from 'react-native'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { Icon, Txt } from '@/components/ui'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { useI18n } from '@/hooks/use-i18n'
import { fmtClock } from '@/features/prayer/use-prayer'
import type { DayTimes } from '@shared/lib/prayer/times'

/** Sehri ends at Fajr, Iftar is at Maghrib — shown only in Ramadan. */
export function RamadanCard({ day, tz, now }: { day: DayTimes; tz: string | null; now: number }) {
  const { c } = useTheme()
  const { t, lang } = useI18n()
  const cell = (label: string, at: number, done: boolean) => (
    <View style={{ flex: 1, opacity: done ? 0.55 : 1 }}>
      <Txt variant="micro" weight="bold" tone="gold" style={{ textTransform: lang === 'en' ? 'uppercase' : 'none' }}>
        {label}
      </Txt>
      <Txt variant="heading" weight="bold" style={{ fontVariant: ['tabular-nums'], marginTop: 2 }}>
        {fmtClock(at, tz, lang)}
      </Txt>
    </View>
  )
  return (
    <Animated.View entering={FadeInDown.springify().damping(22)} style={{ marginHorizontal: gutter, marginTop: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, borderRadius: radius.xl, borderCurve: 'continuous', backgroundColor: c.goldSoft }} accessible accessibilityLabel={`${t({ en: 'Sehri ends', bn: 'সেহরির শেষ', ar: 'نهاية السحور' })} ${fmtClock(day.times.fajr, tz, lang)}, ${t({ en: 'Iftar', bn: 'ইফতার', ar: 'الإفطار' })} ${fmtClock(day.times.maghrib, tz, lang)}`}>
      <Icon name="crescent" size={40} />
      {cell(t({ en: 'Sehri ends', bn: 'সেহরির শেষ', ar: 'نهاية السحور' }), day.times.fajr, now > day.times.fajr)}
      <View style={{ width: 1, alignSelf: 'stretch', backgroundColor: c.border }} />
      {cell(t({ en: 'Iftar', bn: 'ইফতার', ar: 'الإفطار' }), day.times.maghrib, now > day.times.maghrib)}
    </Animated.View>
  )
}
