import { View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { GirihPattern, Glyph, IconButton, PressableScale, Txt } from '@/components/ui'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { useI18n } from '@/hooks/use-i18n'
import { useNow } from '@/hooks/use-now'
import { fmtClock, fmtCountdown, nextPrayer, todayYmd } from '@/features/prayer/use-prayer'
import { REMINDER_NAMES, type DayTimes } from '@shared/lib/prayer/times'
import { hijriOf } from '@shared/lib/places/hijri'
import { fmtHijriShort, fmtYmd } from './format'
import { PrayerArc } from './prayer-arc'

const GOLD = '#f6dc90'

/** ticking part isolated so only the ring + countdown re-render each second */
function LiveArc({ days, tz }: { days: DayTimes[]; tz: string | null }) {
  const { t, lang, n } = useI18n()
  const now = useNow(1000)
  const next = nextPrayer(days, now)
  if (!next) return <View style={{ width: 244, height: 244 }} />
  const left = next.at - now
  const name = REMINDER_NAMES[next.key]
  const soon = left < 15 * 60_000
  return (
    <PrayerArc progress={next.progress}>
      <Txt variant="caption" weight="bold" color="rgba(255,255,255,0.78)" style={{ textTransform: lang === 'en' ? 'uppercase' : 'none', letterSpacing: lang === 'en' ? 1.4 : 0 }}>
        {t({ en: 'Next prayer', bn: 'পরবর্তী নামাজ', ar: 'الصلاة القادمة' })}
      </Txt>
      <Txt variant="title" script="display" weight="bold" color="#ffffff" accessibilityRole="header" style={{ marginTop: 2 }}>
        {t(name)}
      </Txt>
      <Txt
        weight="bold"
        color={soon ? GOLD : '#ffffff'}
        accessibilityLabel={t({ en: 'Time left', bn: 'বাকি সময়', ar: 'الوقت المتبقي' })}
        style={{ fontSize: 40, lineHeight: 48, letterSpacing: -1, fontVariant: ['tabular-nums'], marginTop: 2 }}>
        {n(fmtCountdown(left))}
      </Txt>
      <Txt variant="callout" weight="semi" color="rgba(255,255,255,0.82)" style={{ fontVariant: ['tabular-nums'] }}>
        {fmtClock(next.at, tz, lang)}
      </Txt>
    </PrayerArc>
  )
}

export function PrayerHero({ days, tz, city }: { days: DayTimes[]; tz: string | null; city: string | null }) {
  const { c } = useTheme()
  const { t, lang, n } = useI18n()
  const insets = useSafeAreaInsets()
  const now = useNow(60_000)
  const y = todayYmd(now, tz)
  const hijri = hijriOf(y)
  const greg = fmtYmd(y, lang, { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <View style={{ overflow: 'hidden', borderBottomLeftRadius: radius.xxl, borderBottomRightRadius: radius.xxl, borderCurve: 'continuous' }}>
      <LinearGradient colors={c.hero} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={{ position: 'absolute', inset: 0 }} />
      <GirihPattern color={GOLD} opacity={0.13} size={96} />
      <View style={{ paddingTop: insets.top + space.lg, paddingHorizontal: gutter, paddingBottom: space.xxl }}>
        <Animated.View entering={FadeInDown.springify().damping(22)} style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: space.md }}>
          <View style={{ flex: 1 }}>
            <Txt variant="heading" script="display" weight="bold" color="#ffffff" accessibilityRole="header">
              {fmtHijriShort(hijri, lang, n)}
            </Txt>
            <Txt variant="callout" color="rgba(255,255,255,0.78)" style={{ marginTop: 2 }}>
              {greg}
            </Txt>
          </View>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <IconButton icon="compass" label={t({ en: 'Qibla compass', bn: 'কিবলা কম্পাস', ar: 'بوصلة القبلة' })} onPress={() => router.push('/qibla')} size={42} style={{ backgroundColor: 'rgba(255,255,255,0.14)' }} iconSize={19} tone="clear" />
            <IconButton icon="settings" label={t({ en: 'Prayer settings', bn: 'নামাজ সেটিংস', ar: 'إعدادات الصلاة' })} onPress={() => router.push('/prayer/settings')} size={42} style={{ backgroundColor: 'rgba(255,255,255,0.14)' }} iconSize={19} tone="clear" />
          </View>
        </Animated.View>

        <PressableScale onPress={() => router.push('/prayer/city')} haptics="select" accessibilityLabel={t({ en: 'Change location', bn: 'লোকেশন পরিবর্তন', ar: 'تغيير الموقع' })} style={{ alignSelf: 'flex-start', marginTop: space.md, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: space.md, height: 32, borderRadius: radius.pill, backgroundColor: 'rgba(255,255,255,0.14)' }}>
          <Glyph name="mappin" size={13} color={GOLD} weight="semibold" />
          <Txt variant="caption" weight="bold" color="#ffffff">
            {city ?? t({ en: 'My location', bn: 'আমার অবস্থান', ar: 'موقعي' })}
          </Txt>
          <Glyph name="chevron.down" size={10} color="rgba(255,255,255,0.8)" weight="bold" />
        </PressableScale>

        <Animated.View entering={ZoomIn.springify().damping(20).delay(80)} style={{ alignItems: 'center', marginTop: space.lg }}>
          <LiveArc days={days} tz={tz} />
        </Animated.View>
      </View>
    </View>
  )
}
