'use client'
import { useEffect, useState, type ComponentType } from 'react'

/**
 * Downloads a part of the shell that is not on screen (search dialog, "More" sheet) once the page has settled, so it costs nothing while the
 * page is loading but is there, without a wait, when it is opened, also when the phone has gone offline since. `now` skips the queue: the
 * reader opened it first. `load` must be a stable function.
 */
export function useWhenIdle<P extends object>(load: () => Promise<ComponentType<P>>, now: boolean) {
  const [part, setPart] = useState<ComponentType<P> | null>(null)
  useEffect(() => {
    if (part) return
    let off = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const get = () => load().then((c) => { if (!off) setPart(() => c) }).catch(() => { /* offline: the next open tries again */ })
    const later = () => { timer = setTimeout(() => ('requestIdleCallback' in window ? requestIdleCallback(get, { timeout: 5000 }) : get()), 2500) }
    if (now) void get()
    else if (document.readyState === 'complete') later()
    else window.addEventListener('load', later, { once: true })
    return () => { off = true; clearTimeout(timer); window.removeEventListener('load', later) }
  }, [part, load, now])
  return part
}
