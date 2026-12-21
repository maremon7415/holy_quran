/** Sticky contents bar shared by the hub (chapters) and the articles (sections): marks the part on screen, jumps to any other. */
import { useEffect, useRef, useState } from 'react'
import { ScrollView, type ScrollViewInstance, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native'
import { useReducedMotion } from 'react-native-reanimated'
import type { FlashListRef } from '@shopify/flash-list'
import { createStore, useStore, type StoreApi } from 'zustand'
import { PressableScale } from '@/components/ui'
import { useI18n } from '@/hooks/use-i18n'
import { useTheme } from '@/theme/theme'
import { radius, space } from '@/theme/tokens'
import { useStickyOffset } from '../more/kit'
import { Say, type L } from './copy'

export interface Here { on: string | null; /** the hero has scrolled away */ past: boolean }
export interface Stop { id: string; label: L; index: number }

/**
 * Follows the scroll position. The answer lives in its own small store, so passing a section re-renders the bar and
 * the header title, never the list.
 */
export function useContents<T>(stops: Stop[], barHeight: number, onStop?: (id: string | null) => void) {
  const list = useRef<FlashListRef<T>>(null)
  const [here] = useState(() => createStore<Here>(() => ({ on: null, past: false })))
  const lockUntil = useRef(0)
  const dragged = useRef(false)
  const reduced = useReducedMotion()
  const dock = useStickyOffset()

  const set = (next: Here) => {
    const cur = here.getState()
    if (cur.on === next.on && cur.past === next.past) return
    here.setState(next)
    if (cur.on !== next.on) onStop?.(next.on)
  }
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const y = e.nativeEvent.contentOffset.y + dock
    const past = y > dock + 90
    if (Date.now() < lockUntil.current) return set({ on: here.getState().on, past })
    const line = y + barHeight + 48
    let on: string | null = null
    for (const s of stops) {
      const box = list.current?.getLayout(s.index)
      if (!box || box.y > line) break
      on = s.id
    }
    set({ on, past })
  }
  /** `settle`: jump without animation, then correct once the rows on the way have real heights */
  const jump = (index: number, { settle = false, stop }: { settle?: boolean; stop?: string } = {}) => {
    const go = (animated: boolean) => list.current?.scrollToIndex({ index, animated, viewPosition: 0, viewOffset: (stop ? 16 : -4) - (dock + barHeight) })?.catch(() => {})
    dragged.current = false
    lockUntil.current = Date.now() + (settle ? 0 : 900)
    if (stop) set({ on: stop, past: true })
    go(!settle && !reduced)
    for (const ms of settle ? [160, 520] : [950]) setTimeout(() => !dragged.current && go(false), ms)
  }
  const onScrollBeginDrag = () => {
    dragged.current = true
    lockUntil.current = 0
  }
  return { list, here, jump, scroll: { onScroll, onScrollBeginDrag, scrollEventThrottle: 32 } }
}

export function JumpRail({ stops, here, onJump }: { stops: Stop[]; here: StoreApi<Here>; onJump: (s: Stop) => void }) {
  const { c } = useTheme()
  const { t } = useI18n()
  const on = useStore(here, (s) => s.on)
  const view = useRef<ScrollViewInstance>(null)
  const xs = useRef<Record<string, number>>({})
  const reduced = useReducedMotion()
  useEffect(() => {
    view.current?.scrollTo({ x: on ? Math.max(0, (xs.current[on] ?? 0) - 48) : 0, animated: !reduced })
  }, [on, reduced])
  return (
    <ScrollView ref={view} horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" accessibilityRole="tablist" accessibilityLabel={t({ en: 'On this page', bn: 'এই পাতায়', ar: 'في هذه الصفحة' })} contentContainerStyle={{ gap: space.xs, paddingHorizontal: 2 }} style={{ flexGrow: 0 }}>
      {stops.map((s) => {
        const active = on === s.id
        return (
          <PressableScale key={s.id} haptics="select" scaleTo={0.95} hitSlop={{ top: 6, bottom: 6 }} accessibilityRole="tab" accessibilityState={{ selected: active }} accessibilityLabel={t(s.label)} onLayout={(e) => void (xs.current[s.id] = e.nativeEvent.layout.x)} onPress={() => onJump(s)} style={{ height: 36, paddingHorizontal: space.md, borderRadius: radius.pill, justifyContent: 'center', backgroundColor: active ? c.primary : 'transparent' }}>
            <Say v={s.label} variant="caption" weight="bold" color={active ? c.primaryForeground : c.foreground} numberOfLines={1} style={{ maxWidth: 240 }} />
          </PressableScale>
        )
      })}
    </ScrollView>
  )
}
