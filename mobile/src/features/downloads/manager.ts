/**
 * Offline audio — downloads one surah (chapter mp3 + verse/word timings) for a reciter into
 * `<documents>/audio/<reciterId>/<surah>.mp3|.json` with expo-file-system's File API.
 *
 * - Bytes go to `<surah>.mp3.part` first and are renamed only after the transfer and the timings
 *   file both succeed, so a failed/cancelled/killed download never looks finished. `reconcile()`
 *   (on start) sweeps leftover `.part` files and drops index entries whose files are gone.
 * - A small queue runs `CONCURRENCY` downloads at a time; every one can be cancelled.
 * - Free space is checked before each download (and the OS's out-of-space error is reported as such).
 * - Only chapter-file reciters (quran.com CDN) can be downloaded; everyayah-only reciters stream
 *   one file per ayah and are not offered.
 * Foreground only: the JS queue lives while the app runs (iOS suspends it in the background).
 */
import { Platform } from 'react-native'
import { Directory, File, Paths } from 'expo-file-system'
import * as Network from 'expo-network'
import { getReciter } from '@shared/lib/audio/reciters'
import { fetchChapterAudio, type ChapterAudio } from '@/features/audio/api'
import { CONCURRENCY, TYPICAL_SURAH_BYTES, dlKey, hasRoom, missingSurahs, parseDlKey } from './model'
import { useDownloads } from './store'

export const downloadsSupported = Platform.OS === 'ios' || Platform.OS === 'android'

export type DownloadError = 'offline' | 'space' | 'network' | 'unsupported'

const listeners = new Set<(e: { key: string; error: DownloadError }) => void>()
/** failures surface through here (the screens toast them in the user's language) */
export function onDownloadError(fn: (e: { key: string; error: DownloadError }) => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}
const fail = (key: string, error: DownloadError) => listeners.forEach((fn) => fn({ key, error }))

/* ------------------------------------------------------------ paths */

const root = () => new Directory(Paths.document, 'audio')
const reciterDir = (rid: number) => new Directory(Paths.document, 'audio', String(rid))
const mp3 = (rid: number, s: number) => new File(reciterDir(rid), `${s}.mp3`)
const part = (rid: number, s: number) => new File(reciterDir(rid), `${s}.mp3.part`)
const meta = (rid: number, s: number) => new File(reciterDir(rid), `${s}.json`)

const safeDelete = (f: File | Directory) => {
  try {
    if (f.exists) f.delete()
  } catch {}
}

export const canDownload = (rid: number) => downloadsSupported && getReciter(rid).id === rid && getReciter(rid).chapter

/* ------------------------------------------------------------ local playback */

/** The downloaded chapter for the engine (file URI + timings), or null. Broken entries are removed. */
export async function localChapter(rid: number, surah: number): Promise<ChapterAudio | null> {
  if (!downloadsSupported) return null
  const k = dlKey(rid, surah)
  if (!useDownloads.getState().items[k]) return null
  try {
    const f = mp3(rid, surah)
    const j = meta(rid, surah)
    if (!f.exists || !j.exists) throw new Error('missing')
    const data = JSON.parse(await j.text()) as Omit<ChapterAudio, 'url'>
    if (!Array.isArray(data?.timings) || !data.timings.length) throw new Error('bad timings')
    return { url: f.uri, duration: Number(data.duration) || data.timings[data.timings.length - 1].to, timings: data.timings }
  } catch {
    removeDownload(rid, surah)
    return null
  }
}

/** a downloaded file failed to play: forget it so the next load streams (and the user can re-download) */
export function markBroken(rid: number, surah: number) {
  removeDownload(rid, surah)
}

/* ------------------------------------------------------------ queue */

const controllers = new Map<string, AbortController>()
const waiting: string[] = []
let running = 0

async function isOffline() {
  try {
    const s = await Network.getNetworkStateAsync()
    return s.isConnected === false
  } catch {
    return false
  }
}

/** true when on mobile data (UI asks before a big batch) */
export async function onCellular() {
  try {
    const s = await Network.getNetworkStateAsync()
    return s.type === Network.NetworkStateType.CELLULAR
  } catch {
    return false
  }
}

function pump() {
  while (running < CONCURRENCY && waiting.length) {
    const key = waiting.shift()!
    const p = parseDlKey(key)
    if (!p) continue
    running++
    void run(p.reciterId, p.surah).finally(() => {
      running--
      pump()
    })
  }
}

async function run(rid: number, surah: number) {
  const key = dlKey(rid, surah)
  const st = useDownloads.getState()
  if (st.items[key] || !st.active[key]) return st.setActive(key, null)
  const ctl = new AbortController()
  controllers.set(key, ctl)
  st.patchActive(key, { state: 'running', written: 0, total: 0 })
  const tmp = part(rid, surah)
  try {
    if (await isOffline()) throw Object.assign(new Error('offline'), { code: 'offline' })
    if (!hasRoom(Paths.availableDiskSpace, TYPICAL_SURAH_BYTES)) throw Object.assign(new Error('space'), { code: 'space' })
    const ch = await fetchChapterAudio(rid, surah)
    if (ctl.signal.aborted) throw new Error('aborted')
    reciterDir(rid).create({ intermediates: true, idempotent: true })
    safeDelete(tmp)
    let last = 0
    await File.downloadFileAsync(ch.url, tmp, {
      idempotent: true,
      signal: ctl.signal,
      onProgress: ({ bytesWritten, totalBytes }) => {
        const now = Date.now()
        if (now - last < 150 && (totalBytes <= 0 || bytesWritten < totalBytes)) return
        last = now
        useDownloads.getState().patchActive(key, { written: bytesWritten, total: totalBytes })
        if (totalBytes > 0 && !hasRoom(Paths.availableDiskSpace, totalBytes - bytesWritten)) ctl.abort('space')
      },
    })
    if (ctl.signal.aborted) throw new Error(String(ctl.signal.reason ?? 'aborted'))
    if (!tmp.exists || tmp.size < 1024) throw new Error('empty')
    const j = meta(rid, surah)
    await j.write(JSON.stringify({ duration: ch.duration, timings: ch.timings, source: ch.url }))
    const dest = mp3(rid, surah)
    safeDelete(dest)
    tmp.moveSync(dest)
    useDownloads.getState().add({ reciterId: rid, surah, bytes: dest.size + j.size, at: Date.now() })
  } catch (e) {
    // a cancelled run may still be unwinding after the user queued the same surah again:
    // only clean up when this run still owns the key, or nothing new has claimed it
    const owner = controllers.get(key) === ctl
    if (owner || !useDownloads.getState().active[key]) {
      safeDelete(tmp)
      safeDelete(meta(rid, surah))
    }
    const reason = ctl.signal.aborted ? String(ctl.signal.reason ?? '') : ''
    const code = (e as { code?: string })?.code
    const msg = String((e as Error)?.message ?? e)
    if (reason === 'space' || code === 'space' || /space|ENOSPC|full/i.test(msg)) fail(key, 'space')
    else if (code === 'offline') fail(key, 'offline')
    else if (!ctl.signal.aborted) fail(key, (await isOffline()) ? 'offline' : 'network')
  } finally {
    if (controllers.get(key) === ctl) {
      controllers.delete(key)
      useDownloads.getState().setActive(key, null)
    }
  }
}

/** queue one surah (no-op if downloaded, already queued, or the reciter can't be downloaded) */
export function downloadSurah(rid: number, surah: number) {
  if (!canDownload(rid)) {
    fail(dlKey(rid, surah), 'unsupported')
    return
  }
  const key = dlKey(rid, surah)
  const st = useDownloads.getState()
  if (st.items[key] || st.active[key]) return
  st.setActive(key, { reciterId: rid, surah, state: 'queued', written: 0, total: 0 })
  waiting.push(key)
  pump()
}

/** queue every surah of a reciter that is not on the device yet; returns how many were queued */
export function downloadAll(rid: number) {
  if (!canDownload(rid)) return 0
  const st = useDownloads.getState()
  const list = missingSurahs(st.items, rid, Object.keys(st.active))
  for (const s of list) downloadSurah(rid, s)
  return list.length
}

export function cancelDownload(rid: number, surah: number) {
  const key = dlKey(rid, surah)
  const i = waiting.indexOf(key)
  if (i !== -1) waiting.splice(i, 1)
  controllers.get(key)?.abort('cancel')
  // release ownership now so a quick re-download is not clobbered by the old run's cleanup
  controllers.delete(key)
  useDownloads.getState().setActive(key, null)
}

/** cancel everything queued or running (optionally for one reciter) */
export function cancelAll(rid?: number) {
  for (const a of Object.values(useDownloads.getState().active)) {
    if (rid == null || a.reciterId === rid) cancelDownload(a.reciterId, a.surah)
  }
}

/* ------------------------------------------------------------ delete */

export function removeDownload(rid: number, surah: number) {
  safeDelete(mp3(rid, surah))
  safeDelete(meta(rid, surah))
  safeDelete(part(rid, surah))
  useDownloads.getState().remove([dlKey(rid, surah)])
}

export function removeReciter(rid: number) {
  cancelAll(rid)
  safeDelete(reciterDir(rid))
  const keys = Object.values(useDownloads.getState().items)
    .filter((it) => it.reciterId === rid)
    .map((it) => dlKey(it.reciterId, it.surah))
  useDownloads.getState().remove(keys)
}

export function removeAll() {
  cancelAll()
  safeDelete(root())
  useDownloads.getState().remove(Object.keys(useDownloads.getState().items))
}

/** free space on the device in bytes (0 when unknown) */
export function freeSpace() {
  if (!downloadsSupported) return 0
  try {
    return Paths.availableDiskSpace || 0
  } catch {
    return 0
  }
}

/* ------------------------------------------------------------ start-up */

let reconciled = false
/** once per run: drop index entries without files and sweep partial files left by a crash */
export function reconcile() {
  if (reconciled || !downloadsSupported) return
  reconciled = true
  try {
    const st = useDownloads.getState()
    const gone = Object.values(st.items)
      .filter((it) => !mp3(it.reciterId, it.surah).exists || !meta(it.reciterId, it.surah).exists)
      .map((it) => dlKey(it.reciterId, it.surah))
    if (gone.length) st.remove(gone)
    const r = root()
    if (!r.exists) return
    for (const d of r.list()) {
      if (!(d instanceof Directory)) continue
      for (const f of d.list()) {
        if (f instanceof File && f.name.endsWith('.part') && !st.active[dlKey(Number(d.name), parseInt(f.name, 10))]) safeDelete(f)
      }
    }
  } catch {}
}
