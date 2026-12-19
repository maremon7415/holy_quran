/**
 * Mini player: artwork, surah · ayah, reciter, a UI-thread progress hairline, play/pause morph and
 * next. Tap opens the full player; drag it down to stop (floating variant). Three placements:
 *  - 'floating'  — Android / older iOS / screens above the tabs (reader, listen)
 *  - 'regular' / 'inline' — inside iOS 26 NativeTabs.BottomAccessory (system glass around it)
 */
import { memo, useEffect } from 'react'
import { View } from 'react-native'
import { router } from 'expo-router'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withSpring, withTiming, Extrapolation } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { useReader } from '@shared/lib/stores/reader'
import { getReciter, reciterName } from '@shared/lib/audio/reciters'
import { Glass, Glyph, PressableScale, Txt, liquidGlass } from '@/components/ui'
import { chapters } from '@shared/lib/quran/chapters'
import { useTheme } from '@/theme/theme'
import { radius, space, spring, timing } from '@/theme/tokens'
import { useI18n } from '@/hooks/use-i18n'
import { haptic } from '@/lib/haptics'
import { usePlayer, useClock, progress, parseKey } from '@/features/audio/store'
import { surahName } from '@/features/reader/format'
import { Artwork } from './artwork'
import { BusyRing, PlayPauseIcon, ProgressRing } from './play-pause'
import { EqBars } from './eq-bars'

/**
 * The web mini player's entrance (framer: y 90 → 0, scale .92 → 1, opacity, spring 380/30) and the
 * mirrored exit — custom layout animations, so they run on the UI thread.
 */
export const miniEnter = () => {
  'worklet'
  const cfg = { stiffness: 380, damping: 30, mass: 1 }
  return {
    initialValues: { opacity: 0, transform: [{ translateY: 90 }, { scale: 0.92 }] },
    animations: { opacity: withTiming(1, { duration: 220 }), transform: [{ translateY: withSpring(0, cfg) }, { scale: withSpring(1, cfg) }] },
  }
}
export const miniExit = () => {
  'worklet'
  return {
    initialValues: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] },
    animations: { opacity: withTiming(0, { duration: 180 }), transform: [{ translateY: withTiming(90, { duration: 220 }) }, { scale: withTiming(0.92, { duration: 220 }) }] },
  }
}

export const MiniPlayer = memo(function MiniPlayer({ variant = 'floating' }: { variant?: 'floating' | 'regular' | 'inline' }) {
  const { c, shadow } = useTheme()
  const { t, n, lang } = useI18n()
  const key = usePlayer((s) => s.currentKey)
  const status = usePlayer((s) => s.status)
  const buffering = useClock((s) => s.buffering)
  const rid = useReader((s) => s.reciterId)
  const y = useSharedValue(0)
  const drag = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }], opacity: interpolate(y.value, [0, 120], [1, 0.2], Extrapolation.CLAMP) }))
  const hasKey = !!key
  const eq = useSharedValue(status === 'playing' ? 1 : 0)
  useEffect(() => {
    eq.value = withTiming(status === 'playing' ? 1 : 0, timing.base)
  }, [status, eq])
  const eqStyle = useAnimatedStyle(() => ({ opacity: eq.value }))
  useEffect(() => {
    if (hasKey) y.value = withSpring(0, spring.soft)
  }, [hasKey, y])
  if (!key) return null
  const { surah, ayah } = parseKey(key)
  const r = getReciter(rid)
  const playing = status === 'playing' || status === 'loading'
  const busy = status === 'loading' || (buffering && status === 'playing')
  const inline = variant === 'inline'
  const floating = variant === 'floating'

  const open = () => router.push('/player')
  const toggle = () => (status === 'error' ? usePlayer.getState().resume() : usePlayer.getState().toggle())

  const pan = Gesture.Pan()
    .enabled(floating)
    .activeOffsetY([-8, 8])
    .failOffsetX([-20, 20])
    .onChange((e) => {
      const next = y.value + e.changeY
      y.value = next < 0 ? next * 0.25 : next
    })
    .onEnd((e) => {
      if (y.value > 46 || e.velocityY > 900) {
        y.value = withSpring(140, { ...spring.snappy, velocity: e.velocityY })
        scheduleOnRN(haptic.firm)
        scheduleOnRN(() => usePlayer.getState().stop())
      } else y.value = withSpring(0, { ...spring.soft, velocity: e.velocityY })
    })

  const title = surahName(surah, lang)
  const sub = `${t({ en: 'Ayah', bn: 'আয়াত', ar: 'آية' })} ${n(ayah)} · ${reciterName(lang, r)}`
  const reallyPlaying = status === 'playing'

  // artwork disc: the surah tile, with the live equaliser over it while reciting (web: gold-soft disc + EqBars)
  const art = inline ? 28 : 44
  const body = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, flex: 1 }}>
      <View style={{ width: art, height: art }}>
        <Artwork surah={surah} size={art} rounded={art / 2} />
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', inset: 0, borderRadius: art / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(8,40,31,0.55)' }, eqStyle]}>
          <EqBars playing={reallyPlaying} size={inline ? 12 : 18} color="#f6dc90" />
        </Animated.View>
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.sm }}>
          <Txt variant={inline ? 'caption' : 'callout'} weight="bold" numberOfLines={1} style={{ flexShrink: 1 }}>
            {title}
          </Txt>
          {lang !== 'ar' ? (
            <Txt script="ar" color={c.gold} style={{ fontFamily: 'Amiri_700Bold', fontSize: inline ? 13 : 15, lineHeight: inline ? 20 : 24 }} numberOfLines={1}>
              {chapters[surah - 1]?.nameArabic}
            </Txt>
          ) : null}
        </View>
        {!inline ? (
          <Txt variant="caption" tone={status === 'error' ? 'danger' : 'muted'} numberOfLines={1}>
            {status === 'error' ? t({ en: 'Couldn’t load — tap play to retry', bn: 'লোড হয়নি — আবার চালান', ar: 'تعذّر التحميل — أعد التشغيل' }) : sub}
          </Txt>
        ) : null}
      </View>
    </View>
  )

  const ring = inline ? 36 : 46
  const controls = (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: inline ? 0 : 2 }}>
      <PressableScale onPress={toggle} haptics="tap" scaleTo={0.88} hitSlop={6} accessibilityLabel={playing ? t({ en: 'Pause', bn: 'বিরতি', ar: 'إيقاف مؤقت' }) : t({ en: 'Play', bn: 'চালান', ar: 'تشغيل' })} style={{ width: ring + 2, height: 48, alignItems: 'center', justifyContent: 'center' }}>
        <ProgressRing value={progress} size={ring} color={c.primary} track={c.border} width={inline ? 2 : 2.5} />
        <View style={{ width: ring - 12, height: ring - 12, borderRadius: ring, backgroundColor: c.primary, alignItems: 'center', justifyContent: 'center' }}>
          <PlayPauseIcon playing={playing} size={inline ? 13 : 16} color={c.primaryForeground} />
        </View>
        <BusyRing busy={busy} size={ring} color={c.gold} />
      </PressableScale>
      {!inline ? (
        <>
          <PressableScale onPress={() => usePlayer.getState().next()} haptics="tap" scaleTo={0.84} hitSlop={4} accessibilityLabel={t({ en: 'Next ayah', bn: 'পরের আয়াত', ar: 'الآية التالية' })} style={{ width: 38, height: 44, alignItems: 'center', justifyContent: 'center' }}>
            <Glyph name="next" size={17} color={c.foreground} />
          </PressableScale>
          {floating ? (
            <PressableScale
              onPress={() => {
                haptic.firm()
                usePlayer.getState().stop()
              }}
              haptics={false}
              scaleTo={0.84}
              hitSlop={4}
              accessibilityLabel={t({ en: 'Close player', bn: 'প্লেয়ার বন্ধ করুন', ar: 'إغلاق المشغّل' })}
              style={{ width: 34, height: 44, alignItems: 'center', justifyContent: 'center' }}>
              <Glyph name="close" size={14} color={c.mutedForeground} weight="semibold" />
            </PressableScale>
          ) : null}
        </>
      ) : null}
    </View>
  )

  // the open target and the controls are siblings (never nested pressables — nested <button> on web,
  // and the inner tap would also bubble to "open" on native)
  const opener = (
    <PressableScale onPress={open} haptics={false} scaleTo={0.98} accessibilityRole="button" accessibilityLabel={`${title}, ${sub}`} accessibilityHint={floating ? t({ en: 'Opens the player. Drag down to stop.', bn: 'প্লেয়ার খুলবে। বন্ধ করতে নিচে টানুন।', ar: 'يفتح المشغّل. اسحب للأسفل للإيقاف.' }) : undefined} style={{ flex: 1, alignSelf: 'stretch', justifyContent: 'center' }}>
      {body}
    </PressableScale>
  )

  if (!floating) {
    return (
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', paddingHorizontal: inline ? space.sm : space.md, gap: space.sm }}>
        {opener}
        {controls}
      </View>
    )
  }

  // floating: a Liquid Glass capsule (iOS 26) / frosted capsule elsewhere, like the web's `.glass` pill
  return (
    <GestureDetector gesture={pan}>
      <Animated.View style={[{ borderRadius: radius.pill }, liquidGlass ? null : shadow(3), drag]}>
        <Glass style={{ borderRadius: radius.pill }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 7, paddingRight: space.xs, height: 60, gap: space.xs }}>
            {opener}
            {controls}
          </View>
        </Glass>
      </Animated.View>
    </GestureDetector>
  )
})
