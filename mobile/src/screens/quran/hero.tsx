/**
 * The Quran tab's header — the web's /quran hero (components/pages/quran.tsx + quran-index.tsx):
 * a patterned card with a top glow, the gold ٱلْقُرْآنُ ٱلْكَرِيمُ calligraphy, the title and corpus facts
 * (fade-up 0/60/120 ms), then "Continue reading" (gradient progress bar springing in) and the Popular chips.
 */
import { memo } from 'react'
import { StyleSheet, View, useWindowDimensions } from 'react-native'
import { router } from 'expo-router'
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { chapters, surahNamesBn } from '@shared/lib/quran/chapters'
import { useAppStore } from '@shared/lib/store'
import { Card, GirihPattern, Icon, PressableScale, PressCard, Txt } from '@/components/ui'
import { useTheme } from '@/theme/theme'
import { gutter, quranFonts, radius, space } from '@/theme/tokens'
import { useI18n } from '@/hooks/use-i18n'
import { useNarrow } from '@/hooks/use-narrow'
import { GradientBar } from '@/screens/_shared/gradient-bar'

const up = (ms: number) => FadeInDown.duration(520).delay(ms).springify().damping(22).stiffness(180)

const POPULAR = [
  { id: 36, ayah: undefined, en: 'Yasin', bn: 'ইয়াসিন', ar: 'يس' },
  { id: 67, ayah: undefined, en: 'Al-Mulk', bn: 'মুলক', ar: 'الملك' },
  { id: 18, ayah: undefined, en: 'Al-Kahf', bn: 'কাহফ', ar: 'الكهف' },
  { id: 55, ayah: undefined, en: 'Ar-Rahman', bn: 'আর-রহমান', ar: 'الرحمن' },
  { id: 2, ayah: 255, en: 'Ayatul Kursi', bn: 'আয়াতুল কুরসি', ar: 'آية الكرسي' },
  { id: 56, ayah: undefined, en: "Al-Waqi'ah", bn: 'ওয়াকিয়া', ar: 'الواقعة' },
] as const

const open = (id: number, ayah?: number) => router.push({ pathname: '/surah/[id]', params: ayah ? { id: String(id), ayah: String(ayah) } : { id: String(id) } })

export const QuranHero = memo(function QuranHero() {
  const { c } = useTheme()
  const { t, lang } = useI18n()
  const { width } = useWindowDimensions()
  const w = width - gutter * 2
  return (
    <View style={{ paddingHorizontal: gutter, paddingTop: space.sm }}>
      <Card pad={0} style={{ overflow: 'hidden', borderRadius: radius.xxl, paddingHorizontal: space.lg, paddingTop: space.xxl, paddingBottom: space.lg }}>
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <GirihPattern color={c.gold} opacity={c.patternOpacity} size={88} />
          {/* radial glow bleeding from the top edge (web: radial-gradient(closest-side, var(--glow), transparent)) */}
          <Svg width={w} height={220} style={{ position: 'absolute', top: -110 }}>
            <Defs>
              <RadialGradient id="qh-glow" cx="50%" cy="50%" rx="50%" ry="50%">
                <Stop offset="0" stopColor={c.primary} stopOpacity={c.dark ? 0.28 : 0.16} />
                <Stop offset="1" stopColor={c.primary} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Ellipse cx={w / 2} cy={110} rx={w * 0.75} ry={110} fill="url(#qh-glow)" />
          </Svg>
        </View>
        <Animated.View entering={up(0)}>
          <Txt script="ar" center color={c.gold} style={{ fontFamily: quranFonts['amiri-quran'].family, fontSize: 40, lineHeight: 80, marginBottom: space.xs }} accessibilityElementsHidden importantForAccessibility="no">
            ٱلْقُرْآنُ ٱلْكَرِيمُ
          </Txt>
        </Animated.View>
        <Animated.View entering={up(60)}>
          <Txt variant="title" script="display" weight="bold" center accessibilityRole="header">
            {t({ en: 'The Noble Quran', bn: 'আল কুরআনুল কারীম', ar: 'القرآن الكريم' })}
          </Txt>
        </Animated.View>
        <Animated.View entering={up(120)} style={{ marginTop: space.sm }}>
          <Txt variant="callout" tone="muted" center>
            {t({ en: '114 surahs · 30 juz · 6,236 ayahs — with English & Bangla translation, word-by-word, tajweed and tafsir.', bn: '১১৪টি সূরা · ৩০ পারা · ৬,২৩৬ আয়াত — বাংলা উচ্চারণ, অনুবাদ, শব্দে শব্দে অর্থ, তাজবীদ ও তাফসীরসহ।', ar: '١١٤ سورة · ٣٠ جزءًا · ٦٢٣٦ آية — مع الترجمة ومعاني الكلمات والتجويد والتفسير.' })}
          </Txt>
          {lang === 'en' ? (
            <Txt variant="caption" tone="muted" script="bn" center style={{ marginTop: 2 }}>
              বাংলা ও ইংরেজি অনুবাদসহ সম্পূর্ণ আল কুরআন
            </Txt>
          ) : null}
        </Animated.View>
        <Animated.View entering={up(180)} style={{ marginTop: space.xl, gap: space.md }}>
          <ContinueCard />
          <Popular />
        </Animated.View>
      </Card>
    </View>
  )
})

function ContinueCard() {
  const { c } = useTheme()
  const { t, n, lang } = useI18n()
  const narrow = useNarrow()
  const last = useAppStore((s) => s.recentlyViewed[0])
  const prog = useAppStore((s) => (last ? s.readingProgress[last.surahNumber] : undefined))
  const ch = last ? chapters[last.surahNumber - 1] : undefined
  const pct = ch && prog ? Math.min(1, (prog.versesRead ?? 0) / ch.versesCount) : 0
  const name = (id: number) => (lang === 'bn' ? `সূরা ${surahNamesBn[id - 1]}` : lang === 'ar' ? `سورة ${chapters[id - 1].nameArabic}` : `Surah ${chapters[id - 1].nameSimple}`)
  return (
    <PressCard
      pad={space.lg}
      haptics="tap"
      onPress={() => (ch && last ? open(ch.id, last.lastAyahRead > 1 ? last.lastAyahRead : undefined) : open(1))}
      accessibilityLabel={ch ? `${t({ en: 'Continue reading', bn: 'পড়া চালিয়ে যান', ar: 'تابع القراءة' })}: ${name(ch.id)}` : t({ en: 'Begin with Al-Fatihah', bn: 'আল-ফাতিহা দিয়ে শুরু করুন', ar: 'ابدأ بالفاتحة' })}
      style={{ overflow: 'hidden', flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <GirihPattern color={c.gold} opacity={c.patternOpacity * 0.8} size={72} />
      </View>
      <View style={{ width: 56, height: 56, borderRadius: radius.lg, borderCurve: 'continuous', backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={ch ? 'read' : 'quran'} size={34} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Txt variant="micro" weight="bold" tone="primary" numberOfLines={1} style={{ textTransform: lang === 'en' ? 'uppercase' : 'none', letterSpacing: lang === 'en' ? 1.2 : 0 }}>
          {ch ? t({ en: 'Continue reading', bn: 'পড়া চালিয়ে যান', ar: 'تابع القراءة' }) : t({ en: 'Begin your journey', bn: 'যাত্রা শুরু করুন', ar: 'ابدأ رحلتك' })}
        </Txt>
        <Txt variant="subheading" script="display" weight="bold" numberOfLines={2} style={{ marginTop: 2 }}>
          {name(ch?.id ?? 1)}
        </Txt>
        <Txt variant="caption" tone="muted" numberOfLines={2}>
          {ch && last
            ? `${t({ en: `Ayah ${last.lastAyahRead} of ${ch.versesCount}`, bn: `আয়াত ${n(last.lastAyahRead)} / ${n(ch.versesCount)}`, ar: `الآية ${last.lastAyahRead} من ${ch.versesCount}` })} · ${n(Math.round(pct * 100))}%`
            : t({ en: 'The Opening · 7 ayahs', bn: 'সূচনা · ৭ আয়াত', ar: 'الفاتحة · ٧ آيات' })}
        </Txt>
        {ch ? <GradientBar value={pct} style={{ marginTop: space.sm }} /> : null}
      </View>
      {narrow ? null : (
        <Txt script="ar" color={c.gold} style={{ fontFamily: 'Amiri_700Bold', fontSize: 24, lineHeight: 38 }}>
          {chapters[(ch?.id ?? 1) - 1].nameArabic}
        </Txt>
      )}
    </PressCard>
  )
}

function Popular() {
  const { c } = useTheme()
  const { t, lang } = useI18n()
  return (
    <Card pad={space.lg}>
      <Txt variant="micro" weight="bold" tone="muted" style={{ textTransform: lang === 'en' ? 'uppercase' : 'none', letterSpacing: lang === 'en' ? 1.8 : 0, marginBottom: space.sm + 2 }}>
        {t({ en: 'Popular', bn: 'জনপ্রিয়', ar: 'الأكثر قراءة' })}
      </Txt>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.xs + 2, rowGap: space.sm }}>
        {POPULAR.map((x) => (
          <PressableScale key={x.en} haptics="select" scaleTo={0.94} onPress={() => open(x.id, x.ayah)} accessibilityRole="link" accessibilityLabel={t(x)} hitSlop={{ top: 4, bottom: 4 }} style={{ paddingHorizontal: space.md, height: 36, borderRadius: radius.pill, backgroundColor: c.secondary, justifyContent: 'center' }}>
            <Txt variant="caption" weight="semi">
              {t(x)}
            </Txt>
          </PressableScale>
        ))}
      </View>
    </Card>
  )
}
