/** End of a surah / juz: a closing ornament and cards to the previous / next one. */
import { memo } from 'react'
import { View } from 'react-native'
import { router } from 'expo-router'
import Svg, { Polygon } from 'react-native-svg'
import { chapters } from '@shared/lib/quran/chapters'
import { getJuzName } from '@shared/lib/reader/juz'
import { Glyph, PressCard, Txt } from '@/components/ui'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { useI18n } from '@/hooks/use-i18n'
import { surahMeaning, surahName } from '@/features/reader/format'

const STAR = '50,2 63.6,17.2 84,16 82.8,36.4 98,50 82.8,63.6 84,84 63.6,82.8 50,98 36.4,82.8 16,84 17.2,63.6 2,50 17.2,36.4 16,16 36.4,17.2'

export const ReaderFooter = memo(function ReaderFooter({ s, juz }: { s?: number; juz?: number }) {
  const { c } = useTheme()
  const { t, n, lang, rtl } = useI18n()
  const go = (id: number) => router.replace({ pathname: '/surah/[id]', params: { id: String(id) } })
  const goJuz = (j: number) => router.replace({ pathname: '/juz/[n]', params: { n: String(j) } })
  const prev = juz ? (juz > 1 ? juz - 1 : null) : s && s > 1 ? s - 1 : null
  const next = juz ? (juz < 30 ? juz + 1 : null) : s && s < 114 ? s + 1 : null
  return (
    <View style={{ paddingHorizontal: gutter, paddingTop: space.xxl, gap: space.lg }}>
      <View style={{ alignItems: 'center', gap: space.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <View style={{ height: 1, width: 48, backgroundColor: c.gold, opacity: 0.45 }} />
          <Svg width={22} height={22} viewBox="0 0 100 100">
            <Polygon points={STAR} fill={c.goldSoft} stroke={c.gold} strokeWidth={5} />
          </Svg>
          <View style={{ height: 1, width: 48, backgroundColor: c.gold, opacity: 0.45 }} />
        </View>
        <Txt script="ar" center color={c.gold} style={{ fontFamily: 'Amiri_700Bold', fontSize: 22, lineHeight: 44 }}>
          صَدَقَ ٱللَّهُ ٱلْعَظِيمُ
        </Txt>
        <Txt variant="caption" tone="muted" center>
          {juz
            ? t({ en: `End of Juz ${juz}`, bn: `পারা ${n(juz)} শেষ`, ar: `نهاية الجزء ${juz}` })
            : t({ en: `End of ${surahName(s ?? 1, 'en')}`, bn: `${surahName(s ?? 1, 'bn')} সমাপ্ত`, ar: `نهاية سورة ${chapters[(s ?? 1) - 1]?.nameArabic}` })}
        </Txt>
      </View>
      {next ? (
        <PressCard variant="accent" onPress={() => (juz ? goJuz(next) : go(next))} accessibilityLabel={t({ en: 'Next', bn: 'পরবর্তী', ar: 'التالي' })} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <View style={{ flex: 1 }}>
            <Txt variant="micro" weight="bold" tone="accent" style={{ textTransform: 'uppercase' }}>
              {t({ en: 'Continue to', bn: 'পরবর্তী', ar: 'التالي' })}
            </Txt>
            <Txt variant="heading" script="display" weight="bold">
              {juz ? `${t({ en: 'Juz', bn: 'পারা', ar: 'الجزء' })} ${n(next)}` : surahName(next, lang)}
            </Txt>
            <Txt variant="caption" tone="muted" numberOfLines={1}>
              {juz ? (lang === 'bn' ? getJuzName(next).bn : getJuzName(next).tl) : surahMeaning(next, lang)}
            </Txt>
          </View>
          <Txt script="ar" color={c.gold} style={{ fontFamily: 'Amiri_700Bold', fontSize: 26, lineHeight: 52 }}>
            {juz ? getJuzName(next).ar : chapters[next - 1].nameArabic}
          </Txt>
          <View style={{ width: 40, height: 40, borderRadius: radius.pill, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' }}>
            <Glyph name={rtl ? 'chevron.left' : 'chevron.right'} size={16} color={c.primaryForeground} weight="bold" />
          </View>
        </PressCard>
      ) : null}
      {prev ? (
        <PressCard variant="outline" pad={space.md} onPress={() => (juz ? goJuz(prev) : go(prev))} accessibilityLabel={t({ en: 'Previous', bn: 'পূর্ববর্তী', ar: 'السابق' })} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Glyph name={rtl ? 'chevron.right' : 'chevron.left'} size={14} color={c.mutedForeground} weight="bold" />
          <Txt variant="caption" tone="muted" weight="semi">
            {t({ en: 'Previous', bn: 'পূর্ববর্তী', ar: 'السابق' })}
          </Txt>
          <Txt variant="callout" weight="bold" style={{ flex: 1 }} numberOfLines={1}>
            {juz ? `${t({ en: 'Juz', bn: 'পারা', ar: 'الجزء' })} ${n(prev)}` : surahName(prev, lang)}
          </Txt>
        </PressCard>
      ) : null}
    </View>
  )
})
