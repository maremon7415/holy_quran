import { memo, useEffect, useMemo, useRef, useState, useDeferredValue } from 'react'
import { Platform, ScrollView, View } from 'react-native'
import { Stack, router } from 'expo-router'
import { FlashList } from '@shopify/flash-list'
import Animated, { FadeInDown, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated'
import { chapters, surahNamesBn } from '@shared/lib/quran/chapters'
import { useAppStore } from '@shared/lib/store'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { ease, gutter, radius, space } from '@/theme/tokens'
import { Card, NoorLoader, PressableScale, StateView, Txt } from '@/components/ui'
import { Segmented } from '@/components/segmented'
import { StarBadge } from '@/components/star-badge'
import { useJuzs } from '@/data/queries'
import { SurahRow } from './surah-row'
import { SearchResults } from './search-results'
import { RecentSearches } from './recent-searches'
import { useSearchHistory } from '@/stores/search-history'
import type { SearchBarCommands } from 'react-native-screens'
import { QuranHero } from './hero'
import { REVELATION_ORDER } from './revelation-order'
import { getJuzName } from '@shared/lib/reader/juz'
import { useTabBarInset } from '@/hooks/use-tab-bar-inset'

type Tab = 'surah' | 'juz' | 'saved'

type Place = 'all' | 'makkah' | 'madinah'
type Sort = 'default' | 'revelation' | 'short' | 'long'

export function QuranScreen() {
  const tabInset = useTabBarInset(140)
  const { t, n, lang } = useI18n()
  const { c } = useTheme()
  const reduced = useReducedMotion()
  const [tab, setTab] = useState<Tab>('surah')
  const [place, setPlace] = useState<Place>('all')
  const [sort, setSort] = useState<Sort>('default')
  const [q, setQ] = useState('')
  const deferredQ = useDeferredValue(q.trim())
  // debounce: don't hit the FTS index on every keystroke
  const [dq, setDq] = useState('')
  useEffect(() => {
    const h = setTimeout(() => setDq(deferredQ), deferredQ ? 200 : 0)
    return () => clearTimeout(h)
  }, [deferredQ])
  const searchRef = useRef<SearchBarCommands>(null)
  const addRecent = useSearchHistory((s) => s.add)
  const lastSurah = useAppStore((s) => s.recentlyViewed[0]?.surahNumber)
  const progressMap = useAppStore((s) => s.readingProgress)

  const list = useMemo(() => {
    let l = sort === 'revelation' ? REVELATION_ORDER.map((id) => chapters[id - 1]) : [...chapters]
    if (place !== 'all') l = l.filter((ch) => ch.revelationPlace === place)
    if (sort === 'short') l.sort((a, b) => a.versesCount - b.versesCount)
    if (sort === 'long') l.sort((a, b) => b.versesCount - a.versesCount)
    return l
  }, [place, sort])

  // the list re-settles on a filter/sort change (web: AnimatePresence fade + y 10 → 0, 250 ms)
  const fade = useSharedValue(1)
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    if (reduced) return
    fade.value = 0
    fade.value = withTiming(1, { duration: 260, easing: ease })
  }, [place, sort, tab, fade, reduced])
  const listStyle = useAnimatedStyle(() => ({ flex: 1, opacity: 0.35 + fade.value * 0.65, transform: [{ translateY: (1 - fade.value) * 10 }] }))

  const prog = (id: number) => {
    const p = progressMap[id]
    if (!p) return 0
    if (p.completed) return 1
    return Math.min(0.99, (p.versesRead ?? 0) / (chapters[id - 1].versesCount || 1))
  }

  const pickRecent = (r: string) => {
    searchRef.current?.setText(r)
    setQ(r)
  }
  const header = (
    <>
      {tab === 'surah' ? <RecentSearches onPick={pickRecent} /> : null}
      <Header tab={tab} setTab={setTab} place={place} setPlace={setPlace} sort={sort} setSort={setSort} />
    </>
  )

  return (
    <>
      <Stack.Screen
        options={{
          headerSearchBarOptions: {
            placeholder: t({ en: 'Surah, ayah (2:255) or any word', bn: 'সূরা, আয়াত (২:২৫৫) বা যেকোনো শব্দ', ar: 'سورة أو آية أو كلمة' }),
            ref: searchRef,
            onChangeText: (e) => setQ(e.nativeEvent.text),
            onSearchButtonPress: (e) => addRecent(e.nativeEvent.text),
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
        <Animated.View style={listStyle}>
          {tab === 'surah' ? (
            <FlashList
              data={list}
              extraData={progressMap}
              keyExtractor={(ch) => String(ch.id)}
              contentInsetAdjustmentBehavior="automatic"
              ListHeaderComponent={header}
              renderItem={({ item, index }) => (
                <Animated.View entering={index < (Platform.OS === 'android' ? 8 : 14) ? FadeInDown.duration(420).delay(index * 22).easing(ease) : undefined}>
                  <SurahRow ch={item} lang={lang} n={n} progress={prog(item.id)} active={item.id === lastSurah} />
                </Animated.View>
              )}
              ItemSeparatorComponent={Gap}
              ListFooterComponent={
                <Txt variant="caption" tone="muted" center style={{ marginTop: space.xl }}>
                  {n(list.length)} {t({ en: 'surahs', bn: 'টি সূরা', ar: 'سورة' })}
                </Txt>
              }
              contentContainerStyle={{ paddingBottom: tabInset }}
            />
          ) : tab === 'juz' ? (
            <JuzList header={header} />
          ) : (
            <Saved header={header} />
          )}
        </Animated.View>
      )}
    </>
  )
}

const Gap = () => <View style={{ height: space.md }} />

function Header({ tab, setTab, place, setPlace, sort, setSort }: { tab: Tab; setTab: (t: Tab) => void; place: Place; setPlace: (p: Place) => void; sort: Sort; setSort: (s: Sort) => void }) {
  const { t } = useI18n()
  const { c } = useTheme()
  const places: [Place, string][] = [
    ['all', t({ en: 'All', bn: 'সব', ar: 'الكل' })],
    ['makkah', t({ en: 'Makki', bn: 'মাক্কী', ar: 'مكية' })],
    ['madinah', t({ en: 'Madani', bn: 'মাদানী', ar: 'مدنية' })],
  ]
  const sorts: [Sort, string][] = [
    ['default', t({ en: 'Mushaf order', bn: 'ক্রমানুসারে', ar: 'ترتيب المصحف' })],
    ['revelation', t({ en: 'Revelation order', bn: 'অবতরণ ক্রম', ar: 'ترتيب النزول' })],
    ['short', t({ en: 'Shortest', bn: 'ছোট', ar: 'الأقصر' })],
    ['long', t({ en: 'Longest', bn: 'বড়', ar: 'الأطول' })],
  ]
  return (
    <View style={{ paddingTop: Platform.OS === 'android' ? space.md : space.xs, paddingBottom: space.md }}>
      {tab === 'surah' ? <QuranHero /> : null}
      <View style={{ paddingHorizontal: gutter, marginTop: tab === 'surah' ? space.xl : 0 }}>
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
      {tab === 'surah' ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: gutter, paddingVertical: 6, gap: space.xs + 2, alignItems: 'center' }} style={{ marginTop: space.md - 6, marginBottom: -6, flexGrow: 0 }}>
          {places.map(([id, label]) => (
            <FilterChip key={id} label={label} active={place === id} onPress={() => setPlace(id)} />
          ))}
          <View style={{ width: 1, height: 20, backgroundColor: c.border, marginHorizontal: space.xs }} />
          {sorts.map(([id, label]) => (
            <FilterChip key={id} label={label} active={sort === id} onPress={() => setSort(id)} />
          ))}
        </ScrollView>
      ) : null}
    </View>
  )
}

/** web: rounded-full border px-3.5 py-1.5 text-xs — active = primary border on the accent fill */
function FilterChip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const { c } = useTheme()
  return (
    <PressableScale haptics="select" scaleTo={0.95} onPress={onPress} accessibilityRole="radio" accessibilityState={{ selected: active }} accessibilityLabel={label} hitSlop={{ top: 6, bottom: 6 }} style={{ height: 32, paddingHorizontal: space.md + 2, borderRadius: radius.pill, justifyContent: 'center', borderWidth: 1, borderColor: active ? c.primary : c.border, backgroundColor: active ? c.accent : c.card }}>
      <Txt variant="caption" weight="bold" color={active ? c.primary : c.mutedForeground}>
        {label}
      </Txt>
    </PressableScale>
  )
}

function JuzList({ header }: { header: React.ReactElement }) {
  const tabInset = useTabBarInset(120)
  const { data } = useJuzs()
  return (
    <FlashList
      data={data ?? []}
      keyExtractor={(j) => String(j.juz)}
      contentInsetAdjustmentBehavior="automatic"
      ListHeaderComponent={header}
      ListEmptyComponent={<NoorLoader style={{ marginTop: 60 }} />}
      contentContainerStyle={{ paddingBottom: tabInset }}
      ItemSeparatorComponent={Gap}
      renderItem={({ item, index }) => <JuzCard j={item} i={index} />}
    />
  )
}

/** web: juz card — star badge, "Juz n" + name · count, the Arabic opening words, then the surah ranges it spans */
const JuzCard = memo(function JuzCard({ j, i }: { j: { juz: number; map: Record<string, string>; count: number }; i: number }) {
  const { t, n, lang } = useI18n()
  const { c } = useTheme()
  const name = getJuzName(j.juz)
  return (
    <Animated.View entering={i < 12 ? FadeInDown.duration(420).delay(i * 25).easing(ease) : undefined}>
      <PressableScale
        haptics="select"
        scaleTo={0.985}
        onPress={() => router.push({ pathname: '/juz/[n]', params: { n: String(j.juz) } })}
        accessibilityRole="link"
        accessibilityLabel={`${t({ en: 'Juz', bn: 'পারা', ar: 'الجزء' })} ${j.juz}, ${name?.tl ?? ''}`}
        style={{ marginHorizontal: gutter, padding: space.lg, borderRadius: radius.xl, borderCurve: 'continuous', backgroundColor: c.card, borderWidth: 1, borderColor: c.border, boxShadow: Platform.OS === 'android' ? undefined : `0px 6px 18px -12px rgba(${c.shadow},${c.dark ? 0.5 : 0.28})` }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <StarBadge label={n(j.juz)} size={44} />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Txt variant="callout" weight="bold">
              {t({ en: 'Juz', bn: 'পারা', ar: 'الجزء' })} {n(j.juz)}
            </Txt>
            <Txt variant="caption" tone="muted" numberOfLines={1}>
              {lang === 'ar' ? '' : `${lang === 'bn' ? name?.bn : name?.tl} · `}
              {n(j.count)} {t({ en: 'ayahs', bn: 'আয়াত', ar: 'آية' })}
            </Txt>
          </View>
          <Txt script="ar" color={c.arabic} style={{ fontFamily: 'Amiri_700Bold', fontSize: 20, lineHeight: 34 }}>
            {name?.ar}
          </Txt>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: space.md }}>
          {Object.entries(j.map).map(([s, range]) => (
            <View key={s} style={{ paddingHorizontal: space.sm + 2, paddingVertical: 4, borderRadius: radius.pill, backgroundColor: c.secondary }}>
              <Txt variant="micro" weight="bold" style={{ letterSpacing: 0 }}>
                {lang === 'bn' ? surahNamesBn[+s - 1] : lang === 'ar' ? chapters[+s - 1].nameArabic : chapters[+s - 1].nameSimple}{' '}
                <Txt variant="micro" tone="muted" style={{ letterSpacing: 0 }}>
                  {range}
                </Txt>
              </Txt>
            </View>
          ))}
        </View>
      </PressableScale>
    </Animated.View>
  )
})

function Saved({ header }: { header: React.ReactElement }) {
  const tabInset = useTabBarInset(120)
  const { t, n, lang } = useI18n()
  const { c } = useTheme()
  const saved = useAppStore((s) => s.importantAyahs)
  const favs = useAppStore((s) => s.favoriteSurahs)
  const surahName = (id: number) => (lang === 'bn' ? surahNamesBn[id - 1] : lang === 'ar' ? chapters[id - 1].nameArabic : chapters[id - 1].nameSimple)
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
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: space.sm, rowGap: space.sm + 2, paddingHorizontal: gutter, paddingBottom: space.md }}>
              {favs.map((id) => (
                <PressableScale key={id} onPress={() => router.push({ pathname: '/surah/[id]', params: { id: String(id) } })} accessibilityRole="link" accessibilityLabel={surahName(id)} hitSlop={{ top: 5, bottom: 5 }} style={{ paddingHorizontal: space.md, height: 34, borderRadius: radius.pill, backgroundColor: c.goldSoft, justifyContent: 'center' }}>
                  <Txt variant="caption" weight="bold" tone="gold">
                    ♥ {surahName(id)}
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
      contentContainerStyle={{ paddingBottom: tabInset }}
      renderItem={({ item }) => (
        <PressableScale haptics={false} onPress={() => router.push({ pathname: '/surah/[id]', params: { id: String(item.surahNumber), ayah: String(item.ayahNumber) } })} style={{ paddingHorizontal: gutter, paddingVertical: space.sm }}>
          <Card pad={space.md}>
            <Txt variant="callout" weight="bold">
              {surahName(item.surahNumber)} {n(item.surahNumber)}:{n(item.ayahNumber)}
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

