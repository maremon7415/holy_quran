/**
 * Reading progress — the native twin of the web ReaderController's progress effect:
 * an ayah that stays in view for ~1.4 s counts as read (markAyahAsRead, which also bumps the
 * streak); the first ayah in view becomes the resume point (setReadingProgress +
 * updateLastAyahRead); opening a surah registers it in recentlyViewed. Writes are batched every
 * 3 s and flushed when leaving the screen or backgrounding the app, so Today's "Continue reading"
 * and the stats stay in sync with noorquran.io.
 */
import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import { AppState } from 'react-native'
import type { ViewToken } from '@shopify/flash-list'
import { useAppStore } from '@shared/lib/store'
import { chapters } from '@shared/lib/quran/chapters'
import { useReaderUi } from './ui-store'

export interface ProgressRef {
  key: string
  j: number
  p: number
}

export function useReadingProgress<T>(surah: number | null, refsOf: (item: T) => ProgressRef[]) {
  const visible = useRef(new Map<string, number>())
  const marked = useRef(new Set<string>())
  const queue = useRef<string[]>([])
  const active = useRef(AppState.currentState === 'active')
  const refsOfRef = useRef(refsOf)
  // keep the latest callback without re-subscribing (updated after commit, never during render)
  useLayoutEffect(() => {
    refsOfRef.current = refsOf
  })

  useEffect(() => {
    const flush = () => {
      if (!queue.current.length && !useReaderUi.getState().inView) return
      const st = useAppStore.getState()
      const batch = queue.current.splice(0)
      let lastS = 0
      let lastA = 0
      for (const k of batch) {
        const [s, a] = k.split(':').map(Number)
        const c = chapters[s - 1]
        st.markAyahAsRead(s, a, { surahName: c?.nameSimple, totalAyahs: c?.versesCount })
        lastS = s
        lastA = a
      }
      const iv = useReaderUi.getState().inView
      if (iv) {
        const [s, a] = iv.key.split(':').map(Number)
        const prev = st.readingProgress[s]
        if (prev?.lastAyahRead !== a || batch.length) {
          st.setReadingProgress(s, a, chapters[s - 1]?.versesCount)
          st.updateLastAyahRead(s, a)
        }
      } else if (lastS) st.setReadingProgress(lastS, lastA, chapters[lastS - 1]?.versesCount)
    }
    const tick = setInterval(() => {
      if (!active.current) return
      const now = Date.now()
      for (const [k, since] of visible.current) {
        if (!marked.current.has(k) && now - since > 1400) {
          marked.current.add(k)
          queue.current.push(k)
        }
      }
    }, 700)
    const flushTimer = setInterval(flush, 3000)
    const sub = AppState.addEventListener('change', (s) => {
      active.current = s === 'active'
      if (s !== 'active') flush()
      else {
        // restart dwell timers after coming back
        const now = Date.now()
        for (const k of visible.current.keys()) visible.current.set(k, now)
      }
    })
    if (surah) {
      const st = useAppStore.getState()
      const prog = st.readingProgress[surah]
      st.addToRecentlyViewed({ surahNumber: surah, surahName: chapters[surah - 1].nameSimple, lastAyahRead: prog?.lastAyahRead || 1 })
    }
    return () => {
      clearInterval(tick)
      clearInterval(flushTimer)
      sub.remove()
      flush()
      useReaderUi.getState().set({ inView: null })
    }
  }, [surah])

  const onViewableItemsChanged = useCallback(({ viewableItems }: { viewableItems: ViewToken<T>[] }) => {
    const now = Date.now()
    const next = new Map<string, number>()
    let first: ProgressRef | null = null
    let firstIdx = Infinity
    for (const v of viewableItems) {
      if (!v.isViewable || v.item == null) continue
      const refs = refsOfRef.current(v.item)
      for (const r of refs) next.set(r.key, visible.current.get(r.key) ?? now)
      if (refs.length && (v.index ?? Infinity) < firstIdx) {
        firstIdx = v.index ?? Infinity
        first = refs[0]
      }
    }
    visible.current = next
    const cur = useReaderUi.getState().inView
    if (first && cur?.key !== first.key) useReaderUi.getState().set({ inView: first })
  }, [])

  return { onViewableItemsChanged, viewabilityConfig: VIEWABILITY, visible }
}

const VIEWABILITY = { itemVisiblePercentThreshold: 35, minimumViewTime: 250 }
