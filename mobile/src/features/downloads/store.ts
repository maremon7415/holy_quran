/**
 * Offline audio index. `items` (what is on disk) persists like every other app store (zustand →
 * localStorage → the expo-sqlite polyfill); `active` (progress of downloads in flight) is per run.
 */
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { dlKey, type DownloadIndex, type DownloadItem } from './model'

export interface ActiveDownload {
  reciterId: number
  surah: number
  /** queued → waiting for a slot; running → bytes are flowing */
  state: 'queued' | 'running'
  written: number
  total: number
}

interface DownloadsState {
  items: DownloadIndex
  active: Record<string, ActiveDownload>
  add: (it: DownloadItem) => void
  remove: (keys: string[]) => void
  setActive: (key: string, a: ActiveDownload | null) => void
  patchActive: (key: string, p: Partial<ActiveDownload>) => void
}

export const useDownloads = create<DownloadsState>()(
  persist(
    (set) => ({
      items: {},
      active: {},
      add: (it) => set((s) => ({ items: { ...s.items, [dlKey(it.reciterId, it.surah)]: it } })),
      remove: (keys) =>
        set((s) => {
          const items = { ...s.items }
          for (const k of keys) delete items[k]
          return { items }
        }),
      setActive: (key, a) =>
        set((s) => {
          const active = { ...s.active }
          if (a) active[key] = a
          else delete active[key]
          return { active }
        }),
      patchActive: (key, p) =>
        set((s) => (s.active[key] ? { active: { ...s.active, [key]: { ...s.active[key], ...p } } } : s)),
    }),
    { name: 'noor-downloads', version: 1, partialize: (s) => ({ items: s.items }) },
  ),
)

/** 'done' | 'running' (0…1 or null when the size is unknown) | 'queued' | 'none' for one surah */
export type DownloadStatus = { kind: 'done' } | { kind: 'queued' } | { kind: 'running'; progress: number | null } | { kind: 'none' }

export function useDownloadStatus(reciterId: number, surah: number): DownloadStatus {
  const k = dlKey(reciterId, surah)
  const done = useDownloads((s) => !!s.items[k])
  const state = useDownloads((s) => s.active[k]?.state ?? null)
  // round to whole percent so rows re-render ≤ 100 times per download
  const pct = useDownloads((s) => {
    const a = s.active[k]
    return a && a.total > 0 ? Math.floor((a.written / a.total) * 100) : -1
  })
  if (done) return { kind: 'done' }
  if (state === 'queued') return { kind: 'queued' }
  if (state === 'running') return { kind: 'running', progress: pct < 0 ? null : pct / 100 }
  return { kind: 'none' }
}
