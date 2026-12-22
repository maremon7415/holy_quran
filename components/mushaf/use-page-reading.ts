'use client'
import { useEffect } from 'react'
import { chapters } from '@/lib/quran/chapters'
import { getMushafPage, pageAyahs } from '@/lib/mushaf/layout'
import { useAppStore } from '@/lib/store'
import { useReaderUi } from '@/lib/reader/ui-store'
import { useMushaf } from './store'

/** Faster than any real recitation or reading, so only leafing through is filtered out. */
const WORDS_PER_SECOND = 7

/**
 * Marks ayahs as read while their page lies open, into the same store the ayah-by-ayah reader uses (useAppStore), so Journey, streaks and
 * reading plans count book reading too. Ayahs are ticked off in order at a brisk reading pace; turning on after at least half the page's
 * reading time counts the rest of it.
 */
export function usePageReading(pages: number[]) {
  const key = pages.join(',')
  useEffect(() => {
    const open = key.split(',').map(Number)
    // ayahs with the number of words read once each is finished
    let words = 0
    const queue: { surah: number; ayah: number; at: number }[] = []
    for (const p of open) for (const l of getMushafPage(p).lines) if (l.kind === 'text') for (const it of l.items) {
      if (it.end) queue.push({ surah: it.surah, ayah: it.ayah, at: words })
      else words++
    }
    const first = pageAyahs(open[0])[0]
    useReaderUi.getState().setInView({ key: first.key, juz: getMushafPage(open[0]).juz, page: open[0] })

    let seconds = 0
    let done = 0
    const mark = (upto: number) => {
      if (upto <= done) return
      const st = useAppStore.getState()
      for (; done < upto; done++) {
        const { surah, ayah } = queue[done]
        const c = chapters[surah - 1]
        st.markAyahAsRead(surah, ayah, { surahName: c.nameSimple, totalAyahs: c.versesCount })
      }
      const { surah, ayah } = queue[done - 1]
      st.setReadingProgress(surah, ayah, chapters[surah - 1].versesCount)
      st.updateLastAyahRead(surah, ayah)
    }
    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return
      seconds++
      if (seconds < 3 || seconds % 3) return
      const allowed = seconds * WORDS_PER_SECOND
      mark(queue.filter((q) => q.at <= allowed).length)
      const m = useMushaf.getState()
      // the ribbon travels along while reading on; after a jump elsewhere it stays until it is moved by hand
      if (seconds >= 6 && (!m.ribbon || (open[0] !== m.ribbon && Math.abs(open[0] - m.ribbon) <= 2))) m.set({ ribbon: open[0] })
    }, 1000)
    return () => {
      window.clearInterval(timer)
      if (seconds * WORDS_PER_SECOND >= words / 2) mark(queue.length)
      useReaderUi.getState().setInView(null)
    }
  }, [key])
}
