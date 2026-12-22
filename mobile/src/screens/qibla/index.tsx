import { useEffect, useMemo, useRef, useState } from 'react'
import { View, useWindowDimensions } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { router } from 'expo-router'
import Animated, { FadeIn, FadeInDown, FadeOut, LinearTransition } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useAppStore } from '@shared/lib/store'
import { compassPoint } from '@shared/lib/places/cities'
import { Button, GirihPattern, Glass, GlassGroup, Icon, NoorLoader, Txt, ScreenStatusBar } from '@/components/ui'
import { GlassIconButton, GlassPill, heroFill } from '../_shared/glass-controls'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { useI18n } from '@/hooks/use-i18n'
import { useCityName } from '@/hooks/use-city-name'
import { haptic } from '@/lib/haptics'
import { useHeading } from '@/features/prayer/use-heading'
import { qiblaBearing, qiblaDistanceKm, qiblaOffset } from '@/features/prayer/qibla'
import { QiblaDial } from './dial'

const GOLD = '#f6dc90'
const LOCK_IN = 3
const LOCK_OUT = 6
const TICK_ZONE = 12

export function QiblaScreen() {
  const { c } = useTheme()
  const { t, lang, n } = useI18n()
  const insets = useSafeAreaInsets()
  const { width, height } = useWindowDimensions()
  const { latitude, longitude } = useAppStore((s) => s.location)
  const city = useCityName()
  const hasLoc = latitude != null && longitude != null
  const { angle, heading, status, source, accuracy } = useHeading(true)

  const bearing = hasLoc ? qiblaBearing(latitude, longitude) : 0
  const km = hasLoc ? qiblaDistanceKm(latitude, longitude) : 0
  const off = qiblaOffset(heading, bearing)
  const live = status === 'live'

  // lock with hysteresis (±3° in, ±6° out) so it doesn't flicker; haptic tick on entering the approach zone, success on lock
  const [locked, setLocked] = useState(false)
  const abs = Math.abs(off)
  if (live && !locked && abs <= LOCK_IN) setLocked(true)
  else if (locked && (!live || abs > LOCK_OUT)) setLocked(false)
  const zone = useRef(false)
  const inZone = live && abs <= TICK_ZONE
  useEffect(() => {
    if (inZone && !zone.current) haptic.select()
    zone.current = inZone
  }, [inZone])
  useEffect(() => {
    if (locked) haptic.success()
  }, [locked])

  const size = Math.min(width - 56, height * 0.46, 360)
  const letters = useMemo<[string, string, string, string]>(() => (lang === 'bn' ? ['উ', 'পূ', 'দ', 'প'] : lang === 'ar' ? ['ش', 'ق', 'ج', 'غ'] : ['N', 'E', 'S', 'W']), [lang])
  const font = lang === 'bn' ? 'HindSiliguri_700Bold' : lang === 'ar' ? 'NotoNaskhArabic_700Bold' : 'Manrope_700Bold'
  const lowAccuracy = live && source === 'location' && accuracy != null && accuracy <= 1

  const dirText = locked
    ? t({ en: 'You’re facing the Qibla', bn: 'আপনি কিবলামুখী', ar: 'أنت تواجه القبلة' })
    : off > 0
      ? t({ en: `Turn right ${n(Math.round(Math.abs(off)))}°`, bn: `ডানে ঘুরুন ${n(Math.round(Math.abs(off)))}°`, ar: `استدر يمينًا ${n(Math.round(Math.abs(off)))}°` })
      : t({ en: `Turn left ${n(Math.round(Math.abs(off)))}°`, bn: `বামে ঘুরুন ${n(Math.round(Math.abs(off)))}°`, ar: `استدر يسارًا ${n(Math.round(Math.abs(off)))}°` })

  return (
    <View style={{ flex: 1, backgroundColor: '#06120e' }}>
      <ScreenStatusBar over="hero" />
      <LinearGradient colors={c.hero} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={{ position: 'absolute', inset: 0 }} />
      <GirihPattern color={GOLD} opacity={0.1} size={96} />
      <View style={{ paddingTop: insets.top + space.sm, paddingHorizontal: gutter, flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <GlassIconButton icon="close" label={t({ en: 'Close', bn: 'বন্ধ', ar: 'إغلاق' })} onPress={() => (router.canGoBack() ? router.back() : router.replace('/prayer'))} size={42} iconSize={16} />
        <View style={{ flex: 1 }}>
          <Txt variant="heading" script="display" weight="bold" color="#ffffff" accessibilityRole="header">
            {t({ en: 'Qibla', bn: 'কিবলা', ar: 'القبلة' })}
          </Txt>
          {city ? (
            <Txt variant="caption" color="rgba(255,255,255,0.75)" numberOfLines={1}>
              {city}
            </Txt>
          ) : null}
        </View>
      </View>

      {!hasLoc ? (
        <Animated.View entering={FadeInDown.springify().damping(22)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xxxl, gap: space.md }}>
          <Icon name="qibla" size={84} />
          <Txt variant="title" script="display" weight="bold" color="#ffffff" center>
            {t({ en: 'Set your location', bn: 'আপনার লোকেশন দিন', ar: 'حدّد موقعك' })}
          </Txt>
          <Txt variant="body" color="rgba(255,255,255,0.8)" center style={{ maxWidth: 320 }}>
            {t({ en: 'The Qibla direction depends on where you are.', bn: 'কিবলার দিক নির্ভর করে আপনি কোথায় আছেন তার উপর।', ar: 'يعتمد اتجاه القبلة على مكانك.' })}
          </Txt>
          <Button label={t({ en: 'Choose location', bn: 'লোকেশন বেছে নিন', ar: 'اختر الموقع' })} icon="location" onPress={() => router.push('/prayer/city', { withAnchor: true })} style={{ marginTop: space.md }} />
        </Animated.View>
      ) : (
        <View style={{ flex: 1, alignItems: 'center', paddingTop: space.xxl }}>
          {status === 'starting' ? (
            <View style={{ position: 'absolute', top: size / 2 + space.huge }}>
              <NoorLoader size={48} label={t({ en: 'Finding north…', bn: 'উত্তর খোঁজা হচ্ছে…', ar: 'جارٍ تحديد الشمال…' })} delay={0} />
            </View>
          ) : null}
          <Animated.View style={{ opacity: status === 'starting' ? 0.35 : 1 }} accessible accessibilityRole="image" accessibilityLabel={t({ en: `Qibla compass. Qibla is ${Math.round(bearing)} degrees from north.`, bn: `কিবলা কম্পাস। কিবলা উত্তর থেকে ${n(Math.round(bearing))} ডিগ্রি।`, ar: `بوصلة القبلة. القبلة على ${Math.round(bearing)} درجة من الشمال.` })}>
            <QiblaDial angle={angle} bearing={bearing} size={size} locked={locked} letters={letters} font={font} />
          </Animated.View>

          <Animated.View layout={LinearTransition.springify().damping(24)} style={{ marginTop: space.xxl, alignItems: 'center', gap: space.xs, paddingHorizontal: gutter }}>
            {live ? (
              <Animated.View key={locked ? 'locked' : 'turn'} entering={FadeIn.duration(160)} accessibilityLiveRegion="polite">
                <Txt variant="title" script="display" weight="bold" color={locked ? GOLD : '#ffffff'} center>
                  {dirText}
                </Txt>
              </Animated.View>
            ) : status === 'unavailable' ? (
              <Txt variant="subheading" weight="bold" color="#ffffff" center>
                {t({ en: 'Compass not available on this device', bn: 'এই ডিভাইসে কম্পাস নেই', ar: 'البوصلة غير متاحة على هذا الجهاز' })}
              </Txt>
            ) : null}
            {status === 'unavailable' ? (
              <GlassPill icon="location" label={t({ en: 'Static bearing from North', bn: 'উত্তর থেকে স্থির কোণ', ar: 'الاتجاه الثابت من الشمال' })} style={{ marginTop: space.sm, alignSelf: 'center' }} />
            ) : null}
            {status === 'unavailable' ? (
              <Txt variant="caption" color="rgba(255,255,255,0.7)" center style={{ maxWidth: 320, marginTop: space.sm }}>
                {t({ en: 'Open Noor on your phone to use the live compass. Until then, face the direction shown above from north.', bn: 'লাইভ কম্পাসের জন্য ফোনে নূর খুলুন। ততক্ষণ উত্তর থেকে উপরের কোণে মুখ করুন।', ar: 'افتح نور على هاتفك لاستخدام البوصلة الحية. وحتى ذلك الحين استقبل الزاوية الموضحة من الشمال.' })}
              </Txt>
            ) : null}
          </Animated.View>

          <GlassGroup spacing={10} style={{ flexDirection: 'row', gap: space.sm, paddingHorizontal: gutter, marginTop: space.lg, width: '100%', maxWidth: 440 }}>
            {[
              { k: 'bearing', label: t({ en: 'Bearing', bn: 'কোণ', ar: 'الاتجاه' }), value: `${n(Math.round(bearing))}°`, sub: compassPoint(bearing, lang === 'bn' ? 'bn' : 'en') },
              { k: 'distance', label: t({ en: 'Distance', bn: 'দূরত্ব', ar: 'المسافة' }), value: n(Math.round(km).toLocaleString('en-US')), sub: t({ en: 'km', bn: 'কিমি', ar: 'كم' }) },
              { k: 'heading', label: t({ en: 'Heading', bn: 'আপনার মুখ', ar: 'اتجاهك' }), value: live ? `${n(Math.round(heading))}°` : '—', sub: live ? compassPoint(heading, lang === 'bn' ? 'bn' : 'en') : t({ en: 'no sensor', bn: 'সেন্সর নেই', ar: 'لا مستشعر' }) },
            ].map((x, i) => (
              <Animated.View key={x.k} entering={FadeInDown.springify().damping(22).delay(120 + i * 70)} style={{ flex: 1 }}>
                <Glass variant="clear" style={{ borderRadius: radius.xl, borderCurve: 'continuous', paddingVertical: space.md, paddingHorizontal: space.sm, alignItems: 'center', backgroundColor: heroFill(0.08) }}>
                  <Txt variant="micro" weight="bold" color="rgba(255,255,255,0.7)" style={{ textTransform: lang === 'en' ? 'uppercase' : 'none', letterSpacing: lang === 'en' ? 0.8 : 0 }}>
                    {x.label}
                  </Txt>
                  <Txt variant="title" script="display" weight="bold" color={x.k === 'heading' && locked ? GOLD : '#ffffff'} style={{ fontVariant: ['tabular-nums'], marginTop: 2 }}>
                    {x.value}
                  </Txt>
                  <Txt variant="caption" color="rgba(255,255,255,0.7)">
                    {x.sub}
                  </Txt>
                </Glass>
              </Animated.View>
            ))}
          </GlassGroup>

          {lowAccuracy ? (
            <Animated.View entering={FadeInDown.springify().damping(22)} exiting={FadeOut} style={{ position: 'absolute', bottom: Math.max(insets.bottom, space.lg) + space.sm, left: gutter, right: gutter }} accessibilityLiveRegion="polite">
              <Glass variant="regular" tint={GOLD} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.xl, borderCurve: 'continuous' }}>
                <Icon name="focus" size={30} />
                <Txt variant="caption" color="#ffffff" style={{ flex: 1 }}>
                  {t({ en: 'Compass needs calibration. Move your phone in a figure-8 and keep it away from metal and magnets.', bn: 'কম্পাস ক্যালিব্রেট করা দরকার। ফোনটি ৮-এর মতো ঘোরান এবং ধাতু ও চুম্বক থেকে দূরে রাখুন।', ar: 'البوصلة تحتاج إلى معايرة. حرّك هاتفك على شكل ٨ وابتعد عن المعادن والمغناطيس.' })}
                </Txt>
              </Glass>
            </Animated.View>
          ) : source === 'magnetometer' ? (
            <Txt variant="micro" color="rgba(255,255,255,0.6)" center style={{ position: 'absolute', bottom: Math.max(insets.bottom, space.lg), letterSpacing: 0 }}>
              {t({ en: 'Using the magnetic sensor — hold the phone flat', bn: 'ম্যাগনেটিক সেন্সর ব্যবহার হচ্ছে — ফোন সমতলে ধরুন', ar: 'يُستخدم المستشعر المغناطيسي — أمسك الهاتف أفقيًا' })}
            </Txt>
          ) : null}
        </View>
      )}
    </View>
  )
}
