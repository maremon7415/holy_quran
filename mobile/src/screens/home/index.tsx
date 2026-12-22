import { useState } from 'react'
import { View } from 'react-native'
import { router } from 'expo-router'
import Animated, { FadeInDown, useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated'
import { Card, Icon, PressCard, SectionHeader, Txt, Glyph, PressableScale, Skeleton, TopEdge, type IconName } from '@/components/ui'
import { useTheme } from '@/theme/theme'
import { gutter, quranFonts, radius, space, spring, stagger } from '@/theme/tokens'
import { useI18n } from '@/hooks/use-i18n'
import { useVerse } from '@/data/queries'
import { useAppStore } from '@shared/lib/store'
import { getChapterLite } from '@shared/lib/quran/chapters'
import { curatedAyahKeys, getFamousAyah } from '@shared/lib/reader/famous'
import { useNow } from '@/hooks/use-now'
import { useNarrow } from '@/hooks/use-narrow'
import { useReader } from '@shared/lib/stores/reader'
import { WorshipTodayCard } from '@/screens/worship/today-card'
import { HomeHero } from './hero'
import { Shelf } from './shelf'
import { GradientBar } from '@/screens/_shared/gradient-bar'
import type { Tr } from '@shared/lib/i18n/t'
import { useTabBarInset } from '@/hooks/use-tab-bar-inset'

const enter = (i: number) => FadeInDown.springify().damping(spring.soft.damping).stiffness(spring.soft.stiffness).delay(stagger(i, 45))

export function HomeScreen() {
  const tabInset = useTabBarInset(120)
  const y = useSharedValue(0)
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y
  })
  const [heroH, setHeroH] = useState(0)
  return (
    <>
    <Animated.ScrollView onScroll={onScroll} scrollEventThrottle={16} contentInsetAdjustmentBehavior="never" contentContainerStyle={{ paddingBottom: tabInset }} showsVerticalScrollIndicator={false}>
      <View onLayout={(e) => setHeroH(e.nativeEvent.layout.height)}>
        <HomeHero scrollY={y} />
      </View>
      <Animated.View entering={enter(1)}>
        <ContinueReading />
        <Shelf />
      </Animated.View>
      <Animated.View entering={enter(2)}>
        <QuickActions />
      </Animated.View>
      <Animated.View entering={enter(3)} style={{ marginTop: space.xl }}>
        <WorshipTodayCard />
      </Animated.View>
      <Animated.View entering={enter(4)}>
        <AyahOfTheDay />
      </Animated.View>
      <Animated.View entering={enter(5)}>
        <Streak />
      </Animated.View>
    </Animated.ScrollView>
    <TopEdge scrollY={y} hero={heroH} />
    </>
  )
}

function ContinueReading() {
  const { c } = useTheme()
  const { t, n, lang } = useI18n()
  const recent = useAppStore((s) => s.recentlyViewed[0])
  const progress = useAppStore((s) => (recent ? s.readingProgress[recent.surahNumber] : undefined))
  const id = recent?.surahNumber ?? 1
  const ayah = recent?.lastAyahRead ?? 1
  const ch = getChapterLite(id)
  const narrow = useNarrow()
  const pct = progress?.totalAyahs ? Math.min(1, (progress.versesRead ?? 0) / progress.totalAyahs) : recent ? ayah / ch.versesCount : 0
  return (
    <PressCard onPress={() => router.push({ pathname: '/surah/[id]', params: { id: String(id), ayah: String(ayah) } })} style={{ marginHorizontal: gutter, marginTop: space.lg }} accessibilityLabel={`${recent ? t({ en: 'Continue reading', bn: 'পড়া চালিয়ে যান', ar: 'تابع القراءة' }) : t({ en: 'Begin with', bn: 'শুরু করুন', ar: 'ابدأ بـ' })}: ${lang === 'bn' ? ch.nameBn : lang === 'ar' ? ch.nameArabic : ch.nameSimple}, ${t({ en: 'Ayah', bn: 'আয়াত', ar: 'آية' })} ${n(ayah)}`}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <View style={{ width: 52, height: 52, borderRadius: radius.lg, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="read" size={34} />
        </View>
        <View style={{ flex: 1 }}>
          <Txt variant="micro" weight="bold" tone="primary" numberOfLines={1} style={{ textTransform: lang === 'en' ? 'uppercase' : 'none', letterSpacing: lang === 'en' ? 1.2 : 0 }}>
            {recent ? t({ en: 'Continue reading', bn: 'পড়া চালিয়ে যান', ar: 'تابع القراءة' }) : t({ en: 'Begin with', bn: 'শুরু করুন', ar: 'ابدأ بـ' })}
          </Txt>
          <Txt variant="subheading" weight="bold" numberOfLines={2}>
            {lang === 'bn' ? ch.nameBn : lang === 'ar' ? ch.nameArabic : ch.nameSimple}
          </Txt>
          <Txt variant="caption" tone="muted" numberOfLines={1}>
            {t({ en: 'Ayah', bn: 'আয়াত', ar: 'آية' })} {n(ayah)} / {n(ch.versesCount)}
          </Txt>
        </View>
        {narrow ? null : (
          <Txt variant="title" script="ar" color={c.gold} style={{ fontFamily: 'Amiri_700Bold' }}>
            {ch.nameArabic}
          </Txt>
        )}
      </View>
      <GradientBar value={pct} style={{ marginTop: space.md }} />
    </PressCard>
  )
}

const ACTIONS: { icon: IconName; label: Tr; href: string }[] = [
  { icon: 'quran', label: { en: 'Quran', bn: 'কুরআন', ar: 'القرآن' }, href: '/quran' },
  { icon: 'listen', label: { en: 'Listen', bn: 'শুনুন', ar: 'استمع' }, href: '/listen' },
  { icon: 'dua', label: { en: 'Duas', bn: 'দোয়া', ar: 'الأدعية' }, href: '/duas' },
  { icon: 'tasbih', label: { en: 'Tasbih', bn: 'তাসবিহ', ar: 'التسبيح' }, href: '/tasbih' },
  { icon: 'qibla', label: { en: 'Qibla', bn: 'কিবলা', ar: 'القبلة' }, href: '/qibla' },
  { icon: 'names', label: { en: '99 Names', bn: '৯৯ নাম', ar: 'الأسماء' }, href: '/names' },
  { icon: 'note', label: { en: 'Hadith', bn: 'হাদিস', ar: 'الحديث' }, href: '/hadith' },
  { icon: 'sparkle', label: { en: 'Ask', bn: 'জিজ্ঞাসা', ar: 'اسأل' }, href: '/ask' },
]

function QuickActions() {
  const { c } = useTheme()
  const { t } = useI18n()
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: gutter - space.xs, marginTop: space.xl }}>
      {ACTIONS.map((a) => (
        <PressableScale key={a.href} onPress={() => router.push(a.href as never)} scaleTo={0.92} accessibilityLabel={t(a.label)} style={{ width: '25%', alignItems: 'center', paddingVertical: space.sm, gap: space.xs + 2 }}>
          <View style={{ width: 60, height: 60, borderRadius: radius.lg, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, alignItems: 'center', justifyContent: 'center', borderCurve: 'continuous' }}>
            <Icon name={a.icon} size={36} />
          </View>
          <Txt variant="caption" weight="semi" center numberOfLines={2}>
            {t(a.label)}
          </Txt>
        </PressableScale>
      ))}
    </View>
  )
}

function AyahOfTheDay() {
  const { c } = useTheme()
  const { t, n, lang } = useI18n()
  const font = useReader((s) => s.arabicFont)
  const now = useNow(3_600_000)
  const day = Math.floor((now - new Date(now).getTimezoneOffset() * 60_000) / 864e5)
  const key = curatedAyahKeys[day % curatedAyahKeys.length]
  const [s, a] = key.split(':').map(Number)
  const { data: v } = useVerse(s, a)
  const famous = getFamousAyah(key)
  const ch = getChapterLite(s)
  return (
    <>
      <SectionHeader title={t({ en: 'Ayah of the day', bn: 'আজকের আয়াত', ar: 'آية اليوم' })} />
      <PressCard variant="gold" accessibilityLabel={v ? undefined : t({ en: 'Ayah of the day', bn: 'আজকের আয়াত', ar: 'آية اليوم' })} onPress={() => router.push({ pathname: '/surah/[id]', params: { id: String(s), ayah: String(a) } })} style={{ marginHorizontal: gutter }}>
        {famous ? (
          <Txt variant="caption" weight="bold" tone="gold" style={{ marginBottom: space.sm }}>
            {t(famous as Tr)}
          </Txt>
        ) : null}
        {v ? (
          <>
            <Txt script="ar" style={{ fontFamily: quranFonts[font].family, fontSize: 26, lineHeight: 26 * quranFonts[font].lineHeight, color: c.arabic, textAlign: 'right' }}>
              {v.ar}
            </Txt>
            <Txt variant="callout" script={lang === 'bn' ? 'bn' : 'en'} style={{ marginTop: space.md }} tone="fg">
              {lang === 'bn' ? v.bn : v.en}
            </Txt>
          </>
        ) : (
          <View style={{ gap: space.sm }}>
            <Skeleton h={28} />
            <Skeleton h={16} w="80%" />
          </View>
        )}
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: space.md, gap: space.xs }}>
          <Txt variant="caption" weight="bold" tone="gold">
            {lang === 'bn' ? ch.nameBn : lang === 'ar' ? ch.nameArabic : ch.nameSimple} {n(key)}
          </Txt>
          <Glyph name="chevron.right" size={11} color={c.gold} />
        </View>
      </PressCard>
    </>
  )
}

function Streak() {
  const { c } = useTheme()
  const { t, n } = useI18n()
  const stats = useAppStore((s) => s.readingStats)
  const items = [
    { icon: 'streak' as const, value: stats.currentStreak, label: { en: 'Day streak', bn: 'দিনের ধারা', ar: 'أيام متتالية' } },
    { icon: 'read' as const, value: stats.totalVersesRead, label: { en: 'Ayahs read', bn: 'আয়াত পড়া', ar: 'آيات مقروءة' } },
    { icon: 'khatam' as const, value: stats.totalSurahsRead, label: { en: 'Surahs done', bn: 'সূরা সম্পন্ন', ar: 'سور مكتملة' } },
  ]
  return (
    <>
      <SectionHeader title={t({ en: 'Your journey', bn: 'আপনার যাত্রা', ar: 'رحلتك' })} action={t({ en: 'See all', bn: 'সব দেখুন', ar: 'عرض الكل' })} onAction={() => router.navigate('/journey')} />
      <View style={{ flexDirection: 'row', gap: space.md, paddingHorizontal: gutter }}>
        {items.map((it) => (
          <Card key={it.icon} style={{ flex: 1, alignItems: 'flex-start', gap: space.xs }} pad={space.md}>
            <Icon name={it.icon} size={28} />
            <Txt variant="title" script="display" weight="bold" style={{ fontVariant: ['tabular-nums'] }} color={c.foreground}>
              {n(it.value)}
            </Txt>
            <Txt variant="caption" tone="muted" numberOfLines={2}>
              {t(it.label)}
            </Txt>
          </Card>
        ))}
      </View>
    </>
  )
}
