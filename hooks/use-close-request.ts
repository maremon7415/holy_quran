'use client'
import { useEffect, useRef } from 'react'

interface Watcher { onclose: (() => void) | null; destroy(): void }

/**
 * Android's back button (or back swipe) closes the open sheet instead of leaving the page. Uses the browser's CloseWatcher (Chrome 126+), which
 * needs no fake history entries; other browsers keep their normal back behaviour. The most recently opened sheet closes first.
 */
export function useCloseRequest(open: boolean, close: () => void) {
  const cb = useRef(close)
  useEffect(() => { cb.current = close })
  useEffect(() => {
    const CW = (window as unknown as { CloseWatcher?: new () => Watcher }).CloseWatcher
    if (!open || !CW) return
    let w: Watcher
    try { w = new CW() } catch { return }
    w.onclose = () => cb.current()
    return () => { w.onclose = null; w.destroy() }
  }, [open])
}
