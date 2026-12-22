import { I18nManager, View } from 'react-native'
import { router } from 'expo-router'
import Animated, { useAnimatedStyle, interpolate, Extrapolation, type SharedValue, useSharedValue, withTiming } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useEffect } from 'react'
import { Glass, Glyph, HeroBackdrop, PressableScale, Txt, liquidGlass } from '@/components/ui'
import { gutter, radius, space, timing } from '@/theme/tokens'
import { useI18n } from '@/hooks/use-i18n'
import { useNow } from '@/hooks/use-now'
import { useNarrow } from '@/hooks/use-narrow'
import { useCityName } from '@/hooks/use-city-name'
import { fmtCountdown, fmtTime, nextPrayer, todayYmd, usePrayerTimeline } from '@/features/prayer/use-prayer'
import { REMINDER_NAMES } from '@shared/lib/prayer/times'
import { fmtHijri } from '@shared/lib/places/hijri'
import { localHijri } from '@shared/lib/places/moon'
import { useMoonShift } from '@shared/lib/stores/moon'
import { usePrayerPrefs } from '@shared/lib/stores/prayer'
import { fmtYmd } from '../prayer/format'

const GOLD = '#f6dc90'

function greeting(h: number) {
  if (h < 5) return { en: 'Peaceful night', bn: 'শান্তিময় রাত', ar: 'ليلة هادئة' }
  if (h < 12) return { en: 'Good morning', bn: 'শুভ সকাল', ar: 'صباح الخير' }
  if (h < 15) return { en: 'Good afternoon', bn: 'শুভ দুপুর', ar: 'مساء الخير' }
  if (h < 17) return { en: 'Good afternoon', bn: 'শুভ বিকাল', ar: 'مساء الخير' }
  return { en: 'Good evening', bn: 'শুভ সন্ধ্যা', ar: 'مساء الخير' }
}

export function HomeHero({ scrollY }: { scrollY: SharedValue<number> }) {
  const { t, n, lang } = useI18n()
  const insets = useSafeAreaInsets()
  const now = useNow(1000)
  const narrow = useNarrow()
  const d = new Date(now)
  // the day it is in the reader's city, like the Prayer tab
  const today = todayYmd(now, usePrayerPrefs((s) => s.tz))
  const hijri = localHijri(today, useMoonShift())
  const greg = fmtYmd(today, lang, { weekday: 'long', day: 'numeric', month: 'long' })
  const city = useCityName()
  // starts yesterday: before Fajr the bar runs from last night's Isha
  const timeline = usePrayerTimeline(1)
  const next = timeline ? nextPrayer(timeline.days, now) : null
  const left = next ? n(fmtCountdown(next.at - now)) : ''
  const at = next && timeline ? fmtTime(next.at, timeline.tz, lang) : ''

  const content = useAnimatedStyle(() => ({ opacity: interpolate(scrollY.value, [0, 220], [1, 0], Extrapolation.CLAMP) }))

  // progress bar toward the next prayer, eased on each tick
  const prog = useSharedValue(0)
  useEffect(() => {
    prog.value = withTiming(next?.progress ?? 0, timing.slow)
  }, [next?.progress, prog])
  // scaleX (compositor-only) rather than width, so the bar never triggers layout
  const bar = useAnimatedStyle(() => ({ transform: [{ scaleX: prog.value }] }))

  return (
    <View>
      <HeroBackdrop scrollY={scrollY} />
      <Animated.View style={[{ paddingTop: insets.top + space.xl, paddingHorizontal: gutter, paddingBottom: space.xxl }, content]}>
        <Txt variant="caption" weight="bold" color={GOLD} style={{ textTransform: lang === 'en' ? 'uppercase' : 'none', letterSpacing: lang === 'en' ? 1.4 : 0 }}>
          {t(greeting(d.getHours()))}
        </Txt>
        <Txt variant="title" script="display" weight="bold" color="#ffffff" style={{ marginTop: space.xs }} accessibilityRole="header">
          {fmtHijri(hijri, lang)}
        </Txt>
        <Txt variant="callout" color="rgba(255,255,255,0.78)" style={{ marginTop: 2 }}>
          {greg}
        </Txt>

        {next ? (
          <PressableScale onPress={() => router.navigate('/prayer')} scaleTo={0.98} accessibilityLabel={`${t({ en: 'Next prayer', bn: 'পরবর্তী নামাজ', ar: 'الصلاة القادمة' })}: ${t(REMINDER_NAMES[next.key])}, ${at}. ${t({ en: 'Time left', bn: 'বাকি সময়', ar: 'الوقت المتبقي' })} ${left}`} style={{ marginTop: space.xl, borderRadius: radius.xl }}>
            {/* Liquid Glass over the hero gradient (iOS 26); translucent white card elsewhere */}
            <Glass variant="clear" interactive pointerEvents="none" style={[{ borderRadius: radius.xl, padding: space.lg }, !liquidGlass && { backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' }]}>
              <View style={narrow ? { gap: space.sm } : { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: space.md }}>
                <View style={narrow ? undefined : { flex: 1 }}>
                  <Txt variant="caption" color="rgba(255,255,255,0.78)" numberOfLines={1}>
                    {t({ en: 'Next prayer', bn: 'পরবর্তী নামাজ', ar: 'الصلاة القادمة' })}
                    {city ? ` · ${city}` : ''}
                  </Txt>
                  <Txt variant="heading" weight="bold" color="#ffffff" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ marginTop: 2 }}>
                    {t(REMINDER_NAMES[next.key])} · {at}
                  </Txt>
                </View>
                <View style={narrow ? { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm } : { alignItems: 'flex-end' }}>
                  <Txt variant="caption" color="rgba(255,255,255,0.78)">
                    {t({ en: 'Time left', bn: 'বাকি', ar: 'المتبقي' })}
                  </Txt>
                  <Txt variant="heading" weight="bold" color={GOLD} numberOfLines={1} style={{ fontVariant: ['tabular-nums'], marginTop: 2 }}>
                    {left}
                  </Txt>
                </View>
              </View>
              <View style={{ height: 5, borderRadius: 2.5, backgroundColor: 'rgba(255,255,255,0.18)', marginTop: space.md, overflow: 'hidden' }}>
                <Animated.View style={[{ height: 5, width: '100%', borderRadius: 2.5, backgroundColor: GOLD, transformOrigin: I18nManager.isRTL ? 'right' : 'left' }, bar]} />
              </View>
            </Glass>
          </PressableScale>
        ) : (
          <PressableScale onPress={() => router.navigate('/prayer')} scaleTo={0.98} accessibilityLabel={t({ en: 'Set your location for prayer times', bn: 'নামাজের সময়ের জন্য লোকেশন দিন', ar: 'حدّد موقعك لمواقيت الصلاة' })} style={{ marginTop: space.xl, borderRadius: radius.xl }}>
            <Glass variant="clear" interactive pointerEvents="none" style={[{ borderRadius: radius.xl, padding: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.md }, !liquidGlass && { backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' }]}>
              <Glyph name="location" size={18} color={GOLD} />
              <Txt variant="callout" weight="semi" color="#ffffff" style={{ flex: 1 }}>
                {t({ en: 'Set your location for prayer times', bn: 'নামাজের সময়ের জন্য লোকেশন দিন', ar: 'حدّد موقعك لمواقيت الصلاة' })}
              </Txt>
              <Glyph name="chevron.right" size={14} color="#ffffff" />
            </Glass>
          </PressableScale>
        )}
      </Animated.View>
    </View>
  )
}
