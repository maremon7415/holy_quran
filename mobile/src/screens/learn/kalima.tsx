import { View } from 'react-native'
import Animated from 'react-native-reanimated'
import { kalimas } from '@shared/data/learn/kalima'
import { StarBadge } from '@/components/star-badge'
import { Txt } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { ArabicText, FeatureHero, Pill, enter } from '../more/kit'
import { QuranRefs, ScholarNote, SourceLine } from './kit'

export function KalimaScreen() {
  const { t, n, lang } = useI18n()
  const { c, shadow } = useTheme()
  return (
    <Animated.ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingBottom: 120, gap: space.lg }} showsVerticalScrollIndicator={false}>
      <FeatureHero icon="sparkle" eyebrow={t({ en: 'Six kalimas', bn: 'ছয় কালিমা', ar: 'الكلمات الست' })} title={t({ en: 'The words of faith', bn: 'ঈমানের বাক্যসমূহ', ar: 'كلمات الإيمان' })} subtitle={t({ en: 'Arabic, Bangla pronunciation, meaning and where each phrase comes from.', bn: 'আরবি, বাংলা উচ্চারণ, অর্থ ও প্রতিটি বাক্যের উৎস।', ar: 'العربية والنطق والمعنى ومصدر كل عبارة.' })} />
      <View style={{ paddingHorizontal: gutter, gap: space.lg }}>
        {kalimas.map((k, i) => (
          <Animated.View key={k.slug} entering={enter(i + 1)} style={[{ padding: space.xl, borderRadius: radius.xxl, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, gap: space.md, borderCurve: 'continuous' }, shadow(1)]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              <StarBadge label={n(k.n)} size={44} active />
              <View style={{ flex: 1 }}>
                <Txt variant="subheading" weight="bold" accessibilityRole="header">
                  {lang === 'bn' ? k.name.bn : k.name.en}
                </Txt>
                <Txt variant="caption" tone="muted">
                  {t(k.nameMeaning)}
                </Txt>
              </View>
              <Txt script="ar" style={{ fontFamily: 'Amiri_700Bold', fontSize: 20, color: c.gold, lineHeight: 36 }}>
                {k.name.ar}
              </Txt>
            </View>
            <View style={{ padding: space.lg, borderRadius: radius.xl, backgroundColor: c.accent, gap: space.sm, borderCurve: 'continuous' }}>
              <ArabicText size={28} center selectable>
                {k.ar}
              </ArabicText>
              <Txt variant="callout" weight="semi" tone="primary" center script={lang === 'bn' ? 'bn' : 'en'} selectable>
                {lang === 'bn' ? k.bn : k.tl}
              </Txt>
            </View>
            <Txt variant="callout" script={lang === 'bn' ? 'bn' : 'en'}>
              {t(k.meaning)}
            </Txt>
            <Txt variant="caption" tone="muted">
              {t(k.note)}
            </Txt>
            {k.commonlyTaught ? <Pill label={t({ en: 'Commonly taught wording', bn: 'প্রচলিতভাবে শেখানো পাঠ', ar: 'صيغة متداولة' })} tone="gold" /> : null}
            {k.quran?.length ? <QuranRefs refs={k.quran} /> : null}
            <SourceLine hadith={k.hadith} dua={k.dua} />
          </Animated.View>
        ))}
        <ScholarNote />
      </View>
    </Animated.ScrollView>
  )
}
