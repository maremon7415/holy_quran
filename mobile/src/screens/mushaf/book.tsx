/**
 * The open book: a window of mounted pages around the open one, the turn gesture over all of them, and the page jumps. `page` (React) only
 * changes after a leaf has landed; what is visible is decided on the UI thread from `open`, so a landed page never flickers and quick
 * turns do not wait for React.
 */
import { memo, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type Ref } from 'react'
import { Platform, View } from 'react-native'
import { GestureDetector } from 'react-native-gesture-handler'
import Animated, { useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { clampPage, isMushafPage, MUSHAF_PAGES } from '@shared/lib/mushaf/layout'
import { alpha } from '@/components/ui'
import { prefetchFonts } from '@/features/mushaf/fonts'
import { pageMetrics, pageWindow, type BookBox } from '@/features/mushaf/leaf'
import { paperOf } from '@/features/mushaf/paper'
import { useMushafUi } from '@/features/mushaf/store'
import { haptic } from '@/lib/haptics'
import { useTheme } from '@/theme/theme'
import { BlankLeaf, PageLeaf } from './leaf-view'
import { PageA11y, useScreenReader } from './page-a11y'
import { wordAt } from './page-face'
import { useTurn } from './use-turn'

export interface BookHandle {
  /** open a page: the neighbouring one turns, any other one fades in */
  goTo: (page: number) => void
}

const rightOf = (p: number) => (p % 2 ? p : p - 1)

export const Book = memo(function Book({ ref, box, initial, chrome, onPage, onMenu }: {
  ref?: Ref<BookHandle>
  box: BookBox
  initial: number
  chrome: SharedValue<number>
  /** the page that now lies open (in a spread: the right one, or the page that was asked for) */
  onPage: (page: number) => void
  onMenu: () => void
}) {
  const { c, dark } = useTheme()
  const p = paperOf(c)
  const { spread, w, h, x, y } = box
  const [page, setPage] = useState(initial)
  const open = useSharedValue(spread ? rightOf(initial) : initial)
  const veil = useSharedValue(1)
  const reader = useScreenReader() || Platform.OS === 'web'
  /** the page React knows to be open; ahead of `page` while a render is pending */
  const now = useRef(initial)

  const land = useCallback(
    (n: number) => {
      now.current = n
      setPage(n)
      onPage(n)
    },
    [onPage],
  )
  const onLongPress = useCallback(
    (sx: number, sy: number) => {
      const left = sx - x < w
      const n = spread ? rightOf(now.current) + (left ? 1 : 0) : now.current
      const it = isMushafPage(n) ? wordAt(pageMetrics(box, n), n, sx - x - (spread && !left ? w : 0), sy - y) : null
      if (!it) return
      haptic.firm()
      useMushafUi.setState({ selected: it.key })
    },
    [box, spread, w, x, y],
  )
  const { frame, gesture, flip, openAt } = useTurn({ box, open, chrome, onTurned: land, onTap: onMenu, onLongPress })

  // the window opens around the page first; then the book is laid open there and shown again
  const jump = useRef<number | null>(null)
  useEffect(() => {
    if (jump.current !== page) return
    jump.current = null
    openAt(page)
    veil.set(withTiming(1, { duration: 220 }))
  }, [page, openAt, veil])
  // turned to the other orientation: the same page, laid out anew
  useEffect(() => {
    openAt(now.current)
  }, [openAt])

  const goTo = useCallback(
    (target: number) => {
      const n = clampPage(target)
      const here = spread ? rightOf(now.current) : now.current
      const there = spread ? rightOf(n) : n
      if (there === here) {
        now.current = n
        return onPage(n)
      }
      if (Math.abs(there - here) === (spread ? 2 : 1)) return flip(there > here ? 1 : -1)
      const show = () => {
        jump.current = n
        land(n)
      }
      veil.set(
        withTiming(0, { duration: 110 }, () => {
          'worklet'
          scheduleOnRN(show)
        }),
      )
    },
    [spread, flip, land, onPage, veil],
  )
  useImperativeHandle(ref, () => ({ goTo }), [goTo])

  useEffect(() => prefetchFonts(page, spread ? 4 : 2), [page, spread])

  const shown = useAnimatedStyle(() => ({ opacity: veil.get() }))
  const pages = useMemo(() => pageWindow(page, spread), [page, spread])
  const right = spread ? rightOf(page) : page
  const read = right / MUSHAF_PAGES

  return (
    <GestureDetector gesture={gesture}>
      <View collapsable={false} style={{ flex: 1, direction: 'ltr', overflow: 'hidden' }}>
        <View style={{ position: 'absolute', left: x, top: y, width: spread ? w * 2 : w, height: h }}>
          {box.bleed ? null : (
            <>
              <View style={{ position: 'absolute', left: -14, right: -14, top: -8, bottom: -10, borderRadius: 9, backgroundColor: '#0f4c3a', borderWidth: 1.5, borderColor: alpha(c.gold, 0.7), boxShadow: `0px 24px 48px rgba(${c.shadow},${dark ? 0.5 : 0.28})` }} />
              <Edge side="left" n={(1 - read) * 5 + 1} color={p.edge} line={p.paper} />
              {spread ? <Edge side="right" n={read * 5 + 1} color={p.edge} line={p.paper} /> : null}
            </>
          )}
          {/* bare paper under everything: what shows if a page is not mounted yet, or past the last leaf */}
          <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: p.edge }} />
          <Animated.View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden style={[{ position: 'absolute', left: 0, top: 0, width: spread ? w * 2 : w, height: h }, shown]}>
            {pages.map((s) => (
              <PageLeaf key={`${spread}-${s.slot}`} slot={s.slot} page={s.page} box={box} p={p} frame={frame} />
            ))}
            <BlankLeaf box={box} p={p} frame={frame} />
          </Animated.View>
          {reader ? (
            <>
              <PageA11y page={right} x={spread ? w : 0} box={box} onTurn={flip} onAyah={(key) => useMushafUi.setState({ selected: key })} onMenu={onMenu} />
              {spread ? <PageA11y page={right + 1} x={0} box={box} onTurn={flip} onAyah={(key) => useMushafUi.setState({ selected: key })} onMenu={onMenu} /> : null}
            </>
          ) : null}
        </View>
      </View>
    </GestureDetector>
  )
})

/** The edges of the pages still to come (left) and already read (right). */
function Edge({ side, n, color, line }: { side: 'left' | 'right'; n: number; color: string; line: string }) {
  return (
    <View style={{ position: 'absolute', top: 1, bottom: -3, [side]: -n * 1.6, width: n * 1.6 + 1, flexDirection: 'row', backgroundColor: color, overflow: 'hidden', borderRadius: 1 }}>
      {Array.from({ length: Math.ceil(n) }, (_, i) => (
        <View key={i} style={{ width: 0.8, marginRight: 0.8, backgroundColor: line }} />
      ))}
    </View>
  )
}
