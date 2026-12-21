/**
 * "Keep the whole mushaf on this device": fetches every page font that is not there yet (604 files, about 90 MB). Files are written by
 * fetchFontFile(), so pages that were opened before count already, a cancelled download keeps what it has and goes on from there next time.
 * Same rules as the offline audio (features/downloads): free space is kept, one toast per failure, foreground only.
 */
import { create } from 'zustand'
import { Platform } from 'react-native'
import { File, Paths } from 'expo-file-system'
import * as Network from 'expo-network'
import { MUSHAF_PAGES } from '@shared/lib/mushaf/layout'
import { hasRoom } from '@/features/downloads/model'
import { fetchFontFile, fontDir, retryFailedFonts } from './fonts'

export const offlineSupported = Platform.OS === 'ios' || Platform.OS === 'android'
/** all 604 page fonts, measured on the CDN */
export const MUSHAF_BYTES = 90_075_740
const PARALLEL = 6

export type OfflineError = 'offline' | 'space' | 'network'
interface OfflineState {
  /** pages on the device; -1 until counted */
  pages: number
  bytes: number
  running: boolean
  error: OfflineError | null
}
export const useMushafOffline = create<OfflineState>(() => ({ pages: -1, bytes: 0, running: false, error: null }))
const set = useMushafOffline.setState

let have = new Set<number>()
/** Count what is on disk and sweep the partial files a crash may have left. */
export function countOffline() {
  if (!offlineSupported || useMushafOffline.getState().running) return
  have = new Set()
  let bytes = 0
  try {
    const dir = fontDir()
    if (dir.exists)
      for (const f of dir.list()) {
        if (!(f instanceof File)) continue
        const m = /^p(\d+)\.ttf$/.exec(f.name)
        if (m && f.size > 20_000) {
          have.add(+m[1])
          bytes += f.size
        }
      }
  } catch {}
  set({ pages: have.size, bytes })
}

let ctl: AbortController | null = null

export async function downloadMushaf(from = 1) {
  if (!offlineSupported || ctl) return
  countOffline()
  const run = (ctl = new AbortController())
  set({ running: true, error: null })
  const left = MUSHAF_BYTES - useMushafOffline.getState().bytes
  let error: OfflineError | null = null
  if (!hasRoom(Paths.availableDiskSpace, left)) error = 'space'
  // the pages ahead of the reader first, then round to the beginning
  const queue: number[] = []
  for (let i = 0; i < MUSHAF_PAGES; i++) {
    const p = ((from - 1 + i) % MUSHAF_PAGES) + 1
    if (!have.has(p)) queue.push(p)
  }
  let dirty = 0
  const flush = (now = false) => {
    if (now || Date.now() - dirty > 200) {
      dirty = Date.now()
      set({ pages: have.size, bytes: total })
    }
  }
  let total = useMushafOffline.getState().bytes
  const worker = async () => {
    while (!error && !run.signal.aborted && queue.length) {
      const page = queue.shift()!
      for (let attempt = 0; ; attempt++) {
        try {
          const f = await fetchFontFile(page, run.signal)
          have.add(page)
          total += f.size
          flush()
          break
        } catch (e) {
          if (run.signal.aborted) return
          if (/space|ENOSPC|full/i.test(String((e as Error)?.message))) error = 'space'
          else if (attempt < 2) {
            await new Promise((r) => setTimeout(r, 600 * (attempt + 1)))
            continue
          } else {
            const net = await Network.getNetworkStateAsync().catch(() => null)
            error = net?.isConnected === false ? 'offline' : 'network'
          }
          return
        }
      }
    }
  }
  if (!error) await Promise.all(Array.from({ length: PARALLEL }, worker))
  if (ctl === run) ctl = null
  flush(true)
  set({ running: false, error: run.signal.aborted ? null : error })
  retryFailedFonts()
}

export const cancelMushafDownload = () => ctl?.abort()
