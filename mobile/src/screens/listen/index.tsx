/**
 * Listen (`/listen`): pick a reciter from the carousel, then play any surah. The playing surah
 * shows a live equaliser; a floating mini player sits at the bottom while audio is queued.
 */
import { useCallback, memo, useDeferredValue, useEffect, useMemo, useState } from 'react'
import { FlatList, ScrollView, TextInput, View } from 'react-native'
import { useFocusEffect, router, Stack } from 'expo-router'
import { FlashList } from '@shopify/flash-list'
import Animated, { Easing, FadeInDown, FadeOutDown, cancelAnimation, useAnimatedScrollHandler, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming, type SharedValue } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useReader } from '@shared/lib/stores/reader'
import { useAppStore } from '@shared/lib/store'
import { chapters } from '@shared/lib/quran/chapters'
import { reciters, getReciter, reciterName, reciterNote, reciterStyle, type Reciter, type ReciterStyle } from '@shared/lib/audio/reciters'
import type { ChapterLite } from '@shared/lib/quran/types'
import { Glass, Glyph, PressableScale, Txt, inputText, liquidGlass, HeroBackdrop, TopEdge } from '@/components/ui'
import { GlassIconButton, GlassPill } from '@/screens/_shared/glass-controls'
import { StarBadge } from '@/components/star-badge'
import { useTheme } from '@/theme/theme'
import { ease, gutter, radius, space, spring, stagger } from '@/theme/tokens'
import { useI18n, uiFont } from '@/hooks/use-i18n'
import { ensureAudioEngine } from '@/features/audio/engine'
import { prefetchChapterAudio } from '@/features/audio/api'
import { usePlayer, usePlayerPrefs, useHasQueue } from '@/features/audio/store'
import { ToastHost } from '@/features/audio/toast'
import { place, surahMeaning, surahName } from '@/features/reader/format'
import { MiniPlayer } from '@/screens/player/mini-player'
import { PlayPauseIcon } from '@/screens/player/play-pause'
import { Avatar } from '@/screens/player/reciter-sheet'
import { GOLD } from '@/screens/player/artwork'
import { DownloadButton, openDownloads, useDownloadErrorToasts } from '@/features/downloads/ui'

const enter = (i: number) => FadeInDown.springify().damping(spring.soft.damping).stiffness(spring.soft.stiffness).delay(stagger(i, 45))
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9\u0980-\u09ff\u0600-\u06ff]/g, '')

const AList = Animated.createAnimatedComponent(FlashList) as unknown as typeof FlashList

export function ListenScreen() {
  const { c } = useTheme()
  const { t } = useI18n()
  const insets = useSafeAreaInsets()
  const [q, setQ] = useState('')
  const [heroH, setHeroH] = useState(0)
  const y = useSharedValue(0)
  const onScroll = useAnimatedScrollHandler((e) => {
    y.value = e.contentOffset.y
  })
  const dq = useDeferredValue(q)
  const has = useHasQueue()
  const rid = useReader((s) => s.reciterId)
  useDownloadErrorToasts()
  useEffect(() => {
    ensureAudioEngine()
  }, [])
  useEffect(() => {
    // warm the most likely next tap (chapter-file reciters only)
    if (getReciter(rid).chapter) prefetchChapterAudio(rid, useAppStore.getState().recentlyViewed[0]?.surahNumber ?? 1)
  }, [rid])
  const data = useMemo(() => {
    const k = norm(dq)
    if (!k) return chapters
    return chapters.filter((ch) => String(ch.id) === k || norm(ch.nameSimple).includes(k) || norm(ch.nameArabic).includes(k) || norm(ch.meaning).includes(k) || norm(ch.nameBn ?? '').includes(k) || norm(surahName(ch.id, 'bn')).includes(k))
  }, [dq])

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <Stack.Screen options={{ headerShown: false }} />
      <AList
        data={data}
        onScroll={onScroll as never}
        scrollEventThrottle={16}
        keyExtractor={(ch) => String(ch.id)}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={{ paddingBottom: insets.bottom + 120 }}
        ListHeaderComponent={<Header q={q} setQ={setQ} scrollY={y} onHeroHeight={setHeroH} />}
        renderItem={({ item }) => <Row ch={item} />}
        ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: c.border, marginLeft: gutter + 52 }} />}
        ListEmptyComponent={
          <Txt tone="muted" center style={{ padding: space.xxl }}>
            {t({ en: 'No surah matches', bn: 'কোনো সূরা মেলেনি', ar: 'لا توجد سورة مطابقة' })} “{q}”
          </Txt>
        }
      />
      <TopEdge scrollY={y} hero={heroH} />
      <View pointerEvents="box-none" style={{ position: 'absolute', left: gutter - space.sm, right: gutter - space.sm, bottom: Math.max(insets.bottom, space.md) + space.xs }}>
        {has ? (
          <Animated.View entering={FadeInDown.springify().damping(spring.soft.damping)} exiting={FadeOutDown.duration(180)}>
            <MiniPlayer />
          </Animated.View>
        ) : null}
      </View>
      <ToastHost />
    </View>
  )
}

function Header({ q, setQ, scrollY, onHeroHeight }: { q: string; setQ: (s: string) => void; scrollY: SharedValue<number>; onHeroHeight: (h: number) => void }) {
  const { c } = useTheme()
  const { t, rtl, lang } = useI18n()
  const insets = useSafeAreaInsets()
  return (
    <View>
      <View onLayout={(e) => onHeroHeight(e.nativeEvent.layout.height)} style={{ paddingTop: insets.top + space.sm, paddingBottom: space.xxxl + space.lg, paddingHorizontal: gutter }}>
        <HeroBackdrop scrollY={scrollY} opacity={0.1} size={110} />
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <GlassIconButton icon={rtl ? 'chevron.right' : 'chevron.left'} size={44} label={t({ en: 'Back', bn: 'ফিরে যান', ar: 'رجوع' })} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <NowPlayingChip />
            <GlassIconButton icon="download" size={44} label={t({ en: 'Downloads', bn: 'ডাউনলোড', ar: 'التنزيلات' })} onPress={() => openDownloads()} />
          </View>
        </View>
        <Animated.View entering={enter(0)} style={{ marginTop: space.lg }}>
          <Txt variant="hero" script="display" weight="bold" color="#ffffff" accessibilityRole="header">
            {t({ en: 'Listen', bn: 'তিলাওয়াত শুনুন', ar: 'استمع' })}
          </Txt>
          <Txt script="ar" color={GOLD} style={{ fontFamily: 'Amiri_700Bold', fontSize: 24, lineHeight: 40, marginTop: 2, textAlign: rtl ? 'right' : 'left' }} accessibilityElementsHidden importantForAccessibility="no">
            استمع إلى القرآن الكريم
          </Txt>
          <Txt variant="callout" color="rgba(255,255,255,0.78)" style={{ marginTop: space.xs, maxWidth: 330 }}>
            {t({ en: 'Word-synced recitations from the world’s most beloved reciters. Keeps playing with the screen off.', bn: 'বিশ্বের প্রিয় ক্বারীদের শব্দ-সিঙ্ক তিলাওয়াত। স্ক্রিন বন্ধ থাকলেও চলবে।', ar: 'تلاوات متزامنة الكلمات لأحب القرّاء. تستمر مع إطفاء الشاشة.' })}
          </Txt>
          <PlayAll />
        </Animated.View>
      </View>
      <Animated.View entering={enter(1)} style={{ marginTop: -space.xxxl }}>
        <ReciterCarousel />
      </Animated.View>
      <Animated.View entering={enter(2)} style={{ paddingHorizontal: gutter, marginTop: space.lg, marginBottom: space.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, height: 46, paddingHorizontal: space.md, borderRadius: radius.pill, backgroundColor: c.secondary, borderWidth: 1, borderColor: c.border }}>
          <Glyph name="search" size={15} color={c.mutedForeground} />
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder={t({ en: 'Find a surah', bn: 'সূরা খুঁজুন', ar: 'ابحث عن سورة' })}
            placeholderTextColor={c.mutedForeground}
            style={[{ flex: 1, color: c.foreground, fontFamily: uiFont(lang, 'medium'), fontSize: 15, paddingVertical: 0 }, inputText]}
            returnKeyType="search"
            accessibilityLabel={t({ en: 'Find a surah', bn: 'সূরা খুঁজুন', ar: 'ابحث عن سورة' })}
          />
          {q ? (
            <PressableScale onPress={() => setQ('')} hitSlop={8} accessibilityLabel={t({ en: 'Clear', bn: 'মুছুন', ar: 'مسح' })}>
              <Glyph name="close" size={14} color={c.mutedForeground} />
            </PressableScale>
          ) : null}
        </View>
      </Animated.View>
    </View>
  )
}

function NowPlayingChip() {
  const { t, n, lang } = useI18n()
  const key = usePlayer((s) => (s.status !== 'idle' ? s.currentKey : null))
  if (!key) return null
  const [s, a] = key.split(':').map(Number)
  return (
    <Animated.View entering={FadeInDown.springify().damping(spring.soft.damping).stiffness(spring.soft.stiffness)}>
      <GlassPill height={36} tint={GOLD} haptics="tap" onPress={() => router.push('/player')} accessibilityLabel={t({ en: 'Open player', bn: 'প্লেয়ার খুলুন', ar: 'افتح المشغّل' })}>
        <Bars on color={GOLD} />
        <Txt variant="caption" weight="bold" color={GOLD} numberOfLines={1}>
          {surahName(s, lang)} · {n(a)}
        </Txt>
      </GlassPill>
    </Animated.View>
  )
}

const STYLES: (ReciterStyle | 'all')[] = ['all', 'Murattal', 'Mujawwad', 'Muallim']

/** web `PlayAllButton`: play everything from Al-Fatihah, or pause/resume what's queued (icon morphs) */
function PlayAll() {
  const { t } = useI18n()
  const active = usePlayer((s) => !!s.queue && s.status !== 'idle')
  const playing = usePlayer((s) => s.status === 'playing' || s.status === 'loading')
  const label = active ? (playing ? t({ en: 'Pause', bn: 'বিরতি', ar: 'إيقاف مؤقت' }) : t({ en: 'Resume', bn: 'চালিয়ে যান', ar: 'استئناف' })) : t({ en: 'Play all from Al-Fatihah', bn: 'আল-ফাতিহা থেকে সব শুনুন', ar: 'تشغيل الكل من الفاتحة' })
  const fg = liquidGlass ? '#ffffff' : '#08281f'
  return (
    <PressableScale
      haptics="firm"
      scaleTo={0.96}
      onPress={() => {
        const p = usePlayer.getState()
        if (active) p.toggle()
        else {
          usePlayerPrefs.getState().set({ autoNext: true })
          p.playSurah(1, 1)
        }
      }}
      accessibilityLabel={label}
      style={{ alignSelf: 'flex-start', marginTop: space.lg, borderRadius: radius.pill }}>
      <Glass interactive tint={GOLD} pointerEvents="none" style={[{ height: 48, borderRadius: radius.pill, paddingHorizontal: space.xl, flexDirection: 'row', alignItems: 'center', gap: space.sm + 2 }, !liquidGlass && { backgroundColor: GOLD, borderWidth: 0 }]}>
        <PlayPauseIcon playing={active && playing} size={16} color={fg} />
        <Txt variant="callout" weight="bold" color={fg}>
          {label}
        </Txt>
      </Glass>
    </PressableScale>
  )
}

function ReciterCarousel() {
  const { t, lang, n } = useI18n()
  const { c } = useTheme()
  const rid = useReader((s) => s.reciterId)
  const [style, setStyle] = useState<ReciterStyle | 'all'>('all')
  const list = useMemo(() => (style === 'all' ? reciters : reciters.filter((r) => r.style === style)), [style])
  const idx = Math.max(0, list.findIndex((r) => r.id === rid))
  return (
    <View style={{ gap: space.md }}>
      <FlatList
        key={style}
        horizontal
        data={list}
      keyExtractor={(r) => String(r.id)}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: gutter - space.xs, gap: space.sm }}
      snapToInterval={132 + space.sm}
      decelerationRate="fast"
      initialScrollIndex={Math.max(0, idx - 1)}
      getItemLayout={(_, i) => ({ length: 132 + space.sm, offset: (132 + space.sm) * i, index: i })}
        renderItem={({ item, index }) => (
          <Animated.View entering={index < 8 ? FadeInDown.duration(360).delay(index * 35).easing(ease) : undefined}>
            <ReciterCard r={item} selected={item.id === rid} />
          </Animated.View>
        )}
      />
      <View style={{ paddingHorizontal: gutter, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm }}>
        <Txt variant="caption" tone="muted" numberOfLines={1} style={{ flexShrink: 1 }}>
          {t({ en: `${reciters.length} voices · currently ${reciterName('en', getReciter(rid))}`, bn: `${n(reciters.length)} জন ক্বারী · এখন ${reciterName('bn', getReciter(rid))}`, ar: `${reciters.length} قارئًا · الحالي: ${reciterName('ar', getReciter(rid))}` })}
        </Txt>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: gutter, gap: space.sm }} style={{ flexGrow: 0, marginTop: -space.xs }} accessibilityRole="tablist">
        {STYLES.map((st) => {
          const on = style === st
          return (
            <PressableScale key={st} haptics="select" scaleTo={0.95} onPress={() => setStyle(st)} accessibilityRole="tab" accessibilityState={{ selected: on }} style={{ height: 36, paddingHorizontal: space.lg, borderRadius: radius.pill, justifyContent: 'center', borderWidth: 1, borderColor: on ? c.primary : c.border, backgroundColor: on ? c.primary : c.card }}>
              <Txt variant="caption" weight="semi" color={on ? c.primaryForeground : c.foreground}>
                {st === 'all' ? t({ en: 'All', bn: 'সব', ar: 'الكل' }) : reciterStyle(lang, st)}
              </Txt>
            </PressableScale>
          )
        })}
      </ScrollView>
    </View>
  )
}

const ReciterCard = memo(function ReciterCard({ r, selected }: { r: Reciter; selected: boolean }) {
  const { c, shadow } = useTheme()
  const { t, lang } = useI18n()
  const s = useSharedValue(selected ? 1 : 0)
  useEffect(() => {
    s.value = withSpring(selected ? 1 : 0, selected ? spring.bouncy : spring.soft)
  }, [selected, s])
  const ring = useAnimatedStyle(() => ({ transform: [{ scale: 0.92 + s.value * 0.08 }] }))
  return (
    <PressableScale
      haptics="select"
      scaleTo={0.95}
      onPress={() => {
        useReader.getState().set({ reciterId: r.id })
        const p = usePlayer.getState()
        if (p.queue && p.status !== 'idle') return // the engine reloads in place
      }}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={`${reciterName(lang, r)}, ${reciterStyle(lang, r.style)}`}
      style={[{ width: 132, padding: space.md, borderRadius: radius.xl, borderCurve: 'continuous', backgroundColor: selected ? c.accent : c.card, borderWidth: selected ? 1.5 : 1, borderColor: selected ? c.primary : c.border, gap: space.sm }, shadow(selected ? 2 : 1)]}>
      <Animated.View style={ring}>
        <Avatar r={r} size={52} selected={selected} />
      </Animated.View>
      <View style={{ minHeight: 54 }}>
        <Txt variant="caption" weight="bold" numberOfLines={2}>
          {reciterName(lang, r)}
        </Txt>
        <Txt variant="micro" tone="muted" numberOfLines={1} style={{ letterSpacing: 0, marginTop: 2 }}>
          {reciterStyle(lang, r.style)}
          {r.note ? ` · ${reciterNote(lang, r.note)}` : ''}
        </Txt>
      </View>
      {r.chapter ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: c.gold }} />
          <Txt variant="micro" weight="bold" tone="gold" style={{ letterSpacing: 0 }}>
            {t({ en: 'Word sync', bn: 'শব্দ-সিঙ্ক', ar: 'تزامن الكلمات' })}
          </Txt>
        </View>
      ) : (
        <View style={{ height: 14 }} />
      )}
    </PressableScale>
  )
})

const Row = memo(function Row({ ch }: { ch: ChapterLite }) {
  const { c } = useTheme()
  const { t, n, lang } = useI18n()
  const mine = usePlayer((s) => s.queue?.surah === ch.id && s.status !== 'idle')
  const playing = usePlayer((s) => s.queue?.surah === ch.id && (s.status === 'playing' || s.status === 'loading'))
  const rid = useReader((s) => s.reciterId)
  const play = () => {
    const p = usePlayer.getState()
    if (mine) p.toggle()
    else p.playSurah(ch.id, 1)
  }
  return (
    <PressableScale haptics="tap" scaleTo={0.985} onPress={play} accessibilityLabel={`${t({ en: 'Play', bn: 'শুনুন', ar: 'تشغيل' })} ${surahName(ch.id, lang)}`} style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: gutter, paddingVertical: space.md, gap: space.md, backgroundColor: mine ? c.highlight : 'transparent' }}>
      <StarBadge label={n(ch.id)} active={mine} />
      <View style={{ flex: 1, gap: 1 }}>
        <Txt variant="subheading" weight="bold" numberOfLines={1} color={mine ? c.primary : c.foreground}>
          {surahName(ch.id, lang === 'ar' ? 'en' : lang)}
        </Txt>
        <Txt variant="caption" tone="muted" numberOfLines={1}>
          {surahMeaning(ch.id, lang)} · {t(place[ch.revelationPlace as 'makkah' | 'madinah'] ?? place.makkah)} · {n(ch.versesCount)}
        </Txt>
      </View>
      {mine ? <Bars on={playing} color={c.primary} /> : null}
      <Txt script="ar" style={{ fontFamily: 'Amiri_700Bold', fontSize: 20, lineHeight: 34, color: c.gold }}>
        {ch.nameArabic}
      </Txt>
      <DownloadButton reciterId={rid} surah={ch.id} size={34} />
      <View style={{ width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: mine ? c.primary : c.secondary }}>
        <PlayPauseIcon playing={playing} size={15} color={mine ? c.primaryForeground : c.foreground} />
      </View>
    </PressableScale>
  )
})

/** three-bar equaliser (UI thread); still bars when paused / reduced motion */
function Bars({ on, color }: { on: boolean; color: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 2, height: 14 }} accessible={false}>
      {[0, 1, 2].map((i) => (
        <Bar key={i} i={i} on={on} color={color} />
      ))}
    </View>
  )
}
function Bar({ i, on, color }: { i: number; on: boolean; color: string }) {
  const reduced = useReducedMotion()
  const v = useSharedValue(0.4)
  // loops only while the screen is focused: tabs stay mounted behind other screens
  useFocusEffect(
    useCallback(() => {
      if (on && !reduced) {
        const d = [420, 360, 480][i]
        v.set(withDelay(i * 90, withRepeat(withSequence(withTiming(1, { duration: d, easing: Easing.inOut(Easing.quad) }), withTiming(0.25, { duration: d, easing: Easing.inOut(Easing.quad) })), -1, true)))
      } else {
        cancelAnimation(v)
        v.set(withTiming(0.4, { duration: 200 }))
      }
      return () => cancelAnimation(v)
    }, [on, reduced, i, v]),
  )
  const st = useAnimatedStyle(() => ({ transform: [{ scaleY: v.value }] }))
  return <Animated.View style={[{ width: 3, height: 14, borderRadius: 1.5, backgroundColor: color, transformOrigin: 'bottom' }, st]} />
}
