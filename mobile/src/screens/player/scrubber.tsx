/**
 * Seek bar. Follows the finger 1:1 on the UI thread (pan with minDistance 0, so a tap seeks
 * too), grows while held, ticks a selection haptic at every ayah boundary it crosses, and shows
 * the ayah under the thumb. The fill reads the engine's UI-thread `progress`, so it glides at
 * display rate while audio plays without a single React render.
 */
import { useState } from 'react'
import { View, type LayoutChangeEvent } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, { useAnimatedReaction, useAnimatedStyle, useDerivedValue, useSharedValue, withSpring, withTiming } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { Txt } from '@/components/ui'
import { useTheme } from '@/theme/theme'
import { space, spring } from '@/theme/tokens'
import { useI18n } from '@/hooks/use-i18n'
import { haptic } from '@/lib/haptics'
import { usePlayer, useClock, progress } from '@/features/audio/store'
import { formatTime } from '@/features/reader/format'

function ayahAt(ticks: number[], f: number) {
  'worklet'
  let lo = 0
  let hi = ticks.length - 1
  if (hi < 0) return 0
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1
    if (ticks[mid] <= f) lo = mid
    else hi = mid - 1
  }
  return lo
}

export function Scrubber() {
  const { c } = useTheme()
  const { t, n, rtl } = useI18n()
  const ticks = useClock((s) => s.ticks)
  const duration = useClock((s) => s.duration)
  const time = useClock((s) => Math.floor(s.time))
  const mode = useClock((s) => s.mode)
  const key = usePlayer((s) => s.currentKey)
  const queue = usePlayer((s) => s.queue)
  const w = useSharedValue(1)
  const held = useSharedValue(0)
  const pos = useSharedValue(0)
  const tickSV = useDerivedValue(() => ticks, [ticks])
  const [scrub, setScrub] = useState<{ ayah: number; f: number } | null>(null)

  const onLayout = (e: LayoutChangeEvent) => {
    w.value = Math.max(1, e.nativeEvent.layout.width)
  }
  const seek = (f: number) => usePlayer.getState().seekFraction(f)
  const at = (x: number) => {
    'worklet'
    const f = Math.max(0, Math.min(1, x / w.value))
    return rtl ? 1 - f : f
  }

  const pan = Gesture.Pan()
    .minDistance(0)
    .hitSlop({ top: 18, bottom: 18 })
    .onBegin((e) => {
      pos.value = at(e.x)
      held.value = withSpring(1, spring.snappy)
      scheduleOnRN(haptic.select)
    })
    .onChange((e) => {
      pos.value = at(e.x)
    })
    .onFinalize(() => {
      if (held.value > 0) {
        // `progress` is a module-level makeMutable (UI-thread clock), written on purpose
        // eslint-disable-next-line react-hooks/immutability
        progress.value = pos.value
        scheduleOnRN(seek, pos.value)
      }
      held.value = withSpring(0, spring.soft)
    })

  // ayah under the thumb (state only changes when the ayah does) + a detent haptic per boundary
  useAnimatedReaction(
    () => (held.value > 0.01 ? ayahAt(tickSV.value, pos.value) : -1),
    (cur, prev) => {
      if (cur === prev) return
      if (cur >= 0 && prev != null && prev >= 0) scheduleOnRN(haptic.select)
      scheduleOnRN(setScrub, cur >= 0 ? { ayah: cur + 1, f: pos.value } : null)
    },
  )

  const frac = useDerivedValue(() => (held.value > 0.01 ? pos.value : progress.value))
  const fill = useAnimatedStyle(() => ({ transform: [{ scaleX: Math.max(0.001, frac.value) }] }))
  const track = useAnimatedStyle(() => ({ transform: [{ scaleY: 1 + held.value * 0.8 }] }))
  const thumb = useAnimatedStyle(() => {
    const x = frac.value * w.value
    return { transform: [{ translateX: rtl ? -x : x }, { scale: 1 + held.value * 0.5 }] }
  })
  const bubble = useAnimatedStyle(() => {
    const x = Math.max(36, Math.min(w.value - 36, frac.value * w.value))
    return { opacity: withTiming(held.value > 0.5 ? 1 : 0, { duration: 120 }), transform: [{ translateX: (rtl ? w.value - x : x) - 36 }, { translateY: (1 - held.value) * 6 }] }
  })

  // web seek-bar: decimate ticks so long surahs stay readable (≥ 1.2 % apart) instead of hiding them
  const shown: number[] = []
  {
    let last = 0
    for (const x of ticks.slice(1)) if (x - last >= 0.012) {
      shown.push(x)
      last = x
    }
  }
  const showTicks = shown.length > 0
  // the active play range (when narrower than the surah) as a soft gold band under the fill
  const bandFrom = queue && queue.from > 1 ? (ticks[queue.from - 1] ?? 0) : 0
  const bandTo = queue && queue.to < ticks.length ? (ticks[queue.to] ?? 1) : 1
  const banded = bandFrom > 0 || bandTo < 1
  const total = ticks.length
  const scrubLabel = scrub ? `${t({ en: 'Ayah', bn: 'আয়াত', ar: 'آية' })} ${n(scrub.ayah)}` : ''
  const left = scrub && mode === 'chapter' ? formatTime(scrub.f * duration) : mode === 'chapter' ? formatTime(time) : `${t({ en: 'Ayah', bn: 'আয়াত', ar: 'آية' })} ${n(key?.split(':')[1] ?? '1')}`
  const right = mode === 'chapter' ? formatTime(duration) : `${n(total)}`

  return (
    <View style={{ gap: space.sm }}>
      <GestureDetector gesture={pan}>
        <View onLayout={onLayout} style={{ height: 30, justifyContent: 'center' }} accessibilityRole="adjustable" accessibilityLabel={t({ en: 'Seek', bn: 'সামনে-পিছনে', ar: 'التقديم' })}>
          <Animated.View style={[{ height: 5, borderRadius: 3, backgroundColor: c.muted, overflow: 'hidden' }, track]}>
            <Animated.View style={[{ flex: 1, backgroundColor: c.primary, transformOrigin: rtl ? 'right' : 'left', borderRadius: 3 }, fill]} />
          </Animated.View>
          {banded ? <View pointerEvents="none" style={{ position: 'absolute', [rtl ? 'right' : 'left']: `${bandFrom * 100}%`, width: `${Math.max(0.5, (bandTo - bandFrom) * 100)}%`, top: 10.5, height: 9, borderRadius: 5, backgroundColor: c.gold, opacity: 0.28 }} /> : null}
          {showTicks ? (
            <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, height: 5, top: 12.5 }}>
              {shown.map((f, i) => (
                <View key={i} style={{ position: 'absolute', [rtl ? 'right' : 'left']: `${f * 100}%`, width: 2, height: 5, backgroundColor: c.background, opacity: 0.8 }} />
              ))}
            </View>
          ) : null}
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', [rtl ? 'right' : 'left']: -8, top: 7, width: 16, height: 16, borderRadius: 8, backgroundColor: c.primary, borderWidth: 3, borderColor: c.card }, thumb]} />
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: -34, width: 72, alignItems: 'center' }, bubble]}>
            <View style={{ paddingHorizontal: space.sm, height: 26, borderRadius: 13, backgroundColor: c.foreground, justifyContent: 'center' }}>
              <Txt variant="micro" weight="bold" color={c.background} style={{ letterSpacing: 0 }}>
                {scrubLabel}
              </Txt>
            </View>
          </Animated.View>
        </View>
      </GestureDetector>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Txt variant="caption" weight="semi" tone="muted" style={{ fontVariant: ['tabular-nums'] }}>
          {left}
        </Txt>
        <Txt variant="caption" weight="semi" tone="muted" style={{ fontVariant: ['tabular-nums'] }}>
          {right}
        </Txt>
      </View>
    </View>
  )
}
