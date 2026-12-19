import { useMemo, useState, useDeferredValue } from 'react'
import { View, Platform } from 'react-native'
import { Stack, router } from 'expo-router'
import { FlashList } from '@shopify/flash-list'


import { chapters } from '@shared/lib/quran/chapters'
import { useAppStore } from '@shared/lib/store'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { Card, Glyph, NoorLoader, PressableScale, StateView, Txt } from '@/components/ui'
import { Segmented } from '@/components/segmented'
import { StarBadge } from '@/components/star-badge'
import { useJuzs } from '@/data/queries'


import { SurahRow } from './surah-row'
import { SearchResults } from './search-results'

type Tab = 'surah' | 'juz' | 'saved'

export function QuranScreen() {
  const { t, n, lang } = useI18n()
  const { c } = useTheme()
  const [tab, setTab] = useState<Tab>('surah')
  const [q, setQ] = useState('')
  const dq = useDeferredValue(q.trim())
  const lastSurah = useAppStore((s) => s.recentlyViewed[0]?.surahNumber)

  return (
    <>
      <Stack.Screen
        options={{
          headerSearchBarOptions: {
            placeholder: t({ en: 'Surah, ayah (2:255) or any word', bn: 'সূরা, আয়াত (২:২৫৫) বা যেকোনো শব্দ', ar: 'سورة أو آية أو كلمة' }),
            onChangeText: (e) => setQ(e.nativeEvent.text),
            onCancelButtonPress: () => setQ(''),
            hideWhenScrolling: false,
            tintColor: c.primary,
            textColor: c.foreground,
            headerIconColor: c.mutedForeground,
          },
        }}
      />
      {dq ? (
        <SearchResults q={dq} />
      ) : (
        <View style={{ flex: 1 }}>
          {tab === 'surah' ? (
            <FlashList
              data={chapters}
              keyExtractor={(ch) => String(ch.id)}
              contentInsetAdjustmentBehavior="automatic"
              ListHeaderComponent={<Header tab={tab} setTab={setTab} />}
              renderItem={({ item }) => <SurahRow ch={item} lang={lang} n={n} active={item.id === lastSurah} />}
              ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: c.border, marginLeft: gutter + 52 }} />}
              contentContainerStyle={{ paddingBottom: 120 }}
            />
          ) : tab === 'juz' ? (
            <JuzList header={<Header tab={tab} setTab={setTab} />} />
          ) : (
            <Saved header={<Header tab={tab} setTab={setTab} />} />
          )}
        </View>
      )}
    </>
  )
}

function Header({ tab, setTab }: { tab: Tab; setTab: (t: Tab) => void }) {
  const { t } = useI18n()
  return (
    <View style={{ paddingHorizontal: gutter, paddingTop: Platform.OS === 'android' ? space.md : space.xs, paddingBottom: space.sm }}>
      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { value: 'surah', label: t({ en: 'Surah', bn: 'সূরা', ar: 'السور' }) },
          { value: 'juz', label: t({ en: 'Juz', bn: 'পারা', ar: 'الأجزاء' }) },
          { value: 'saved', label: t({ en: 'Saved', bn: 'সংরক্ষিত', ar: 'المحفوظ' }) },
        ]}
      />
    </View>
  )
}

function JuzList({ header }: { header: React.ReactElement }) {
  const { data } = useJuzs()
  const { t, n, lang } = useI18n()
  const { c } = useTheme()
  return (
    <FlashList
      data={data ?? []}
      keyExtractor={(j) => String(j.juz)}
      contentInsetAdjustmentBehavior="automatic"
      ListHeaderComponent={header}
      ListEmptyComponent={<NoorLoader style={{ marginTop: 60 }} />}
      contentContainerStyle={{ paddingBottom: 120 }}
      renderItem={({ item }) => {
        const [first] = Object.entries(item.map)
        const s = Number(first[0])
        const a = Number(first[1].split('-')[0])
        const ch = chapters[s - 1]
        return (
          <PressableScale haptics={false} scaleTo={0.985} onPress={() => router.push({ pathname: '/surah/[id]', params: { id: String(s), ayah: String(a) } })} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: gutter, paddingVertical: space.md }}>
            <StarBadge label={n(item.juz)} />
            <View style={{ flex: 1 }}>
              <Txt variant="subheading" weight="bold">
                {t({ en: 'Juz', bn: 'পারা', ar: 'الجزء' })} {n(item.juz)}
              </Txt>
              <Txt variant="caption" tone="muted" numberOfLines={1}>
                {lang === 'bn' ? ch.nameBn : ch.nameSimple} {n(s)}:{n(a)} · {n(item.count)} {t({ en: 'ayahs', bn: 'আয়াত', ar: 'آية' })}
              </Txt>
            </View>
            <Glyph name="chevron.right" size={13} color={c.mutedForeground} />
          </PressableScale>
        )
      }}
    />
  )
}

function Saved({ header }: { header: React.ReactElement }) {
  const { t, n, lang } = useI18n()
  const { c } = useTheme()
  const saved = useAppStore((s) => s.importantAyahs)
  const favs = useAppStore((s) => s.favoriteSurahs)
  const rows = useMemo(() => [...saved].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt)), [saved])
  return (
    <FlashList
      data={rows}
      keyExtractor={(r) => `${r.surahNumber}:${r.ayahNumber}`}
      contentInsetAdjustmentBehavior="automatic"
      ListHeaderComponent={
        <>
          {header}
          {favs.length ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, paddingHorizontal: gutter, paddingBottom: space.md }}>
              {favs.map((id) => (
                <PressableScale key={id} onPress={() => router.push({ pathname: '/surah/[id]', params: { id: String(id) } })} style={{ paddingHorizontal: space.md, height: 34, borderRadius: radius.pill, backgroundColor: c.goldSoft, justifyContent: 'center' }}>
                  <Txt variant="caption" weight="bold" tone="gold">
                    ♥ {chapters[id - 1].nameSimple}
                  </Txt>
                </PressableScale>
              ))}
            </View>
          ) : null}
        </>
      }
      ListEmptyComponent={
        favs.length ? null : (
          <StateView icon="bookmark" title={t({ en: 'Nothing saved yet', bn: 'এখনও কিছু সংরক্ষণ করা হয়নি', ar: 'لا شيء محفوظ بعد' })} body={t({ en: 'Long-press any ayah in the reader to bookmark it. Bookmarks sync with noorquran.io.', bn: 'রিডারে যেকোনো আয়াতে লং-প্রেস করে বুকমার্ক করুন। বুকমার্ক noorquran.io-র সাথে সিঙ্ক হয়।', ar: 'اضغط مطولاً على أي آية لحفظها.' })} />
        )
      }
      contentContainerStyle={{ paddingBottom: 120 }}
      renderItem={({ item }) => (
        <PressableScale haptics={false} onPress={() => router.push({ pathname: '/surah/[id]', params: { id: String(item.surahNumber), ayah: String(item.ayahNumber) } })} style={{ paddingHorizontal: gutter, paddingVertical: space.sm }}>
          <Card pad={space.md}>
            <Txt variant="callout" weight="bold">
              {lang === 'bn' ? chapters[item.surahNumber - 1].nameBn : chapters[item.surahNumber - 1].nameSimple} {n(item.surahNumber)}:{n(item.ayahNumber)}
            </Txt>
            {item.note ? (
              <Txt variant="caption" tone="muted" numberOfLines={2} style={{ marginTop: 2 }}>
                {item.note}
              </Txt>
            ) : null}
          </Card>
        </PressableScale>
      )}
    />
  )
}

