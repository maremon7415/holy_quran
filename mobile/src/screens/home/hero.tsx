import { View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { router } from 'expo-router'
import Animated, { useAnimatedStyle, interpolate, Extrapolation, type SharedValue, useSharedValue, withTiming } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useEffect } from 'react'
import { GirihPattern, Glass, Glyph, PressableScale, Txt, liquidGlass } from '@/components/ui'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space, timing } from '@/theme/tokens'
import { useI18n } from '@/hooks/use-i18n'
import { useNow } from '@/hooks/use-now'
import { fmtCountdown, fmtTime, nextPrayer, usePrayerSchedule } from '@/features/prayer/use-prayer'
import { usePrayerPrefs } from '@shared/lib/stores/prayer'
import { REMINDER_NAMES } from '@shared/lib/prayer/times'
import { fmtHijri, hijriOf } from '@shared/lib/places/hijri'
import { useAppStore } from '@shared/lib/store'

function greeting(h: number) {
  if (h < 5) return { en: 'Peaceful night', bn: 'শান্তিময় রাত', ar: 'ليلة هادئة' }
  if (h < 12) return { en: 'Good morning', bn: 'শুভ সকাল', ar: 'صباح الخير' }
  if (h < 17) return { en: 'Good afternoon', bn: 'শুভ দুপুর', ar: 'مساء الخير' }
  return { en: 'Good evening', bn: 'শুভ সন্ধ্যা', ar: 'مساء الخير' }
}

export function HomeHero({ scrollY }: { scrollY: SharedValue<number> }) {
  const { c } = useTheme()
  const { t, lang } = useI18n()
  const insets = useSafeAreaInsets()
  const now = useNow(1000)
  const d = new Date(now)
  const hijri = hijriOf({ y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() })
  const greg = new Intl.DateTimeFormat(lang === 'bn' ? 'bn-BD' : lang === 'ar' ? 'ar' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(d)
  const city = useAppStore((s) => s.location.city)
  const tz = usePrayerPrefs((s) => s.tz)
  const schedule = usePrayerSchedule(2)
  const next = schedule ? nextPrayer(schedule, now) : null

  // parallax: the pattern drifts slower than the content, the whole hero fades as it leaves
  const bg = useAnimatedStyle(() => ({ transform: [{ translateY: interpolate(scrollY.value, [-200, 0, 300], [-60, 0, 90], Extrapolation.CLAMP) }, { scale: interpolate(scrollY.value, [-200, 0], [1.25, 1], Extrapolation.CLAMP) }] }))
  const content = useAnimatedStyle(() => ({ opacity: interpolate(scrollY.value, [0, 220], [1, 0], Extrapolation.CLAMP), transform: [{ translateY: interpolate(scrollY.value, [0, 220], [0, 24], Extrapolation.CLAMP) }] }))

  // progress bar toward the next prayer, eased on each tick
  const prog = useSharedValue(0)
  useEffect(() => {
    prog.value = withTiming(next?.progress ?? 0, timing.slow)
  }, [next?.progress, prog])
  // scaleX (compositor-only) rather than width, so the bar never triggers layout
  const bar = useAnimatedStyle(() => ({ transform: [{ scaleX: prog.value }] }))

  return (
    <View style={{ overflow: 'hidden', borderBottomLeftRadius: radius.xxl, borderBottomRightRadius: radius.xxl, borderCurve: 'continuous' }}>
      <Animated.View style={[{ position: 'absolute', inset: 0 }, bg]}>
        <LinearGradient colors={c.hero} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={{ position: 'absolute', inset: 0 }} />
        <GirihPattern color="#f6dc90" opacity={0.13} size={96} />
      </Animated.View>
      <Animated.View style={[{ paddingTop: insets.top + space.xl, paddingHorizontal: gutter, paddingBottom: space.xxl }, content]}>
        <Txt variant="caption" weight="bold" color="#f6dc90" style={{ textTransform: lang === 'en' ? 'uppercase' : 'none', letterSpacing: lang === 'en' ? 1.4 : 0 }}>
          {t(greeting(d.getHours()))}
        </Txt>
        <Txt variant="title" script="display" weight="bold" color="#ffffff" style={{ marginTop: space.xs }} accessibilityRole="header">
          {fmtHijri(hijri, lang)}
        </Txt>
        <Txt variant="callout" color="rgba(255,255,255,0.78)" style={{ marginTop: 2 }}>
          {greg}
        </Txt>

        {next ? (
          <PressableScale onPress={() => router.navigate('/prayer')} scaleTo={0.98} accessibilityLabel={t({ en: 'Prayer times', bn: 'নামাজের সময়', ar: 'مواقيت الصلاة' })} style={{ marginTop: space.xl, borderRadius: radius.xl }}>
            {/* Liquid Glass over the hero gradient (iOS 26); translucent white card elsewhere */}
            <Glass variant="clear" interactive pointerEvents="none" style={[{ borderRadius: radius.xl, padding: space.lg }, !liquidGlass && { backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View style={{ flex: 1 }}>
                  <Txt variant="caption" color="rgba(255,255,255,0.75)">
                    {t({ en: 'Next prayer', bn: 'পরবর্তী নামাজ', ar: 'الصلاة القادمة' })}
                    {city ? ` · ${city}` : ''}
                  </Txt>
                  <Txt variant="heading" weight="bold" color="#ffffff" style={{ marginTop: 2 }}>
                    {t(REMINDER_NAMES[next.key])} · {fmtTime(next.at, tz, lang)}
                  </Txt>
                </View>
                <Txt variant="heading" weight="bold" color="#f6dc90" style={{ fontVariant: ['tabular-nums'] }} accessibilityLabel={t({ en: 'Time left', bn: 'বাকি সময়', ar: 'الوقت المتبقي' })}>
                  {fmtCountdown(next.at - now)}
                </Txt>
              </View>
              <View style={{ height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.15)', marginTop: space.md, overflow: 'hidden' }}>
                <Animated.View style={[{ height: 4, width: '100%', borderRadius: 2, backgroundColor: '#f6dc90', transformOrigin: 'left' }, bar]} />
              </View>
            </Glass>
          </PressableScale>
        ) : (
          <PressableScale onPress={() => router.navigate('/prayer')} scaleTo={0.98} accessibilityLabel={t({ en: 'Set your location for prayer times', bn: 'নামাজের সময়ের জন্য লোকেশন দিন', ar: 'حدّد موقعك لمواقيت الصلاة' })} style={{ marginTop: space.xl, borderRadius: radius.xl }}>
            <Glass variant="clear" interactive pointerEvents="none" style={[{ borderRadius: radius.xl, padding: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.md }, !liquidGlass && { backgroundColor: 'rgba(255,255,255,0.12)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.16)' }]}>
              <Glyph name="location" size={18} color="#f6dc90" />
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
