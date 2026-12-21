/**
 * Controls over the book: where you are and the way back at the top; page slider, "go to", ribbon, offline and recitation at the bottom.
 * They slide away on the UI thread (`hidden`) when a page turns or the page is tapped.
 */
import { memo, useState } from 'react'
import { View, type LayoutChangeEvent } from 'react-native'
import { router } from 'expo-router'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import Animated, { FadeIn, FadeOut, useAnimatedReaction, useAnimatedStyle, useSharedValue, withSpring, type SharedValue } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { getMushafPage, MUSHAF_PAGES, pageAyahs } from '@shared/lib/mushaf/layout'
import { alpha, Glass, Glyph, liquidGlass, PressableScale, Txt, type GlyphName } from '@/components/ui'
import { useHasQueue, usePlayer } from '@/features/audio/store'
import { pageContents } from '@/features/mushaf/contents'
import { useMushafOffline } from '@/features/mushaf/offline'
import { useMushaf } from '@/features/mushaf/store'
import { useI18n } from '@/hooks/use-i18n'
import { MiniPlayer, miniEnter, miniExit } from '@/screens/player/mini-player'
import { PlayPauseIcon } from '@/screens/player/play-pause'
import { useTheme } from '@/theme/theme'
import { radius, space, spring } from '@/theme/tokens'

function Round({ icon, label, onPress }: { icon: GlyphName; label: string; onPress: () => void }) {
  const { c } = useTheme()
  return (
    <Glass interactive style={{ width: 46, height: 46, borderRadius: 23 }}>
      <PressableScale onPress={onPress} scaleTo={0.88} accessibilityLabel={label} style={{ width: 46, height: 46, alignItems: 'center', justifyContent: 'center' }}>
        <Glyph name={icon} size={19} color={c.foreground} weight="semibold" />
      </PressableScale>
    </Glass>
  )
}

function Tool({ icon, label, onPress, on }: { icon: GlyphName; label: string; onPress: () => void; on?: boolean }) {
  const { c } = useTheme()
  return (
    <PressableScale onPress={onPress} scaleTo={0.88} accessibilityLabel={label} accessibilityState={{ selected: !!on }} style={{ width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' }}>
      <Glyph name={icon} size={20} color={on ? c.gold : c.foreground} weight="semibold" />
    </PressableScale>
  )
}

export const MushafChrome = memo(function MushafChrome({ hidden, page, pages, onGo, onJump, onOffline }: {
  hidden: SharedValue<number>
  page: number
  /** the pages that lie open */
  pages: string
  onGo: (page: number) => void
  onJump: () => void
  onOffline: () => void
}) {
  const { c, shadow } = useTheme()
  const { t, n, lang, rtl } = useI18n()
  const insets = useSafeAreaInsets()
  const queued = useHasQueue()
  const playing = usePlayer((s) => s.status === 'playing' || s.status === 'loading')
  const ribbon = useMushaf((s) => s.ribbon)
  const kept = useMushafOffline((s) => s.pages >= MUSHAF_PAGES)
  const loading = useMushafOffline((s) => s.running)
  const open = pages.split(',').map(Number)
  const marked = open.includes(ribbon)
  const top = useAnimatedStyle(() => ({ transform: [{ translateY: -(insets.top + 80) * hidden.get() }], opacity: 1 - hidden.get() }))
  const bottom = useAnimatedStyle(() => ({ transform: [{ translateY: (insets.bottom + 220) * hidden.get() }], opacity: 1 - hidden.get() }))

  const play = () => {
    const p = usePlayer.getState()
    if (p.status !== 'idle') return p.toggle()
    const f = pageAyahs(open[0])[0]
    p.playSurah(f.surah, f.ayah)
  }

  return (
    <>
      <Animated.View pointerEvents="box-none" style={[{ position: 'absolute', zIndex: 20, top: insets.top + 6, left: insets.left + space.md, right: insets.right + space.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm }, top]}>
        <Round icon={rtl ? 'chevron.right' : 'chevron.left'} label={t({ en: 'Back', bn: 'ফিরে যান', ar: 'رجوع' })} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        <Glass style={{ flexShrink: 1, minHeight: 46, borderRadius: radius.pill, justifyContent: 'center' }}>
          <View accessibilityRole="header" style={{ paddingHorizontal: space.xl, alignItems: 'center' }}>
            <Txt variant="callout" weight="bold" numberOfLines={1} style={{ lineHeight: 20 }}>
              {pageContents(lang, page)}
            </Txt>
            <Txt variant="micro" tone="muted" weight="semi" numberOfLines={1} style={{ letterSpacing: 0.2 }}>
              {t({ en: 'Juz', bn: 'পারা', ar: 'الجزء' })} {n(getMushafPage(page).juz)} · {t({ en: 'Page', bn: 'পৃষ্ঠা', ar: 'صفحة' })} {open.map(n).join('–')}
            </Txt>
          </View>
        </Glass>
        <Round icon="list" label={t({ en: 'Go to surah, juz or page', bn: 'সূরা, পারা বা পৃষ্ঠায় যান', ar: 'انتقل إلى سورة أو جزء أو صفحة' })} onPress={onJump} />
      </Animated.View>

      <Animated.View pointerEvents="box-none" style={[{ position: 'absolute', zIndex: 20, left: insets.left + space.md, right: insets.right + space.md, bottom: Math.max(insets.bottom, space.md), alignItems: 'center', gap: space.sm }, bottom]}>
        {queued ? (
          <Animated.View entering={miniEnter} exiting={miniExit} style={{ width: '100%', maxWidth: 560 }}>
            <MiniPlayer />
          </Animated.View>
        ) : null}
        <View style={[{ width: '100%', maxWidth: 560, borderRadius: radius.xxl }, liquidGlass ? null : shadow(3)]}>
          <Glass style={{ borderRadius: radius.xxl, paddingHorizontal: space.md, paddingTop: space.sm, paddingBottom: space.sm }}>
            <PageSlider page={page} onGo={onGo} />
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Tool
                icon={marked ? 'bookmark.fill' : 'bookmark'}
                on={marked}
                label={marked ? t({ en: 'Take the ribbon off this page', bn: 'এই পৃষ্ঠা থেকে ফিতা সরান', ar: 'ارفع الشريط عن هذه الصفحة' }) : t({ en: 'Lay the ribbon on this page', bn: 'এই পৃষ্ঠায় ফিতা রাখুন', ar: 'ضع الشريط على هذه الصفحة' })}
                onPress={() => useMushaf.getState().set({ ribbon: marked ? 0 : page })}
              />
              {ribbon > 0 && !marked ? (
                <PressableScale onPress={() => onGo(ribbon)} scaleTo={0.94} accessibilityLabel={t({ en: `Go back to the ribbon, page ${ribbon}`, bn: `ফিতার পৃষ্ঠায় ফিরুন, ${n(ribbon)}`, ar: `العودة إلى الشريط، صفحة ${n(ribbon)}` })} hitSlop={5} style={{ height: 36, paddingHorizontal: space.md, borderRadius: radius.pill, justifyContent: 'center', backgroundColor: alpha(c.foreground, 0.06) }}>
                  <Txt variant="caption" weight="bold">
                    {t({ en: 'To ribbon', bn: 'ফিতায়', ar: 'إلى الشريط' })} · {n(ribbon)}
                  </Txt>
                </PressableScale>
              ) : null}
              <Tool icon={kept ? 'checkCircle' : 'download'} on={loading} label={t({ en: 'Read offline', bn: 'অফলাইনে পড়ুন', ar: 'القراءة دون اتصال' })} onPress={onOffline} />
              <PressableScale onPress={play} scaleTo={0.9} accessibilityLabel={playing ? t({ en: 'Pause recitation', bn: 'তিলাওয়াত থামান', ar: 'إيقاف التلاوة' }) : t({ en: 'Recite this page', bn: 'এই পৃষ্ঠা শুনুন', ar: 'تلاوة هذه الصفحة' })} style={{ width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: c.primary }}>
                <PlayPauseIcon playing={playing} size={19} color={c.primaryForeground} />
              </PressableScale>
            </View>
          </Glass>
        </View>
      </Animated.View>
    </>
  )
})

/** 604 pages from right to left, as in the book. Follows the finger on the UI thread; the label only renders when the page changes. */
function PageSlider({ page, onGo }: { page: number; onGo: (page: number) => void }) {
  const { c } = useTheme()
  const { t, n, lang } = useI18n()
  const w = useSharedValue(1)
  const held = useSharedValue(0)
  const pos = useSharedValue(1)
  const [drag, setDrag] = useState<number | null>(null)
  const rest = (page - 1) / (MUSHAF_PAGES - 1)
  const shown = drag ?? page

  const pageAt = (f: number) => {
    'worklet'
    return 1 + Math.round(f * 603)
  }
  const pan = Gesture.Pan()
    .minDistance(0)
    .hitSlop({ top: 8, bottom: 4 })
    .onBegin((e) => {
      pos.set(1 - Math.max(0, Math.min(1, e.x / w.get())))
      held.set(withSpring(1, spring.snappy))
    })
    .onUpdate((e) => {
      pos.set(1 - Math.max(0, Math.min(1, e.x / w.get())))
    })
    .onFinalize((_, ok) => {
      if (ok) scheduleOnRN(onGo, pageAt(pos.get()))
      held.set(withSpring(0, spring.snappy))
    })
  useAnimatedReaction(
    () => (held.get() > 0.02 ? pageAt(pos.get()) : 0),
    (now, before) => {
      if (now === before) return
      scheduleOnRN(setDrag, now || null)
    },
  )
  const fill = useAnimatedStyle(() => ({ transform: [{ scaleX: Math.max(0.002, held.get() > 0.02 ? pos.get() : rest) }] }), [rest])
  const thumb = useAnimatedStyle(() => ({ transform: [{ translateX: -(held.get() > 0.02 ? pos.get() : rest) * w.get() }, { scale: 1 + held.get() * 0.35 }] }), [rest])

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.sm }}>
      <Txt variant="callout" weight="bold" tone="gold" center style={{ minWidth: 34 }}>
        {n(shown)}
      </Txt>
      <GestureDetector gesture={pan}>
        <View
          collapsable={false}
          onLayout={(e: LayoutChangeEvent) => w.set(Math.max(1, e.nativeEvent.layout.width))}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={t({ en: 'Page', bn: 'পৃষ্ঠা', ar: 'الصفحة' })}
          accessibilityValue={{ text: `${n(page)}, ${pageContents(lang, page)}` }}
          accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => onGo(Math.min(MUSHAF_PAGES, Math.max(1, page + (e.nativeEvent.actionName === 'increment' ? 10 : -10))))}
          style={{ flex: 1, height: 40, justifyContent: 'center' }}>
          <View style={{ height: 4, borderRadius: 2, backgroundColor: c.border, overflow: 'hidden' }}>
            <Animated.View style={[{ flex: 1, borderRadius: 2, backgroundColor: c.gold, transformOrigin: 'right' }, fill]} />
          </View>
          <Animated.View pointerEvents="none" style={[{ position: 'absolute', right: -9, top: 11, width: 18, height: 18, borderRadius: 9, backgroundColor: c.card, borderWidth: 2, borderColor: c.gold }, thumb]} />
        </View>
      </GestureDetector>
      {drag != null && drag !== page ? (
        <Animated.View pointerEvents="none" entering={FadeIn.duration(120)} exiting={FadeOut.duration(120)} style={{ position: 'absolute', left: 0, right: 0, top: -58, alignItems: 'center' }}>
          <View style={{ paddingHorizontal: space.lg, height: 38, borderRadius: 19, backgroundColor: c.foreground, justifyContent: 'center' }}>
            <Txt variant="caption" weight="bold" color={c.background} numberOfLines={1}>
              {pageContents(lang, drag)} · {t({ en: 'Juz', bn: 'পারা', ar: 'الجزء' })} {n(getMushafPage(drag).juz)}
            </Txt>
          </View>
        </Animated.View>
      ) : null}
    </View>
  )
}
