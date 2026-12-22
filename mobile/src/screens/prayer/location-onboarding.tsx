import { View } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { router } from 'expo-router'
import Animated, { FadeIn, FadeInDown, FadeOut } from 'react-native-reanimated'
import { calmPop } from '@/theme/motion'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button, GirihPattern, Icon, NoorLoader, Txt, ScreenStatusBar } from '@/components/ui'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { useI18n } from '@/hooks/use-i18n'
import { useLocate } from '@/features/prayer/use-locate'
import { openSystemSettings } from '@/features/notifications/scheduler'

const GOLD = '#f6dc90'

/** First-run card: GPS in one tap, or pick a city. Handles denied / blocked / services-off / error in place. */
export function LocationOnboarding() {
  const { c } = useTheme()
  const { t, lang } = useI18n()
  const insets = useSafeAreaInsets()
  const { state, locate } = useLocate(lang, t({ en: 'My location', bn: 'আমার অবস্থান', ar: 'موقعي' }))
  const locating = state === 'locating'

  const problem =
    state === 'denied'
      ? t({ en: 'Location permission was declined. You can try again or choose your city.', bn: 'লোকেশনের অনুমতি দেওয়া হয়নি। আবার চেষ্টা করুন বা শহর বেছে নিন।', ar: 'تم رفض إذن الموقع. حاول مرة أخرى أو اختر مدينتك.' })
      : state === 'blocked'
        ? t({ en: 'Location is blocked for Noor. Allow it in system settings, or choose your city.', bn: 'নূরের জন্য লোকেশন ব্লক করা আছে। সিস্টেম সেটিংসে চালু করুন, অথবা শহর বেছে নিন।', ar: 'الموقع محظور لنور. اسمح به من إعدادات النظام أو اختر مدينتك.' })
        : state === 'unavailable'
          ? t({ en: 'Location services are turned off on this device. Turn them on, or choose your city.', bn: 'এই ডিভাইসে লোকেশন সার্ভিস বন্ধ। চালু করুন, অথবা শহর বেছে নিন।', ar: 'خدمات الموقع متوقفة على هذا الجهاز. فعّلها أو اختر مدينتك.' })
          : state === 'error'
            ? t({ en: 'We couldn’t get your position. Try again or choose your city.', bn: 'অবস্থান পাওয়া যায়নি। আবার চেষ্টা করুন বা শহর বেছে নিন।', ar: 'تعذّر تحديد موقعك. حاول مرة أخرى أو اختر مدينتك.' })
            : null

  return (
    <View style={{ flex: 1 }}>
      <ScreenStatusBar over="hero" />
      <View style={{ flex: 1, overflow: 'hidden' }}>
        <LinearGradient colors={c.hero} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={{ position: 'absolute', inset: 0 }} />
        <GirihPattern color={GOLD} opacity={0.13} size={96} />
        <View style={{ flex: 1, paddingTop: insets.top + space.xxxl, paddingHorizontal: gutter, alignItems: 'center', justifyContent: 'center', gap: space.lg }}>
          <Animated.View entering={calmPop()} style={{ width: 132, height: 132, borderRadius: 66, backgroundColor: 'rgba(255,255,255,0.12)', alignItems: 'center', justifyContent: 'center' }}>
            {locating ? <NoorLoader size={64} delay={0} /> : <Icon name="mosque" size={84} />}
          </Animated.View>
          <Animated.View entering={FadeInDown.delay(120).springify().damping(22)} style={{ alignItems: 'center', gap: space.sm }}>
            <Txt variant="title" script="display" weight="bold" color="#ffffff" center accessibilityRole="header">
              {locating ? t({ en: 'Finding your location…', bn: 'আপনার অবস্থান খোঁজা হচ্ছে…', ar: 'جارٍ تحديد موقعك…' }) : t({ en: 'Prayer times for where you are', bn: 'আপনার জায়গার নামাজের সময়', ar: 'مواقيت الصلاة لموقعك' })}
            </Txt>
            <Txt variant="body" color="rgba(255,255,255,0.8)" center style={{ maxWidth: 330 }}>
              {t({ en: 'Noor uses your location only on this device to calculate accurate prayer times and the Qibla.', bn: 'নির্ভুল নামাজের সময় ও কিবলা বের করতে নূর আপনার লোকেশন শুধু এই ডিভাইসেই ব্যবহার করে।', ar: 'يستخدم نور موقعك على هذا الجهاز فقط لحساب مواقيت الصلاة والقبلة بدقة.' })}
            </Txt>
          </Animated.View>
          {problem && !locating ? (
            <Animated.View entering={FadeIn} exiting={FadeOut} style={{ backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: radius.lg, padding: space.md, maxWidth: 340 }} accessibilityLiveRegion="polite">
              <Txt variant="callout" color="#ffffff" center>
                {problem}
              </Txt>
            </Animated.View>
          ) : null}
        </View>
      </View>
      <Animated.View entering={FadeInDown.delay(220).springify().damping(22)} style={{ padding: gutter, paddingBottom: Math.max(insets.bottom, space.lg) + space.sm, gap: space.sm, backgroundColor: c.background }}>
        {state === 'blocked' ? (
          <Button size="lg" icon="settings" label={t({ en: 'Open settings', bn: 'সেটিংস খুলুন', ar: 'فتح الإعدادات' })} onPress={() => void openSystemSettings()} />
        ) : (
          <Button size="lg" icon="location" disabled={locating} label={state === 'idle' || locating ? t({ en: 'Use my location', bn: 'আমার লোকেশন ব্যবহার করুন', ar: 'استخدم موقعي' }) : t({ en: 'Try again', bn: 'আবার চেষ্টা করুন', ar: 'حاول مرة أخرى' })} onPress={() => void locate()} />
        )}
        <Button size="lg" kind="secondary" icon="search" label={t({ en: 'Choose a city', bn: 'শহর বেছে নিন', ar: 'اختر مدينة' })} onPress={() => router.push('/prayer/city')} />
      </Animated.View>
    </View>
  )
}
