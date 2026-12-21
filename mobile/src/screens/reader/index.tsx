/**
 * The Quran reader — one surah (`/surah/[id]?ayah=N`) or one juz (`/juz/[n]`).
 *
 * - Verses come from the bundled SQLite corpus (offline, instant); tajweed / word-by-word are
 *   network layers cached by React Query.
 * - FlashList of ayah rows (translation mode) or Madani pages (reading mode).
 * - Opens scrolled to `ayah` and makes it glow; follows the recitation when audio plays.
 * - Immersive chrome on the UI thread; reading progress feeds Today/Journey (shared store).
 */
import { useCallback, useEffect, useMemo, useRef } from 'react'
import { View } from 'react-native'
import { router, Stack, useFocusEffect, useIsFocused } from 'expo-router'
import { FlashList, type FlashListRef } from '@shopify/flash-list'
import Animated, { useAnimatedScrollHandler, useSharedValue, withSpring, useReducedMotion, withTiming } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { GestureDetector } from 'react-native-gesture-handler'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake'
import { useQuery } from '@tanstack/react-query'
import { useReader } from '@shared/lib/stores/reader'
import { chapters } from '@shared/lib/quran/chapters'
import { Skeleton, StateView, TopEdge } from '@/components/ui'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space, spring } from '@/theme/tokens'
import { useI18n } from '@/hooks/use-i18n'
import { useAppSettings } from '@/stores/app-settings'
import { useSurahVerses } from '@/data/queries'
import { quran, useQuranDb, type VerseRow } from '@/data/quran-db'
import { ensureAudioEngine } from '@/features/audio/engine'
import { usePlayer } from '@/features/audio/store'
import { ToastHost } from '@/features/audio/toast'
import { useReaderUi } from '@/features/reader/ui-store'
import { useReadingProgress, type ProgressRef } from '@/features/reader/use-reading-progress'
import { AyahRow } from './ayah-row'
import { MushafPage } from './mushaf-page'
import { SurahHeader } from './surah-header'
import { ReaderFooter } from './reader-footer'
import { BAR_H, BottomDock, TopBar } from './reader-chrome'
import { SettingsSheet } from './settings-sheet'
import { AyahActionsSheet, NoteSheet, WordsSheet } from './ayah-sheet'
import { JuzDivider } from './juz-divider'
import { usePinchFont } from './use-pinch-font'

type Item =
  | { t: 'head'; k: string; s: number; compact: boolean }
  | { t: 'ayah'; k: string; v: VerseRow; juzStart: number | null }
  | { t: 'page'; k: string; p: number; verses: VerseRow[] }
  | { t: 'end'; k: string }

const AList = Animated.createAnimatedComponent(FlashList) as unknown as typeof FlashList

function buildItems(verses: VerseRow[], reading: boolean, juzMode: boolean): Item[] {
  const out: Item[] = []
  let page: Extract<Item, { t: 'page' }> | null = null
  for (let i = 0; i < verses.length; i++) {
    const v = verses[i]
    const prev = verses[i - 1]
    const newSurah = !prev || prev.s !== v.s
    if (newSurah && (v.a === 1 || !juzMode)) {
      out.push({ t: 'head', k: `h${v.s}`, s: v.s, compact: i > 0 })
      page = null
    }
    if (reading) {
      if (!page || page.p !== v.p || newSurah) {
        page = { t: 'page', k: `p${v.p}-${v.s}`, p: v.p, verses: [] }
        out.push(page)
      }
      page.verses.push(v)
    } else {
      out.push({ t: 'ayah', k: `${v.s}:${v.a}`, v, juzStart: !juzMode && prev && prev.j !== v.j ? v.j : null })
    }
  }
  out.push({ t: 'end', k: 'end' })
  return out
}

const refsOf = (it: Item): ProgressRef[] =>
  it.t === 'ayah' ? [{ key: it.k, j: it.v.j, p: it.v.p }] : it.t === 'page' ? it.verses.map((v) => ({ key: `${v.s}:${v.a}`, j: v.j, p: v.p })) : []

function useJuzVerses(j: number) {
  const db = useQuranDb()
  return useQuery({ queryKey: ['juz', j], queryFn: () => quran.juz(db, j), staleTime: Infinity, gcTime: 30 * 60_000, enabled: j >= 1 && j <= 30 })
}

export function ReaderScreen({ surah, juz, ayah }: { surah?: number; juz?: number; ayah?: number }) {
  const { t } = useI18n()
  const valid = juz ? juz >= 1 && juz <= 30 : !!surah && surah >= 1 && surah <= 114
  const sq = useSurahVerses(surah && !juz ? surah : 0)
  const jq = useJuzVerses(juz ?? 0)
  const q = juz ? jq : sq
  useEffect(() => {
    ensureAudioEngine()
  }, [])
  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      {!valid ? (
        <Center>
          <StateView icon="quran" title={t({ en: 'Surah not found', bn: 'সূরা পাওয়া যায়নি', ar: 'السورة غير موجودة' })} body={t({ en: 'There are 114 surahs and 30 ajza in the Quran.', bn: 'কুরআনে ১১৪টি সূরা ও ৩০টি পারা রয়েছে।', ar: 'في القرآن ١١٤ سورة و٣٠ جزءًا.' })} />
        </Center>
      ) : q.isError ? (
        <Center>
          <StateView icon="quran" title={t({ en: 'Couldn’t open the Quran text', bn: 'কুরআনের লেখা খোলা যায়নি', ar: 'تعذّر فتح النص' })} action={t({ en: 'Try again', bn: 'আবার চেষ্টা করুন', ar: 'أعد المحاولة' })} onAction={() => q.refetch()} />
        </Center>
      ) : !q.data ? (
        <ReaderSkeleton />
      ) : (
        <Reader verses={q.data} surah={juz ? undefined : surah} juz={juz} ayah={ayah} />
      )}
    </>
  )
}

function Center({ children }: { children: React.ReactNode }) {
  return <View style={{ flex: 1, justifyContent: 'center' }}>{children}</View>
}

function Reader({ verses, surah, juz, ayah }: { verses: VerseRow[]; surah?: number; juz?: number; ayah?: number }) {
  const { c } = useTheme()
  const insets = useSafeAreaInsets()
  const reduced = useReducedMotion()
  const mode = useReader((s) => s.mode)
  const reading = mode === 'reading'
  const keepAwake = useAppSettings((s) => s.keepAwakeInReader)
  const isFocused = useIsFocused()
  const items = useMemo(() => buildItems(verses, reading, !!juz), [verses, reading, juz])
  const listRef = useRef<FlashListRef<Item>>(null)
  const topH = insets.top + BAR_H
  const pinch = usePinchFont()

  // ---- index lookup: ayah key → item index (rows or the page that holds it)
  const indexOf = useMemo(() => {
    const m = new Map<string, number>()
    items.forEach((it, i) => {
      if (it.t === 'ayah') m.set(it.k, i)
      else if (it.t === 'page') for (const v of it.verses) m.set(`${v.s}:${v.a}`, i)
    })
    return m
  }, [items])

  const firstS = verses[0]?.s ?? 1
  const startKey = ayah ? `${surah ?? firstS}:${ayah}` : null
  // first mount → the deep-linked ayah; after a mode switch → the ayah that was in view
  const anchorKey = useMemo(() => useReaderUi.getState().inView?.key ?? (ayah === 1 && !juz ? null : startKey), [items]) // eslint-disable-line react-hooks/exhaustive-deps
  const initialIndex = anchorKey != null ? indexOf.get(anchorKey) : undefined

  // ---- progress (dwell → read, resume point, recently viewed)
  const { onViewableItemsChanged, viewabilityConfig, visible } = useReadingProgress<Item>(surah ?? null, refsOf)

  // ---- keep awake while reading
  useEffect(() => {
    if (!keepAwake) return
    activateKeepAwakeAsync('reader').catch(() => {})
    return () => {
      deactivateKeepAwake('reader').catch(() => {})
    }
  }, [keepAwake])

  // ---- deep-link glow
  useEffect(() => {
    if (!startKey) return
    const id = setTimeout(() => useReaderUi.getState().setFlash(startKey), 380)
    return () => clearTimeout(id)
  }, [startKey])

  // last time the reader dragged the list (auto-pinning / follow-along back off after it)
  const lastUserScroll = useRef(0)
  const markUser = useCallback(() => {
    lastUserScroll.current = Date.now()
  }, [])

  // NB: FlashList v2 *adds* viewOffset to the target offset, so clearing the top bar needs a negative one
  // ---- anchor settle: rows above the anchor are measured after the first frame (estimated before),
  // so re-pin the anchor a couple of times unless the reader has already taken over
  useEffect(() => {
    if (initialIndex == null || initialIndex === 0) return
    const pin = () => {
      if (Date.now() - lastUserScroll.current < 4000) return
      listRef.current?.scrollToIndex({ index: initialIndex, animated: false, viewPosition: 0, viewOffset: -(topH + space.sm) })?.catch(() => {})
    }
    const ids = [160, 520, 1100].map((ms) => setTimeout(pin, ms))
    return () => ids.forEach(clearTimeout)
  }, [initialIndex]) // eslint-disable-line react-hooks/exhaustive-deps

  // ---- immersive chrome + reading progress (UI thread)
  const hidden = useSharedValue(0)
  const prog = useSharedValue(0)
  const contentH = useSharedValue(1)
  const viewH = useSharedValue(1)
  const lastY = useSharedValue(0)
  const acc = useSharedValue(0)
  const onScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      const y = e.contentOffset.y
      const dy = y - lastY.value
      lastY.value = y
      contentH.value = e.contentSize.height
      viewH.value = e.layoutMeasurement.height
      prog.value = Math.max(0, Math.min(1, y / Math.max(1, e.contentSize.height - e.layoutMeasurement.height)))
      if (y < 24) {
        acc.value = 0
        if (hidden.value > 0) hidden.value = withSpring(0, spring.soft)
        return
      }
      // accumulate in one direction; flip resets — no jitter on tiny reversals
      acc.value = dy > 0 === acc.value > 0 ? acc.value + dy : dy
      if (acc.value > 28 && hidden.value < 1) hidden.value = reduced ? withTiming(1, { duration: 160 }) : withSpring(1, spring.soft)
      else if (acc.value < -28 && hidden.value > 0) hidden.value = reduced ? withTiming(0, { duration: 160 }) : withSpring(0, spring.soft)
    },
    onBeginDrag: () => {
      scheduleOnRN(markUser)
    },
  })
  const toggleChrome = useCallback(() => {
    hidden.set(withSpring(hidden.get() > 0.5 ? 0 : 1, spring.soft))
  }, [hidden])

  // ---- follow the recitation
  useEffect(() => {
    return usePlayer.subscribe((s, p) => {
      if (s.currentKey === p.currentKey || !s.currentKey || s.status === 'idle') return
      if (!useReader.getState().autoScroll) return
      if (Date.now() - lastUserScroll.current < 2500) return
      const idx = indexOf.get(s.currentKey)
      if (idx == null) return
      const vis = [...visible.current.keys()]
      const pos = vis.indexOf(s.currentKey)
      // already comfortably on screen (and not the last visible row) → leave the reader alone
      if (pos !== -1 && (pos < vis.length - 1 || reading)) return
      listRef.current?.scrollToIndex({ index: idx, animated: true, viewPosition: 0, viewOffset: -(topH + space.sm) })?.catch(() => {})
      hidden.value = withSpring(0, spring.soft)
    })
  }, [indexOf, visible, reading, topH, hidden])

  // ---- continuous recitation: when auto-play moves on to the next surah, the reader turns the page too
  const focused = useRef(false)
  useFocusEffect(
    useCallback(() => {
      focused.current = true
      return () => {
        focused.current = false
      }
    }, []),
  )
  useEffect(() => {
    if (!surah) return
    return usePlayer.subscribe((s, p) => {
      const next = s.queue?.surah
      if (!focused.current || p.queue?.surah !== surah || next == null || next <= surah || s.queue?.from !== 1) return
      if (p.status === 'idle' || !useReader.getState().autoScroll) return
      router.replace({ pathname: '/surah/[id]', params: { id: String(next) } })
    })
  }, [surah])

  const resumeAyah = useCallback(() => {
    const iv = useReaderUi.getState().inView
    return iv ? Number(iv.key.split(':')[1]) : 1
  }, [])
  const viewS = surah ?? firstS

  const renderItem = useCallback(
    ({ item }: { item: Item }) => {
      switch (item.t) {
        case 'head':
          return <SurahHeader s={item.s} compact={item.compact} />
        case 'ayah':
          return (
            <>
              {item.juzStart ? <JuzDivider j={item.juzStart} /> : null}
              <AyahRow v={item.v} showRef={!!juz} onTap={toggleChrome} />
            </>
          )
        case 'page':
          return <MushafPage page={item.p} verses={item.verses} onTap={toggleChrome} />
        case 'end':
          return <ReaderFooter s={surah} juz={juz} />
      }
    },
    [juz, surah, toggleChrome],
  )

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <GestureDetector gesture={pinch}>
        <View style={{ flex: 1 }} collapsable={false}>
      <AList
        key={mode}
        ref={listRef}
        data={items}
        keyExtractor={(it) => it.k}
        getItemType={(it) => it.t}
        renderItem={renderItem}
        initialScrollIndex={initialIndex}
        initialScrollIndexParams={{ viewOffset: -(topH + space.sm) }}
        onScroll={onScroll as never}
        scrollEventThrottle={16}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        contentInsetAdjustmentBehavior="never"
        contentContainerStyle={{ paddingTop: topH + space.sm, paddingBottom: insets.bottom + 140 }}
        drawDistance={900}
        showsVerticalScrollIndicator={false}
      />
        </View>
      </GestureDetector>
      {/* stays when the bar slides away, so verses blur out under the clock instead of running into it */}
      <TopEdge scrollY={lastY} contentKey={mode} />
      <TopBar hidden={hidden} progress={prog} s={surah} juz={juz} />
      <BottomDock hidden={hidden} s={viewS} a={resumeAyah} />
      <ToastHost top={topH + space.sm} />
      <SettingsSheet />
      {/* these sheets are shared UI state: only the focused screen renders them (Saved, or the mushaf book, may be open as well) */}
      {isFocused && (
        <>
          <AyahActionsSheet />
          <WordsSheet />
          <NoteSheet />
        </>
      )}
    </View>
  )
}

/** Shaped like the header + a few ayahs so the first paint already has the reader's rhythm. */
function ReaderSkeleton() {
  const insets = useSafeAreaInsets()
  return (
    <View style={{ flex: 1, paddingTop: insets.top + BAR_H + space.sm, paddingHorizontal: gutter, gap: space.xl }}>
      <Skeleton h={250} r={radius.xxl} />
      <Skeleton h={54} r={radius.pill} w="80%" style={{ alignSelf: 'center' }} />
      {[0, 1, 2].map((i) => (
        <View key={i} style={{ gap: space.sm }}>
          <Skeleton h={30} w={30} r={15} />
          <Skeleton h={34} w="92%" style={{ alignSelf: 'flex-end' }} />
          <Skeleton h={34} w="70%" style={{ alignSelf: 'flex-end' }} />
          <Skeleton h={14} w="96%" />
          <Skeleton h={14} w="88%" />
        </View>
      ))}
    </View>
  )
}

export { chapters }
