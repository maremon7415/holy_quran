'use client'
import { useSyncExternalStore } from 'react'
import { fontsAround, pageFontFamily, pageFontUrl } from '@/lib/mushaf/fonts'

/** Loads QCF page fonts on demand and keeps the most recent ones registered. */
type State = 'loading' | 'ready' | 'error'
const KEEP = 24
const fonts = new Map<number, { face: FontFace; state: State }>() // insertion order = least recently used first
const listeners = new Set<() => void>()
const emit = () => listeners.forEach((l) => l())

export function loadPageFont(page: number) {
  const hit = fonts.get(page)
  if (hit && hit.state !== 'error') {
    fonts.delete(page)
    fonts.set(page, hit)
    return
  }
  if (typeof FontFace === 'undefined') return
  const face = new FontFace(pageFontFamily(page), `url(${pageFontUrl(page)}) format("woff2")`)
  const entry = { face, state: 'loading' as State }
  fonts.set(page, entry)
  face.load().then(
    () => { document.fonts.add(face); entry.state = 'ready'; emit() },
    () => { entry.state = 'error'; emit() },
  )
}

/** Load the fonts around the open page, then drop those far behind. */
export function prefetchFonts(page: number, radius: number) {
  const want = fontsAround(page, radius)
  want.forEach(loadPageFont)
  for (const [p, f] of fonts) {
    if (fonts.size <= KEEP) break
    if (want.includes(p) || f.state === 'loading') continue
    document.fonts.delete(f.face)
    fonts.delete(p)
  }
}

/** Ask the service worker to store the text and fonts around the open page, so the book can be opened there offline. */
export function keepOffline(page: number, radius: number) {
  if (!('serviceWorker' in navigator)) return
  const pages = fontsAround(page, radius)
  const urls = [...pages.map((p) => `/mushaf/data/${p}`), ...pages.map((p) => pageFontUrl(p))]
  void navigator.serviceWorker.ready.then((r) => r.active?.postMessage({ type: 'noor:mushaf-keep', urls }))
}

export function retryFailedFonts() {
  for (const [p, f] of fonts) if (f.state === 'error') { fonts.delete(p); loadPageFont(p) }
}

const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb) } }
/** True once the page's own font can draw its glyphs. Until then the caller must show the Unicode text. */
export function usePageFont(page: number): State | null {
  return useSyncExternalStore(subscribe, () => fonts.get(page)?.state ?? null, () => null)
}
