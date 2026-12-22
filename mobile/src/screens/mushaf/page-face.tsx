/**
 * The words of one printed page: 15 lines set in the page's own font. Lines are memoised; when the recitation moves on, only the lines that
 * hold the old and the new ayah render again. Until the page's font is ready the same words are shown in Unicode, in the bundled Quran
 * face; glyph characters are never drawn in any other font.
 */
import { memo, useEffect, useMemo, useRef, useState } from 'react'
import { Platform, Text, View, type HostInstance, type TextStyle } from 'react-native'
import Animated, { FadeIn } from 'react-native-reanimated'
import { useQuery } from '@tanstack/react-query'
import { ayahWords, getMushafPage, pageAyahs, type MushafItem, type MushafLine } from '@shared/lib/mushaf/layout'
import { BASMALA_EM, BASMALA_GLYPHS, BASMALA_TEXT, juzNameAr, pageFontFamily } from '@shared/lib/mushaf/fonts'
import { chapters, toArabicDigits } from '@shared/lib/quran/chapters'
import { quran, useQuranDb, type VerseRow } from '@/data/quran-db'
import { usePlayer } from '@/features/audio/store'
import { usePageFont } from '@/features/mushaf/fonts'
import { GLYPH_LINE, lineFont, type PageMetrics } from '@/features/mushaf/leaf'
import type { Paper } from '@/features/mushaf/paper'
import { useMushafUi } from '@/features/mushaf/store'
import { Banner } from './sheet-art'

const AMIRI = 'AmiriQuran_400Regular'
const surahAr = (s: number) => chapters[s - 1].nameArabic
const TRIM: TextStyle | null = Platform.OS === 'android' ? { includeFontPadding: false } : null

/** Verses with words on a page, from the bundled database. */
export function usePageVerses(page: number, enabled = true) {
  const db = useQuranDb()
  return useQuery({ queryKey: ['mushaf-page', page], queryFn: () => quran.refs(db, pageAyahs(page).map((a) => a.key)), staleTime: Infinity, gcTime: 5 * 60_000, enabled: enabled && page >= 1 && page <= 604 })
}

// ---------------------------------------------------------------- where a finger is

/** the row of words of every text line on screen, by page */
const rows = new Map<number, (HostInstance | null)[]>()

/** The word at a point of the page (page coordinates), or null outside the text. */
export function wordAt(m: PageMetrics, page: number, x: number, y: number): MushafItem | null {
  const i = Math.floor((y - m.ly) / m.rowH)
  const line = getMushafPage(page).lines[i]
  if (!line || line.kind !== 'text' || x < m.lx - 14 || x > m.lx + m.lw + 14) return null
  const items = line.items
  const row = rows.get(page)?.[i] as unknown as Element | null | undefined
  try {
    // word boxes relative to the row, so whatever moves the page as a whole cancels out
    const words = row ? Array.from(row.children).flatMap((seg) => Array.from(seg.children)) : []
    if (row && words.length === items.length) {
      const o = row.getBoundingClientRect()
      const at = o.left + (x - m.lx - (m.lw - o.width) / 2)
      let best = 0
      let dist = Infinity
      words.forEach((el, j) => {
        const r = el.getBoundingClientRect()
        const d = at < r.left ? r.left - at : at > r.right ? at - r.right : 0
        if (d < dist) {
          dist = d
          best = j
        }
      })
      if (o.width > 0) return dist < 40 ? items[best] : null
    }
  } catch {}
  // no measurements: share the line out by the length of the glyph runs, right to left
  const f = Math.min(0.999, Math.max(0, (m.lx + m.lw - x) / m.lw))
  return items[Math.floor(f * items.length)]
}

// ---------------------------------------------------------------- lines

interface Seg { key: string; items: MushafItem[] }
function segments(items: MushafItem[]): Seg[] {
  const out: Seg[] = []
  for (const it of items) {
    const last = out[out.length - 1]
    if (last?.key === it.key) last.items.push(it)
    else out.push({ key: it.key, items: [it] })
  }
  return out
}

interface LineProps {
  line: Extract<MushafLine, { kind: 'text' }>
  m: PageMetrics
  p: Paper
  fs: number
  em: number
  family: string
  /** Unicode words by ayah while the page's font is missing, else null */
  words: Map<string, string[]> | null
  /** ayah of this line that is recited or selected (at most two) */
  on: string | null
  also: string | null
  /** recited word of `on` */
  word: number
  rowRef: (el: HostInstance | null) => void
}

const Line = memo(function Line({ line, m, p, fs, em, family, words, on, also, word, rowRef }: LineProps) {
  const segs = useMemo(() => segments(line.items), [line])
  const wide = !line.centred
  const size = words ? fs * 0.74 : fs
  const lh = words ? size * 2.3 : fs * GLYPH_LINE
  const width = Math.min(m.lw, fs * em * 1.05)
  // fallback text has other widths than the print: squeeze the lines that would overflow
  const [natural, setNatural] = useState(0)
  const fit = words && natural > width ? width / natural : 1
  const bandH = Math.min(m.rowH, fs * 1.72)
  const base: TextStyle = { fontFamily: family, fontSize: size, lineHeight: lh, height: lh, textAlign: 'center', flexGrow: wide ? 1 : 0, flexShrink: 0, color: p.ink }
  const row = (
    <View
      ref={rowRef}
      collapsable={false}
      onLayout={words ? (e) => setNatural(e.nativeEvent.layout.width) : undefined}
      style={{ flexDirection: 'row-reverse', width: words ? undefined : wide ? width : undefined, minWidth: words && wide ? width : undefined, justifyContent: 'center', transform: fit < 1 ? [{ scaleX: fit }] : undefined }}>
      {segs.map((s) => (
        <View key={s.key} style={{ flexDirection: 'row-reverse', flexGrow: wide ? s.items.length : 0, flexShrink: 0, height: bandH, alignItems: 'center', borderRadius: 3, backgroundColor: s.key === on || s.key === also ? p.mark : 'transparent' }}>
          {s.items.map((it) => (
            <Text key={it.word} allowFontScaling={false} style={[base, TRIM, words ? { paddingHorizontal: size * 0.1 } : null, it.end ? { color: p.gilt } : s.key === on && it.word === word ? { color: p.word } : null]}>
              {words ? (it.end ? `\u06dd${toArabicDigits(it.ayah)}` : (words.get(it.key)?.[it.word - 1] ?? '')) : it.glyph}
            </Text>
          ))}
        </View>
      ))}
    </View>
  )
  if (!words) return row
  // room to measure the natural width
  return <View style={{ width: m.lw * 4, alignItems: 'center' }}>{row}</View>
})

export const PageFace = memo(function PageFace({ page, m, p }: { page: number; m: PageMetrics; p: Paper }) {
  const layout = getMushafPage(page)
  const font = usePageFont(page)
  const glyphs = font === 'ready'
  const basmala = usePageFont(1) === 'ready'
  // the font usually arrives within a moment: only then fall back to plain text
  const [late, setLate] = useState(false)
  useEffect(() => {
    if (glyphs) return
    const id = setTimeout(() => setLate(true), font === 'error' ? 0 : 450)
    return () => {
      clearTimeout(id)
      setLate(false)
    }
  }, [glyphs, font, page])
  const verses = usePageVerses(page, !glyphs)
  const words = useMemo(() => (verses.data ? wordMap(verses.data) : null), [verses.data])

  const keys = useMemo(() => new Set(pageAyahs(page).map((a) => a.key)), [page])
  const recited = usePlayer((s) => (s.status !== 'idle' && s.currentKey && keys.has(s.currentKey) ? s.currentKey : null))
  const word = usePlayer((s) => (s.status !== 'idle' && s.currentKey && keys.has(s.currentKey) ? (s.currentWord ?? 0) : 0))
  const selected = useMushafUi((s) => (s.selected && keys.has(s.selected) ? s.selected : null))

  const refs = useRef<(HostInstance | null)[]>([])
  const setters = useMemo(() => Array.from({ length: 15 }, (_, i) => (el: HostInstance | null) => void (refs.current[i] = el)), [])
  useEffect(() => {
    const mine = refs.current
    rows.set(page, mine)
    return () => {
      if (rows.get(page) === mine) rows.delete(page)
    }
  }, [page])

  const fs = lineFont(m, layout.em)
  const first = layout.lines.find((l) => l.kind === 'text')
  const headSurah = first?.kind === 'text' ? first.items[0].surah : layout.surahs[layout.surahs.length - 1]
  const headFs = Math.min(3.9 * m.cw, 2.5 * m.ch)
  const footFs = Math.min(3.7 * m.cw, 2.4 * m.ch)
  const head: TextStyle = { fontFamily: AMIRI, fontSize: headFs, lineHeight: headFs * 2.2, color: p.gilt }
  const show = glyphs || (late && !!words)

  const body = layout.lines.map((line, i) => {
    let content
    if (line.kind === 'title') {
      const tfs = Math.min(m.rowH * 0.5, m.lw * 0.066, m.banner * 0.46)
      content = (
        <View style={{ width: m.lw, height: m.banner, alignItems: 'center', justifyContent: 'center' }}>
          <Banner w={m.lw} h={m.banner} p={p} id={`${page}-${i}`} />
          <Text allowFontScaling={false} style={[{ fontFamily: AMIRI, fontSize: tfs, lineHeight: tfs * 2.2, color: p.ink, marginTop: -tfs * 0.22 }, TRIM]}>
            سُورَةُ {surahAr(line.surah)}
          </Text>
        </View>
      )
    } else if (line.kind === 'basmala') {
      const bfs = basmala && glyphs ? Math.min(fs * (m.opening ? 1.35 : 1.6), (m.lw * 0.96) / BASMALA_EM) : fs * (m.opening ? 0.85 : 1.05)
      content = basmala && glyphs ? (
        <Text allowFontScaling={false} style={[{ fontFamily: pageFontFamily(1), fontSize: bfs, lineHeight: bfs * GLYPH_LINE, color: p.ink }, TRIM]}>{BASMALA_GLYPHS}</Text>
      ) : (
        <Text allowFontScaling={false} style={[{ fontFamily: AMIRI, fontSize: bfs, lineHeight: bfs * 2.3, color: p.ink }, TRIM]}>{BASMALA_TEXT}</Text>
      )
    } else {
      const has = (k: string | null) => (k && line.items.some((it) => it.key === k) ? k : null)
      const on = has(recited)
      content = <Line line={line} m={m} p={p} fs={fs} em={layout.em} family={glyphs ? pageFontFamily(page) : AMIRI} words={glyphs ? null : words} on={on} also={has(selected)} word={on ? word : 0} rowRef={setters[i]} />
    }
    return (
      <View key={i} style={{ position: 'absolute', left: m.lx - m.lw, width: m.lw * 3, top: m.ly + i * m.rowH, height: m.rowH, alignItems: 'center', justifyContent: 'center' }}>
        {content}
      </View>
    )
  })

  return (
    <View style={{ position: 'absolute', left: 0, top: 0, width: m.w, height: m.h }}>
      <View style={{ position: 'absolute', left: m.w * 0.075, right: m.w * 0.075, top: m.padT, height: m.head - 0.7 * m.ch, flexDirection: 'row-reverse', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text allowFontScaling={false} style={[head, TRIM]}>سُورَةُ {surahAr(headSurah)}</Text>
        <Text allowFontScaling={false} style={[head, TRIM]}>{juzNameAr(layout.juz)}</Text>
      </View>
      {show ? glyphs ? body : <Animated.View entering={FadeIn.duration(260)}>{body}</Animated.View> : null}
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: m.padB, height: m.head, alignItems: 'center', justifyContent: 'center' }}>
        <Text allowFontScaling={false} style={[{ fontFamily: AMIRI, fontSize: footFs, lineHeight: footFs * 2.2, color: p.ink, marginTop: -footFs * 0.2 }, TRIM]}>{toArabicDigits(page)}</Text>
      </View>
    </View>
  )
})

function wordMap(verses: VerseRow[]) {
  return new Map(verses.map((v) => [`${v.s}:${v.a}`, ayahWords(`${v.s}:${v.a}`, v.ar)]))
}
