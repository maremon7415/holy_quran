/**
 * Full-screen player (`/player`, presented as a modal from the mini player).
 * Artwork breathes with playback (springs to full size while reciting, settles back when
 * paused), the current ayah follows the recitation word by word, 1:1 scrubber, morphing
 * play/pause, repeat-ayah count, loop, speed, sleep timer and reciter picker.
 */
import { useEffect, useState } from 'react'
import { ScrollView, Text, View, useWindowDimensions } from 'react-native'
import { router, Stack } from 'expo-router'
import { LinearGradient } from 'expo-linear-gradient'
import Animated, { FadeIn, FadeInDown, FadeOut, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useReader } from '@shared/lib/stores/reader'
import { getReciter, reciterName, reciterStyle } from '@shared/lib/audio/reciters'
import { GirihPattern, Glyph, PressableScale, StateView, Txt, type GlyphName } from '@/components/ui'
import { useTheme } from '@/theme/theme'
import { gutter, radius, space, spring, stagger } from '@/theme/tokens'
import { useI18n } from '@/hooks/use-i18n'
import { haptic } from '@/lib/haptics'
import { useVerse } from '@/data/queries'
import { ensureAudioEngine } from '@/features/audio/engine'
import { usePlayer, useClock, useSleep, parseKey } from '@/features/audio/store'
import { ToastHost } from '@/features/audio/toast'
import { toggleBookmark, useIsBookmarked } from '@/features/reader/actions'
import { surahMeaning, surahName } from '@/features/reader/format'
import { ArabicAyah } from '@/screens/reader/arabic-text'
import { Artwork, GOLD } from './artwork'
import { BusyRing, PlayPauseIcon } from './play-pause'
import { Scrubber } from './scrubber'
import { ReciterSheet } from './reciter-sheet'
import { REPEATS, SleepSheet, SpeedSheet } from './option-sheets'

const enter = (i: number) => FadeInDown.springify().damping(spring.soft.damping).stiffness(spring.soft.stiffness).delay(stagger(i, 40))

export function PlayerScreen() {
  const { c } = useTheme()
  const { t } = useI18n()
  const insets = useSafeAreaInsets()
  const key = usePlayer((s) => s.currentKey)
  useEffect(() => {
    ensureAudioEngine()
  }, [])
  if (!key) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, justifyContent: 'center', paddingTop: insets.top }}>
        <Stack.Screen options={{ headerShown: false }} />
        <PressableScale
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          scaleTo={0.88}
          accessibilityLabel={t({ en: 'Close', bn: 'বন্ধ করুন', ar: 'إغلاق' })}
          style={{ position: 'absolute', top: insets.top + space.sm, left: space.lg, width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: c.secondary }}>
          <Glyph name="chevron.down" size={18} color={c.foreground} weight="semibold" />
        </PressableScale>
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
  const saved = useIsBookmarked(surah, ayah)
  const [sheet, setSheet] = useState<null | 'reciter' | 'speed' | 'sleep'>(null)
  const r = getReciter(rid)
  const playing = status === 'playing' || status === 'loading'
  const busy = status === 'loading' || (buffering && status === 'playing')

  const art = Math.min(width - gutter * 2, height * 0.36, 360)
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

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <Stack.Screen options={{ headerShown: false }} />
      <LinearGradient colors={[`${c.hero[0]}${c.dark ? 'cc' : '33'}`, `${c.background}00`]} style={{ position: 'absolute', left: 0, right: 0, top: 0, height: height * 0.62 }} />
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, height: height * 0.5, opacity: 0.6 }} pointerEvents="none">
        <GirihPattern color={c.gold} opacity={c.patternOpacity * 1.6} size={130} />
      </View>

      <View style={{ flex: 1, paddingTop: Math.max(insets.top, space.lg), paddingBottom: Math.max(insets.bottom, space.lg), paddingHorizontal: gutter }}>
        {/* top bar */}
        <View style={{ flexDirection: 'row', alignItems: 'center', height: 48 }}>
          <RoundButton icon="chevron.down" label={t({ en: 'Close player', bn: 'প্লেয়ার বন্ধ', ar: 'إغلاق المشغّل' })} onPress={close} />
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Txt variant="micro" weight="bold" tone="muted" style={{ textTransform: 'uppercase' }}>
              {t({ en: 'Now reciting', bn: 'এখন তিলাওয়াত', ar: 'يُتلى الآن' })}
            </Txt>
            <Txt variant="caption" weight="bold" numberOfLines={1}>
              {surahName(surah, lang)} · {t({ en: 'Ayah', bn: 'আয়াত', ar: 'آية' })} {n(ayah)}
            </Txt>
          </View>
          <RoundButton icon="book" label={t({ en: 'Open in reader', bn: 'রিডারে খুলুন', ar: 'افتح في القارئ' })} onPress={openReader} />
        </View>

        {/* artwork */}
        <Animated.View entering={enter(0)} style={{ alignItems: 'center', marginTop: space.lg }}>
          <Animated.View style={[{ borderRadius: radius.xxl, boxShadow: `0px 24px 48px rgba(${c.shadow},${c.dark ? 0.6 : 0.28})` }, artStyle]}>
            <Artwork surah={surah} size={art} />
          </Animated.View>
        </Animated.View>

        {/* title */}
        <Animated.View entering={enter(1)} style={{ flexDirection: 'row', alignItems: 'center', marginTop: space.xl, gap: space.md }}>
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
          <RoundButton icon={saved ? 'bookmark.fill' : 'bookmark'} tint={saved ? c.gold : undefined} label={t({ en: 'Bookmark this ayah', bn: 'এই আয়াত বুকমার্ক', ar: 'احفظ هذه الآية' })} onPress={() => toggleBookmark(surah, ayah)} haptics={false} />
        </Animated.View>

        {/* ayah in sync */}
        <Animated.View entering={enter(2)} style={{ flex: 1, marginTop: space.md, minHeight: 90 }}>
          <AyahNow s={surah} a={ayah} meaning={surahMeaning(surah, lang)} />
        </Animated.View>

        {/* scrubber + transport */}
        <Animated.View entering={enter(3)} style={{ gap: space.lg, marginTop: space.md }}>
          <Scrubber />
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Toggle icon="repeat" active={repeat > 1} badge={repeat > 1 ? `×${n(repeat)}` : undefined} label={t({ en: `Repeat each ayah (${repeat}×)`, bn: `প্রতি আয়াত ${n(repeat)} বার`, ar: `تكرار كل آية ${repeat} مرات` })} onPress={cycleRepeat} />
            <Transport icon="prev" label={t({ en: 'Previous ayah', bn: 'আগের আয়াত', ar: 'الآية السابقة' })} onPress={() => usePlayer.getState().prev()} />
            <PressableScale
              onPress={() => usePlayer.getState().toggle()}
              haptics="firm"
              scaleTo={0.9}
              accessibilityLabel={playing ? t({ en: 'Pause', bn: 'বিরতি', ar: 'إيقاف مؤقت' }) : t({ en: 'Play', bn: 'চালান', ar: 'تشغيل' })}
              style={[{ width: 76, height: 76, borderRadius: 38, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' }, { boxShadow: `0px 10px 24px ${c.glow}` }]}>
              <BusyRing busy={busy} size={86} color={c.gold} />
              <PlayPauseIcon playing={playing} size={30} color={c.primaryForeground} />
            </PressableScale>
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
          </View>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <Pill icon="speed" label={`${n(rate)}×`} active={rate !== 1} onPress={() => setSheet('speed')} a11y={t({ en: 'Playback speed', bn: 'গতি', ar: 'السرعة' })} />
            <Pill icon="moon" label={sleep ? (sleep === 'end' ? t({ en: 'End', bn: 'শেষে', ar: 'النهاية' }) : `${n(sleep)}m`) : t({ en: 'Sleep', bn: 'স্লিপ', ar: 'النوم' })} active={!!sleep} onPress={() => setSheet('sleep')} a11y={t({ en: 'Sleep timer', bn: 'স্লিপ টাইমার', ar: 'مؤقّت النوم' })} />
            <Pill icon="person" label={t({ en: 'Reciter', bn: 'ক্বারী', ar: 'القارئ' })} onPress={() => setSheet('reciter')} a11y={t({ en: 'Change reciter', bn: 'ক্বারী পরিবর্তন', ar: 'تغيير القارئ' })} />
          </View>
        </Animated.View>
      </View>

      <ReciterSheet open={sheet === 'reciter'} onClose={() => setSheet(null)} />
      <SpeedSheet open={sheet === 'speed'} onClose={() => setSheet(null)} />
      <SleepSheet open={sheet === 'sleep'} onClose={() => setSheet(null)} />
      <ToastHost />
    </View>
  )
}

/** The ayah being recited — crossfades on change, the recited word lit. */
function AyahNow({ s, a, meaning }: { s: number; a: number; meaning: string }) {
  const { c } = useTheme()
  const { lang } = useI18n()
  const font = useReader((st) => st.arabicFont)
  const word = usePlayer((st) => (st.currentKey === `${s}:${a}` ? st.currentWord : null))
  const { data: v } = useVerse(s, a)
  const tr = v ? (lang === 'bn' ? v.bn || v.en : v.en) : ''
  return (
    <View style={{ flex: 1, borderRadius: radius.xl, borderCurve: 'continuous', backgroundColor: c.card, borderWidth: 1, borderColor: c.border, overflow: 'hidden' }}>
      {v ? (
        <Animated.View key={`${s}:${a}`} entering={FadeIn.duration(280)} exiting={FadeOut.duration(140)} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: space.lg, gap: space.sm }} showsVerticalScrollIndicator={false}>
            <ArabicAyah ar={v.ar} n={v.a} font={font} size={v.ar.length < 90 ? 32 : v.ar.length < 240 ? 28 : 24} word={word} center />
            {tr ? (
              <Txt variant="callout" tone="muted" center script={lang === 'bn' && v.bn ? 'bn' : 'en'}>
                {tr}
              </Txt>
            ) : null}
          </ScrollView>
        </Animated.View>
      ) : (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: c.mutedForeground }}>{meaning}</Text>
        </View>
      )}
    </View>
  )
}

function RoundButton({ icon, label, onPress, tint, haptics = 'tap' }: { icon: GlyphName; label: string; onPress: () => void; tint?: string; haptics?: 'tap' | false }) {
  const { c } = useTheme()
  return (
    <PressableScale onPress={onPress} haptics={haptics} scaleTo={0.88} hitSlop={4} accessibilityLabel={label} style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', backgroundColor: c.secondary }}>
      <Glyph name={icon} size={18} color={tint ?? c.foreground} weight="semibold" />
    </PressableScale>
  )
}

function Transport({ icon, label, onPress, onLongPress }: { icon: GlyphName; label: string; onPress: () => void; onLongPress?: () => void }) {
  const { c } = useTheme()
  return (
    <PressableScale onPress={onPress} onLongPress={onLongPress} haptics="tap" scaleTo={0.85} hitSlop={6} accessibilityLabel={label} style={{ width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center' }}>
      <Glyph name={icon} size={26} color={c.foreground} />
    </PressableScale>
  )
}

function Toggle({ icon, label, onPress, active, badge }: { icon: GlyphName; label: string; onPress: () => void; active?: boolean; badge?: string }) {
  const { c } = useTheme()
  return (
    <PressableScale onPress={onPress} haptics="select" scaleTo={0.88} hitSlop={4} accessibilityLabel={label} accessibilityState={{ selected: !!active }} style={{ width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: active ? c.accent : 'transparent' }}>
      <Glyph name={icon} size={19} color={active ? c.primary : c.mutedForeground} weight="semibold" />
      {badge ? (
        <View style={{ position: 'absolute', top: 2, right: 0, minWidth: 22, height: 16, paddingHorizontal: 3, borderRadius: 8, backgroundColor: c.gold, alignItems: 'center', justifyContent: 'center' }}>
          <Txt variant="micro" weight="bold" color={c.background} style={{ fontSize: 9.5, lineHeight: 12, letterSpacing: 0 }}>
            {badge}
          </Txt>
        </View>
      ) : null}
    </PressableScale>
  )
}

function Pill({ icon, label, onPress, active, a11y }: { icon: GlyphName; label: string; onPress: () => void; active?: boolean; a11y: string }) {
  const { c } = useTheme()
  return (
    <PressableScale onPress={onPress} haptics="select" scaleTo={0.95} accessibilityLabel={a11y} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, height: 42, borderRadius: radius.pill, backgroundColor: active ? c.goldSoft : c.secondary, borderWidth: 1, borderColor: active ? c.gold : c.border }}>
      <Glyph name={icon} size={14} color={active ? c.gold : c.foreground} weight="semibold" />
      <Txt variant="caption" weight="bold" color={active ? c.gold : c.foreground} numberOfLines={1}>
        {label}
      </Txt>
    </PressableScale>
  )
}

export { GOLD }
