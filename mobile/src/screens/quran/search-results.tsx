import { useMemo, useState } from 'react'
import { ScrollView, Text, View } from 'react-native'
import { router } from 'expo-router'
import { FlashList } from '@shopify/flash-list'
import { useQuery, keepPreviousData } from '@tanstack/react-query'
import Animated, { FadeIn } from 'react-native-reanimated'
import { chapters, surahNamesBn } from '@shared/lib/quran/chapters'
import { getJuzName } from '@shared/lib/reader/juz'
import { highlightSegments, matchTopics, parseSearchIntents, type SearchIntent } from '@shared/lib/quran/search-core'
import { topics } from '@shared/data/content/topics'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space } from '@/theme/tokens'
import { Chip, NoorLoader, PressableScale, StateView, Txt } from '@/components/ui'
import { useQuranDb } from '@/data/quran-db'
import { pageToRef, searchFacets, searchQuran, type SearchHit, type SearchLang } from '@/data/search'
import { detectScript } from '@shared/lib/quran/normalize'
import { useSearchHistory } from '@/stores/search-history'
import { SurahRow } from './surah-row'
import { useTabBarInset } from '@/hooks/use-tab-bar-inset'

const FETCH = 300

type Item = { kind: 'group'; s: number; count: number } | { kind: 'hit'; hit: SearchHit }

/**
 * Matched terms in bold. Segments are slices of the original string rendered as <Text> children;
 * they are never parsed as markup or as a regular expression.
 */
function Highlighted({ text, query, script }: { text: string; query: string; script: 'en' | 'bn' | 'ar' }) {
  const { c } = useTheme()
  // dbCompat: Bangla is folded exactly as the FTS index folds it, so highlights match what was found
  const segs = useMemo(() => highlightSegments(text, query, false, true), [text, query])
  return (
    <>
      {segs.map((s, i) =>
        s.hit && script === 'ar' ? (
          <Text key={i} style={{ color: c.primary, backgroundColor: c.accent }}>
            {s.text}
          </Text>
        ) : s.hit ? (
          <Txt key={i} weight="bold" color={c.primary} variant="callout" script={script} style={{ backgroundColor: c.accent }}>
            {s.text}
          </Txt>
        ) : (
          s.text
        ),
      )}
    </>
  )
}

/** every pause in typing is its own result set of up to 300 full verses: drop the ones no longer shown */
const SEARCH_GC = 60_000

export function SearchResults({ q }: { q: string }) {
  const tabInset = useTabBarInset(120)
  const db = useQuranDb()
  const { t, n, lang } = useI18n()
  const { c } = useTheme()
  const addRecent = useSearchHistory((s) => s.add)
  const [exact, setExact] = useState(false)
  const [srcLang, setSrcLang] = useState<SearchLang>('auto')
  const [grouped, setGrouped] = useState(false)
  // Surah / juz filters belong to one query's result set: a new query starts unfiltered.
  const [filt, setFilt] = useState({ q, surah: 0, juz: 0 })
  const cur = filt.q === q ? filt : { q, surah: 0, juz: 0 }
  const surahFilter = cur.surah
  const juzFilter = cur.juz
  const setSurahFilter = (surah: number) => setFilt({ ...cur, surah })
  const setJuzFilter = (juz: number) => setFilt({ ...cur, juz })

  const intents = useMemo(() => parseSearchIntents(q), [q])
  const topicHits = useMemo(() => (q.length >= 2 ? matchTopics(q, topics, 6) : []), [q])
  const scriptNow = srcLang === 'auto' ? detectScript(q) : srcLang
  // FTS5 matches whole tokens only in the Bangla index; Arabic is folded loosely and English is stemmed, so "exact" would mislead there.
  const canExact = scriptNow === 'bn'
  const exactEff = exact && canExact
  // one Latin letter matches half the Quran; single Arabic / Bangla letters are fine
  const ftsOk = q.length >= 2 || scriptNow !== 'en'
  const { data, isFetching } = useQuery({
    queryKey: ['search', q, exactEff, srcLang, surahFilter, juzFilter],
    queryFn: () => searchQuran(db, q, FETCH, { exact: exactEff, lang: srcLang }, { surah: surahFilter, juz: juzFilter }),
    enabled: ftsOk,
    placeholderData: keepPreviousData,
    staleTime: Infinity,
    gcTime: SEARCH_GC,
  })
  const { data: facetData } = useQuery({
    queryKey: ['search-facets', q, exactEff, srcLang, surahFilter, juzFilter],
    queryFn: () => searchFacets(db, q, { exact: exactEff, lang: srcLang }, { surah: surahFilter, juz: juzFilter }),
    enabled: ftsOk,
    placeholderData: keepPreviousData,
    staleTime: Infinity,
    gcTime: SEARCH_GC,
  })

  const rows = useMemo(() => (ftsOk ? (data ?? []) : []), [data, ftsOk])
  const facets = useMemo(
    () => ({
      surahs: [...(facetData?.surahs ?? [])].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 14),
      juzs: [...(facetData?.juzs ?? [])].sort((a, b) => a[0] - b[0]),
    }),
    [facetData],
  )
  const filtered = rows
  const items: Item[] = useMemo(() => {
    if (!grouped) return filtered.map((hit) => ({ kind: 'hit', hit }))
    const sorted = [...filtered].sort((a, b) => a.s - b.s || a.a - b.a)
    const counts = new Map<number, number>()
    for (const h of sorted) counts.set(h.s, (counts.get(h.s) ?? 0) + 1)
    const out: Item[] = []
    let last = 0
    for (const h of sorted) {
      if (h.s !== last) {
        out.push({ kind: 'group', s: h.s, count: counts.get(h.s) ?? 0 })
        last = h.s
      }
      out.push({ kind: 'hit', hit: h })
    }
    return out
  }, [filtered, grouped])

  const surahName = (id: number) => (lang === 'bn' ? surahNamesBn[id - 1] : lang === 'ar' ? chapters[id - 1].nameArabic : chapters[id - 1].nameSimple)
  const open = (s: number, a?: number) => {
    addRecent(q)
    router.push({ pathname: '/surah/[id]', params: a ? { id: String(s), ayah: String(a) } : { id: String(s) } })
  }
  const go = async (i: SearchIntent) => {
    if (i.kind === 'verse') open(i.surah, i.from)
    else if (i.kind === 'surah') open(i.surah)
    else if (i.kind === 'juz') {
      addRecent(q)
      router.push({ pathname: '/juz/[n]', params: { n: String(i.juz) } })
    } else {
      const r = await pageToRef(db, i.page)
      if (r) open(r.s, r.a)
      else open(i.surah)
    }
  }
  const intentLabel = (i: SearchIntent) => {
    if (i.kind === 'verse') return `${surahName(i.surah)} ${n(i.surah)}:${n(i.from)}${i.to > i.from ? `–${n(i.to)}` : ''}`
    if (i.kind === 'juz') return `${t({ en: 'Juz', bn: 'পারা', ar: 'الجزء' })} ${n(i.juz)} · ${lang === 'bn' ? getJuzName(i.juz)?.bn : getJuzName(i.juz)?.tl}`
    if (i.kind === 'page') return `${t({ en: 'Page', bn: 'পৃষ্ঠা', ar: 'صفحة' })} ${n(i.page)} · ${surahName(i.surah)}`
    return surahName(i.surah)
  }
  const surahIntents = intents.filter((i): i is Extract<SearchIntent, { kind: 'surah' }> => i.kind === 'surah')
  const jumpIntents = intents.filter((i) => i.kind !== 'surah')
  const capped = rows.length >= FETCH

  const strip = { paddingHorizontal: gutter, paddingVertical: 5, gap: space.xs + 2, alignItems: 'center' as const }
  const languages: [SearchLang, string][] = [
    ['auto', t({ en: 'Auto', bn: 'স্বয়ংক্রিয়', ar: 'تلقائي' })],
    ['ar', 'العربية'],
    ['en', 'English'],
    ['bn', 'বাংলা'],
  ]

  const header = (
    <View>
      {jumpIntents.map((i, k) => (
        <PressableScale key={k} onPress={() => void go(i)} accessibilityRole="link" style={{ marginHorizontal: gutter, marginVertical: space.sm, padding: space.md, borderRadius: radius.lg, backgroundColor: c.accent }}>
          <Txt variant="micro" tone="muted" weight="bold" style={{ textTransform: 'uppercase' }}>
            {t({ en: 'Go to', bn: 'যান', ar: 'انتقل إلى' })}
          </Txt>
          <Txt variant="callout" weight="bold" tone="accent">
            {intentLabel(i)} →
          </Txt>
        </PressableScale>
      ))}
      {surahIntents.map((i) => (
        <View key={i.surah} style={{ paddingHorizontal: gutter, paddingVertical: 4 }}>
          <SurahRow ch={chapters[i.surah - 1]} lang={lang} n={(x) => n(x)} />
        </View>
      ))}
      {topicHits.length ? (
        <View style={{ marginTop: space.sm }}>
          <Txt variant="micro" weight="bold" tone="muted" style={{ paddingHorizontal: gutter, paddingBottom: space.xs, textTransform: 'uppercase' }}>
            {t({ en: 'Topics', bn: 'বিষয়', ar: 'مواضيع' })}
          </Txt>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={strip} keyboardShouldPersistTaps="handled">
            {topicHits.map((tp) => (
              <Chip key={tp.slug} label={lang === 'bn' ? tp.bn : lang === 'ar' && tp.ar ? tp.ar : tp.en} onPress={() => router.push({ pathname: '/topics/[slug]', params: { slug: tp.slug } })} />
            ))}
          </ScrollView>
        </View>
      ) : null}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={strip} style={{ marginTop: space.md - 5, flexGrow: 0 }} keyboardShouldPersistTaps="handled">
        {canExact ? <Chip label={t({ en: 'Exact words', bn: 'হুবহু শব্দ', ar: 'كلمات تامة' })} selected={exact} onPress={() => setExact((v) => !v)} /> : null}
        <Chip label={t({ en: 'By surah', bn: 'সূরা অনুযায়ী', ar: 'حسب السورة' })} selected={grouped} onPress={() => setGrouped((v) => !v)} />
        {languages.map(([id, label]) => (
          <Chip key={id} label={label} selected={srcLang === id} onPress={() => setSrcLang(id)} />
        ))}
      </ScrollView>
      {facets.surahs.length > 1 || surahFilter ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={strip} style={{ marginTop: -4, flexGrow: 0 }} keyboardShouldPersistTaps="handled">
          <Chip label={t({ en: 'All surahs', bn: 'সব সূরা', ar: 'كل السور' })} selected={!surahFilter} onPress={() => setSurahFilter(0)} />
          {facets.surahs.map(([id, count]) => (
            <Chip key={id} label={`${surahName(id)} ${n(count)}`} selected={surahFilter === id} onPress={() => setSurahFilter(surahFilter === id ? 0 : id)} />
          ))}
        </ScrollView>
      ) : null}
      {facets.juzs.length > 1 || juzFilter ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={strip} style={{ marginTop: -4, flexGrow: 0 }} keyboardShouldPersistTaps="handled">
          <Chip label={t({ en: 'All juz', bn: 'সব পারা', ar: 'كل الأجزاء' })} selected={!juzFilter} onPress={() => setJuzFilter(0)} />
          {facets.juzs.map(([j, count]) => (
            <Chip key={j} label={`${t({ en: 'Juz', bn: 'পারা', ar: 'جزء' })} ${n(j)} · ${n(count)}`} selected={juzFilter === j} onPress={() => setJuzFilter(juzFilter === j ? 0 : j)} />
          ))}
        </ScrollView>
      ) : null}
      {filtered.length ? (
        <Txt variant="micro" weight="bold" tone="muted" style={{ paddingHorizontal: gutter, paddingTop: space.md, paddingBottom: space.xs, textTransform: 'uppercase' }}>
          {t({ en: `${filtered.length}${capped ? '+' : ''} ayahs`, bn: `${n(filtered.length)}${capped ? '+' : ''} টি আয়াত`, ar: `${filtered.length}${capped ? '+' : ''} آية` })}
        </Txt>
      ) : null}
    </View>
  )

  return (
    <FlashList<Item>
      data={items}
      keyExtractor={(it) => (it.kind === 'group' ? `g${it.s}` : String(it.hit.id))}
      getItemType={(it) => it.kind}
      contentInsetAdjustmentBehavior="automatic"
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingBottom: tabInset }}
      ListHeaderComponent={header}
      ListEmptyComponent={
        isFetching ? (
          <NoorLoader style={{ marginTop: 48 }} />
        ) : intents.length ? null : (
          <StateView icon="search" title={t({ en: 'No ayahs found', bn: 'কোনো আয়াত পাওয়া যায়নি', ar: 'لم يتم العثور على آيات' })} body={t({ en: 'Try fewer words, turn off exact words, or search in Bangla or Arabic.', bn: 'কম শব্দে খুঁজুন, “হুবহু শব্দ” বন্ধ করুন, বা বাংলা/আরবিতে চেষ্টা করুন।', ar: 'جرّب كلمات أقل أو أوقف المطابقة التامة.' })} />
        )
      }
      renderItem={({ item, index }) => {
        if (item.kind === 'group') {
          return (
            <PressableScale haptics={false} onPress={() => open(item.s)} accessibilityRole="link" accessibilityLabel={`${surahName(item.s)}, ${n(item.count)} ${t({ en: 'ayahs', bn: 'আয়াত', ar: 'آية' })}`} style={{ paddingHorizontal: gutter, paddingTop: space.lg, paddingBottom: space.xs, flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Txt variant="callout" weight="bold" tone="primary">
                {surahName(item.s)}
              </Txt>
              <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: radius.pill, backgroundColor: c.accent }}>
                <Txt variant="micro" weight="bold" tone="accent">
                  {n(item.count)}
                </Txt>
              </View>
            </PressableScale>
          )
        }
        const h = item.hit
        const tr = h.script === 'bn' ? (h.bn ?? '') : h.script === 'ar' ? (lang === 'bn' ? h.bn : h.en) ?? '' : h.en
        const trScript = h.script === 'bn' || (h.script === 'ar' && lang === 'bn') ? 'bn' : 'en'
        return (
          <Animated.View entering={index < 8 ? FadeIn.duration(180) : undefined}>
            <PressableScale haptics={false} scaleTo={0.985} onPress={() => open(h.s, h.a)} style={{ paddingHorizontal: gutter, paddingVertical: space.md, borderBottomWidth: 1, borderBottomColor: c.border, gap: space.xs }}>
              <Txt variant="caption" weight="bold" tone="primary">
                {surahName(h.s)} · {n(h.s)}:{n(h.a)} · {t({ en: 'Juz', bn: 'পারা', ar: 'جزء' })} {n(h.j)}
              </Txt>
              {h.script === 'ar' ? (
                <Txt script="ar" numberOfLines={3} style={{ fontFamily: 'AmiriQuran_400Regular', fontSize: 22, lineHeight: 44, color: c.arabic, textAlign: 'right' }}>
                  <Highlighted text={h.ar} query={q} script="ar" />
                </Txt>
              ) : null}
              <Txt variant="callout" script={trScript} numberOfLines={3}>
                <Highlighted text={tr} query={q} script={trScript} />
              </Txt>
            </PressableScale>
          </Animated.View>
        )
      }}
    />
  )
}
