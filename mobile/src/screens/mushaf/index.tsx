/**
 * The mushaf as a printed book (`/mushaf/[page]`, `/mushaf` = where this reader stopped): 604 pages of the 15-line Madani mushaf that turn
 * like paper under the finger. See README notes at the top of use-turn.ts (gesture), features/mushaf/leaf.ts (clipping) and
 * features/mushaf/fonts.ts (page fonts).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AccessibilityInfo, View } from 'react-native'
import { useIsFocused } from 'expo-router'
import * as Network from 'expo-network'
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake'
import Animated, { FadeIn, FadeOut, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated'
import { useSafeAreaFrame, useSafeAreaInsets } from 'react-native-safe-area-context'
import { isMushafPage, pageOfAyah, spreadOf } from '@shared/lib/mushaf/layout'
import { useAppStore } from '@shared/lib/store'
import { useReader } from '@shared/lib/stores/reader'
import { Glyph, PressableScale, ScreenStatusBar, Txt } from '@/components/ui'
import { ensureAudioEngine } from '@/features/audio/engine'
import { useHasQueue, usePlayer, type PlayerState } from '@/features/audio/store'
import { ToastHost } from '@/features/audio/toast'
import { pageContents } from '@/features/mushaf/contents'
import { retryFailedFonts, usePageFont } from '@/features/mushaf/fonts'
import { bookBox } from '@/features/mushaf/leaf'
import { countOffline } from '@/features/mushaf/offline'
import { paperOf } from '@/features/mushaf/paper'
import { useMushaf, useMushafUi } from '@/features/mushaf/store'
import { usePageReading } from '@/features/mushaf/use-page-reading'
import { useI18n } from '@/hooks/use-i18n'
import { useAppSettings } from '@/stores/app-settings'
import { useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'
import { AyahActionsSheet, NoteSheet, WordsSheet } from '../reader/ayah-sheet'
import { AyahSheet } from './ayah-sheet'
import { Book, type BookHandle } from './book'
import { MushafChrome } from './chrome'
import { JumpSheet } from './jump-sheet'
import { OfflineSheet } from './offline-sheet'
import { useScreenReader } from './page-a11y'

/** The page to open without a page in the link: the last one, else where the reader stopped, else the first. */
function resumePage() {
  const last = useMushaf.getState().last
  if (isMushafPage(last)) return last
  const recent = useAppStore.getState().recentlyViewed[0]
  return recent ? pageOfAyah(recent.surahNumber, Math.max(1, recent.lastAyahRead)) : 1
}

export function MushafScreen({ page: asked }: { page?: number }) {
  const { c } = useTheme()
  const { t, n, lang } = useI18n()
  const insets = useSafeAreaInsets()
  const area = useSafeAreaFrame()
  const reduced = useReducedMotion()
  const reader = useScreenReader()
  const focused = useIsFocused()
  const [initial] = useState(() => (asked && isMushafPage(asked) ? asked : resumePage()))
  const [page, setPage] = useState(initial)
  const [size, setSize] = useState({ w: area.width, h: area.height })
  const [jump, setJump] = useState(false)
  const [offline, setOffline] = useState(false)
  const [hint, setHint] = useState(() => !useMushaf.getState().hinted)
  const book = useRef<BookHandle>(null)
  const chrome = useSharedValue(0)

  const box = useMemo(() => bookBox(size.w, size.h, { top: insets.top, right: insets.right, bottom: insets.bottom, left: insets.left }), [size.w, size.h, insets.top, insets.right, insets.bottom, insets.left])
  const pages = box.spread ? spreadOf(page).join() : String(page)
  const font = usePageFont(page)
  const queued = useHasQueue()

  // notices come and go with the controls, so they never lie over the text while reading
  const notice = useAnimatedStyle(() => ({ opacity: 1 - chrome.get(), transform: [{ translateY: 12 * chrome.get() }], pointerEvents: chrome.get() > 0.5 ? ('none' as const) : ('box-none' as const) }))

  const goTo = useCallback((p: number) => book.current?.goTo(p), [])
  const toggle = useCallback(() => {
    const ms = reduced ? 120 : 260
    chrome.set(withTiming(chrome.get() > 0.5 ? 0 : 1, { duration: ms }))
  }, [chrome, reduced])

  useEffect(() => {
    ensureAudioEngine()
    countOffline()
    const sub = Network.addNetworkStateListener((s) => {
      if (s.isConnected) retryFailedFonts()
    })
    return () => {
      sub.remove()
      useMushafUi.setState({ selected: null })
    }
  }, [])

  // show the controls once, then leave the page to the reader (a screen reader keeps them)
  useEffect(() => {
    if (reader) {
      chrome.set(0)
      return
    }
    const id = setTimeout(() => chrome.set(withTiming(1, { duration: 320 })), useMushaf.getState().hinted ? 2600 : 5600)
    return () => clearTimeout(id)
  }, [chrome, reader])

  useEffect(() => {
    useMushaf.getState().set({ last: page })
  }, [page])
  const spoken = useRef(initial)
  useEffect(() => {
    if (spoken.current === page) return
    spoken.current = page
    AccessibilityInfo.announceForAccessibility(`${t({ en: 'Page', bn: 'পৃষ্ঠা', ar: 'صفحة' })} ${n(page)}, ${pageContents(lang, page)}`)
  }, [page, t, n, lang])
  useEffect(() => {
    if (!hint) return
    const id = setTimeout(() => {
      setHint(false)
      useMushaf.getState().set({ hinted: true })
    }, 6000)
    return () => clearTimeout(id)
  }, [hint])

  const awake = useAppSettings((s) => s.keepAwakeInReader)
  useEffect(() => {
    if (!awake || !focused) return
    activateKeepAwakeAsync('mushaf').catch(() => {})
    return () => {
      deactivateKeepAwake('mushaf').catch(() => {})
    }
  }, [awake, focused])

  usePageReading(pages, focused)

  // ---- the page turns by itself when the reciter moves on
  const openPages = useRef(pages)
  useEffect(() => {
    openPages.current = pages
  }, [pages])
  useEffect(() => {
    let last: number | null = null
    const apply = (s: PlayerState) => {
      const at = s.status !== 'idle' && s.currentKey ? pageOfAyah(...(s.currentKey.split(':').map(Number) as [number, number])) : null
      if (at === last) return
      const was = last
      last = at
      if (!at || !useReader.getState().autoScroll) return
      const open = openPages.current.split(',').map(Number)
      // follow only a reader who was looking at the page being recited
      if (!open.includes(at) && (was == null || open.includes(was))) goTo(at)
    }
    apply(usePlayer.getState())
    return usePlayer.subscribe(apply)
  }, [goTo])

  return (
    <View
      style={{ flex: 1, backgroundColor: box.bleed ? paperOf(c).paper : c.background }}
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout
        setSize((s) => (s.w === width && s.h === height ? s : { w: width, h: height }))
      }}>
      <ScreenStatusBar over="page" />
      {size.w > 0 && size.h > 0 ? <Book ref={book} box={box} initial={initial} chrome={chrome} onPage={setPage} onMenu={toggle} /> : null}

      {hint || font === 'error' ? (
        <Animated.View pointerEvents="box-none" entering={FadeIn.duration(260)} exiting={FadeOut.duration(200)} style={{ position: 'absolute', zIndex: 15, left: space.xl, right: space.xl, bottom: insets.bottom + (queued ? 206 : 136), alignItems: 'center' }}>
          <Animated.View style={[{ alignItems: 'center' }, notice]}>
          {font === 'error' ? (
            <PressableScale onPress={retryFailedFonts} accessibilityLabel={t({ en: 'Load the printed page again', bn: 'ছাপা পৃষ্ঠাটি আবার লোড করুন', ar: 'أعد تحميل الصفحة المطبوعة' })} style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.lg, paddingVertical: space.sm + 2, borderRadius: radius.pill, backgroundColor: c.foreground }}>
              <Glyph name="offline" size={16} color={c.background} />
              <Txt variant="caption" weight="bold" color={c.background} style={{ flexShrink: 1 }}>
                {t({ en: 'Plain text for now. Tap to load the printed page.', bn: 'আপাতত সাধারণ লেখা। ছাপা পৃষ্ঠা আনতে চাপুন।', ar: 'نص عادي مؤقتًا. المس لتحميل الصفحة المطبوعة.' })}
              </Txt>
            </PressableScale>
          ) : (
            <View pointerEvents="none" style={{ paddingHorizontal: space.lg, paddingVertical: space.sm + 2, borderRadius: radius.xl, backgroundColor: c.foreground }}>
              <Txt variant="caption" weight="semi" center color={c.background}>
                {t({ en: 'Pull the left edge to turn the page. Hold an ayah for its meaning.', bn: 'বাম কিনারা টেনে পাতা ওল্টান। অর্থ জানতে আয়াত চেপে ধরুন।', ar: 'اسحب الحافة اليسرى لتقليب الصفحة، واضغط مطولًا على الآية لمعرفة معناها.' })}
              </Txt>
            </View>
          )}
          </Animated.View>
        </Animated.View>
      ) : null}

      <MushafChrome hidden={chrome} page={page} pages={pages} onGo={goTo} onJump={() => setJump(true)} onOffline={() => setOffline(true)} />
      <ToastHost top={insets.top + 64} />
      <JumpSheet open={jump} onClose={() => setJump(false)} page={page} onGo={goTo} />
      <OfflineSheet open={offline} onClose={() => setOffline(false)} page={page} />
      {focused ? (
        <>
          <AyahSheet />
          <AyahActionsSheet />
          <WordsSheet />
          <NoteSheet />
        </>
      ) : null}
    </View>
  )
}
