import { useState } from 'react'
import { Alert, Platform, ScrollView, View } from 'react-native'
import { router, Stack } from 'expo-router'
import * as Application from 'expo-application'
import * as WebBrowser from 'expo-web-browser'
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated'
import { useAppStore } from '@shared/lib/store'
import { useReader, isBtOn, type ArabicFont } from '@shared/lib/stores/reader'
import { Chip, Glyph, IconButton, Txt, ScreenStatusBar } from '@/components/ui'
import { Segmented } from '../_shared/segmented'
import { useI18n } from '@/hooks/use-i18n'
import { useAppSettings } from '@/stores/app-settings'
import { useTheme } from '@/theme/theme'
import { quranFonts , gutter, radius, space } from '@/theme/tokens'
import { haptic } from '@/lib/haptics'
import { ToastHost } from '@/features/audio/toast'
import { Group, Pad, Row, SliderRow, SwitchRow } from './parts'
import { SystemPair, ThemePicker } from './theme-picker'
import { AccountSection } from './account'
import { usePlayerPrefs } from '@/features/audio/store'
import { useDownloads } from '@/features/downloads/store'
import { formatBytes, totalBytes } from '@/features/downloads/model'
import { downloadsSupported } from '@/features/downloads/manager'
import { openDownloads } from '@/features/downloads/ui'
import { useDailyAyahPrefs } from '@/features/notifications/daily-ayah-prefs'
import { formatTime, stepTime } from '@/features/notifications/daily-ayah'
import { openSystemSettings, requestPermission } from '@/features/notifications/scheduler'

const SITE = 'https://noorquran.io'
const open = (path: string) => WebBrowser.openBrowserAsync(`${SITE}${path}`).catch(() => {})

const CREDITS = [
  { name: 'Quran.com API', note: { en: 'Translations, word-by-word, audio metadata', bn: 'অনুবাদ, শব্দে শব্দে, অডিও তথ্য', ar: 'الترجمات والكلمات والتلاوات' } },
  { name: 'Tanzil', note: { en: 'Uthmani Quran text', bn: 'উসমানী কুরআনের পাঠ', ar: 'النص العثماني للقرآن' } },
  { name: 'hadith-api', note: { en: 'Hadith collections (fawazahmed0)', bn: 'হাদিস সংকলন', ar: 'مجموعات الحديث' } },
  { name: 'adhan', note: { en: 'Prayer time calculation', bn: 'নামাজের সময় গণনা', ar: 'حساب مواقيت الصلاة' } },
]

const FONTS = Object.keys(quranFonts) as ArabicFont[]

function ReaderPreview() {
  const { c } = useTheme()
  const { t, lang } = useI18n()
  const r = useReader()
  const q = quranFonts[r.arabicFont]
  const showBn = r.showBn && lang === 'bn'
  return (
    <View style={{ backgroundColor: c.background, borderRadius: radius.lg, padding: space.lg, gap: space.sm, borderWidth: 1, borderColor: c.border, borderCurve: 'continuous' }} accessibilityLabel={t({ en: 'Reader preview', bn: 'পাঠ প্রিভিউ', ar: 'معاينة القراءة' })}>
      <Txt script="ar" style={{ fontFamily: q.family, fontSize: r.arabicSize, lineHeight: r.arabicSize * q.lineHeight, color: c.arabic, textAlign: 'center' }}>
        بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ
      </Txt>
      {r.showEn || !showBn ? (
        <Txt script="en" style={{ fontSize: r.transSize, lineHeight: r.transSize * 1.5, textAlign: 'center' }} tone="muted">
          In the name of Allah, the Entirely Merciful, the Especially Merciful.
        </Txt>
      ) : null}
      {showBn ? (
        <Txt script="bn" style={{ fontSize: r.transSize, lineHeight: r.transSize * 1.7, textAlign: 'center' }} tone="muted">
          শুরু করছি আল্লাহর নামে যিনি পরম করুণাময়, অতি দয়ালু।
        </Txt>
      ) : null}
    </View>
  )
}

export function SettingsScreen() {
  const { c } = useTheme()
  const { t, n, lang } = useI18n()
  const theme = useAppSettings((s) => s.theme)
  const haptics = useAppSettings((s) => s.haptics)
  const awake = useAppSettings((s) => s.keepAwakeInReader)
  const setApp = useAppSettings((s) => s.set)
  const setLanguage = useAppStore((s) => s.setLanguage)
  const goal = useAppStore((s) => s.dailyGoal)
  const setGoal = useAppStore((s) => s.setDailyGoal)
  const reader = useReader()
  const [credits, setCredits] = useState(false)
  const version = Application.nativeApplicationVersion ?? '1.0.0'
  const build = Application.nativeBuildVersion

  const resetOnboarding = () => {
    const go = () => {
      if (router.canDismiss()) router.dismissAll()
      setApp({ onboarded: false })
    }
    if (Platform.OS === 'web') return go()
    Alert.alert(t({ en: 'Show the welcome tour again?', bn: 'স্বাগত ট্যুর আবার দেখাবেন?', ar: 'عرض جولة الترحيب مجددًا؟' }), '', [
      { text: t({ en: 'Cancel', bn: 'বাতিল', ar: 'إلغاء' }), style: 'cancel' },
      { text: t({ en: 'Show', bn: 'দেখান', ar: 'عرض' }), onPress: go },
    ])
  }

  return (
    <>
      <ScreenStatusBar over="sheet" />
      <Stack.Screen options={{ headerRight: () => <IconButton icon="close" tone="clear" size={34} label={t({ en: 'Close', bn: 'বন্ধ', ar: 'إغلاق' })} onPress={() => router.back()} /> }} />
      <ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingBottom: 80 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <Group index={0} title={t({ en: 'Appearance', bn: 'অ্যাপিয়ারেন্স', ar: 'المظهر' })}>
          <Pad gap={space.lg}>
            <ThemePicker maxWidth={460} inset={76} />
            {theme === 'system' ? (
              <Animated.View entering={FadeIn.duration(220)}>
                <SystemPair />
              </Animated.View>
            ) : null}
          </Pad>
        </Group>

        <Group index={1} title={t({ en: 'Language', bn: 'ভাষা', ar: 'اللغة' })}>
          <Pad>
            <Segmented<'en' | 'bn' | 'ar'>
              value={lang}
              onChange={setLanguage}
              options={[
                { value: 'en', label: 'English' },
                { value: 'bn', label: 'বাংলা' },
                { value: 'ar', label: 'العربية' },
              ]}
            />
          </Pad>
        </Group>

        <Group index={2} title={t({ en: 'Reader', bn: 'পাঠ', ar: 'القراءة' })} footer={t({ en: 'Applies to the Quran reader and Hifz.', bn: 'কুরআন পাঠ ও হিফজে প্রযোজ্য।', ar: 'ينطبق على القارئ والحفظ.' })}>
          <Pad>
            <ReaderPreview />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
              {FONTS.map((f) => (
                <Chip key={f} label={quranFonts[f].label} selected={reader.arabicFont === f} onPress={() => reader.set({ arabicFont: f })} />
              ))}
            </View>
          </Pad>
          <View style={{ height: 1, backgroundColor: c.border }} />
          <SliderRow label={t({ en: 'Arabic size', bn: 'আরবি আকার', ar: 'حجم الخط العربي' })} value={reader.arabicSize} min={24} max={52} display={n(reader.arabicSize)} onChange={(v) => reader.set({ arabicSize: Math.round(v) })} />
          <SliderRow label={t({ en: 'Translation size', bn: 'অনুবাদের আকার', ar: 'حجم الترجمة' })} value={reader.transSize} min={13} max={26} display={n(reader.transSize)} onChange={(v) => reader.set({ transSize: Math.round(v) })} />
          <SwitchRow icon="globe" label={t({ en: 'English translation', bn: 'ইংরেজি অনুবাদ', ar: 'الترجمة الإنجليزية' })} value={reader.showEn} onChange={(v) => reader.set({ showEn: v })} />
          <SwitchRow icon="globe" label={t({ en: 'Bangla translation', bn: 'বাংলা অনুবাদ', ar: 'الترجمة البنغالية' })} value={reader.showBn} onChange={(v) => reader.set({ showBn: v })} />
          <SwitchRow icon="text" label={t({ en: 'Bangla pronunciation', bn: 'বাংলা উচ্চারণ', ar: 'النطق بالبنغالية' })} value={isBtOn(reader.showBt, lang)} onChange={(v) => reader.set({ showBt: v })} />
          <Pad>
            <Txt variant="callout" weight="semi">
              {t({ en: 'English edition', bn: 'ইংরেজি সংস্করণ', ar: 'النسخة الإنجليزية' })}
            </Txt>
            <Segmented<'sahih' | 'haleem'>
              value={reader.enEdition}
              onChange={(v) => reader.set({ enEdition: v })}
              options={[
                { value: 'sahih', label: 'Saheeh International' },
                { value: 'haleem', label: 'Abdel Haleem' },
              ]}
            />
          </Pad>
        </Group>

        <Group index={3} title={t({ en: 'Preferences', bn: 'পছন্দ', ar: 'التفضيلات' })}>
          <SwitchRow icon="waveform" label={t({ en: 'Haptic feedback', bn: 'হ্যাপটিক ফিডব্যাক', ar: 'الاهتزاز التفاعلي' })} sub={t({ en: 'Subtle taps on buttons and milestones', bn: 'বাটন ও মাইলফলকে হালকা কম্পন', ar: 'اهتزازات خفيفة عند الأزرار والإنجازات' })} value={haptics} onChange={(v) => { setApp({ haptics: v }); if (v) haptic.success() }} />
          <SwitchRow icon="sun" label={t({ en: 'Keep screen awake while reading', bn: 'পড়ার সময় স্ক্রিন জাগিয়ে রাখুন', ar: 'إبقاء الشاشة مضاءة أثناء القراءة' })} value={awake} onChange={(v) => setApp({ keepAwakeInReader: v })} />
          <Row
            icon="sparkles"
            label={t({ en: 'Daily reading goal', bn: 'দৈনিক পড়ার লক্ষ্য', ar: 'هدف القراءة اليومي' })}
            sub={t({ en: `${goal} ayahs a day`, bn: `দিনে ${n(goal)}টি আয়াত`, ar: `${n(goal)} آية يوميًا` })}
            last
            trailing={
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
                <IconButton icon="minus" size={32} label={t({ en: 'Decrease goal', bn: 'লক্ষ্য কমান', ar: 'إنقاص الهدف' })} haptics="select" onPress={() => setGoal(Math.max(1, goal - (goal > 20 ? 5 : 1)))} />
                <IconButton icon="plus" size={32} label={t({ en: 'Increase goal', bn: 'লক্ষ্য বাড়ান', ar: 'زيادة الهدف' })} haptics="select" onPress={() => setGoal(Math.min(500, goal + (goal >= 20 ? 5 : 1)))} />
              </View>
            }
          />
        </Group>

        <Group index={4} title={t({ en: 'Listening', bn: 'তিলাওয়াত শোনা', ar: 'الاستماع' })} footer={t({ en: 'When a surah ends the next one begins; an open reader turns the page with it.', bn: 'একটি সূরা শেষ হলে পরেরটি শুরু হয়; খোলা রিডারও সাথে সাথে পাতা উল্টায়।', ar: 'عند انتهاء السورة تبدأ التالية، ويتابعها القارئ المفتوح.' })}>
          <AudioPrefs />
        </Group>

        <Group index={5} title={t({ en: 'Notifications', bn: 'নোটিফিকেশন', ar: 'الإشعارات' })} footer={t({ en: 'Prayer reminders are set from the Prayer tab.', bn: 'নামাজের রিমাইন্ডার নামাজ ট্যাব থেকে সেট করুন।', ar: 'تُضبط تذكيرات الصلاة من تبويب الصلاة.' })}>
          <DailyAyahPrefs />
        </Group>

        <Group index={6} title={t({ en: 'Account & sync', bn: 'অ্যাকাউন্ট ও সিঙ্ক', ar: 'الحساب والمزامنة' })}>
          <AccountSection />
        </Group>

        <Group index={7} title={t({ en: 'About', bn: 'সম্পর্কে', ar: 'حول' })}>
          <Row icon="info" label={t({ en: 'Version', bn: 'ভার্সন', ar: 'الإصدار' })} trailing={<Txt variant="callout" tone="muted" style={{ fontVariant: ['tabular-nums'] }}>{version}{build ? ` (${build})` : ''}</Txt>} />
          <Row icon="globe" label="noorquran.io" onPress={() => open('')} trailing={<Txt variant="caption" tone="primary" weight="bold">{t({ en: 'Open', bn: 'খুলুন', ar: 'فتح' })}</Txt>} />
          <Row icon="lock" label={t({ en: 'Privacy policy', bn: 'গোপনীয়তা নীতি', ar: 'سياسة الخصوصية' })} onPress={() => open('/privacy')} />
          <Row icon="heart" label={t({ en: 'Open-source data & credits', bn: 'ওপেন-সোর্স ডেটা ও কৃতজ্ঞতা', ar: 'البيانات المفتوحة والشكر' })} onPress={() => setCredits((x) => !x)} />
          {credits ? (
            <Animated.View entering={FadeIn.duration(220)} exiting={FadeOut.duration(120)} layout={LinearTransition.springify().damping(24)} style={{ paddingHorizontal: space.lg, paddingBottom: space.md, gap: space.sm, backgroundColor: c.secondary }}>
              {CREDITS.map((x) => (
                <View key={x.name} style={{ paddingTop: space.sm }}>
                  <Txt variant="callout" weight="bold">
                    {x.name}
                  </Txt>
                  <Txt variant="caption" tone="muted">
                    {t(x.note)}
                  </Txt>
                </View>
              ))}
            </Animated.View>
          ) : null}
          <Row icon="reset" label={t({ en: 'Show welcome tour again', bn: 'স্বাগত ট্যুর আবার দেখান', ar: 'عرض جولة الترحيب مجددًا' })} onPress={resetOnboarding} last />
        </Group>

        <View style={{ alignItems: 'center', marginTop: space.xxl, paddingHorizontal: gutter }}>
          <Txt variant="caption" tone="muted" center>
            {t({ en: 'Made with care for the Ummah. Free of ads, forever.', bn: 'উম্মাহর জন্য যত্নে তৈরি। চিরকাল বিজ্ঞাপনমুক্ত।', ar: 'صُنع بعناية للأمة. بلا إعلانات، دائمًا.' })}
          </Txt>
        </View>
      </ScrollView>
      <ToastHost top={space.sm} />
    </>
  )
}

function AudioPrefs() {
  const { t, n } = useI18n()
  const autoNext = usePlayerPrefs((s) => s.autoNext)
  const count = useDownloads((s) => Object.keys(s.items).length)
  const bytes = useDownloads((s) => totalBytes(s.items))
  return (
    <>
      <SwitchRow icon="next" label={t({ en: 'Auto-play next surah', bn: 'পরের সূরা স্বয়ংক্রিয়ভাবে চালান', ar: 'تشغيل السورة التالية تلقائيًا' })} value={autoNext} onChange={(v) => usePlayerPrefs.getState().set({ autoNext: v })} last={!downloadsSupported} />
      {downloadsSupported ? (
        <Row
          icon="download"
          label={t({ en: 'Downloads', bn: 'ডাউনলোড', ar: 'التنزيلات' })}
          sub={count ? t({ en: `${count} surahs · ${formatBytes(bytes)}`, bn: `${n(count)}টি সূরা · ${formatBytes(bytes, n)}`, ar: `${n(count)} سورة · ${formatBytes(bytes, n)}` }) : t({ en: 'Listen offline', bn: 'অফলাইনে শুনুন', ar: 'استمع دون اتصال' })}
          onPress={() => openDownloads(true)}
          last
        />
      ) : null}
    </>
  )
}

function DailyAyahPrefs() {
  const { c } = useTheme()
  const { t, lang } = useI18n()
  const { enabled, hour, minute } = useDailyAyahPrefs()
  const set = useDailyAyahPrefs((s) => s.set)
  const toggle = async (v: boolean) => {
    if (!v) return set({ enabled: false })
    if (Platform.OS === 'web') return set({ enabled: true })
    const perm = await requestPermission()
    if (perm === 'granted') {
      set({ enabled: true })
      haptic.success()
      return
    }
    Alert.alert(
      t({ en: 'Notifications are off', bn: 'নোটিফিকেশন বন্ধ আছে', ar: 'الإشعارات متوقفة' }),
      t({ en: 'Allow notifications for Noor Quran in Settings to get the Ayah of the day.', bn: 'আজকের আয়াত পেতে সেটিংসে নূর কুরআনের নোটিফিকেশন চালু করুন।', ar: 'اسمح بإشعارات نور القرآن من الإعدادات لتصلك آية اليوم.' }),
      [
        { text: t({ en: 'Not now', bn: 'এখন নয়', ar: 'ليس الآن' }), style: 'cancel' },
        { text: t({ en: 'Open Settings', bn: 'সেটিংস খুলুন', ar: 'فتح الإعدادات' }), onPress: openSystemSettings },
      ],
    )
  }
  const step = (d: number) => {
    set(stepTime(hour, minute, d)) // the notification sync re-plans on every prefs change
  }
  const label = formatTime(hour, minute, lang)
  return (
    <>
      <SwitchRow icon="bell" label={t({ en: 'Ayah of the day', bn: 'আজকের আয়াত', ar: 'آية اليوم' })} sub={enabled ? t({ en: `Every day at ${label} — tap to read it`, bn: `প্রতিদিন ${label}-এ — ট্যাপ করে পড়ুন`, ar: `كل يوم الساعة ${label} — اضغط لقراءتها` }) : t({ en: 'A verse each morning, opened in the reader', bn: 'প্রতিদিন একটি আয়াত, রিডারে খুলবে', ar: 'آية كل يوم تُفتح في القارئ' })} value={enabled} onChange={(v) => void toggle(v)} last={!enabled} />
      {enabled ? (
        <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(120)}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, minHeight: 56, paddingVertical: space.sm }}>
            <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}>
              <Glyph name="clock" size={16} color={c.primary} weight="semibold" />
            </View>
            <Txt variant="body" weight="semi" style={{ flex: 1 }}>
              {t({ en: 'Time', bn: 'সময়', ar: 'الوقت' })}
            </Txt>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
              <IconButton icon="minus" size={34} label={t({ en: '15 minutes earlier', bn: '১৫ মিনিট আগে', ar: 'أبكر بـ١٥ دقيقة' })} haptics="select" onPress={() => step(-15)} onLongPress={() => step(-60)} />
              <Txt variant="callout" weight="bold" accessibilityLiveRegion="polite" style={{ minWidth: 84, textAlign: 'center', fontVariant: ['tabular-nums'], color: c.primary }}>
                {label}
              </Txt>
              <IconButton icon="plus" size={34} label={t({ en: '15 minutes later', bn: '১৫ মিনিট পরে', ar: 'أبعد بـ١٥ دقيقة' })} haptics="select" onPress={() => step(15)} onLongPress={() => step(60)} />
            </View>
          </View>
        </Animated.View>
      ) : null}
    </>
  )
}
