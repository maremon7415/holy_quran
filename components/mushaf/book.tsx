'use client'
import '@/app/reader.css'
import './mushaf.css'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import { clampPage, isMushafPage, MUSHAF_PAGES, pageOfAyah, spreadOf } from '@/lib/mushaf/layout'
import type { MushafVerse } from '@/lib/mushaf/types'
import { useAppStore } from '@/lib/store'
import { usePlayer, type PlayerState } from '@/lib/stores/player'
import { useReader } from '@/lib/stores/reader'
import { useUi } from '@/lib/stores/ui'
import { useTx } from '@/lib/lang'
import { AyahMenu } from '@/components/reader/ayah-menu'
import { ShareOnDemand } from '@/components/reader/share-on-demand'
import { TafsirPanel } from '@/components/reader/tafsir-panel'
import { AyahSheet } from './ayah-sheet'
import { MushafControls } from './controls'
import { JumpPanel } from './jump-panel'
import { PageFace } from './page-face'
import { InitialPage, seedPage } from './page-data'
import { PageText } from './page-text'
import { keepOffline, prefetchFonts, retryFailedFonts } from './page-fonts'
import { pageSound } from './sound'
import { useMushaf } from './store'
import { TurnEngine } from './turn-engine'
import { usePageReading } from './use-page-reading'

const WIDE = '(min-width: 1024px) and (min-aspect-ratio: 11/10)' // same query as mushaf.css
const PHONE = '(max-width: 767px)'
const REDUCED = '(prefers-reduced-motion: reduce)'
const mq = (q: string) => typeof window !== 'undefined' && window.matchMedia(q).matches
function useMedia(q: string) {
  return useSyncExternalStore((cb) => { const m = window.matchMedia(q); m.addEventListener('change', cb); return () => m.removeEventListener('change', cb) }, () => mq(q), () => false)
}
const useIsoLayout = typeof window === 'undefined' ? useEffect : useLayoutEffect
const typing = (t: EventTarget | null) => t instanceof HTMLElement && (/^(input|textarea|select)$/i.test(t.tagName) || t.isContentEditable)

export function MushafBook({ page: initial, verses, resume = false }: { page: number; verses: MushafVerse[]; /** /mushaf: continue where this reader stopped */ resume?: boolean }) {
  const served = useMemo(() => { seedPage(initial, verses); return { page: initial, verses } }, [initial, verses])
  const t = useTx()
  const spread = useMedia(WIDE)
  const [page, setPage] = useState(initial)
  const [jump, setJump] = useState(false)
  const [sheet, setSheet] = useState<string | null>(null)
  const immersive = useUi((s) => s.immersive)
  const ribbon = useMushaf((s) => s.ribbon)
  const [hydrated, setHydrated] = useState(false)
  const [hint, setHint] = useState(false)
  const playerOn = usePlayer((s) => s.status !== 'idle')
  const [right, left] = spreadOf(page)
  const pages = useMemo(() => (spread ? [right, left] : [page]), [spread, right, left, page])

  const stage = useRef<HTMLDivElement>(null)
  const book = useRef<HTMLDivElement>(null)
  const engine = useRef<TurnEngine | null>(null)
  const spreadRef = useRef(spread)
  spreadRef.current = spread
  const marks = useRef<HTMLStyleElement>(null)

  // ---- open page → engine, url, fonts, resume point
  useIsoLayout(() => { engine.current?.sync(page) }, [page, spread])
  useEffect(() => {
    prefetchFonts(page, spread ? 4 : 2)
    if (!hydrated) return
    useMushaf.getState().set({ last: page })
    if (location.pathname !== `/mushaf/${page}`) window.history.replaceState(null, '', `/mushaf/${page}${location.search}`)
  }, [page, spread, hydrated])
  useEffect(() => {
    // wait until the reader stays on a page; the fonts are in the HTTP cache by then
    const id = window.setTimeout(() => keepOffline(page, spread ? 3 : 2), 3000)
    return () => window.clearTimeout(id)
  }, [page, spread])
  useEffect(() => {
    window.addEventListener('online', retryFailedFonts)
    return () => window.removeEventListener('online', retryFailedFonts)
  }, [])

  const goTo = useCallback((n: number) => {
    const p = clampPage(n)
    const e = engine.current
    if (!e) return setPage(p)
    const here = spreadRef.current ? spreadOf(e.page)[0] : e.page
    const there = spreadRef.current ? spreadOf(p)[0] : p
    const step = spreadRef.current ? 2 : 1
    if (there === here) return setPage(p)
    if (Math.abs(there - here) === step) e.flip(there > here ? 1 : -1)
    else e.fade(p)
  }, [])

  // ---- engine
  useIsoLayout(() => {
    const b = book.current!
    const q = (s: string) => b.querySelector<HTMLElement>(s)!
    const e = new TurnEngine({
      book: b,
      stage: stage.current!,
      page: (n) => b.querySelector<HTMLElement>(`[data-page="${n}"]`),
      back: q('.m-back'),
      bendBox: q('.m-bendbox'),
      bend: q('.m-bend'),
      under: q('.m-under'),
      cast: q('.m-cast'),
      isSpread: () => spreadRef.current,
      reducedMotion: () => mq(REDUCED),
      onTurnStart: () => {
        stage.current!.dataset.turning = ''
        if (useMushaf.getState().sound) pageSound()
      },
      onTurned: (p) => {
        delete stage.current!.dataset.turning
        // render the new neighbours before the next frame, so a quick second turn finds them
        flushSync(() => setPage(p))
        if (mq(PHONE) && !useUi.getState().immersive) useUi.getState().setImmersive(true)
      },
      onTap: (ev, fx) => {
        // finger taps are captured by the stage, so look the ayah up by position
        const el = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>('[data-k]')
        if (el) return setSheet(el.dataset.k!)
        if (fx < 0.09) return e.flip(1)
        if (fx > 0.91) return e.flip(-1)
        useUi.getState().setImmersive(!useUi.getState().immersive)
      },
    }, page)
    engine.current = e
    return () => { e.destroy(); engine.current = null }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ---- first client render: resume, immersive on phones, one-time hint
  useIsoLayout(() => {
    let p = initial
    if (resume) {
      const asked = Number(location.pathname.match(/^\/mushaf\/(\d+)$/)?.[1]) // offline, the service worker answers /mushaf/N with this page
      const last = isMushafPage(asked) ? asked : useMushaf.getState().last
      const recent = useAppStore.getState().recentlyViewed[0]
      if (isMushafPage(last)) p = last
      else if (recent) p = pageOfAyah(recent.surahNumber, Math.max(1, recent.lastAyahRead))
    }
    if (p !== initial) setPage(p)
    setHydrated(true)
    if (mq(PHONE)) useUi.getState().setImmersive(true)
    if (!useMushaf.getState().hinted) setHint(true)
    return () => useUi.getState().setImmersive(false)
  }, [initial, resume])
  useEffect(() => {
    if (!hint) return
    const id = window.setTimeout(() => { setHint(false); useMushaf.getState().set({ hinted: true }) }, 5000)
    return () => window.clearTimeout(id)
  }, [hint])

  // ---- keyboard: the left arrow turns onwards, as in the printed book
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented || typing(e.target) || document.querySelector('[role="dialog"]')) return
      const en = engine.current
      if (!en) return
      // below the book, these keys scroll the text as usual
      if (/^(Page|Home|End)/.test(e.key) && window.scrollY > window.innerHeight * 0.4) return
      switch (e.key) {
        case 'ArrowLeft': case 'PageDown': en.flip(1); break
        case 'ArrowRight': case 'PageUp': en.flip(-1); break
        case 'Home': goTo(1); break
        case 'End': goTo(MUSHAF_PAGES); break
        case 'f': case 'F': useUi.getState().setImmersive(!useUi.getState().immersive); break
        case 'Escape': if (!useUi.getState().immersive) return; useUi.getState().setImmersive(false); break
        default: return
      }
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [goTo])

  // ---- recitation: highlight by stylesheet (no re-render), turn the page when the reciter moves on
  useEffect(() => {
    let lastPage: number | null = null
    let css = ''
    const apply = (s: PlayerState) => {
      const key = s.status === 'idle' ? null : s.currentKey
      let next = ''
      if (key) {
        next = `.m-face [data-k="${key}"]{background-color:var(--m-mark)}`
        if (s.currentWord) next += `.m-face [data-k="${key}"][data-w="${s.currentWord}"]{color:var(--word-active);background-color:color-mix(in oklab,var(--m-gilt) 46%,transparent)}`
      }
      if (next !== css && marks.current) marks.current.textContent = css = next
      const at = key ? pageOfAyah(...(key.split(':').map(Number) as [number, number])) : null
      if (at === lastPage) return
      const was = lastPage
      lastPage = at
      const en = engine.current
      if (!at || !en || !useReader.getState().autoScroll) return
      const open = (p: number) => (spreadRef.current ? spreadOf(en.page).includes(p) : en.page === p)
      // follow only a reader who was looking at the page being recited
      if (!open(at) && (was == null || open(was))) goTo(at)
    }
    apply(usePlayer.getState())
    return usePlayer.subscribe(apply)
  }, [goTo])

  usePageReading(pages)

  // ---- window of rendered pages
  const list = useMemo(() => {
    const a = spread ? right - 2 : page - 1
    const b = spread ? right + 3 : page + 1
    const out: number[] = []
    for (let p = a; p <= b; p++) if (isMushafPage(p)) out.push(p)
    // first render, before the screen size is known: also the other half of the spread
    if (!hydrated) for (const p of [right, left]) if (!out.includes(p)) out.push(p)
    return out
  }, [spread, page, right, left, hydrated])
  const ribbonOn = hydrated ? ribbon : 0
  const turned = (right / MUSHAF_PAGES) * 100

  return (
    <InitialPage.Provider value={served}>
    <div className="m-root" data-immersive={immersive ? '' : undefined} style={{ '--m-player': playerOn ? '4.4rem' : '0rem' } as React.CSSProperties}>
      <div
        ref={stage}
        className="m-stage"
        role="region"
        aria-label={t({ en: 'Mushaf. Use the left and right arrow keys to turn pages; the text of the page follows below.', bn: 'মুসহাফ। পাতা ওল্টাতে বাম ও ডান তীর চাপুন; পৃষ্ঠার লেখা নিচে আছে।', ar: 'المصحف. استخدم السهمين الأيسر والأيمن لتقليب الصفحات، ونص الصفحة في الأسفل.' })}
        tabIndex={0}
      >
        <div ref={book} className="m-book">
          <span className="m-cover" />
          <span className="m-block l" style={{ width: `${1.5 + (100 - turned) * 0.095}px` }} />
          <span className="m-block r m-spread-only" style={{ width: `${1.5 + turned * 0.095}px` }} />
          {list.map((p) => (
            <PageFace key={p} page={p} current={p === page} mate={!hydrated && p !== page && (p === right || p === left)} ribbon={ribbonOn === p} />
          ))}
          <div className="m-shades"><i className="m-under" /><i className="m-cast" /></div>
          <div className="m-back" aria-hidden />
          <div className="m-bendbox"><i className="m-bend" /></div>
        </div>
        {hint && (
          <p className="pointer-events-none absolute inset-x-0 bottom-28 z-30 mx-auto w-fit max-w-[88%] rounded-full bg-foreground/90 px-5 py-2.5 text-center text-sm font-semibold text-background shadow-xl animate-fade-up" role="status">
            {t({ en: 'Pull the left edge to turn the page. Tap an ayah for its meaning.', bn: 'বাম কিনারা টেনে পাতা ওল্টান। অর্থ জানতে আয়াতে চাপুন।', ar: 'اسحب الحافة اليسرى لتقليب الصفحة، والمس الآية لمعرفة معناها.' })}
          </p>
        )}
        <MushafControls page={page} pages={pages} onGo={goTo} onJump={() => setJump(true)} />
      </div>
      <style ref={marks} />
      {sheet && <style>{`.m-face [data-k="${sheet}"]{background-color:var(--m-mark)}`}</style>}
      <PageText pages={pages} onGo={goTo} />
      <JumpPanel open={jump} onOpenChange={setJump} page={page} onGo={goTo} />
      <AyahSheet k={sheet} onClose={() => setSheet(null)} />
      <TafsirPanel />
      <AyahMenu />
      <ShareOnDemand />
    </div>
    </InitialPage.Provider>
  )
}
