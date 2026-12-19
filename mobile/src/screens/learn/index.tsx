import { View } from 'react-native'
import { router } from 'expo-router'
import Animated from 'react-native-reanimated'
import { learnGuides } from '@shared/data/learn/guides'
import { Glyph, Icon, PressableScale, Txt } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { FeatureHero, enter } from '../more/kit'
import { ScholarNote } from './kit'

export function LearnHub() {
  const { c, shadow } = useTheme()
  const { t, lang } = useI18n()
  return (
    <Animated.ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingBottom: 120, gap: space.md }} showsVerticalScrollIndicator={false}>
      <FeatureHero icon="tajweed" arabic="اقْرَأْ بِاسْمِ رَبِّكَ ٱلَّذِي خَلَقَ" eyebrow={t({ en: 'Step by step', bn: 'ধাপে ধাপে', ar: 'خطوة بخطوة' })} title={t({ en: 'Learn the basics of worship', bn: 'ইবাদতের মৌলিক বিষয় শিখুন', ar: 'تعلّم أساسيات العبادة' })} subtitle={t({ en: 'Salah, wudu, tajweed, the six kalimas and the Arabic letters — with Bangla pronunciation and real Quran examples.', bn: 'নামাজ, অজু, তাজবীদ, ছয় কালিমা ও আরবি হরফ — বাংলা উচ্চারণ ও কুরআনের বাস্তব উদাহরণসহ।', ar: 'الصلاة والوضوء والتجويد والكلمات الست والحروف.' })} />
      {learnGuides.map((g, i) => (
        <Animated.View key={g.slug} entering={enter(i + 1)} style={{ paddingHorizontal: gutter }}>
          <PressableScale onPress={() => router.push(g.path as never)} scaleTo={0.985} accessibilityLabel={t(g.name)} style={[{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, borderRadius: radius.xl, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, borderCurve: 'continuous' }, shadow(1)]}>
            <View style={{ width: 62, height: 62, borderRadius: radius.lg, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center', borderCurve: 'continuous' }}>
              <Icon name={g.icon as never} size={42} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <Txt variant="subheading" weight="bold">
                {t(g.name)}
              </Txt>
              <Txt variant="caption" tone="muted" numberOfLines={3} script={lang === 'bn' ? 'bn' : 'en'}>
                {t(g.blurb)}
              </Txt>
              <Txt variant="micro" weight="bold" tone="gold" style={{ marginTop: 3 }}>
                {t(g.count)}
              </Txt>
            </View>
            <Glyph name="chevron.right" size={13} color={c.mutedForeground} />
          </PressableScale>
        </Animated.View>
      ))}
      <View style={{ paddingHorizontal: gutter, marginTop: space.md }}>
        <ScholarNote />
      </View>
    </Animated.ScrollView>
  )
}
