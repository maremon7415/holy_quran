import { View } from 'react-native'
import { router } from 'expo-router'
import Animated from 'react-native-reanimated'
import { tajweedGroups, tajweedRules, type TajweedGroup } from '@shared/data/learn/tajweed'
import { Glyph, PressableScale, Txt } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { DisplayArabic, FeatureHero, enter } from '../more/kit'
import { ScholarNote, SectionTitle } from './kit'
import { tajweedColor } from './tajweed'

export function TajweedList() {
  const { t, n, lang } = useI18n()
  const { c, dark } = useTheme()
  const groups = Object.keys(tajweedGroups) as TajweedGroup[]
  let k = 0
  return (
    <Animated.ScrollView contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
      <FeatureHero icon="tajweed" eyebrow={t({ en: `${tajweedRules.length} rules`, bn: `${n(tajweedRules.length)}টি নিয়ম`, ar: `${tajweedRules.length} حكمًا` })} title={t({ en: 'Tajweed, in colour', bn: 'রঙিন তাজবীদ', ar: 'التجويد بالألوان' })} subtitle={t({ en: 'Definitions, letters, pronunciation and real ayahs coloured by rule.', bn: 'সংজ্ঞা, হরফ, উচ্চারণ ও নিয়ম অনুযায়ী রঙিন আয়াত।', ar: 'التعريفات والحروف وآيات ملوّنة بحسب الحكم.' })} />
      <View style={{ paddingHorizontal: gutter }}>
        {groups.map((g) => {
          const rules = tajweedRules.filter((r) => r.group === g)
          if (!rules.length) return null
          return (
            <View key={g}>
              <SectionTitle>{t(tajweedGroups[g].title)}</SectionTitle>
              <Txt variant="caption" tone="muted" style={{ marginTop: -space.sm, marginBottom: space.md }}>
                {t(tajweedGroups[g].blurb)}
              </Txt>
              <View style={{ gap: space.sm }}>
                {rules.map((r) => (
                  <Animated.View key={r.slug} entering={enter(k++, 20)}>
                    <PressableScale onPress={() => router.push({ pathname: '/learn/tajweed/[rule]', params: { rule: r.slug } })} scaleTo={0.985} accessibilityLabel={t(r.name)} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md + 2, borderRadius: radius.xl, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, borderCurve: 'continuous' }}>
                      <View style={{ width: 8, alignSelf: 'stretch', borderRadius: 4, backgroundColor: tajweedColor(r.cls, dark) ?? c.primary }} />
                      <View style={{ flex: 1 }}>
                        <Txt variant="callout" weight="bold" numberOfLines={2}>
                          {t(r.name)}
                        </Txt>
                        <Txt variant="caption" tone="muted" numberOfLines={2} script={lang === 'bn' ? 'bn' : 'en'}>
                          {t(r.summary)}
                        </Txt>
                      </View>
                      <DisplayArabic size={22} color={tajweedColor(r.cls, dark) ?? c.arabic} style={{ minWidth: 60 }}>
                        {r.ar}
                      </DisplayArabic>
                      <Glyph name="chevron.right" size={12} color={c.mutedForeground} />
                    </PressableScale>
                  </Animated.View>
                ))}
              </View>
            </View>
          )
        })}
        <View style={{ marginTop: space.xl }}>
          <ScholarNote />
        </View>
      </View>
    </Animated.ScrollView>
  )
}
