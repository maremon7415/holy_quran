'use client'
import { memo, useLayoutEffect, useMemo, useRef, type CSSProperties } from 'react'
import { ayahWords, getMushafPage, type MushafItem, type MushafLine } from '@/lib/mushaf/layout'
import { BASMALA_GLYPHS, BASMALA_TEXT, juzNameAr, pageFontFamily } from '@/lib/mushaf/fonts'
import { chapters, toArabicDigits } from '@/lib/quran/chapters'
import { usePageFont } from './page-fonts'
import { usePageVerses } from './page-data'
import { BannerEnd, Corner, FootMark, Unwan } from './ornaments'

const useIsoLayout = typeof window === 'undefined' ? () => {} : useLayoutEffect
const surahAr = (s: number) => chapters[s - 1].nameArabic

type Words = Map<string, string[]> | null

function itemText(it: MushafItem, words: Words) {
  if (it.end) return `\u06dd${toArabicDigits(it.ayah)}`
  return words?.get(it.key)?.[it.word - 1] ?? ''
}

function Line({ line, glyphs, basmala, words }: { line: MushafLine; glyphs: boolean; basmala: boolean; words: Words }) {
  if (line.kind === 'title')
    return (
      <div className="m-line m-title">
        <div className="m-ban">
          <BannerEnd flip />
          <span className="m-ban-mid"><span>سُورَةُ {surahAr(line.surah)}</span></span>
          <BannerEnd />
        </div>
      </div>
    )
  if (line.kind === 'basmala')
    return (
      <div className="m-line m-centre m-basmala" style={basmala ? { fontFamily: pageFontFamily(1) } : undefined}>
        <span>{basmala ? BASMALA_GLYPHS : words?.get('1:1')?.join(' ')}</span>
      </div>
    )
  return (
    <div className={line.centred ? 'm-line m-centre' : 'm-line'}>
      {line.items.map((it) => (
        <span key={`${it.key}-${it.word}`} data-k={it.key} data-w={it.end ? undefined : it.word} className={it.end ? 'm-end' : undefined}>
          {glyphs ? it.glyph : itemText(it, words)}
        </span>
      ))}
    </div>
  )
}

/**
 * One printed page. The whole drawing is aria-hidden: screen readers and search engines get the same ayahs as real text from
 * <PageText> below the book.
 */
export const PageFace = memo(function PageFace({ page, current, mate, ribbon }: { page: number; /** open page of the first (server) render */ current?: boolean; mate?: boolean; ribbon?: boolean }) {
  const layout = getMushafPage(page)
  const font = usePageFont(page)
  const glyphs = font === 'ready'
  const basmala = usePageFont(1) === 'ready'
  // Unicode text is only needed while the page's font is missing
  const verses = usePageVerses(page, !glyphs)
  const words = useMemo<Words>(() => {
    if (!verses) return null
    const m = new Map(verses.map((v) => [v.k, ayahWords(v.k, v.ar)]))
    m.set('1:1', ayahWords('1:1', BASMALA_TEXT))
    return m
  }, [verses])

  // fallback text has other widths than the print: squeeze the lines that would overflow
  const box = useRef<HTMLDivElement>(null)
  useIsoLayout(() => {
    const el = box.current
    if (!el || glyphs || !words) return
    const fit = () => {
      for (const l of el.querySelectorAll<HTMLElement>('.m-line:not(.m-title)')) {
        l.style.setProperty('--fit', '1')
        let w = 0
        for (const c of l.children) w += (c as HTMLElement).offsetWidth
        l.style.setProperty('--fit', String(Math.min(1, el.clientWidth / Math.max(1, w + l.children.length * 2))))
      }
    }
    fit()
    let off = false
    document.fonts?.ready.then(() => !off && fit())
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => { off = true; ro.disconnect() }
  }, [glyphs, words])

  const opening = page <= 2
  const lastSurah = layout.surahs[layout.surahs.length - 1]
  const first = layout.lines.find((l) => l.kind === 'text')
  const headSurah = first?.kind === 'text' ? first.items[0].surah : lastSurah

  return (
    <div className="m-face" data-page={page} data-side={page % 2 ? 'right' : 'left'} data-current={current ? '' : undefined} data-mate={mate ? '' : undefined} aria-hidden="true" lang="ar">
      <div className="m-sheet" style={{ '--em': layout.em } as CSSProperties}>
        <div className="m-head"><span>سُورَةُ {surahAr(headSurah)}</span><span>{juzNameAr(layout.juz)}</span></div>
        <div className="m-frame">
          <i className="m-band m-band-t" /><i className="m-band m-band-b" /><i className="m-band m-band-l" /><i className="m-band m-band-r" />
          <Corner className="tl" /><Corner className="tr" /><Corner className="bl" /><Corner className="br" />
          {opening && <><Unwan className="top" /><Unwan className="bottom" /></>}
          <div
            ref={box}
            className={`m-lines${opening ? ' m-opening' : ''}${glyphs ? ' m-glyphs' : ' m-unicode'}`}
            style={{ '--rows': layout.lines.length, fontFamily: glyphs ? pageFontFamily(page) : undefined } as CSSProperties}
          >
            {layout.lines.map((l, i) => <Line key={i} line={l} glyphs={glyphs} basmala={basmala} words={words} />)}
          </div>
        </div>
        <div className="m-foot"><FootMark>{toArabicDigits(page)}</FootMark></div>
      </div>
      <span className="m-gutter" />
      {ribbon && <span className="m-ribbon" />}
    </div>
  )
})
