/**
 * Listen (`/listen`): pick a reciter from the carousel, then play any surah. The playing surah
 * shows a live equaliser; a floating mini player sits at the bottom while audio is queued.
 */
import { memo, useDeferredValue, useEffect, useMemo, useState } from 'react'
import { FlatList, TextInput, View } from 'react-native'
import { router, Stack } from 'expo-router'
import { FlashList } from '@shopify/flash-list'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { Easing, FadeInDown, FadeOutDown, cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withRepeat, withSequence, withSpring, withTiming } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useReader } from '@shared/lib/stores/reader'
import { useAppStore } from '@shared/lib/store'
import { chapters } from '@shared/lib/quran/chapters'
import { reciters, getReciter, reciterName, reciterNote, reciterStyle, type Reciter } from '@shared/lib/audio/reciters'
import type { ChapterLite } from '@shared/lib/quran/types'
import { GirihPattern, Glyph, PressableScale, Txt } from '@/components/ui'
import { StarBadge } from '@/components/star-badge'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space, spring, stagger } from '@/theme/tokens'
import { useI18n } from '@/hooks/use-i18n'
import { ensureAudioEngine } from '@/features/audio/engine'
import { prefetchChapterAudio } from '@/features/audio/api'
import { usePlayer, useHasQueue } from '@/features/audio/store'
import { ToastHost } from '@/features/audio/toast'
import { place, surahMeaning, surahName } from '@/features/reader/format'
import { MiniPlayer } from '@/screens/player/mini-player'
import { PlayPauseIcon } from '@/screens/player/play-pause'
import { Avatar } from '@/screens/player/reciter-sheet'
import { GOLD } from '@/screens/player/artwork'

const enter = (i: number) => FadeInDown.springify().damping(spring.soft.damping).stiffness(spring.soft.stiffness).delay(stagger(i, 45))
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9\u0980-\u09ff\u0600-\u06ff]/g, '')

export function ListenScreen() {
  const { c } = useTheme()
  const { t } = useI18n()
  const insets = useSafeAreaInsets()
  const [q, setQ] = useState('')
  const dq = useDeferredValue(q)
  const has = useHasQueue()
  const rid = useReader((s) => s.reciterId)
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
      <FlashList
        data={data}
        keyExtractor={(ch) => String(ch.id)}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: insets.bottom + 120 }}
        ListHeaderComponent={<Header q={q} setQ={setQ} />}
        renderItem={({ item }) => <Row ch={item} />}
        ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: c.border, marginLeft: gutter + 52 }} />}
        ListEmptyComponent={
          <Txt tone="muted" center style={{ padding: space.xxl }}>
            {t({ en: 'No surah matches', bn: 'কোনো সূরা মেলেনি', ar: 'لا توجد سورة مطابقة' })} “{q}”
          </Txt>
        }
      />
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

function Header({ q, setQ }: { q: string; setQ: (s: string) => void }) {
  const { c } = useTheme()
  const { t, rtl } = useI18n()
  const insets = useSafeAreaInsets()
  return (
    <View>
      <LinearGradient colors={c.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ paddingTop: insets.top + space.sm, paddingBottom: space.xxxl + space.lg, paddingHorizontal: gutter, borderBottomLeftRadius: radius.xxl, borderBottomRightRadius: radius.xxl, overflow: 'hidden' }}>
        <GirihPattern color={GOLD} opacity={0.1} size={110} />
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <PressableScale onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} scaleTo={0.88} accessibilityLabel={t({ en: 'Back', bn: 'ফিরে যান', ar: 'رجوع' })} style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.12)' }}>
            <Glyph name={rtl ? 'chevron.right' : 'chevron.left'} size={18} color="#ffffff" weight="semibold" />
          </PressableScale>
          <NowPlayingChip />
        </View>
        <Animated.View entering={enter(0)} style={{ marginTop: space.lg }}>
          <Txt variant="hero" script="display" weight="bold" color="#ffffff" accessibilityRole="header">
            {t({ en: 'Listen', bn: 'তিলাওয়াত শুনুন', ar: 'استمع' })}
          </Txt>
          <Txt variant="callout" color="rgba(255,255,255,0.78)" style={{ marginTop: space.xs, maxWidth: 330 }}>
            {t({ en: 'Word-synced recitations from the world’s most beloved reciters. Keeps playing with the screen off.', bn: 'বিশ্বের প্রিয় ক্বারীদের শব্দ-সিঙ্ক তিলাওয়াত। স্ক্রিন বন্ধ থাকলেও চলবে।', ar: 'تلاوات متزامنة الكلمات لأحب القرّاء. تستمر مع إطفاء الشاشة.' })}
          </Txt>
        </Animated.View>
      </LinearGradient>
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
            style={{ flex: 1, color: c.foreground, fontFamily: 'Manrope_500Medium', fontSize: 15, paddingVertical: 0 }}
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
    <PressableScale onPress={() => router.push('/player')} accessibilityLabel={t({ en: 'Open player', bn: 'প্লেয়ার খুলুন', ar: 'افتح المشغّل' })} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, height: 36, paddingHorizontal: space.md, borderRadius: radius.pill, backgroundColor: 'rgba(246,220,144,0.16)', borderWidth: 1, borderColor: 'rgba(246,220,144,0.35)' }}>
      <Bars on color={GOLD} />
      <Txt variant="caption" weight="bold" color={GOLD} numberOfLines={1}>
        {surahName(s, lang)} · {n(a)}
      </Txt>
    </PressableScale>
  )
}

function ReciterCarousel() {
  const rid = useReader((s) => s.reciterId)
  const idx = Math.max(0, reciters.findIndex((r) => r.id === rid))
  return (
    <FlatList
      horizontal
      data={reciters}
      keyExtractor={(r) => String(r.id)}
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ paddingHorizontal: gutter - space.xs, gap: space.sm }}
      snapToInterval={132 + space.sm}
      decelerationRate="fast"
      initialScrollIndex={Math.max(0, idx - 1)}
      getItemLayout={(_, i) => ({ length: 132 + space.sm, offset: (132 + space.sm) * i, index: i })}
      renderItem={({ item }) => <ReciterCard r={item} selected={item.id === rid} />}
    />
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
  useEffect(() => {
    if (on && !reduced) {
      const d = [420, 360, 480][i]
      v.value = withDelay(i * 90, withRepeat(withSequence(withTiming(1, { duration: d, easing: Easing.inOut(Easing.quad) }), withTiming(0.25, { duration: d, easing: Easing.inOut(Easing.quad) })), -1, true))
    } else {
      cancelAnimation(v)
      v.value = withTiming(0.4, { duration: 200 })
    }
  }, [on, reduced, i, v])
  const st = useAnimatedStyle(() => ({ transform: [{ scaleY: v.value }] }))
  return <Animated.View style={[{ width: 3, height: 14, borderRadius: 1.5, backgroundColor: color, transformOrigin: 'bottom' }, st]} />
}
