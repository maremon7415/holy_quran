import { useCallback, useState } from 'react'
import { Platform, View } from 'react-native'
import { useFocusEffect } from 'expo-router'
import Animated, { FadeInDown, LinearTransition, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withSequence, withTiming, Easing, cancelAnimation } from 'react-native-reanimated'
import { Host, Switch } from '@expo/ui'
import type { DayTimes } from '@shared/lib/prayer/times'
import { Button, Txt } from '@/components/ui'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { useI18n } from '@/hooks/use-i18n'
import { useNow } from '@/hooks/use-now'
import { haptic } from '@/lib/haptics'
import { liveCountdownAvailable } from '@/features/native/availability'
import { useNativePrefs } from '@/features/native/prefs'
import { startCountdown, stopCountdown } from '@/features/native/countdown'
import { countdownEndsAt, nextFard, type Lang } from '@/features/native/model'
import { openSystemSettings } from '@/features/notifications/scheduler'

/** the soft "live" beacon: a gold dot that breathes while a countdown is on the lock screen */
function LiveDot({ on }: { on: boolean }) {
  const { c } = useTheme()
  const reduced = useReducedMotion()
  const pulse = useSharedValue(0)
  // loops only while the screen is focused: tabs stay mounted behind other screens
  useFocusEffect(
    useCallback(() => {
      pulse.set(0)
      if (!on || reduced) return
      pulse.set(withRepeat(withSequence(withTiming(1, { duration: 900, easing: Easing.out(Easing.quad) }), withTiming(0, { duration: 900, easing: Easing.in(Easing.quad) })), -1))
      return () => cancelAnimation(pulse)
    }, [on, reduced, pulse]),
  )
  const halo = useAnimatedStyle(() => ({ opacity: on ? 0.35 * (1 - pulse.value) : 0, transform: [{ scale: 1 + pulse.value * 1.4 }] }))
  return (
    <View style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.goldSoft : c.accent }}>
      <Animated.View style={[{ position: 'absolute', width: 14, height: 14, borderRadius: 7, backgroundColor: c.gold }, halo]} />
      <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: on ? c.gold : c.primary }} />
    </View>
  )
}

/**
 * "Live countdown" — the iOS Live Activity (lock screen + Dynamic Island) or the Android ongoing countdown.
 * Only shown in a build that has them (never in Expo Go or on web).
 */
export function LiveCountdownCard({ days, tz }: { days: DayTimes[]; tz: string | null }) {
  const { c, shadow } = useTheme()
  const { t, lang } = useI18n()
  const now = useNow(15_000)
  const active = useNativePrefs((s) => s.active)
  const auto = useNativePrefs((s) => s.autoCountdown)
  const setPrefs = useNativePrefs((s) => s.set)
  const [busy, setBusy] = useState(false)
  const [denied, setDenied] = useState(false)
  if (!liveCountdownAvailable()) return null

  const next = nextFard(days, tz, lang as Lang, now)
  const running = !!active && now < countdownEndsAt(active.at)
  const ios = Platform.OS === 'ios'
  const where = ios
    ? t({ en: 'on your Lock Screen and in the Dynamic Island', bn: 'লক স্ক্রিন ও ডায়নামিক আইল্যান্ডে', ar: 'على شاشة القفل وفي الجزيرة الديناميكية' })
    : t({ en: 'in your notifications', bn: 'নোটিফিকেশনে', ar: 'في الإشعارات' })
  const sub = running
    ? t({ en: `Counting down ${where}.`, bn: `${where} কাউন্টডাউন চলছে।`, ar: `العد التنازلي يعمل ${where}.` })
    : next
      ? t({ en: `See the time left until ${next.name} ${where}.`, bn: `${next.name} পর্যন্ত বাকি সময় দেখুন ${where}।`, ar: `اعرض الوقت المتبقي حتى ${next.name} ${where}.` })
      : t({ en: `See the time left until the next prayer ${where}.`, bn: `পরের নামাজের বাকি সময় দেখুন ${where}।`, ar: `اعرض الوقت المتبقي حتى الصلاة القادمة ${where}.` })

  const toggleNow = async () => {
    setBusy(true)
    setDenied(false)
    if (running) {
      haptic.tap()
      await stopCountdown()
    } else {
      const r = await startCountdown()
      if (r === 'started') haptic.success()
      else {
        haptic.warn()
        if (r === 'denied') setDenied(true)
      }
    }
    setBusy(false)
  }

  return (
    <Animated.View
      entering={FadeInDown.springify().damping(22)}
      layout={LinearTransition.springify().damping(24)}
      style={[{ marginHorizontal: gutter, marginTop: space.lg, borderRadius: radius.xl, borderCurve: 'continuous', backgroundColor: c.card, borderWidth: 1, borderColor: running ? c.gold : c.border, overflow: 'hidden' }, shadow(1)]}
    >
      <View style={{ padding: space.lg, gap: space.md }}>
        <View style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
          <LiveDot on={running} />
          <View style={{ flex: 1 }}>
            <Txt variant="subheading" weight="bold" accessibilityRole="header">
              {t({ en: 'Live countdown', bn: 'লাইভ কাউন্টডাউন', ar: 'عدّ تنازلي مباشر' })}
            </Txt>
            <Txt variant="callout" tone="muted" style={{ marginTop: 2 }}>
              {sub}
            </Txt>
          </View>
        </View>
        {denied ? (
          <Button label={t({ en: 'Allow notifications', bn: 'নোটিফিকেশন চালু করুন', ar: 'السماح بالإشعارات' })} icon="settings" kind="gold" size="sm" onPress={() => void openSystemSettings()} />
        ) : (
          <Button
            label={running ? t({ en: 'Stop countdown', bn: 'কাউন্টডাউন বন্ধ করুন', ar: 'إيقاف العد التنازلي' }) : t({ en: 'Start live countdown', bn: 'লাইভ কাউন্টডাউন শুরু করুন', ar: 'ابدأ العد التنازلي' })}
            icon={running ? 'close' : 'clock'}
            kind={running ? 'secondary' : 'primary'}
            size="sm"
            loading={busy}
            disabled={!next && !running}
            onPress={() => void toggleNow()}
          />
        )}
      </View>
      <View style={{ height: 1, backgroundColor: c.border, marginLeft: space.lg }} />
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg, paddingVertical: space.sm, minHeight: 56, gap: space.md }}>
        <View style={{ flex: 1 }}>
          <Txt variant="body" weight="semi">
            {t({ en: 'Start automatically', bn: 'স্বয়ংক্রিয়ভাবে শুরু', ar: 'البدء تلقائيًا' })}
          </Txt>
          <Txt variant="caption" tone="muted">
            {ios
              ? t({ en: '30 minutes before each prayer, whenever Noor Quran is open.', bn: 'প্রতি নামাজের ৩০ মিনিট আগে, অ্যাপ খোলা থাকলে।', ar: 'قبل كل صلاة بـ٣٠ دقيقة عند فتح التطبيق.' })
              : t({ en: '30 minutes before each prayer, even when the app is closed.', bn: 'প্রতি নামাজের ৩০ মিনিট আগে, অ্যাপ বন্ধ থাকলেও।', ar: 'قبل كل صلاة بـ٣٠ دقيقة حتى لو كان التطبيق مغلقًا.' })}
          </Txt>
        </View>
        <Host matchContents colorScheme={c.dark ? 'dark' : 'light'} seedColor={c.primary}>
          <Switch
            value={auto}
            onValueChange={(v) => {
              haptic.select()
              setPrefs({ autoCountdown: v })
            }}
          />
        </Host>
      </View>
    </Animated.View>
  )
}
