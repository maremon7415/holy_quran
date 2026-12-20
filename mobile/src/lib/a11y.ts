import { AccessibilityInfo } from 'react-native'

let timer: ReturnType<typeof setTimeout> | null = null
let last = 0

/**
 * Screen-reader announcement for rapid-fire counters (tasbih, adhkar, dua repeats). Throttled: at most one spoken
 * update per `gap` ms, and the latest text always wins, so fast tapping reads the current number, not every number.
 */
export function announceCount(text: string, gap = 900) {
  if (timer) clearTimeout(timer)
  const wait = Math.max(0, last + gap - Date.now())
  timer = setTimeout(() => {
    timer = null
    last = Date.now()
    AccessibilityInfo.announceForAccessibility(text)
  }, wait)
}
