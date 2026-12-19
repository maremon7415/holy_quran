import { useState } from 'react'
import { View } from 'react-native'
import { Stack, router } from 'expo-router'
import Animated from 'react-native-reanimated'
import { FlashList } from '@shopify/flash-list'
import { collectionMeta, resolveCollectionSlug } from '@shared/lib/hadith/collections'
import { clipText } from '@shared/lib/hadith/text'
import { Glyph, PressableScale, Skeleton, StateView, Txt } from '@/components/ui'
import { StarBadge } from '@/components/star-badge'
import { bookRow } from '@/features/hadith/index-data'
import { BOOK_PAGE_SIZE, type BookItem } from '@/features/hadith/model'
import { useBook } from '@/features/hadith/queries'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { ArabicText, enter } from '../more/kit'
import { HadithError } from './common'

export function BookScreen({ slug: raw, book }: { slug: string; book: number }) {
  const slug = resolveCollectionSlug(raw)?.slug
  const meta = slug ? collectionMeta(slug) : undefined
  const row = slug ? bookRow(slug, book) : undefined
  const { t, n, lang } = useI18n()
  const { c } = useTheme()
  const q = useBook(raw, book)
  const [shown, setShown] = useState(BOOK_PAGE_SIZE)
  if (!slug || !meta || !row) return <StateView icon="search" title={t({ en: 'Book not found', bn: 'অধ্যায় পাওয়া যায়নি', ar: 'الكتاب غير موجود' })} />
  const items = q.data?.items ?? []
  const visible = items.slice(0, shown)
  return (
    <>
      <Stack.Screen options={{ title: t(meta.name) }} />
      {q.isError ? (
        <HadithError error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <FlashList
          data={q.isLoading ? [] : visible}
          keyExtractor={(i: BookItem) => String(i.number)}
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={{ paddingBottom: 120 }}
          onEndReachedThreshold={0.6}
          onEndReached={() => setShown((s) => Math.min(items.length, s + BOOK_PAGE_SIZE))}
          ListHeaderComponent={
            <View style={{ paddingHorizontal: gutter, paddingTop: space.sm, paddingBottom: space.md, flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
              <StarBadge label={n(row[0])} size={48} active />
              <View style={{ flex: 1 }}>
                <Txt variant="heading" script="en" weight="bold" accessibilityRole="header">
                  {row[1]}
                </Txt>
                <Txt variant="caption" tone="muted">
                  {n(row[4])} {t({ en: 'hadith', bn: 'হাদিস', ar: 'حديث' })} · {n(row[2])}–{n(row[3])}
                </Txt>
              </View>
            </View>
          }
          ListEmptyComponent={
            q.isLoading ? (
              <View style={{ paddingHorizontal: gutter, gap: space.md }}>
                {Array.from({ length: 5 }, (_, i) => (
                  <View key={i} style={{ padding: space.lg, borderRadius: radius.xl, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, gap: space.sm }}>
                    <Skeleton h={14} w="30%" />
                    <Skeleton h={26} />
                    <Skeleton h={14} />
                    <Skeleton h={14} w="75%" />
                  </View>
                ))}
              </View>
            ) : (
              <StateView icon="lantern" title={t({ en: 'Nothing in this book', bn: 'এই অধ্যায়ে কিছু নেই', ar: 'لا شيء هنا' })} />
            )
          }
          ListFooterComponent={shown < items.length ? <Skeleton h={16} w="40%" style={{ alignSelf: 'center', marginTop: space.lg }} /> : null}
          renderItem={({ item, index }) => {
            const e = item.entries[0]
            const body = lang === 'bn' && e.bn ? e.bn : e.en ?? e.bn
            return (
              <Animated.View entering={enter(index % BOOK_PAGE_SIZE, 18)} style={{ paddingHorizontal: gutter, paddingVertical: space.xs + 1 }}>
                <PressableScale scaleTo={0.985} onPress={() => router.push({ pathname: '/hadith/[collection]/[number]', params: { collection: slug, number: String(item.number) } })} accessibilityLabel={`${t(meta.name)} ${item.number}`} style={{ padding: space.lg, borderRadius: radius.xl, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, gap: space.sm, borderCurve: 'continuous' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Txt variant="caption" weight="bold" tone="gold">
                      {t({ en: 'Hadith', bn: 'হাদিস', ar: 'حديث' })} {n(item.number)}
                    </Txt>
                    <Glyph name="chevron.right" size={12} color={c.mutedForeground} />
                  </View>
                  {item.title ? (
                    <Txt variant="callout" weight="bold" numberOfLines={2}>
                      {lang === 'bn' ? item.title : item.title}
                    </Txt>
                  ) : null}
                  {e.ar ? (
                    <ArabicText size={19} numberOfLines={2} style={{ opacity: 0.92 }}>
                      {e.ar}
                    </ArabicText>
                  ) : null}
                  {body ? (
                    <Txt variant="caption" tone="muted" script={lang === 'bn' && e.bn ? 'bn' : 'en'} numberOfLines={3}>
                      {clipText(body, 240)}
                    </Txt>
                  ) : null}
                </PressableScale>
              </Animated.View>
            )
          }}
        />
      )}
    </>
  )
}
