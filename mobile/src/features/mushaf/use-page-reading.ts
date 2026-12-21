/**
 * Marks ayahs as read while their page lies open, into the store the ayah-by-ayah reader uses, so Today, Journey, streaks and reading
 * plans count book reading too. Ayahs are ticked off in order at a brisk reading pace; turning on after at least half the page's reading
 * time counts the rest of it. Same rules as components/mushaf/use-page-reading.ts on the website.
 */
import { useEffect } from 'react'
import { AppState } from 'react-native'
import { useAppStore } from '@shared/lib/store'
import { chapters } from '@shared/lib/quran/chapters'
import { getMushafPage } from '@shared/lib/mushaf/layout'
import { useMushaf } from './store'

/** Faster than any real recitation or reading, so only leafing through is filtered out. */
const WORDS_PER_SECOND = 7

/** `pages`: the open page, or both pages of the spread. `active` = the book is the screen in front. */
export function usePageReading(pages: string, active: boolean) {
  useEffect(() => {
    if (!active) return
    const open = pages.split(',').map(Number)
    let words = 0
    const queue: { surah: number; ayah: number; at: number }[] = []
    for (const p of open)
      for (const l of getMushafPage(p).lines)
        if (l.kind === 'text')
          for (const it of l.items) {
            if (it.end) queue.push({ surah: it.surah, ayah: it.ayah, at: words })
            else words++
          }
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
    const timer = setInterval(() => {
      if (AppState.currentState !== 'active') return
      seconds++
      if (seconds % 3) return
      mark(queue.filter((q) => q.at <= seconds * WORDS_PER_SECOND).length)
      const m = useMushaf.getState()
      // the ribbon travels along while reading on; after a jump elsewhere it stays until it is moved by hand
      if (seconds >= 6 && (!m.ribbon || (open[0] !== m.ribbon && Math.abs(open[0] - m.ribbon) <= 2))) m.set({ ribbon: open[0] })
    }, 1000)
    return () => {
      clearInterval(timer)
      if (seconds * WORDS_PER_SECOND >= words / 2) mark(queue.length)
    }
  }, [pages, active])
}
