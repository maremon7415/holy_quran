'use client'
import { createContext, useContext, useEffect, useSyncExternalStore } from 'react'
import type { MushafVerse } from '@/lib/mushaf/types'

const memo = new Map<number, MushafVerse[]>()
const pending = new Map<number, Promise<MushafVerse[]>>()

const listeners = new Set<() => void>()
const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb) } }

/** The page the server rendered. The memo is browser-only: on the server it would leak one request's pages into the next one's HTML. */
export const InitialPage = createContext<{ page: number; verses: MushafVerse[] } | null>(null)
export const seedPage = (page: number, verses: MushafVerse[]) => { if (typeof window !== 'undefined' && !memo.has(page)) memo.set(page, verses) }
export const cachedPage = (page: number) => memo.get(page)

export function loadPage(page: number): Promise<MushafVerse[]> {
  const hit = memo.get(page)
  if (hit) return Promise.resolve(hit)
  let p = pending.get(page)
  if (!p) {
    p = fetch(`/mushaf/data/${page}`)
      .then((r) => (r.ok ? (r.json() as Promise<MushafVerse[]>) : Promise.reject(new Error(String(r.status)))))
      .then((v) => { memo.set(page, v); listeners.forEach((l) => l()); return v })
      .finally(() => pending.delete(page))
    pending.set(page, p)
  }
  return p
}

/** Verses of a page (null while loading). `enabled` = false skips the request but still returns cached data. */
export function usePageVerses(page: number, enabled = true): MushafVerse[] | null {
  const initial = useContext(InitialPage)
  const hit = useSyncExternalStore(subscribe, () => memo.get(page) ?? null, () => null) ?? (initial?.page === page ? initial.verses : null)
  useEffect(() => {
    if (!enabled || memo.has(page)) return
    const go = () => loadPage(page).catch(() => {})
    void go()
    window.addEventListener('online', go)
    return () => window.removeEventListener('online', go)
  }, [page, enabled])
  return hit
}
