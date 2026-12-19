import { useState } from 'react'
import { View } from 'react-native'
import { router } from 'expo-router'
import Animated from 'react-native-reanimated'
import { FlashList } from '@shopify/flash-list'
import { featured, hadithOfTheDay } from '@shared/lib/hadith/featured'
import { collectionMeta } from '@shared/lib/hadith/collections'
import { parseHadithReference } from '@shared/lib/hadith/search-utils'
import { Glyph, Icon, PressableScale, Txt } from '@/components/ui'
import { allCollections } from '@/features/hadith/index-data'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { FeatureHero, Pill, SearchField, enter } from '../more/kit'
import { AUTH_LABEL } from './common'

export function HadithHome() {
  const { t, n, lang } = useI18n()
  const { c, shadow } = useTheme()
  const [q, setQ] = useState('')
  const ref = q.trim() ? parseHadithReference(q) : null
  const day = hadithOfTheDay()
  const dayMeta = collectionMeta(day.c)!
  const cols = allCollections()
  return (
    <FlashList
      data={cols}
      keyExtractor={(x) => x.slug}
      contentInsetAdjustmentBehavior="automatic"
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={{ paddingBottom: 120 }}
      ListHeaderComponent={
        <View>
          <FeatureHero icon="note" eyebrow={t({ en: 'The Prophet’s ﷺ words', bn: 'নবী ﷺ-এর বাণী', ar: 'أقوال النبي ﷺ' })} title={t({ en: 'Hadith library', bn: 'হাদিস ভান্ডার', ar: 'مكتبة الحديث' })} subtitle={t({ en: 'Nine collections with Arabic, English and Bangla, graded where scholars have graded them.', bn: 'আরবি, ইংরেজি ও বাংলাসহ নয়টি সংকলন; আলেমদের দেওয়া মান উল্লেখসহ।', ar: 'تسع مجموعات بالعربية والإنجليزية والبنغالية مع الأحكام.' })} />
          <View style={{ paddingHorizontal: gutter, paddingTop: space.lg, gap: space.sm }}>
            <SearchField value={q} onChangeText={setQ} placeholder={t({ en: 'Go to a hadith: “Bukhari 1”, “Muslim 2564”', bn: 'হাদিসে যান: “বুখারী ১”, “মুসলিম ২৫৬৪”', ar: 'اذهب إلى حديث: «البخاري 1»' })} />
            {ref ? (
              <Animated.View entering={enter(0, 0)}>
                <PressableScale onPress={() => router.push({ pathname: '/hadith/[collection]/[number]', params: { collection: ref.collection, number: String(ref.number) } })} accessibilityLabel={`${t(collectionMeta(ref.collection)!.name)} ${ref.number}`} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, borderRadius: radius.lg, backgroundColor: c.accent, borderWidth: 1, borderColor: c.primary }}>
                  <Glyph name="arrow.right" size={16} color={c.primary} weight="bold" />
                  <Txt variant="callout" weight="bold" tone="primary" style={{ flex: 1 }}>
                    {t(collectionMeta(ref.collection)!.name)} · {t({ en: 'Hadith', bn: 'হাদিস', ar: 'حديث' })} {n(ref.number)}
                  </Txt>
                </PressableScale>
              </Animated.View>
            ) : null}
          </View>
          <Animated.View entering={enter(1)} style={{ paddingHorizontal: gutter, marginTop: space.lg }}>
            <PressableScale onPress={() => router.push({ pathname: '/hadith/[collection]/[number]', params: { collection: day.c, number: String(day.n) } })} scaleTo={0.985} accessibilityLabel={t({ en: 'Hadith of the day', bn: 'আজকের হাদিস', ar: 'حديث اليوم' })} style={[{ padding: space.lg, borderRadius: radius.xl, backgroundColor: c.goldSoft, gap: space.xs, borderCurve: 'continuous' }]}>
              <Txt variant="micro" weight="bold" tone="gold" style={{ textTransform: 'uppercase', letterSpacing: 1.2 }}>
                {t({ en: 'Hadith of the day', bn: 'আজকের হাদিস', ar: 'حديث اليوم' })}
              </Txt>
              <Txt variant="subheading" script="display" weight="bold">
                {lang === 'bn' ? day.bn : day.en}
              </Txt>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Txt variant="caption" weight="bold" tone="gold">
                  {t(dayMeta.name)} {n(day.n)}
                </Txt>
                <Glyph name="chevron.right" size={11} color={c.gold} />
              </View>
            </PressableScale>
          </Animated.View>
          <View accessibilityRole="header" style={{ paddingHorizontal: gutter, marginTop: space.xl, marginBottom: space.sm }}>
            <Txt variant="heading" script="display" weight="semi">
              {t({ en: 'Collections', bn: 'সংকলনসমূহ', ar: 'المجموعات' })}
            </Txt>
          </View>
        </View>
      }
      renderItem={({ item, index }) => (
        <Animated.View entering={enter(index + 2, 30)} style={{ paddingHorizontal: gutter, paddingVertical: space.xs + 1 }}>
          <PressableScale onPress={() => router.push({ pathname: '/hadith/[collection]', params: { collection: item.slug } })} scaleTo={0.985} accessibilityLabel={`${t(item.meta.name)}, ${item.index.count}`} style={[{ backgroundColor: c.card, borderRadius: radius.xl, borderWidth: 1, borderColor: c.border, padding: space.lg, flexDirection: 'row', gap: space.md, alignItems: 'center', borderCurve: 'continuous' }, shadow(1)]}>
            <View style={{ width: 56, height: 56, borderRadius: radius.lg, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center', borderCurve: 'continuous' }}>
              <Icon name={item.meta.icon as never} size={38} />
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <Txt variant="subheading" weight="bold" numberOfLines={1}>
                {t(item.meta.name)}
              </Txt>
              <Txt variant="caption" tone="muted" numberOfLines={1}>
                {t(item.meta.compiler)}
              </Txt>
              <View style={{ flexDirection: 'row', gap: space.xs + 2, marginTop: 3, flexWrap: 'wrap' }}>
                <Pill label={`${n(item.index.count.toLocaleString('en'))} ${t({ en: 'hadith', bn: 'হাদিস', ar: 'حديث' })}`} tone="accent" />
                <Pill label={t(AUTH_LABEL[item.meta.authenticity])} tone={item.meta.authenticity === 'consensus' ? 'primary' : 'muted'} />
              </View>
            </View>
            <Glyph name="chevron.right" size={13} color={c.mutedForeground} />
          </PressableScale>
        </Animated.View>
      )}
      ListFooterComponent={
        <Txt variant="micro" tone="muted" center style={{ marginTop: space.xl, paddingHorizontal: gutter }}>
          {t({ en: `Texts from the open hadith corpus (jsDelivr), loaded on demand · ${featured.length} featured hadiths`, bn: 'টেক্সট উন্মুক্ত হাদিস কর্পাস (jsDelivr) থেকে প্রয়োজনমতো লোড হয়', ar: 'النصوص من مدونة الحديث المفتوحة' })}
        </Txt>
      }
    />
  )
}
