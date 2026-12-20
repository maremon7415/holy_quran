import { memo, useMemo, useState } from 'react'
import { View } from 'react-native'
import { Stack, router } from 'expo-router'
import { FlashList } from '@shopify/flash-list'
import Animated, { FadeIn } from 'react-native-reanimated'
import { useAppStore } from '@shared/lib/store'
import { getChapterLite } from '@shared/lib/quran/chapters'
import { Glyph, PressableScale, StateView, Txt } from '@/components/ui'
import { Segmented } from '@/components/segmented'
import { toggleBookmark } from '@/features/reader/actions'
import { useVerse } from '@/data/queries'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { ArabicText } from '../more/kit'

type Tab = 'saved' | 'recent'
interface Entry {
  key: string
  s: number
  a: number
  note?: string
  /** recent entries: the surah was last read up to this ayah */
  recent?: boolean
}

const time = (v: Date | string | undefined) => (v ? new Date(v).getTime() || 0 : 0)

const Row = memo(function Row({ item }: { item: Entry }) {
  const { c, shadow } = useTheme()
  const { t, n, lang } = useI18n()
  const { data: v } = useVerse(item.s, item.a)
  const ch = getChapterLite(item.s)
  const name = lang === 'bn' ? ch.nameBn : lang === 'ar' ? ch.nameArabic : ch.nameSimple
  const ref = `${name} ${n(item.s)}:${n(item.a)}`
  const tl = lang === 'bn' ? v?.bn ?? v?.en : v?.en
  const open = () => router.push({ pathname: '/surah/[id]', params: { id: String(item.s), ayah: String(item.a) } })
  return (
    <View style={{ paddingHorizontal: gutter, paddingBottom: space.md }}>
      <View style={[{ borderRadius: radius.xl, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, borderCurve: 'continuous', overflow: 'hidden' }, shadow(1)]}>
        <PressableScale scaleTo={0.985} onPress={open} accessibilityLabel={`${ref}. ${tl ?? ''}`} style={{ padding: space.lg, paddingEnd: item.recent ? space.lg : 56, gap: space.sm }}>
          <Txt variant="caption" weight="bold" tone="gold" numberOfLines={1}>
            {ref}
          </Txt>
          {v ? <ArabicText size={22}>{v.ar}</ArabicText> : <View style={{ height: 44, borderRadius: radius.md, backgroundColor: c.secondary }} />}
          {tl ? (
            <Txt variant="callout" script={lang === 'bn' && v?.bn ? 'bn' : 'en'} tone="muted" numberOfLines={2}>
              {tl}
            </Txt>
          ) : null}
          {item.note ? (
            <Txt variant="caption" numberOfLines={2} style={{ fontStyle: 'italic' }}>
              {item.note}
            </Txt>
          ) : null}
        </PressableScale>
        {item.recent ? null : (
          <PressableScale
            haptics={false}
            scaleTo={0.9}
            hitSlop={8}
            onPress={() => toggleBookmark(item.s, item.a)}
            accessibilityLabel={t({ en: `Remove bookmark ${ref}`, bn: `বুকমার্ক সরান ${ref}`, ar: `إزالة العلامة ${ref}` })}
            style={{ position: 'absolute', top: space.sm, end: space.sm, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
            <Glyph name="bookmark.fill" size={20} color={c.gold} />
          </PressableScale>
        )}
      </View>
    </View>
  )
})

export function SavedScreen() {
  const { t } = useI18n()
  const [tab, setTab] = useState<Tab>('saved')
  const ayahs = useAppStore((s) => s.importantAyahs)
  const recents = useAppStore((s) => s.recentlyViewed)

  const saved = useMemo<Entry[]>(
    () =>
      [...ayahs]
        .sort((x, y) => time(y.createdAt) - time(x.createdAt))
        .map((x) => ({ key: `${x.surahNumber}:${x.ayahNumber}`, s: x.surahNumber, a: x.ayahNumber, note: x.note })),
    [ayahs],
  )
  const recent = useMemo<Entry[]>(() => recents.map((x) => ({ key: `r${x.surahNumber}`, s: x.surahNumber, a: Math.max(1, x.lastAyahRead || 1), recent: true })), [recents])
  const data = tab === 'saved' ? saved : recent

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: t({ en: 'Saved', bn: 'সংরক্ষিত', ar: 'المحفوظات' }) }} />
      <FlashList
        key={tab}
        data={data}
        keyExtractor={(i: Entry) => i.key}
        renderItem={({ item }: { item: Entry }) => <Row item={item} />}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={{ paddingHorizontal: gutter, paddingTop: space.sm, paddingBottom: space.lg }}>
            <Segmented
              value={tab}
              onChange={setTab}
              options={[
                { value: 'saved', label: t({ en: 'Saved', bn: 'সংরক্ষিত', ar: 'المحفوظات' }) },
                { value: 'recent', label: t({ en: 'Recent', bn: 'সাম্প্রতিক', ar: 'الأخيرة' }) },
              ]}
            />
          </View>
        }
        ListEmptyComponent={
          <Animated.View entering={FadeIn.duration(200)}>
            {tab === 'saved' ? (
              <StateView
                icon="bookmark"
                title={t({ en: 'No saved ayahs yet', bn: 'এখনো কোনো আয়াত সংরক্ষিত নেই', ar: 'لا آيات محفوظة بعد' })}
                body={t({ en: 'Tap the bookmark on any ayah while reading and it will wait for you here.', bn: 'পড়ার সময় যেকোনো আয়াতের বুকমার্কে ট্যাপ করলে সেটি এখানে থাকবে।', ar: 'اضغط على العلامة في أي آية أثناء القراءة لتجدها هنا.' })}
                action={t({ en: 'Open the Quran', bn: 'কুরআন খুলুন', ar: 'افتح القرآن' })}
                onAction={() => router.navigate('/quran')}
              />
            ) : (
              <StateView
                icon="read"
                title={t({ en: 'Nothing read recently', bn: 'সম্প্রতি কিছু পড়া হয়নি', ar: 'لا قراءة حديثة' })}
                body={t({ en: 'Surahs you open will show up here so you can pick up where you left off.', bn: 'যে সূরাগুলো খুলবেন সেগুলো এখানে দেখাবে, যাতে যেখানে থেমেছিলেন সেখান থেকে শুরু করতে পারেন।', ar: 'ستظهر هنا السور التي تفتحها لتكمل من حيث توقفت.' })}
                action={t({ en: 'Open the Quran', bn: 'কুরআন খুলুন', ar: 'افتح القرآن' })}
                onAction={() => router.navigate('/quran')}
              />
            )}
          </Animated.View>
        }
      />
    </View>
  )
}
