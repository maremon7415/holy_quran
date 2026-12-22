/**
 * Page fonts on the device. Every page of the mushaf has its own font (lib/mushaf/fonts.ts); it is downloaded once from the Quran
 * Foundation's CDN into `<documents>/mushaf/p<page>.ttf` and registered with expo-font from there, so a page that was open once opens
 * offline for good. `item.glyph` means nothing in any other font: `usePageFont(page) === 'ready'` is the only licence to draw it.
 */
import { useSyncExternalStore } from 'react'
import { Platform } from 'react-native'
import { Asset } from 'expo-asset'
import { Directory, File, Paths } from 'expo-file-system'
import * as Font from 'expo-font'
import { fontsAround, pageFontFamily, pageFontUrl } from '@shared/lib/mushaf/fonts'

export type FontState = 'loading' | 'ready' | 'error'
const web = Platform.OS === 'web'

const states = new Map<number, FontState>()
const listeners = new Set<() => void>()
function setState(page: number, s: FontState) {
  states.set(page, s)
  listeners.forEach((l) => l())
}
const subscribe = (cb: () => void) => {
  listeners.add(cb)
  return () => {
    listeners.delete(cb)
  }
}

export function usePageFont(page: number): FontState | null {
  return useSyncExternalStore(subscribe, () => states.get(page) ?? null, () => null)
}

export const fontDir = () => new Directory(Paths.document, 'mushaf')
export const fontFile = (page: number) => new File(fontDir(), `p${page}.ttf`)

/** sfnt version 1.0, 'true' or 'OTTO': an error page saved as .ttf must never be registered as a font */
const isFont = (b: Uint8Array) => {
  const tag = (b[0] << 24) | (b[1] << 16) | (b[2] << 8) | b[3]
  return tag === 0x00010000 || tag === 0x74727565 || tag === 0x4f54544f
}
const looksComplete = (f: File) => f.exists && f.size > 20_000

let seq = 0
const inFlight = new Map<number, Promise<File>>()
/** Make sure a page's font is on disk. Downloads go to a `.part` file first, so a broken transfer never looks finished. */
export function fetchFontFile(page: number, signal?: AbortSignal): Promise<File> {
  const dest = fontFile(page)
  if (looksComplete(dest)) return Promise.resolve(dest)
  const busy = inFlight.get(page)
  if (busy) return busy
  const job = (async () => {
    fontDir().create({ intermediates: true, idempotent: true })
    const part = `p${page}.${++seq}.part`
    const tmp = new File(fontDir(), part)
    try {
      await File.downloadFileAsync(pageFontUrl(page, 'ttf'), tmp, { idempotent: true, signal })
      if (!looksComplete(tmp) || !isFont(await tmp.bytes())) throw new Error('not a font')
      if (dest.exists) dest.delete()
      tmp.moveSync(dest)
      return fontFile(page)
    } catch (e) {
      try {
        const left = new File(fontDir(), part)
        if (left.exists) left.delete()
      } catch {}
      throw e
    }
  })().finally(() => inFlight.delete(page))
  inFlight.set(page, job)
  return job
}

async function register(page: number) {
  const family = pageFontFamily(page)
  if (web) {
    const face = new FontFace(family, `url(${pageFontUrl(page, 'ttf')}) format("truetype")`)
    await face.load()
    ;(document.fonts as unknown as { add: (f: FontFace) => void }).add(face)
    return
  }
  if (Font.isLoaded(family)) return
  const file = await fetchFontFile(page)
  try {
    // the file is already local: hand expo-font a finished asset, so it is not copied into the cache a second time
    const asset = Asset.fromURI(file.uri)
    asset.localUri = file.uri
    asset.downloaded = true
    await Font.loadAsync({ [family]: asset as unknown as Font.FontSource })
  } catch (e) {
    // unreadable file: drop it, so the next attempt downloads it again
    if (file.exists) file.delete()
    throw e
  }
}

export function loadPageFont(page: number) {
  const s = states.get(page)
  if (s === 'ready' || s === 'loading') return
  setState(page, 'loading')
  register(page).then(
    () => setState(page, 'ready'),
    () => setState(page, 'error'),
  )
}

/** The open page first, then its neighbours, nearest first, and page 1 for the basmala. */
export const prefetchFonts = (page: number, radius: number) => fontsAround(page, radius).forEach(loadPageFont)

export function retryFailedFonts() {
  for (const [p, s] of states) if (s === 'error') loadPageFont(p)
}
