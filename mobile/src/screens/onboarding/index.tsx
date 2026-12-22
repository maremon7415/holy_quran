import { memo, useEffect, useRef, useState, type ReactNode } from 'react'
import { View, useWindowDimensions, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native'
import { router } from 'expo-router'
import { LinearGradient } from 'expo-linear-gradient'
import { StatusBar } from 'expo-status-bar'
import { getLocales } from 'expo-localization'
import Svg, { Circle, Defs, Polygon, RadialGradient, Stop } from 'react-native-svg'
import Animated, { Easing, Extrapolation, FadeIn, interpolate, useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated'
import { calmIn } from '@/theme/motion'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useAppStore } from '@shared/lib/store'
import { Button, GirihPattern, Glass, Glyph, Icon, NoorLoader, PressableScale, Txt, type IconName } from '@/components/ui'
import { GlassButton } from '../_shared/glass-controls'
import { useI18n } from '@/hooks/use-i18n'
import { haptic } from '@/lib/haptics'
import { useAppSettings } from '@/stores/app-settings'
import { useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'
import { themeLabels } from '@/theme/palettes'
import { StarBurst } from '../hifz/burst'
import { ThemePicker } from '../settings/theme-picker'

const GOLD = '#f6dc90'
const STAR = '50,2 63.6,17.2 84,16 82.8,36.4 98,50 82.8,63.6 84,84 63.6,82.8 50,98 36.4,82.8 16,84 17.2,63.6 2,50 17.2,36.4 16,16 36.4,17.2'
const STEPS = 6
type Perm = 'idle' | 'busy' | 'done' | 'denied'

/* ---------------- illustrations (hero zone) ---------------- */

function Pulse({ children, size, color = GOLD }: { children: ReactNode; size: number; color?: string }) {
  const reduced = useReducedMotion()
  const b = useSharedValue(0)
  useEffect(() => {
    if (!reduced) b.value = withRepeat(withTiming(1, { duration: 2200, easing: Easing.inOut(Easing.quad) }), -1, true)
  }, [b, reduced])
  const glow = useAnimatedStyle(() => ({ opacity: 0.25 + b.value * 0.35, transform: [{ scale: 0.85 + b.value * 0.3 }] }))
  const body = useAnimatedStyle(() => ({ transform: [{ translateY: -b.value * 6 }] }))
  return (
    <View style={{ width: size * 1.6, height: size * 1.6, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View style={[{ position: 'absolute' }, glow]}>
        <Svg width={size * 1.6} height={size * 1.6}>
          <Defs>
            <RadialGradient id="g" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={color} stopOpacity={0.9} />
              <Stop offset="1" stopColor={color} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={size * 0.8} cy={size * 0.8} r={size * 0.8} fill="url(#g)" />
        </Svg>
      </Animated.View>
      <Animated.View style={body}>{children}</Animated.View>
    </View>
  )
}

function Logo({ size = 120 }: { size?: number }) {
  const reduced = useReducedMotion()
  const r = useSharedValue(0)
  useEffect(() => {
    if (!reduced) r.value = withRepeat(withTiming(1, { duration: 24000, easing: Easing.linear }), -1, false)
  }, [r, reduced])
  const outer = useAnimatedStyle(() => ({ transform: [{ rotate: `${r.value * 360}deg` }] }))
  return (
    <Pulse size={size}>
      <View style={{ width: size, height: size }}>
        <Animated.View style={[{ position: 'absolute', inset: 0 }, outer]}>
          <Svg width={size} height={size} viewBox="0 0 100 100">
            <Polygon points={STAR} fill="none" stroke={GOLD} strokeWidth={2.4} strokeLinejoin="round" />
          </Svg>
        </Animated.View>
        <Svg width={size} height={size} viewBox="0 0 100 100" style={{ position: 'absolute' }}>
          <Polygon points="50,14 59,29 76,24 71,41 86,50 71,59 76,76 59,71 50,86 41,71 24,76 29,59 14,50 29,41 24,24 41,29" fill="#ffffff" />
          <Circle cx={50} cy={50} r={13} fill="#0b5240" />
          <Circle cx={50} cy={50} r={6} fill={GOLD} />
        </Svg>
      </View>
    </Pulse>
  )
}

function Hero({ i, x, W, children }: { i: number; x: SharedValue<number>; W: number; children: ReactNode }) {
  const s = useAnimatedStyle(() => ({
    opacity: interpolate(x.value, [(i - 0.8) * W, i * W, (i + 0.8) * W], [0, 1, 0], Extrapolation.CLAMP),
    transform: [{ translateX: interpolate(x.value, [(i - 1) * W, i * W, (i + 1) * W], [W * 0.45, 0, -W * 0.45], Extrapolation.CLAMP) }, { scale: interpolate(x.value, [(i - 1) * W, i * W, (i + 1) * W], [0.7, 1, 0.7], Extrapolation.CLAMP) }],
  }))
  return <Animated.View style={[{ alignItems: 'center', justifyContent: 'center' }, s]}>{children}</Animated.View>
}

function Illustration({ step }: { step: number }) {
  const icon = (name: IconName, size = 96) => (
    <Pulse size={size}>
      <Icon name={name} size={size} />
    </Pulse>
  )
  if (step === 0) return <Logo />
  if (step === 1) return icon('language')
  if (step === 2) return icon('crescent')
  if (step === 3) return icon('qibla')
  if (step === 4) return icon('prayer')
  return icon('khatam')
}

/* ---------------- content ---------------- */

function StepText({ title, body }: { title: string; body: string }) {
  return (
    <View style={{ gap: space.sm, alignItems: 'center', paddingHorizontal: space.xl }}>
      <Txt variant="title" script="display" weight="bold" center accessibilityRole="header">
        {title}
      </Txt>
      <Txt variant="body" tone="muted" center style={{ maxWidth: 340 }}>
        {body}
      </Txt>
    </View>
  )
}

function LanguageStep() {
  const { c } = useTheme()
  const { lang, t } = useI18n()
  const setLanguage = useAppStore((s) => s.setLanguage)
  const items = [
    { v: 'en' as const, label: 'English', sample: 'Peace be upon you' },
    { v: 'bn' as const, label: 'বাংলা', sample: 'আপনার উপর শান্তি বর্ষিত হোক' },
    { v: 'ar' as const, label: 'العربية', sample: 'السلام عليكم' },
  ]
  return (
    <View style={{ gap: space.md, width: '100%', paddingHorizontal: space.xl }} accessibilityRole="radiogroup" accessibilityLabel={t({ en: 'Language', bn: 'ভাষা', ar: 'اللغة' })}>
      {items.map((it) => {
        const sel = lang === it.v
        return (
          <PressableScale key={it.v} haptics="select" onPress={() => setLanguage(it.v)} accessibilityLabel={it.label} accessibilityState={{ selected: sel }} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, borderRadius: radius.xl, backgroundColor: sel ? c.accent : c.card, borderWidth: sel ? 2 : 1, borderColor: sel ? c.primary : c.border, borderCurve: 'continuous' }}>
            <View style={{ flex: 1 }}>
              <Txt variant="subheading" weight="bold" script={it.v}>
                {it.label}
              </Txt>
              <Txt variant="caption" tone="muted" script={it.v}>
                {it.sample}
              </Txt>
            </View>
            {sel ? (
              <Animated.View entering={FadeIn.duration(200)} style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' }}>
                <Glyph name="check" size={14} color={c.primaryForeground} weight="bold" />
              </Animated.View>
            ) : null}
          </PressableScale>
        )
      })}
    </View>
  )
}

function PermStep({ state, onAsk, ask, doneLabel, deniedLabel, busyLabel, icon = 'location' }: { icon?: 'location' | 'bell'; state: Perm; onAsk: () => void; ask: string; doneLabel: string; deniedLabel: string; busyLabel: string }) {
  const { c } = useTheme()
  if (state === 'busy') return <NoorLoader size={36} label={busyLabel} delay={0} />
  if (state === 'done' || state === 'denied') {
    const ok = state === 'done'
    return (
      <Animated.View entering={calmIn()} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.lg, height: 48, borderRadius: radius.pill, backgroundColor: ok ? c.accent : c.secondary }}>
        <Glyph name={ok ? 'checkCircle' : 'info'} size={18} color={ok ? c.primary : c.mutedForeground} />
        <Txt variant="callout" weight="bold" tone={ok ? 'primary' : 'muted'}>
          {ok ? doneLabel : deniedLabel}
        </Txt>
      </Animated.View>
    )
  }
  return <GlassButton label={ask} icon={icon} onPress={onAsk} />
}

function Summary({ lang, city, loc, notif }: { lang: string; city: string | null; loc: Perm; notif: Perm }) {
  const { c } = useTheme()
  const { t } = useI18n()
  const theme = useAppSettings((s) => s.theme)
  const items = [
    { icon: 'globe' as const, label: lang === 'bn' ? 'বাংলা' : lang === 'ar' ? 'العربية' : 'English' },
    { icon: 'sun' as const, label: t(themeLabels[theme]) },
    { icon: 'location' as const, label: loc === 'done' ? city ?? t({ en: 'Location set', bn: 'লোকেশন সেট', ar: 'تم ضبط الموقع' }) : t({ en: 'No location', bn: 'লোকেশন নেই', ar: 'بدون موقع' }) },
    { icon: 'bell' as const, label: notif === 'done' ? t({ en: 'Reminders on', bn: 'অনুস্মারক চালু', ar: 'التذكيرات مفعلة' }) : t({ en: 'Reminders off', bn: 'অনুস্মারক বন্ধ', ar: 'التذكيرات متوقفة' }) },
  ]
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.sm, paddingHorizontal: space.xl }}>
      {items.map((x, k) => (
        <Animated.View key={x.icon} entering={calmIn(k, { base: 150, step: 40 })} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: space.md, height: 34, borderRadius: radius.pill, backgroundColor: c.accent }}>
          <Glyph name={x.icon} size={13} color={c.accentForeground} />
          <Txt variant="caption" weight="semi" tone="accent">
            {x.label}
          </Txt>
        </Animated.View>
      ))}
    </View>
  )
}

/* ---------------- screen ---------------- */

const Dot = memo(function Dot({ i, x, W }: { i: number; x: SharedValue<number>; W: number }) {
  const { c } = useTheme()
  const s = useAnimatedStyle(() => ({ width: interpolate(x.value, [(i - 1) * W, i * W, (i + 1) * W], [8, 26, 8], Extrapolation.CLAMP), opacity: interpolate(x.value, [(i - 1) * W, i * W, (i + 1) * W], [0.35, 1, 0.35], Extrapolation.CLAMP) }))
  return <Animated.View style={[{ height: 8, borderRadius: 4, backgroundColor: c.primary }, s]} />
})

export function OnboardingScreen() {
  const { c } = useTheme()
  const { t, lang } = useI18n()
  const insets = useSafeAreaInsets()
  const { width: W, height: H } = useWindowDimensions()
  const reduced = useReducedMotion()
  const scroller = useRef<{ scrollTo: (o: { x: number; animated: boolean }) => void }>(null)
  const x = useSharedValue(0)
  const [step, setStep] = useState(0)
  const [loc, setLoc] = useState<Perm>('idle')
  const [city, setCity] = useState<string | null>(null)
  const [notif, setNotif] = useState<Perm>('idle')
  const [burst, setBurst] = useState(0)
  const setApp = useAppStore.getState
  const set = useAppSettings((s) => s.set)
  const setLanguage = useAppStore((s) => s.setLanguage)
  const setLocation = useAppStore((s) => s.setLocation)

  // first run: start in the phone's language when we support it
  useEffect(() => {
    try {
      const code = getLocales()[0]?.languageCode
      if ((code === 'bn' || code === 'ar') && setApp().language === 'en') setLanguage(code)
    } catch {}
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const onScroll = useAnimatedScrollHandler((e) => {
    x.value = e.contentOffset.x
  })
  const settle = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.round(e.nativeEvent.contentOffset.x / W)
    if (i !== step) {
      setStep(i)
      haptic.select()
      if (i === STEPS - 1) setBurst((b) => b + 1)
    }
  }
  const go = (i: number) => {
    scroller.current?.scrollTo({ x: i * W, animated: !reduced })
    setStep(i)
    if (i === STEPS - 1) setBurst((b) => b + 1)
  }
  const finish = () => {
    haptic.success()
    set({ onboarded: true })
    router.replace('/')
  }

  const askLocation = async () => {
    setLoc('busy')
    try {
      const Location = await import('expo-location')
      const perm = await Location.requestForegroundPermissionsAsync()
      if (perm.status !== 'granted') return setLoc('denied')
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced })
      let name: string | null = null
      try {
        const [g] = await Location.reverseGeocodeAsync(pos.coords)
        name = g?.city ?? g?.subregion ?? g?.region ?? null
      } catch {}
      setLocation({ latitude: pos.coords.latitude, longitude: pos.coords.longitude, city: name })
      setCity(name)
      setLoc('done')
      haptic.success()
    } catch {
      setLoc('denied')
    }
  }
  const askNotifications = async () => {
    setNotif('busy')
    try {
      const N = await import('expo-notifications')
      const r = await N.requestPermissionsAsync()
      setNotif(r.granted ? 'done' : 'denied')
      if (r.granted) haptic.success()
    } catch {
      setNotif('denied')
    }
  }

  const heroH = Math.max(180, Math.min(300, H * 0.3))
  const texts = [
    { title: 'Noor Quran', body: t({ en: 'Read, listen, memorise and reflect. Beautifully, offline, free of ads.', bn: 'পড়ুন, শুনুন, মুখস্থ করুন, চিন্তা করুন। সুন্দরভাবে, অফলাইনে, বিজ্ঞাপন ছাড়া।', ar: 'اقرأ واستمع واحفظ وتأمّل. بجمال، دون اتصال، وبلا إعلانات.' }) },
    { title: t({ en: 'Your language', bn: 'আপনার ভাষা', ar: 'لغتك' }), body: t({ en: 'Choose how the app speaks to you. You can change it any time.', bn: 'অ্যাপ কোন ভাষায় কথা বলবে বেছে নিন। যেকোনো সময় বদলাতে পারবেন।', ar: 'اختر لغة التطبيق. يمكنك تغييرها في أي وقت.' }) },
    { title: t({ en: 'Make it yours', bn: 'নিজের মতো সাজান', ar: 'اجعله لك' }), body: t({ en: 'Pick a look. Automatic follows your phone day and night.', bn: 'একটি থিম বেছে নিন। অটোমেটিক ফোনের দিন-রাত অনুসরণ করে।', ar: 'اختر مظهرًا. التلقائي يتبع نظام هاتفك ليلًا ونهارًا.' }) },
    { title: t({ en: 'Prayer times & Qibla', bn: 'নামাজের সময় ও কিবলা', ar: 'مواقيت الصلاة والقبلة' }), body: t({ en: 'Share your location for accurate prayer times and the Qibla direction. It stays on your device.', bn: 'সঠিক নামাজের সময় ও কিবলার জন্য লোকেশন দিন। এটি আপনার ডিভাইসেই থাকে।', ar: 'شارك موقعك لمواقيت دقيقة واتجاه القبلة. يبقى على جهازك.' }) },
    { title: t({ en: 'Gentle reminders', bn: 'কোমল অনুস্মারক', ar: 'تذكيرات لطيفة' }), body: t({ en: 'Get a quiet nudge at prayer times and for your daily reading. Never spam.', bn: 'নামাজের সময় ও দৈনিক পাঠের জন্য নীরব স্মরণ। কখনও বিরক্তিকর নয়।', ar: 'تنبيه هادئ عند الصلاة وللقراءة اليومية. دون إزعاج.' }) },
    { title: t({ en: 'Bismillah', bn: 'বিসমিল্লাহ', ar: 'بسم الله' }), body: t({ en: 'Everything is ready. May every ayah bring you closer.', bn: 'সবকিছু প্রস্তুত। প্রতিটি আয়াত আপনাকে আরও কাছে নিয়ে যাক।', ar: 'كل شيء جاهز. جعل الله كل آية قربًا إليه.' }) },
  ]

  const footerH = 140 + insets.bottom
  const primaryLabel = step === 0 ? t({ en: 'Get started', bn: 'শুরু করুন', ar: 'ابدأ' }) : step === STEPS - 1 ? t({ en: 'Open Noor Quran', bn: 'নূর কুরআন খুলুন', ar: 'افتح نور القرآن' }) : t({ en: 'Continue', bn: 'চালিয়ে যান', ar: 'متابعة' })
  const skippable = (step === 3 && loc !== 'done') || (step === 4 && notif !== 'done')

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <StatusBar style="light" />
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: heroH + insets.top, borderBottomLeftRadius: 36, borderBottomRightRadius: 36, overflow: 'hidden', borderCurve: 'continuous' }}>
        <LinearGradient colors={c.hero} start={{ x: 0.1, y: 0 }} end={{ x: 0.9, y: 1 }} style={{ position: 'absolute', inset: 0 }} />
        <GirihPattern color={GOLD} opacity={0.14} size={104} />
      </View>
      {/* starts below the status bar: iOS 26 would draw its scroll-edge effect over the hero behind the clock */}
      <Animated.ScrollView ref={scroller as never} horizontal pagingEnabled showsHorizontalScrollIndicator={false} onScroll={onScroll} scrollEventThrottle={16} onMomentumScrollEnd={settle} bounces={false} decelerationRate="fast" style={{ flex: 1, marginTop: insets.top }}>
        {texts.map((tx, i) => (
          <View key={i} style={{ width: W, height: H - insets.top }}>
            <View style={{ height: heroH, alignItems: 'center', justifyContent: 'center' }}>
              <Hero i={i} x={x} W={W}>
                <Illustration step={i} />
              </Hero>
              {i === 0 ? (
                <Animated.View entering={calmIn(0, { base: 300 })} style={{ position: 'absolute', bottom: space.xl }}>
                  <Txt script="ar" style={{ fontFamily: 'Amiri_700Bold', fontSize: 26, color: GOLD, textAlign: 'center' }}>
                    بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
                  </Txt>
                </Animated.View>
              ) : null}
              {i === STEPS - 1 ? (
                <View style={{ position: 'absolute', top: '52%' }}>
                  <StarBurst trigger={burst} color={GOLD} radius={150} />
                </View>
              ) : null}
            </View>
            <View style={{ flex: 1, paddingTop: space.xl, paddingBottom: footerH, gap: space.xl, alignItems: 'center' }}>
              <StepText title={tx.title} body={tx.body} />
              {i === 1 ? <LanguageStep /> : null}
              {i === 2 ? <ThemePicker maxWidth={400} inset={56} compact /> : null}
              {i === 3 ? <PermStep state={loc} onAsk={askLocation} ask={t({ en: 'Allow location', bn: 'লোকেশন অনুমতি দিন', ar: 'السماح بالموقع' })} doneLabel={city ?? t({ en: 'Location saved', bn: 'লোকেশন সংরক্ষিত', ar: 'تم حفظ الموقع' })} deniedLabel={t({ en: 'No problem. Set it later in Prayer.', bn: 'সমস্যা নেই। পরে নামাজ ট্যাবে দিন।', ar: 'لا بأس. يمكنك ضبطه لاحقًا.' })} busyLabel={t({ en: 'Finding you…', bn: 'খুঁজছি…', ar: 'جارٍ التحديد…' })} /> : null}
              {i === 5 ? <Summary lang={lang} city={city} loc={loc} notif={notif} /> : null}
              {i === 4 ? <PermStep icon="bell" state={notif} onAsk={askNotifications} ask={t({ en: 'Allow notifications', bn: 'নোটিফিকেশন অনুমতি দিন', ar: 'السماح بالإشعارات' })} doneLabel={t({ en: 'Reminders on', bn: 'অনুস্মারক চালু', ar: 'التذكيرات مفعلة' })} deniedLabel={t({ en: 'No problem. Enable later in Settings.', bn: 'সমস্যা নেই। পরে সেটিংসে চালু করুন।', ar: 'لا بأس. فعّلها لاحقًا من الإعدادات.' })} busyLabel={t({ en: 'Asking…', bn: 'জিজ্ঞেস করছি…', ar: 'جارٍ الطلب…' })} /> : null}
            </View>
          </View>
        ))}
      </Animated.ScrollView>

      <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingBottom: insets.bottom + space.lg, paddingHorizontal: space.xl, gap: space.lg, alignItems: 'center' }}>
        <Glass variant="regular" style={{ borderRadius: 16, paddingHorizontal: space.md, height: 28, justifyContent: 'center' }}>
          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }} accessibilityRole="progressbar" accessibilityValue={{ min: 1, max: STEPS, now: step + 1 }}>
            {Array.from({ length: STEPS }, (_, i) => (
              <Dot key={i} i={i} x={x} W={W} />
            ))}
          </View>
        </Glass>
        <View style={{ width: '100%', maxWidth: 420, gap: space.xs }}>
          <GlassButton label={primaryLabel} haptics={step === STEPS - 1 ? false : 'tap'} onPress={() => (step === STEPS - 1 ? finish() : go(step + 1))} />
          <View style={{ height: 40, alignItems: 'center', justifyContent: 'center' }}>
            {skippable ? <Button label={t({ en: 'Maybe later', bn: 'পরে', ar: 'لاحقًا' })} kind="ghost" size="sm" onPress={() => go(step + 1)} /> : null}
          </View>
        </View>
      </View>
    </View>
  )
}
