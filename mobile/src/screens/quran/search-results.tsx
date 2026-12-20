import { useMemo } from 'react'
import { View } from 'react-native'
import { router } from 'expo-router'
import { FlashList } from '@shopify/flash-list'
import { useQuery, keepPreviousData } from '@tanstack/react-query'
import Animated, { FadeIn } from 'react-native-reanimated'
import { chapters, resolveChapterId } from '@shared/lib/quran/chapters'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { gutter, space } from '@/theme/tokens'
import { NoorLoader, PressableScale, StateView, Txt } from '@/components/ui'
import { useQuranDb } from '@/data/quran-db'
import { parseVerseRef, searchQuran, type SearchHit } from '@/data/search'
import { SurahRow } from './surah-row'
import { useTabBarInset } from '@/hooks/use-tab-bar-inset'

/** Highlight the query words inside a result string (folded comparison, original text kept). */
function Highlighted({ text, words, script }: { text: string; words: string[]; script: 'en' | 'bn' | 'ar' }) {
  const { c } = useTheme()
  if (!words.length || script === 'ar') return <>{text}</>
  const re = new RegExp(`(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi')
  const parts = text.split(re)
  return (
    <>
      {parts.map((p, i) =>
        i % 2 ? (
          <Txt key={i} weight="bold" color={c.primary} variant="callout" script={script}>
            {p}
          </Txt>
        ) : (
          p
        ),
      )}
    </>
  )
}

export function SearchResults({ q }: { q: string }) {
  const tabInset = useTabBarInset(120)
  const db = useQuranDb()
  const { t, n, lang } = useI18n()
  const { c } = useTheme()
  const ref = parseVerseRef(q)
  const surahId = resolveChapterId(q)
  const { data, isFetching } = useQuery({
    queryKey: ['search', q],
    queryFn: () => searchQuran(db, q, 60),
    placeholderData: keepPreviousData,
    staleTime: Infinity,
  })
  const words = useMemo(() => q.toLowerCase().split(/\s+/).filter((w) => w.length > 1), [q])
  const surahMatch = surahId ? chapters[surahId - 1] : null

  return (
    <FlashList<SearchHit>
      data={data ?? []}
      keyExtractor={(h) => String(h.id)}
      contentInsetAdjustmentBehavior="automatic"
      keyboardDismissMode="on-drag"
      contentContainerStyle={{ paddingBottom: tabInset }}
      ListHeaderComponent={
        <View>
          {ref ? (
            <PressableScale onPress={() => router.push({ pathname: '/surah/[id]', params: { id: String(ref[0]), ayah: String(ref[1]) } })} style={{ marginHorizontal: gutter, marginVertical: space.sm, padding: space.md, borderRadius: 16, backgroundColor: c.accent }}>
              <Txt variant="callout" weight="bold" tone="accent">
                {t({ en: 'Go to', bn: 'যান', ar: 'انتقل إلى' })} {chapters[ref[0] - 1]?.nameSimple} {n(ref[0])}:{n(ref[1])} →
              </Txt>
            </PressableScale>
          ) : null}
          {surahMatch ? <SurahRow ch={surahMatch} lang={lang} n={(x) => n(x)} /> : null}
          {data?.length ? (
            <Txt variant="micro" weight="bold" tone="muted" style={{ paddingHorizontal: gutter, paddingTop: space.md, paddingBottom: space.xs, textTransform: 'uppercase' }}>
              {t({ en: `${data.length >= 60 ? '60+' : data.length} ayahs`, bn: `${n(data.length)} টি আয়াত`, ar: `${data.length} آية` })}
            </Txt>
          ) : null}
        </View>
      }
      ListEmptyComponent={
        isFetching ? (
          <NoorLoader style={{ marginTop: 48 }} />
        ) : surahMatch || ref ? null : (
          <StateView icon="search" title={t({ en: 'No ayahs found', bn: 'কোনো আয়াত পাওয়া যায়নি', ar: 'لم يتم العثور على آيات' })} body={t({ en: 'Try fewer words, or search in Bangla or Arabic.', bn: 'কম শব্দে খুঁজুন, বা ইংরেজি/আরবিতে চেষ্টা করুন।', ar: 'جرّب كلمات أقل.' })} />
        )
      }
      renderItem={({ item }) => {
        const tr = item.script === 'bn' ? (item.bn ?? '') : item.script === 'ar' ? (lang === 'bn' ? item.bn : item.en) ?? '' : item.en
        return (
          <Animated.View entering={FadeIn.duration(180)}>
            <PressableScale haptics={false} scaleTo={0.985} onPress={() => router.push({ pathname: '/surah/[id]', params: { id: String(item.s), ayah: String(item.a) } })} style={{ paddingHorizontal: gutter, paddingVertical: space.md, borderBottomWidth: 1, borderBottomColor: c.border, gap: space.xs }}>
              <Txt variant="caption" weight="bold" tone="primary">
                {lang === 'bn' ? chapters[item.s - 1].nameBn : chapters[item.s - 1].nameSimple} · {n(item.s)}:{n(item.a)}
              </Txt>
              {item.script === 'ar' ? (
                <Txt script="ar" numberOfLines={2} style={{ fontFamily: 'AmiriQuran_400Regular', fontSize: 22, lineHeight: 44, color: c.arabic, textAlign: 'right' }}>
                  {item.ar}
                </Txt>
              ) : null}
              <Txt variant="callout" script={item.script === 'bn' || (item.script === 'ar' && lang === 'bn') ? 'bn' : 'en'} numberOfLines={3}>
                <Highlighted text={tr} words={words} script={item.script} />
              </Txt>
            </PressableScale>
          </Animated.View>
        )
      }}
    />
  )
}
