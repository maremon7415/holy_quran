/**
 * Full-screen player (`/player`, presented as a modal from the mini player).
 * Living ambient backdrop (drifting primary/gold glows + a slowly turning girih disc, as on the web),
 * Liquid Glass controls grouped so they merge on iOS 26. Artwork breathes with playback (springs to full size while reciting, settles back when
 * paused), the current ayah follows the recitation word by word, 1:1 scrubber, morphing
 * play/pause, repeat-ayah count, loop, speed, sleep timer and reciter picker.
 */
import { useEffect, useState } from 'react'
import { ScrollView, View, useWindowDimensions } from 'react-native'
import { router, Stack } from 'expo-router'
import Animated, { FadeIn, FadeInDown, FadeOut, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { LinearGradient } from 'expo-linear-gradient'
import { useReader } from '@shared/lib/stores/reader'
import { getReciter, reciterName, reciterStyle } from '@shared/lib/audio/reciters'
import { chapters } from '@shared/lib/quran/chapters'
import { Glass, GlassGroup, Glyph, PressableScale, Skeleton, StateView, Txt, type GlyphName, ScreenStatusBar, useSheetTopInset } from '@/components/ui'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space, spring, stagger } from '@/theme/tokens'
import { useI18n } from '@/hooks/use-i18n'
import { useNow } from '@/hooks/use-now'
import { haptic } from '@/lib/haptics'
import { useVerse } from '@/data/queries'
import { ensureAudioEngine } from '@/features/audio/engine'
import { usePlayer, useClock, useSleep, useLoopRun, usePlayerPrefs, formatRemaining, parseKey } from '@/features/audio/store'
import { ToastHost } from '@/features/audio/toast'
import { toggleBookmark, useIsBookmarked } from '@/features/reader/actions'
import { place, surahMeaning, surahName } from '@/features/reader/format'
import { ArabicAyah } from '@/screens/reader/arabic-text'
import { Artwork, GOLD } from './artwork'
import { BusyRing, PlayPauseIcon, PulseRing } from './play-pause'
import { Ambient } from './ambient'
import { Scrubber } from './scrubber'
import { ReciterSheet } from './reciter-sheet'
import { MoreSheet, REPEATS, SleepSheet, SpeedSheet } from './option-sheets'

const enter = (i: number) => FadeInDown.springify().damping(spring.soft.damping).stiffness(spring.soft.stiffness).delay(stagger(i, 40))

export function PlayerScreen() {
  const { c } = useTheme()
  const { t } = useI18n()
  const top = useSheetTopInset()
  const key = usePlayer((s) => s.currentKey)
  useEffect(() => {
    ensureAudioEngine()
  }, [])
  if (!key) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, justifyContent: 'center', paddingTop: top }}>
        <Stack.Screen options={{ headerShown: false }} />
        <ScreenStatusBar over="sheet" />
        <Ambient />
        <View style={{ position: 'absolute', top: top + (top ? space.sm : space.lg), left: space.lg }}>
          <GlassButton icon="chevron.down" label={t({ en: 'Close', bn: 'বন্ধ করুন', ar: 'إغلاق' })} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        </View>
        <StateView
          icon="listen"
          title={t({ en: 'Nothing is playing', bn: 'কিছু চলছে না', ar: 'لا شيء قيد التشغيل' })}
          body={t({ en: 'Choose a reciter and a surah to begin.', bn: 'শুরু করতে একজন ক্বারী ও সূরা বেছে নিন।', ar: 'اختر قارئًا وسورة للبدء.' })}
          action={t({ en: 'Browse recitations', bn: 'তিলাওয়াত দেখুন', ar: 'تصفّح التلاوات' })}
          onAction={() => router.replace('/listen')}
        />
      </View>
    )
  }
  return <Player k={key} />
}

function Player({ k }: { k: string }) {
  const { c } = useTheme()
  const { t, n, lang } = useI18n()
  const insets = useSafeAreaInsets()
  const top = useSheetTopInset()
  const { width, height } = useWindowDimensions()
  const reduced = useReducedMotion()
  const { surah, ayah } = parseKey(k)
  const status = usePlayer((s) => s.status)
  const loop = usePlayer((s) => s.loop)
  const buffering = useClock((s) => s.buffering)
  const rid = useReader((s) => s.reciterId)
  const repeat = useReader((s) => s.repeatAyah)
  const rate = useReader((s) => s.playbackRate)
  const sleep = useSleep((s) => s.mode)
  const sleepEndsAt = useSleep((s) => s.endsAt)
  const sleepNow = useNow(sleepEndsAt ? 1000 : 3_600_000)
  const loopCount = usePlayerPrefs((s) => s.loopCount)
  const pass = useLoopRun((s) => s.pass)
  const saved = useIsBookmarked(surah, ayah)
  const [sheet, setSheet] = useState<null | 'reciter' | 'speed' | 'sleep' | 'more'>(null)
  const ranged = usePlayer((st) => !!st.queue && (st.queue.from > 1 || st.queue.to < (chapters[st.queue.surah - 1]?.versesCount ?? 0)))
  const r = getReciter(rid)
  const playing = status === 'playing' || status === 'loading'
  const busy = status === 'loading' || (buffering && status === 'playing')

  // the ayah card is the point of the player (the web drops artwork on phones), so the art yields height to it
  const art = Math.min(width - gutter * 2, height * 0.27, 320)
  const scale = useSharedValue(playing ? 1 : 0.86)
  useEffect(() => {
    scale.value = reduced ? (playing ? 1 : 0.86) : withSpring(playing ? 1 : 0.86, playing ? spring.bouncy : spring.gentle)
  }, [playing, scale, reduced])
  const artStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }))

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'))
  const openReader = () => {
    close()
    setTimeout(() => router.push({ pathname: '/surah/[id]', params: { id: String(surah), ayah: String(ayah) } }), 250)
  }
  const cycleRepeat = () => {
    const i = REPEATS.indexOf(repeat)
    useReader.getState().set({ repeatAyah: REPEATS[(i + 1) % REPEATS.length] })
  }

  const ch = chapters[surah - 1]
  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <Stack.Screen options={{ headerShown: false }} />
      <ScreenStatusBar over="sheet" />
      <Ambient />

      <View style={{ flex: 1, paddingTop: Math.max(top, space.lg), paddingBottom: Math.max(insets.bottom, space.lg), paddingHorizontal: gutter }}>
        {/* top bar — floating glass buttons around the title */}
        <View style={{ flexDirection: 'row', alignItems: 'center', height: 48, gap: space.sm }}>
          <GlassButton icon="chevron.down" label={t({ en: 'Minimise player', bn: 'প্লেয়ার ছোট করুন', ar: 'تصغير المشغّل' })} onPress={close} />
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Txt variant="micro" weight="bold" tone="muted" style={{ textTransform: 'uppercase', letterSpacing: 1.8 }}>
              {t({ en: 'Now reciting', bn: 'এখন তিলাওয়াত', ar: 'يُتلى الآن' })}
            </Txt>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm, maxWidth: '100%' }}>
              <Txt variant="callout" script="display" weight="bold" numberOfLines={1} style={{ flexShrink: 1 }}>
                {surahName(surah, lang)}
              </Txt>
              {lang !== 'ar' ? (
                <Txt script="ar" color={c.gold} style={{ fontFamily: 'Amiri_700Bold', fontSize: 16, lineHeight: 24 }}>
                  {ch?.nameArabic}
                </Txt>
              ) : null}
            </View>
          </View>
          <GlassButton icon="book" label={t({ en: 'Follow along in the reader', bn: 'রিডারে অনুসরণ করুন', ar: 'تابع التلاوة في القارئ' })} onPress={openReader} />
        </View>

        {/* artwork — breathes with playback */}
        <Animated.View entering={enter(0)} style={{ alignItems: 'center', marginTop: space.md }}>
          <Animated.View style={[{ borderRadius: radius.xxl, boxShadow: `0px 24px 48px rgba(${c.shadow},${c.dark ? 0.6 : 0.28})` }, artStyle]}>
            <Artwork surah={surah} size={art} />
          </Animated.View>
        </Animated.View>

        {/* title + meta */}
        <Animated.View entering={enter(1)} style={{ flexDirection: 'row', alignItems: 'center', marginTop: space.lg, gap: space.md }}>
          <View style={{ flex: 1 }}>
            <Txt variant="title" script="display" weight="bold" numberOfLines={1}>
              {surahName(surah, lang)}
            </Txt>
            <PressableScale haptics="select" onPress={() => setSheet('reciter')} accessibilityLabel={t({ en: 'Change reciter', bn: 'ক্বারী পরিবর্তন', ar: 'تغيير القارئ' })} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', paddingVertical: 2 }}>
              <Txt variant="callout" tone="primary" weight="semi" numberOfLines={1}>
                {reciterName(lang, r)}
              </Txt>
              <Txt variant="caption" tone="muted">
                · {reciterStyle(lang, r.style)}
              </Txt>
              <Glyph name="chevron.down" size={11} color={c.primary} weight="bold" />
            </PressableScale>
          </View>
          <GlassButton icon={saved ? 'bookmark.fill' : 'bookmark'} tint={saved ? c.gold : undefined} label={t({ en: 'Bookmark this ayah', bn: 'এই আয়াত বুকমার্ক', ar: 'احفظ هذه الآية' })} onPress={() => toggleBookmark(surah, ayah)} haptics={false} />
        </Animated.View>
        <Animated.View entering={enter(2)} style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: space.sm }}>
          <MetaChip>
            {surahMeaning(surah, lang)} · {t(place[ch?.revelationPlace as 'makkah' | 'madinah'] ?? place.makkah)}
          </MetaChip>
          <MetaChip strong>
            {t({ en: 'Ayah', bn: 'আয়াত', ar: 'آية' })} {n(ayah)} / {n(ch?.versesCount ?? 0)}
          </MetaChip>
        </Animated.View>

        {/* ayah in sync */}
        <Animated.View entering={enter(3)} style={{ flex: 1, marginTop: space.md, minHeight: 90 }}>
          <AyahNow s={surah} a={ayah} meaning={surahMeaning(surah, lang)} />
        </Animated.View>

        {/* scrubber + transport */}
        <Animated.View entering={enter(4)} style={{ gap: space.lg, marginTop: space.md }}>
          <Scrubber />
          <GlassGroup spacing={14} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Toggle icon="repeat" active={repeat > 1} badge={repeat > 1 ? `×${n(repeat)}` : undefined} label={t({ en: `Repeat each ayah (${repeat}×)`, bn: `প্রতি আয়াত ${n(repeat)} বার`, ar: `تكرار كل آية ${repeat} مرات` })} onPress={cycleRepeat} />
            <Transport icon="prev" label={t({ en: 'Previous ayah', bn: 'আগের আয়াত', ar: 'الآية السابقة' })} onPress={() => usePlayer.getState().prev()} />
            <View style={{ width: 80, height: 80, alignItems: 'center', justifyContent: 'center' }}>
              <PulseRing on={status === 'playing'} size={76} color={c.glow} />
              <PressableScale
                onPress={() => (status === 'error' ? usePlayer.getState().resume() : usePlayer.getState().toggle())}
                haptics="firm"
                scaleTo={0.9}
                accessibilityLabel={playing ? t({ en: 'Pause', bn: 'বিরতি', ar: 'إيقاف مؤقت' }) : t({ en: 'Play', bn: 'চালান', ar: 'تشغيل' })}
                style={[{ width: 76, height: 76, borderRadius: 38, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' }, { boxShadow: `0px 14px 30px ${c.glow}` }]}>
                <BusyRing busy={busy} size={86} color={c.gold} />
                <PlayPauseIcon playing={playing} size={30} color={c.primaryForeground} />
              </PressableScale>
            </View>
            <Transport
              icon="next"
              label={t({ en: 'Next ayah (hold: next surah)', bn: 'পরের আয়াত', ar: 'الآية التالية' })}
              onPress={() => usePlayer.getState().next()}
              onLongPress={() => {
                if (surah < 114) {
                  haptic.firm()
                  usePlayer.getState().playSurah(surah + 1, 1)
                }
              }}
            />
            <Toggle icon="sync" active={loop} label={t({ en: 'Loop the surah / range', bn: 'সূরা বারবার', ar: 'تكرار السورة' })} onPress={() => usePlayer.getState().setLoop(!loop)} />
          </GlassGroup>
          <GlassGroup spacing={10} style={{ flexDirection: 'row', gap: space.sm }}>
            <Pill icon="speed" label={`${n(rate)}×`} active={rate !== 1} onPress={() => setSheet('speed')} a11y={t({ en: 'Playback speed', bn: 'গতি', ar: 'السرعة' })} />
            <Pill icon="moon" label={sleep ? (sleepEndsAt ? formatRemaining(sleepEndsAt - sleepNow) : t({ en: 'End', bn: 'শেষে', ar: 'النهاية' })) : t({ en: 'Sleep', bn: 'স্লিপ', ar: 'النوم' })} active={!!sleep} onPress={() => setSheet('sleep')} a11y={t({ en: 'Sleep timer', bn: 'স্লিপ টাইমার', ar: 'مؤقّت النوم' })} />
            <Pill icon="person" label={t({ en: 'Reciter', bn: 'ক্বারী', ar: 'القارئ' })} onPress={() => setSheet('reciter')} a11y={t({ en: 'Change reciter', bn: 'ক্বারী পরিবর্তন', ar: 'تغيير القارئ' })} />
            <Pill icon="more" label={loop ? (loopCount === 0 ? `${n(pass)}/∞` : `${n(Math.min(pass, loopCount))}/${n(loopCount)}`) : t({ en: 'More', bn: 'আরও', ar: 'المزيد' })} active={ranged || loop} onPress={() => setSheet('more')} a11y={t({ en: 'Repeat, range and loop', bn: 'পুনরাবৃত্তি, রেঞ্জ ও লুপ', ar: 'التكرار والنطاق' })} />
          </GlassGroup>
        </Animated.View>
      </View>

      <ReciterSheet open={sheet === 'reciter'} onClose={() => setSheet(null)} />
      <SpeedSheet open={sheet === 'speed'} onClose={() => setSheet(null)} />
      <SleepSheet open={sheet === 'sleep'} onClose={() => setSheet(null)} />
      <MoreSheet open={sheet === 'more'} onClose={() => setSheet(null)} />
      <ToastHost />
    </View>
  )
}

// the ayah card swaps like the web (spring 380/32: in from y 14, out to y −10)
const ayahIn = () => {
  'worklet'
  return { initialValues: { opacity: 0, transform: [{ translateY: 14 }] }, animations: { opacity: withTiming(1, { duration: 220 }), transform: [{ translateY: withSpring(0, { stiffness: 380, damping: 32 }) }] } }
}
const ayahOut = () => {
  'worklet'
  return { initialValues: { opacity: 1, transform: [{ translateY: 0 }] }, animations: { opacity: withTiming(0, { duration: 140 }), transform: [{ translateY: withTiming(-10, { duration: 160 }) }] } }
}

/** The ayah being recited — springs in on change, the recited word lit. */
function AyahNow({ s, a, meaning }: { s: number; a: number; meaning: string }) {
  const { c } = useTheme()
  const { lang } = useI18n()
  const font = useReader((st) => st.arabicFont)
  const showEn = useReader((st) => st.showEn)
  const showBn = useReader((st) => st.showBn)
  const word = usePlayer((st) => (st.currentKey === `${s}:${a}` ? st.currentWord : null))
  const { data: v, isError } = useVerse(s, a)
  // web: the reader's translation toggles, Bangla first in the Bangla UI, a hairline under the Arabic
  const en = v && showEn && v.en ? (
    <Txt key="en" variant="callout" center script="en" style={{ opacity: 0.9 }}>
      {v.en}
    </Txt>
  ) : null
  const bn = v && showBn && v.bn ? (
    <Txt key="bn" variant="callout" center script="bn" style={{ opacity: 0.9 }}>
      {v.bn}
    </Txt>
  ) : null
  const tr = lang === 'bn' ? [bn, en] : [en, bn]
  const [boxH, setBoxH] = useState(0)
  const [contentH, setContentH] = useState(0)
  // remembers which ayah was scrolled to its end, so a new ayah shows the fade again
  const [endFor, setEndFor] = useState<string | null>(null)
  const atEnd = endFor === `${s}:${a}`
  return (
    <Glass style={{ flex: 1, borderRadius: radius.xl }}>
      {v ? (
        <Animated.View key={`${s}:${a}`} entering={ayahIn} exiting={ayahOut} style={{ flex: 1 }}>
          <ScrollView
            onLayout={(e) => setBoxH(e.nativeEvent.layout.height)}
            onContentSizeChange={(_, h) => setContentH(h)}
            onScroll={(e) => setEndFor(e.nativeEvent.contentOffset.y + e.nativeEvent.layoutMeasurement.height >= e.nativeEvent.contentSize.height - 4 ? `${s}:${a}` : null)}
            scrollEventThrottle={64}
            contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: space.lg, paddingBottom: space.xl, gap: space.md }}
            showsVerticalScrollIndicator={false}>
            <ArabicAyah ar={v.ar} n={v.a} font={font} size={v.ar.length < 90 ? 32 : v.ar.length < 240 ? 28 : 24} word={word} center />
            {en || bn ? <View style={{ height: 1, backgroundColor: c.border, marginHorizontal: space.sm }} /> : null}
            {tr}
          </ScrollView>
          {contentH > boxH + 2 && !atEnd ? (
            // more below: soft fade instead of a hard cut at the card edge
            <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(180)} pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 36 }}>
              <LinearGradient colors={[`${c.card}00`, c.card]} style={{ flex: 1 }} />
            </Animated.View>
          ) : null}
        </Animated.View>
      ) : isError ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.lg }}>
          <Txt variant="callout" tone="muted" center>
            {meaning}
          </Txt>
        </View>
      ) : (
        <View style={{ flex: 1, justifyContent: 'center', padding: space.lg, gap: space.md }}>
          <Skeleton h={34} />
          <Skeleton h={34} w="66%" style={{ alignSelf: 'flex-end' }} />
          <Skeleton h={14} w="80%" style={{ alignSelf: 'center' }} />
        </View>
      )}
    </Glass>
  )
}

/** small glass capsule for surah facts (web: rounded-full bg-card/70 ring-1 backdrop-blur) */
function MetaChip({ children, strong }: { children: React.ReactNode; strong?: boolean }) {
  return (
    <Glass variant="clear" style={{ borderRadius: radius.pill, paddingHorizontal: space.md, height: 28, justifyContent: 'center', maxWidth: '62%' }}>
      <Txt variant="caption" weight={strong ? 'bold' : 'medium'} tone={strong ? 'fg' : 'muted'} numberOfLines={1} style={{ fontVariant: ['tabular-nums'] }}>
        {children}
      </Txt>
    </Glass>
  )
}

function GlassButton({ icon, label, onPress, tint, haptics = 'tap' }: { icon: GlyphName; label: string; onPress: () => void; tint?: string; haptics?: 'tap' | false }) {
  const { c } = useTheme()
  return (
    <Glass interactive style={{ width: 44, height: 44, borderRadius: 22 }}>
      <PressableScale onPress={onPress} haptics={haptics} scaleTo={0.86} hitSlop={4} accessibilityLabel={label} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
        <Glyph name={icon} size={18} color={tint ?? c.foreground} weight="semibold" />
      </PressableScale>
    </Glass>
  )
}

function Transport({ icon, label, onPress, onLongPress }: { icon: GlyphName; label: string; onPress: () => void; onLongPress?: () => void }) {
  const { c } = useTheme()
  return (
    <Glass interactive style={{ width: 56, height: 56, borderRadius: 28 }}>
      <PressableScale onPress={onPress} onLongPress={onLongPress} haptics="tap" scaleTo={0.85} hitSlop={6} accessibilityLabel={label} style={{ width: 56, height: 56, alignItems: 'center', justifyContent: 'center' }}>
        <Glyph name={icon} size={24} color={c.foreground} />
      </PressableScale>
    </Glass>
  )
}

function Toggle({ icon, label, onPress, active, badge }: { icon: GlyphName; label: string; onPress: () => void; active?: boolean; badge?: string }) {
  const { c } = useTheme()
  return (
    <View>
      <Glass interactive tint={active ? c.primary : undefined} style={{ width: 46, height: 46, borderRadius: 23 }}>
        <PressableScale onPress={onPress} haptics="select" scaleTo={0.86} hitSlop={4} accessibilityLabel={label} accessibilityState={{ selected: !!active }} style={{ width: 46, height: 46, alignItems: 'center', justifyContent: 'center', backgroundColor: active ? c.accent : 'transparent' }}>
          <Glyph name={icon} size={18} color={active ? c.primary : c.mutedForeground} weight="semibold" />
        </PressableScale>
      </Glass>
      {badge ? (
        <View pointerEvents="none" style={{ position: 'absolute', top: -3, right: -4, minWidth: 22, height: 16, paddingHorizontal: 3, borderRadius: 8, backgroundColor: c.gold, alignItems: 'center', justifyContent: 'center' }}>
          <Txt variant="micro" weight="bold" color={c.background} style={{ fontSize: 9.5, lineHeight: 12, letterSpacing: 0 }}>
            {badge}
          </Txt>
        </View>
      ) : null}
    </View>
  )
}

function Pill({ icon, label, onPress, active, a11y }: { icon: GlyphName; label: string; onPress: () => void; active?: boolean; a11y: string }) {
  const { c } = useTheme()
  return (
    <Glass interactive tint={active ? c.gold : undefined} style={{ flex: 1, height: 42, borderRadius: radius.pill }}>
      <PressableScale onPress={onPress} haptics="select" scaleTo={0.94} accessibilityLabel={a11y} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, paddingHorizontal: space.xs, backgroundColor: active ? c.goldSoft : 'transparent' }}>
        <Glyph name={icon} size={13} color={active ? c.gold : c.foreground} weight="semibold" />
        <Txt variant="caption" weight="bold" color={active ? c.gold : c.foreground} numberOfLines={1}>
          {label}
        </Txt>
      </PressableScale>
    </Glass>
  )
}

export { GOLD }
